const Task = require('../models/Task');
const Project = require('../models/Project');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const listTasks = asyncHandler(async (req, res) => {
  const filter = { owner: req.user._id };
  const { project, status, priority, search } = req.query;
  if ([project, status, priority, search].some((value) => value !== undefined && typeof value !== 'string')) {
    throw new ApiError(400, 'Query parameters must be single string values');
  }
  if (project) {
    if (!/^[a-f\d]{24}$/i.test(project)) throw new ApiError(400, 'Invalid project id');
    filter.project = project;
  }
  if (status && status !== 'all') {
    if (!['todo', 'in_progress', 'review', 'done', 'blocked'].includes(status)) throw new ApiError(400, 'Invalid task status');
    filter.status = status;
  }
  if (priority && priority !== 'all') {
    if (!['low', 'medium', 'high'].includes(priority)) throw new ApiError(400, 'Invalid task priority');
    filter.priority = priority;
  }
  if (search) {
    if (search.length > 120) throw new ApiError(400, 'Search query is too long');
    filter.title = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  }
  const tasks = await Task.find(filter).populate('project', 'name color').sort({ dueDate: 1, createdAt: -1 }).lean();
  res.json({ success: true, data: tasks });
});

const createTask = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.body.project, owner: req.user._id }).select('_id');
  if (!project) throw new ApiError(404, 'Project not found');
  const task = await Task.create({ ...req.body, owner: req.user._id });
  res.status(201).json({ success: true, data: await task.populate('project', 'name color') });
});

const updateTask = asyncHandler(async (req, res) => {
  const update = { ...req.body };
  if (update.status === 'blocked' && !update.blockedReason?.trim()) {
    const existing = await Task.findOne({ _id: req.params.id, owner: req.user._id }).select('blockedReason');
    if (!existing?.blockedReason) throw new ApiError(400, 'Add a reason when blocking a task');
  }
  if (update.status && update.status !== 'blocked' && update.blockedReason === undefined) update.blockedReason = '';
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { $set: update },
    { new: true, runValidators: true }
  ).populate('project', 'name color');
  if (!task) throw new ApiError(404, 'Task not found');
  res.json({ success: true, data: task });
});

const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!task) throw new ApiError(404, 'Task not found');
  res.json({ success: true, message: 'Task deleted' });
});

module.exports = { listTasks, createTask, updateTask, deleteTask };
