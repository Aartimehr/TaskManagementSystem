const crypto = require('crypto');
const Task = require('../models/Task');
const User = require('../models/User');
const TeamMember = require('../models/TeamMember');
const TimeEntry = require('../models/TimeEntry');
const { Meeting, Attendance } = require('../models/Meeting');
const { sendMail, appUrl } = require('../services/mailer');
const { stopTimers, seconds } = require('../services/timer');

const hash = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');
const WEEK = 7 * 24 * 60 * 60 * 1000;

// Creates a fresh single-use link; only its hash is stored.
async function invite(member, ownerName) {
  const token = crypto.randomBytes(32).toString('hex');
  await member.update({ inviteHash: hash(token), inviteExpires: new Date(Date.now() + WEEK) });
  const link = `${appUrl()}/invite/${token}`;
  const emailed = await sendMail({
    to: member.email,
    subject: `${ownerName} invited you to their TaskMaster team`,
    text: `Hi ${member.name},\n\nJoin the team here (valid for 7 days):\n${link}\n`,
  });
  return { link, emailed };
}

// Team members with their workload, time and attendance, counting only this owner's tasks and meetings.
exports.list = async (req, res) => {
  const ownerId = req.user.id;
  const [members, tasks, meetings] = await Promise.all([
    TeamMember.findAll({ where: { ownerId }, order: [['createdAt', 'ASC']] }),
    Task.findAll({ where: { UserId: ownerId } }),
    Meeting.findAll({ where: { ownerId }, include: { model: Attendance, as: 'attendees' } }),
  ]);
  const entries = await TimeEntry.findAll({ where: { taskId: tasks.map((t) => t.id) } });
  const past = meetings.filter((m) => m.startsAt <= new Date());

  res.json(members.map((m) => {
    const assigned = m.userId ? tasks.filter((t) => t.assigneeId === m.userId) : [];
    const invited = past.flatMap((meeting) => meeting.attendees).filter((a) => a.userId === m.userId);
    return {
      id: m.id,
      userId: m.userId,
      name: m.name,
      email: m.email,
      joined: Boolean(m.userId),
      tasksAssigned: assigned.length,
      tasksCompleted: assigned.filter((t) => t.status === 'completed').length,
      timeSpent: seconds(entries.filter((e) => e.userId === m.userId)),
      meetingsInvited: invited.length,
      meetingsAttended: invited.filter((a) => a.joinedAt).length,
      tasks: assigned.map((t) => ({
        id: t.id,
        title: t.title,
        status: t.status,
        timeSpent: seconds(entries.filter((e) => e.taskId === t.id && e.userId === m.userId)),
      })),
    };
  }));
};

exports.add = async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!name || name.length > 50 || !/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ message: 'A name and a valid email are required' });
  }
  const owner = await User.findByPk(req.user.id);
  if (email === owner.email.toLowerCase()) return res.status(400).json({ message: 'That is your own email' });
  if (await TeamMember.findOne({ where: { ownerId: owner.id, email } })) {
    return res.status(400).json({ message: 'That email is already on your team' });
  }
  const member = await TeamMember.create({ ownerId: owner.id, name, email });
  res.status(201).json(await invite(member, owner.username));
};

exports.resend = async (req, res) => {
  const member = await TeamMember.findOne({ where: { id: req.params.id, ownerId: req.user.id, userId: null } });
  if (!member) return res.status(404).json({ message: 'No pending invite found' });
  const owner = await User.findByPk(req.user.id);
  res.json(await invite(member, owner.username));
};

exports.remove = async (req, res) => {
  const member = await TeamMember.findOne({ where: { id: req.params.id, ownerId: req.user.id } });
  if (!member) return res.status(404).json({ message: 'Member not found' });
  if (member.userId) {
    const assigned = await Task.findAll({ where: { UserId: req.user.id, assigneeId: member.userId } });
    await stopTimers({ taskId: assigned.map((t) => t.id) });
    await Task.update({ assigneeId: null }, { where: { id: assigned.map((t) => t.id) } });
    const meetings = await Meeting.findAll({ where: { ownerId: req.user.id } });
    await Attendance.destroy({ where: { userId: member.userId, meetingId: meetings.map((m) => m.id) } });
  }
  await member.destroy();
  res.status(204).end();
};

exports.accept = async (req, res) => {
  const member = await TeamMember.findOne({ where: { inviteHash: hash(req.body?.token) } });
  if (!member || member.inviteExpires < new Date()) {
    return res.status(400).json({ message: 'This invite link is invalid or has expired' });
  }
  const user = await User.findByPk(req.user.id);
  if (user.email.toLowerCase() !== member.email) {
    return res.status(403).json({ message: 'Log in with the email address this invite was sent to' });
  }
  await member.update({ userId: user.id, inviteHash: null, inviteExpires: null });
  const owner = await User.findByPk(member.ownerId);
  res.json({ message: `You joined ${owner.username}'s team` });
};
