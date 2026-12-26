const Task = require('../models/Task');

// Every query is limited to the logged-in user's own tasks.
const own = (req) => ({ id: req.params.id, UserId: req.user.id });

// Picks and validates the editable fields. Only fields present in the body are returned.
function readFields(body = {}) {
  const fields = {};
  const { title, description, scheduledTime, priority, status } = body;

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
    if (scheduledTime && Number.isNaN(Date.parse(scheduledTime))) {
      return { error: 'Invalid due date' };
    }
    fields.scheduledTime = scheduledTime || null;
  }
  if (priority !== undefined) {
    if (!['low', 'medium', 'high'].includes(priority)) {
      return { error: 'Priority must be low, medium or high' };
    }
    fields.priority = priority;
  }
  if (status !== undefined) {
    if (!['pending', 'completed'].includes(status)) {
      return { error: 'Status must be pending or completed' };
    }
    fields.status = status;
  }
  return { fields };
}

exports.list = async (req, res) => {
  res.json(await Task.findAll({ where: { UserId: req.user.id }, order: [['createdAt', 'DESC']] }));
};

exports.create = async (req, res) => {
  const { fields, error } = readFields(req.body);
  if (error || !fields.title) {
    return res.status(400).json({ message: error || 'Title is required' });
  }
  res.status(201).json(await Task.create({ ...fields, status: 'pending', UserId: req.user.id }));
};

exports.update = async (req, res) => {
  const { fields, error } = readFields(req.body);
  if (error || !Object.keys(fields).length) {
    return res.status(400).json({ message: error || 'Nothing to update' });
  }
  const task = await Task.findOne({ where: own(req) });
  if (!task) return res.status(404).json({ message: 'Task not found' });
  res.json(await task.update(fields));
};

exports.remove = async (req, res) => {
  const deleted = await Task.destroy({ where: own(req) });
  if (!deleted) return res.status(404).json({ message: 'Task not found' });
  res.status(204).end();
};
