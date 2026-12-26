const Task = require('../models/Task');

// Every query is limited to the logged-in user's own tasks.
const own = (req) => ({ id: req.params.id, UserId: req.user.id });

const fail = (res, err) => {
  console.error(err);
  res.status(500).json({ message: 'Server error' });
};

exports.list = async (req, res) => {
  try {
    res.json(await Task.findAll({ where: { UserId: req.user.id }, order: [['createdAt', 'ASC']] }));
  } catch (err) {
    fail(res, err);
  }
};

exports.create = async (req, res) => {
  const { title, description, scheduledTime } = req.body || {};
  if (typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ message: 'Title is required' });
  }
  if (scheduledTime && Number.isNaN(Date.parse(scheduledTime))) {
    return res.status(400).json({ message: 'Invalid due date' });
  }
  try {
    const task = await Task.create({
      title: title.trim(),
      description,
      scheduledTime: scheduledTime || null,
      UserId: req.user.id,
    });
    res.status(201).json(task);
  } catch (err) {
    fail(res, err);
  }
};

exports.setStatus = async (req, res) => {
  const { status } = req.body || {};
  if (!['pending', 'completed'].includes(status)) {
    return res.status(400).json({ message: 'Status must be pending or completed' });
  }
  try {
    const task = await Task.findOne({ where: own(req) });
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json(await task.update({ status }));
  } catch (err) {
    fail(res, err);
  }
};

exports.remove = async (req, res) => {
  try {
    const deleted = await Task.destroy({ where: own(req) });
    if (!deleted) return res.status(404).json({ message: 'Task not found' });
    res.status(204).end();
  } catch (err) {
    fail(res, err);
  }
};
