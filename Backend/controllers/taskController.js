const { Op } = require('sequelize');
const Task = require('../models/Task');
const User = require('../models/User');
const TeamMember = require('../models/TeamMember');
const TimeEntry = require('../models/TimeEntry');
const { stopTimers, seconds } = require('../services/timer');

// A task is visible to the person who created it and the person it is assigned to.
const visibleTo = (userId) => ({ [Op.or]: [{ UserId: userId }, { assigneeId: userId }] });
const workerOf = (task) => task.assigneeId || task.UserId;
const notFound = (res) => res.status(404).json({ message: 'Task not found' });

async function present(tasks, userId) {
  const entries = await TimeEntry.findAll({ where: { taskId: tasks.map((t) => t.id) } });
  const ids = [...new Set(tasks.flatMap((t) => [t.UserId, t.assigneeId]).filter(Boolean))];
  const users = await User.findAll({ where: { id: ids }, attributes: ['id', 'username'] });
  const names = new Map(users.map((u) => [u.id, u.username]));

  return tasks.map((task) => {
    const own = entries.filter((e) => e.taskId === task.id);
    return {
      ...task.toJSON(),
      isOwner: task.UserId === userId,
      canTrack: workerOf(task) === userId,
      ownerName: names.get(task.UserId),
      assigneeName: names.get(task.assigneeId) || null,
      timeSpent: seconds(own),
      running: own.some((e) => !e.endedAt),
    };
  });
}

const reply = async (res, task, userId, status = 200) => res.status(status).json((await present([task], userId))[0]);

// Picks and validates the editable fields. Only fields present in the body are returned.
async function readFields(body = {}, userId) {
  const fields = {};
  const { title, description, scheduledTime, priority, status, assigneeId } = body;

  if (title !== undefined) {
    if (typeof title !== 'string' || !title.trim() || title.trim().length > 255) {
      return { error: 'Title must be 1 to 255 characters' };
    }
    fields.title = title.trim();
  }
  if (description !== undefined) {
    if (typeof description !== 'string' || description.length > 2000) {
      return { error: 'Description must be text of at most 2000 characters' };
    }
    fields.description = description.trim();
  }
  if (scheduledTime !== undefined) {
    if (scheduledTime && Number.isNaN(Date.parse(scheduledTime))) return { error: 'Invalid due date' };
    fields.scheduledTime = scheduledTime || null;
  }
  if (priority !== undefined) {
    if (!['low', 'medium', 'high'].includes(priority)) return { error: 'Priority must be low, medium or high' };
    fields.priority = priority;
  }
  if (status !== undefined) {
    if (!['pending', 'completed'].includes(status)) return { error: 'Status must be pending or completed' };
    fields.status = status;
  }
  if (assigneeId !== undefined) {
    const id = Number(assigneeId) || null;
    if (id && !(await TeamMember.findOne({ where: { ownerId: userId, userId: id } }))) {
      return { error: 'You can only assign tasks to people on your team' };
    }
    fields.assigneeId = id;
  }
  return { fields };
}

exports.list = async (req, res) => {
  const tasks = await Task.findAll({ where: visibleTo(req.user.id), order: [['createdAt', 'DESC']] });
  res.json(await present(tasks, req.user.id));
};

exports.create = async (req, res) => {
  const { fields, error } = await readFields(req.body, req.user.id);
  if (error || !fields.title) return res.status(400).json({ message: error || 'Title is required' });
  const task = await Task.create({ ...fields, status: 'pending', UserId: req.user.id });
  await reply(res, task, req.user.id, 201);
};

exports.update = async (req, res) => {
  const task = await Task.findOne({ where: { id: req.params.id, ...visibleTo(req.user.id) } });
  if (!task) return notFound(res);

  // Someone a task is assigned to may only change its status.
  if (task.UserId !== req.user.id && Object.keys(req.body || {}).some((key) => key !== 'status')) {
    return res.status(403).json({ message: 'Only the task creator can edit it' });
  }
  const { fields, error } = await readFields(req.body, req.user.id);
  if (error || !Object.keys(fields).length) return res.status(400).json({ message: error || 'Nothing to update' });

  const reassigned = 'assigneeId' in fields && fields.assigneeId !== task.assigneeId;
  if (reassigned || fields.status === 'completed') await stopTimers({ taskId: task.id });
  await reply(res, await task.update(fields), req.user.id);
};

exports.remove = async (req, res) => {
  const deleted = await Task.destroy({ where: { id: req.params.id, UserId: req.user.id } });
  if (!deleted) return notFound(res);
  await TimeEntry.destroy({ where: { taskId: req.params.id } });
  res.status(204).end();
};

exports.timer = async (req, res) => {
  const task = await Task.findOne({ where: { id: req.params.id, ...visibleTo(req.user.id) } });
  if (!task) return notFound(res);
  if (workerOf(task) !== req.user.id) {
    return res.status(403).json({ message: 'Only the person doing the task can track time' });
  }
  if (req.body?.running) {
    if (task.status === 'completed') return res.status(400).json({ message: 'This task is already completed' });
    await stopTimers({ userId: req.user.id }); // one running timer per person
    await TimeEntry.create({ taskId: task.id, userId: req.user.id, startedAt: new Date() });
  } else {
    await stopTimers({ taskId: task.id, userId: req.user.id });
  }
  await reply(res, task, req.user.id);
};
