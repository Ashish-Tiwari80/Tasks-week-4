import asyncHandler from 'express-async-handler';
import { verifyAccessToken } from '../utils/tokens.js';
import User from '../models/User.js';

// Verifies the access token sent as "Authorization: Bearer <token>"
// and attaches the user (minus password) to req.user.
const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    res.status(401);
    throw new Error('Not authorized, no token provided');
  }

  const token = header.split(' ')[1];

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    res.status(401);
    throw new Error('Not authorized, token invalid or expired');
  }

  const user = await User.findById(decoded.userId);
  if (!user) {
    res.status(401);
    throw new Error('Not authorized, user no longer exists');
  }

  req.user = user;
  next();
});

export default authenticate;
