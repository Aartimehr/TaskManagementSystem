const { Op } = require('sequelize');
const User = require('../models/User');
const { Meeting, Attendance } = require('../models/Meeting');
const { HuddlePeer, HuddleSignal, ACTIVE_MS } = require('../models/Huddle');

const EARLY = 15 * 60 * 1000;
const isPeerId = (value) => typeof value === 'string' && /^[\w-]{8,36}$/.test(value);

// Only the host and invited people may take part, and only around the meeting time.
async function access(req, res) {
  const meeting = await Meeting.findByPk(req.params.id);
  const invite = meeting && (await Attendance.findOne({ where: { meetingId: meeting.id, userId: req.user.id } }));
  if (!meeting || meeting.link || (meeting.ownerId !== req.user.id && !invite)) {
    res.status(404).json({ message: 'Huddle not found' });
    return null;
  }
  const now = Date.now();
  const end = meeting.startsAt.getTime() + meeting.durationMinutes * 60000;
  if (now < meeting.startsAt.getTime() - EARLY || now > end) {
    res.status(400).json({ message: 'This huddle is not open now' });
    return null;
  }
  return { meeting, invite };
}

// Checks in, then returns who else is here and any messages for this browser.
exports.poll = async (req, res) => {
  const found = await access(req, res);
  if (!found) return;
  const { meeting, invite } = found;
  const { peerId, muted } = req.body || {};
  if (!isPeerId(peerId)) return res.status(400).json({ message: 'Invalid request' });

  const existing = await HuddlePeer.findOne({ where: { peerId } });
  if (existing && (existing.userId !== req.user.id || existing.meetingId !== meeting.id)) {
    return res.status(400).json({ message: 'Invalid request' });
  }
  const values = { muted: Boolean(muted), lastSeen: new Date() };
  if (existing) await existing.update(values);
  else await HuddlePeer.create({ ...values, peerId, userId: req.user.id, meetingId: meeting.id });
  if (invite && !invite.joinedAt) await invite.update({ joinedAt: new Date() }); // counts as attending

  const others = await HuddlePeer.findAll({
    where: { meetingId: meeting.id, peerId: { [Op.ne]: peerId }, lastSeen: { [Op.gt]: new Date(Date.now() - ACTIVE_MS) } },
  });
  const users = await User.findAll({ where: { id: others.map((p) => p.userId) }, attributes: ['id', 'username'] });
  const signals = await HuddleSignal.findAll({ where: { meetingId: meeting.id, toPeer: peerId }, order: [['id', 'ASC']] });
  await HuddleSignal.destroy({ where: { id: signals.map((s) => s.id) } });

  res.json({
    title: meeting.title,
    peers: others.map((p) => ({ peerId: p.peerId, muted: p.muted, name: users.find((u) => u.id === p.userId)?.username })),
    signals: signals.map((s) => ({ from: s.fromPeer, data: JSON.parse(s.data) })),
  });
};

exports.signal = async (req, res) => {
  const found = await access(req, res);
  if (!found) return;
  const { from, to, data } = req.body || {};
  const meetingId = found.meeting.id;
  const sender = isPeerId(from) && (await HuddlePeer.findOne({ where: { peerId: from, meetingId, userId: req.user.id } }));
  const receiver = isPeerId(to) && (await HuddlePeer.findOne({ where: { peerId: to, meetingId } }));
  if (!sender || !receiver || !['offer', 'answer'].includes(data?.type) || typeof data.sdp !== 'string') {
    return res.status(400).json({ message: 'Invalid request' });
  }
  await HuddleSignal.create({ meetingId, fromPeer: from, toPeer: to, data: JSON.stringify({ type: data.type, sdp: data.sdp }) });
  res.status(204).end();
};

exports.leave = async (req, res) => {
  const peerId = String(req.body?.peerId);
  const removed = await HuddlePeer.destroy({ where: { peerId, userId: req.user.id } });
  if (removed) await HuddleSignal.destroy({ where: { [Op.or]: [{ fromPeer: peerId }, { toPeer: peerId }] } });
  res.status(204).end();
};
