const jwt = require('jsonwebtoken');

/** Issue a signed JWT for a user. */
function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

module.exports = { signToken };
