const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    status: {
      type: String,
      enum: ['todo', 'in_progress', 'review', 'done', 'blocked'],
      default: 'todo',
      index: true,
    },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium', index: true },
    dueDate: { type: Date, default: null, index: true },
    blockedReason: { type: String, trim: true, maxlength: 500, default: '' },
    tags: [{ type: String, trim: true, maxlength: 24 }],
    github: {
      repositoryFullName: { type: String, default: null },
      pullRequestNumber: { type: Number, default: null },
      pullRequestTitle: { type: String, default: null },
      pullRequestUrl: { type: String, default: null },
      pullRequestState: { type: String, enum: ['open', 'closed', 'merged'], default: null },
      headBranch: { type: String, default: null },
      baseBranch: { type: String, default: null },
      lastSyncedAt: { type: Date, default: null },
    },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true }
);

taskSchema.index({ owner: 1, project: 1, status: 1, dueDate: 1 });
module.exports = mongoose.model('Task', taskSchema);
