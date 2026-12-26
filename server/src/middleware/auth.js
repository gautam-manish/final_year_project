import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { AppError } from '../errors.js';
import { User } from '../models/User.js';

export const SESSION_COOKIE = 'garageflow_token';

function notSignedIn() {
  return new AppError(401, 'NOT_SIGNED_IN', 'Please sign in.');
}

// Reads the login cookie and puts the user on req.user.
export async function requireLogin(req, res, next) {
  const token = req.cookies[SESSION_COOKIE];
  if (!token) throw notSignedIn();

  let userId;
  try {
    userId = jwt.verify(token, config.jwtSecret).sub;
  } catch {
    throw notSignedIn();
  }

  // Looked up on every request, so a deactivated user is locked out at once.
  const user = await User.findById(userId);
  if (!user || !user.active) throw notSignedIn();

  req.user = user;
  next();
}

export function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) {
      throw new AppError(403, 'NOT_ALLOWED', 'Your account is not allowed to do this.');
    }
    next();
  };
}
