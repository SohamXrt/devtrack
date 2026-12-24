const bcrypt = require('bcryptjs');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const createToken = require('../utils/createToken');

function serializeUser(user) {
  return { id: user._id, name: user.name, email: user.email };
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const normalizedEmail = email.toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) throw new ApiError(409, 'An account with this email already exists');

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email: normalizedEmail, password: passwordHash });
  res.status(201).json({ success: true, data: { user: serializeUser(user), token: createToken(user._id.toString()) } });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  const matches = user ? await bcrypt.compare(password, user.password) : false;
  if (!matches) throw new ApiError(401, 'Email or password is incorrect');
  res.json({ success: true, data: { user: serializeUser(user), token: createToken(user._id.toString()) } });
});

const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: serializeUser(req.user) } });
});

module.exports = { register, login, me };
