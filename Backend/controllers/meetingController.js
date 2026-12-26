const { Op } = require('sequelize');
const User = require('../models/User');
const TeamMember = require('../models/TeamMember');
const { Meeting, Attendance } = require('../models/Meeting');
const { HuddlePeer, ACTIVE_MS } = require('../models/Huddle');
const { sendMail, appUrl } = require('../services/mailer');

const EARLY = 15 * 60 * 1000; // people may join this long before the start
const endOf = (m) => new Date(m.startsAt.getTime() + m.durationMinutes * 60000);
const isHttps = (value) => {
  try {
    return new URL(value).protocol === 'https:' && value.length <= 500;
  } catch {
    return false;
  }
};
const notFound = (res) => res.status(404).json({ message: 'Meeting not found' });

exports.list = async (req, res) => {
  const mine = await Attendance.findAll({ where: { userId: req.user.id } });
  const meetings = await Meeting.findAll({
    where: { [Op.or]: [{ ownerId: req.user.id }, { id: mine.map((a) => a.meetingId) }] },
    include: { model: Attendance, as: 'attendees' },
    order: [['startsAt', 'DESC']],
  });
  const ids = meetings.flatMap((m) => [m.ownerId, ...m.attendees.map((a) => a.userId)]);
  const users = await User.findAll({ where: { id: ids }, attributes: ['id', 'username'] });
  const names = new Map(users.map((u) => [u.id, u.username]));
  const now = new Date();
  const present = await HuddlePeer.findAll({
    where: { meetingId: meetings.map((m) => m.id), lastSeen: { [Op.gt]: new Date(now - ACTIVE_MS) } },
  });

  res.json(meetings.map((m) => {
    const isOwner = m.ownerId === req.user.id;
    const own = m.attendees.find((a) => a.userId === req.user.id);
    const isHuddle = !m.link; // no outside link means a voice huddle in the app
    return {
      id: m.id,
      title: m.title,
      startsAt: m.startsAt,
      durationMinutes: m.durationMinutes,
      isOwner,
      isHuddle,
      live: present.filter((p) => p.meetingId === m.id).length,
      host: names.get(m.ownerId),
      // Members get the link only by joining, which is what records attendance.
      link: isOwner ? m.link : null,
      started: m.startsAt <= now,
      canJoin: (Boolean(own) || (isHuddle && isOwner)) && now >= m.startsAt - EARLY && now <= endOf(m),
      attended: Boolean(own?.joinedAt),
      attendees: isOwner
        ? m.attendees.map((a) => ({ userId: a.userId, name: names.get(a.userId), attended: Boolean(a.joinedAt) }))
        : [],
    };
  }));
};

exports.create = async (req, res) => {
  const { title, startsAt, durationMinutes, link = '', memberIds } = req.body || {};
  const minutes = Number(durationMinutes);
  if (typeof title !== 'string' || !title.trim() || title.length > 255) {
    return res.status(400).json({ message: 'Title is required' });
  }
  if (Number.isNaN(Date.parse(startsAt))) return res.status(400).json({ message: 'A start time is required' });
  if (!Number.isInteger(minutes) || minutes < 5 || minutes > 480) {
    return res.status(400).json({ message: 'Duration must be 5 to 480 minutes' });
  }
  if (typeof link !== 'string' || (link && !isHttps(link))) {
    return res.status(400).json({ message: 'The meeting link must start with https://, or leave it empty for a voice huddle' });
  }
  const members = await TeamMember.findAll({
    where: { ownerId: req.user.id, userId: Array.isArray(memberIds) ? memberIds : [] },
  });
  if (!members.length) return res.status(400).json({ message: 'Pick at least one team member who has joined' });

  const meeting = await Meeting.create(
    {
      ownerId: req.user.id,
      title: title.trim(),
      startsAt,
      durationMinutes: minutes,
      link,
      attendees: members.map((m) => ({ userId: m.userId })),
    },
    { include: { model: Attendance, as: 'attendees' } },
  );
  const sent = await Promise.all(members.map((m) => sendMail({
    to: m.email,
    subject: `Meeting invite: ${meeting.title}`,
    text: `Hi ${m.name},\n\n${meeting.title}\n${meeting.startsAt.toUTCString()} (${minutes} minutes)\n\nJoin from TaskMaster so your attendance is recorded:\n${appUrl()}/meetings\n`,
  })));
  res.status(201).json({
    id: meeting.id,
    emailed: sent.every(Boolean),
    emails: members.map((m) => m.email),
    page: `${appUrl()}/meetings`,
  });
};

exports.join = async (req, res) => {
  const meeting = await Meeting.findByPk(req.params.id);
  const own = meeting && (await Attendance.findOne({ where: { meetingId: meeting.id, userId: req.user.id } }));
  if (!own) return notFound(res);
  const now = new Date();
  if (now < meeting.startsAt - EARLY || now > endOf(meeting)) {
    return res.status(400).json({ message: 'You can join from 15 minutes before the start until it ends' });
  }
  if (!own.joinedAt) await own.update({ joinedAt: now });
  res.json({ link: meeting.link });
};

// Lets the host correct the record, for example if someone joined straight from a calendar.
exports.setAttendance = async (req, res) => {
  const meeting = await Meeting.findOne({ where: { id: req.params.id, ownerId: req.user.id } });
  const row = meeting && (await Attendance.findOne({ where: { meetingId: meeting.id, userId: req.params.userId } }));
  if (!row) return notFound(res);
  if (meeting.startsAt > new Date()) return res.status(400).json({ message: 'The meeting has not started yet' });
  await row.update({ joinedAt: req.body?.attended ? row.joinedAt || new Date() : null });
  res.status(204).end();
};

exports.remove = async (req, res) => {
  const meeting = await Meeting.findOne({ where: { id: req.params.id, ownerId: req.user.id } });
  if (!meeting) return notFound(res);
  await Attendance.destroy({ where: { meetingId: meeting.id } });
  await meeting.destroy();
  res.status(204).end();
};
