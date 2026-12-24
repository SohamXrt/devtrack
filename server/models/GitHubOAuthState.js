const mongoose = require('mongoose');

const githubOAuthStateSchema = new mongoose.Schema({
  stateHash: { type: String, required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
}, { timestamps: true });

module.exports = mongoose.model('GitHubOAuthState', githubOAuthStateSchema);
