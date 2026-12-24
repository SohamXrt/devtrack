const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 160,
    },
    password: { type: String, required: true, select: false },
    github: {
      id: { type: String, default: null },
      login: { type: String, default: null },
      avatarUrl: { type: String, default: null },
      accessTokenEncrypted: { type: String, default: null, select: false },
      accessTokenIv: { type: String, default: null, select: false },
      accessTokenTag: { type: String, default: null, select: false },
      connectedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
