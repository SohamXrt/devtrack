const Task = require('../models/Task');
const Project = require('../models/Project');
const asyncHandler = require('../utils/asyncHandler');

const getDashboard = asyncHandler(async (req, res) => {
  const owner = req.user._id;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [projectCount, activeProjectCount, taskStats, dueSoon, recentTasks, recentProjects] = await Promise.all([
    Project.countDocuments({ owner }),
    Project.countDocuments({ owner, status: 'active' }),
    Task.aggregate([
      { $match: { owner } },
      { $group: {
        _id: null,
        total: { $sum: 1 },
        completed: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
        blocked: { $sum: { $cond: [{ $eq: ['$status', 'blocked'] }, 1, 0] } },
        inProgress: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
        overdue: { $sum: { $cond: [{ $and: [{ $lt: ['$dueDate', today] }, { $ne: ['$status', 'done'] }, { $ne: ['$dueDate', null] }] }, 1, 0] } },
      } },
    ]),
    Task.find({ owner, dueDate: { $gte: today, $lt: new Date(today.getTime() + 7 * 86400000) }, status: { $ne: 'done' } })
      .populate('project', 'name color').sort({ dueDate: 1 }).limit(5).lean(),
    Task.find({ owner }).populate('project', 'name color').sort({ updatedAt: -1 }).limit(6).lean(),
    Project.find({ owner, status: 'active' }).sort({ updatedAt: -1 }).limit(4).lean(),
  ]);

  const stats = taskStats[0] || { total: 0, completed: 0, blocked: 0, inProgress: 0, overdue: 0 };
  res.json({ success: true, data: {
    stats: { projectCount, activeProjectCount, ...stats, completionRate: stats.total ? Math.round((stats.completed / stats.total) * 100) : 0 },
    dueSoon,
    recentTasks,
    recentProjects,
    today: tomorrow.toISOString().slice(0, 10),
  } });
});

module.exports = { getDashboard };
