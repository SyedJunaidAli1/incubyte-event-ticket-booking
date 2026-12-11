const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');

/** Require a valid `Authorization: Bearer <token>` header. */
async function authenticate(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new AppError('Authentication required', 401));
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user) return next(new AppError('User no longer exists', 401));
    req.user = user;
    return next();
  } catch (err) {
    return next(new AppError('Invalid or expired token', 401));
  }
}

/** Require the authenticated user to be an admin. */
function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return next(new AppError('Admin access required', 403));
  }
  return next();
}

module.exports = { authenticate, requireAdmin };
