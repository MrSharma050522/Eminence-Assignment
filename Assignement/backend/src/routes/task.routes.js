const express = require('express');
const { body, query } = require('express-validator');
const Task = require('../models/Task');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const {
  canAccessTask,
  canAssignTo,
  buildTaskFilter,
} = require('../services/taskAccess');

const router = express.Router();

const populateTask = (query) =>
  query
    .populate('createdBy', 'username email role')
    .populate('assignedTo', 'username email role');

const emitTaskEvent = (req, event, task) => {
  const io = req.app.get('io');
  if (io) {
    io.emit('task:update', { event, task });
  }
};

router.use(authenticate);

router.get(
  '/',
  [
    query('status')
      .optional()
      .isIn(['pending', 'completed', 'all'])
      .withMessage('Invalid status filter'),
  ],
  validate,
  async (req, res) => {
    try {
      const filter = await buildTaskFilter(req.user);
      const { status } = req.query;

      if (status && status !== 'all') {
        filter.status = status;
      }

      const tasks = await populateTask(Task.find(filter).sort({ updatedAt: -1 }));
      res.json({ tasks });
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch tasks', error: error.message });
    }
  }
);

router.get('/:id', async (req, res) => {
  try {
    const task = await populateTask(Task.findById(req.params.id));
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const allowed = await canAccessTask(req.user, task);
    if (!allowed) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ task });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch task', error: error.message });
  }
});

router.post(
  '/',
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('description').optional().trim(),
    body('status')
      .optional()
      .isIn(['pending', 'completed'])
      .withMessage('Invalid status'),
    body('assignedTo').optional().isMongoId().withMessage('Invalid assignee'),
  ],
  validate,
  async (req, res) => {
    try {
      const { title, description = '', status = 'pending' } = req.body;
      let assignedTo = req.body.assignedTo || req.user._id.toString();

      if (req.user.role === 'employee') {
        assignedTo = req.user._id.toString();
      } else {
        const canAssign = await canAssignTo(req.user, assignedTo);
        if (!canAssign) {
          return res.status(403).json({ message: 'Cannot assign task to this user' });
        }
      }

      const task = await Task.create({
        title,
        description,
        status,
        createdBy: req.user._id,
        assignedTo,
      });

      const populated = await populateTask(Task.findById(task._id));
      emitTaskEvent(req, 'created', populated);
      res.status(201).json({ message: 'Task created', task: populated });
    } catch (error) {
      res.status(500).json({ message: 'Failed to create task', error: error.message });
    }
  }
);

router.put(
  '/:id',
  [
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
    body('description').optional().trim(),
    body('status')
      .optional()
      .isIn(['pending', 'completed'])
      .withMessage('Invalid status'),
    body('assignedTo').optional().isMongoId().withMessage('Invalid assignee'),
  ],
  validate,
  async (req, res) => {
    try {
      const task = await Task.findById(req.params.id);
      if (!task) {
        return res.status(404).json({ message: 'Task not found' });
      }

      const allowed = await canAccessTask(req.user, task);
      if (!allowed) {
        return res.status(403).json({ message: 'Access denied' });
      }

      const { title, description, status, assignedTo } = req.body;

      if (title !== undefined) task.title = title;
      if (description !== undefined) task.description = description;
      if (status !== undefined) task.status = status;

      if (assignedTo !== undefined) {
        if (req.user.role === 'employee') {
          return res.status(403).json({ message: 'Employees cannot reassign tasks' });
        }
        const canAssign = await canAssignTo(req.user, assignedTo);
        if (!canAssign) {
          return res.status(403).json({ message: 'Cannot assign task to this user' });
        }
        task.assignedTo = assignedTo;
      }

      await task.save();
      const populated = await populateTask(Task.findById(task._id));
      emitTaskEvent(req, 'updated', populated);
      res.json({ message: 'Task updated', task: populated });
    } catch (error) {
      res.status(500).json({ message: 'Failed to update task', error: error.message });
    }
  }
);

router.delete('/:id', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const allowed = await canAccessTask(req.user, task);
    if (!allowed) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await task.deleteOne();
    emitTaskEvent(req, 'deleted', { _id: req.params.id });
    res.json({ message: 'Task deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete task', error: error.message });
  }
});

module.exports = router;
