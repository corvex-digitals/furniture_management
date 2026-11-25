const jwt = require('jsonwebtoken');
const prisma = require('../config/db');
const { JWT_SECRET } = require('../config/jwt');

/** Attach req.user when a valid Bearer token is present; never rejects the request. */
module.exports = async function optionalAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return next();
  try {
    const payload = jwt.verify(header.split(' ')[1], JWT_SECRET);
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, fullName: true, email: true, phone: true, role: true },
    });
    if (user) req.user = user;
  } catch (err) {
    // Invalid or expired token: continue as a guest.
  }
  return next();
};
