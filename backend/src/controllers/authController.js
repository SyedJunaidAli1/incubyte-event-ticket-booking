const User = require('../models/User');
const AppError = require('../utils/AppError');
const { signToken } = require('../utils/jwt');

async function register(req, res) {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  const user = await User.create({ name, email, password });
  res.status(201).json({ token: signToken(user), user });
}

async function login(req, res) {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  const isValid = user && (await user.comparePassword(password));
  if (!isValid) {
    throw new AppError('Invalid email or password', 401);
  }

  res.json({ token: signToken(user), user });
}

async function me(req, res) {
  res.json({ user: req.user });
}

module.exports = { register, login, me };
