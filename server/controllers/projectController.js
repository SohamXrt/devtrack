const Project = require('../models/Project');
const Task = require('../models/Task');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const listProjects = asyncHandler(async (req, res) => {
  const projects = await Project.find({ owner: req.user._id }).sort({ updatedAt: -1 }).lean();
  const counts = await Task.aggregate([
    { $match: { owner: req.user._id } },
    { $group: { _id: '$project', total: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } } } },
  ]);
  const countMap = new Map(counts.map((item) => [item._id.toString(), item]));
  const data = projects.map((project) => {
    const count = countMap.get(project._id.toString()) || { total: 0, completed: 0 };
    return { ...project, taskCount: count.total, completedTaskCount: count.completed };
  });
  res.json({ success: true, data });
});

const createProject = asyncHandler(async (req, res) => {
  const project = await Project.create({ ...req.body, owner: req.user._id });
  res.status(201).json({ success: true, data: project });
});

const getProject = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, owner: req.user._id }).lean();
  if (!project) throw new ApiError(404, 'Project not found');
  const tasks = await Task.find({ project: project._id, owner: req.user._id }).sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: { ...project, tasks } });
});

const updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!project) throw new ApiError(404, 'Project not found');
  res.json({ success: true, data: project });
});

const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!project) throw new ApiError(404, 'Project not found');
  await Task.deleteMany({ project: project._id, owner: req.user._id });
  res.json({ success: true, message: 'Project and its tasks deleted' });
});

module.exports = { listProjects, createProject, getProject, updateProject, deleteProject };
