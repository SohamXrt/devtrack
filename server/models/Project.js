const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    color: { type: String, enum: ['violet', 'blue', 'emerald', 'amber', 'rose'], default: 'violet' },
    status: { type: String, enum: ['active', 'completed', 'archived'], default: 'active' },
    dueDate: { type: Date, default: null },
    githubRepository: {
      id: { type: Number, default: null },
      fullName: { type: String, default: null, trim: true },
      owner: { type: String, default: null, trim: true },
      name: { type: String, default: null, trim: true },
      htmlUrl: { type: String, default: null },
      defaultBranch: { type: String, default: null },
      connectedAt: { type: Date, default: null },
    },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true }
);

projectSchema.index({ owner: 1, updatedAt: -1 });
module.exports = mongoose.model('Project', projectSchema);
