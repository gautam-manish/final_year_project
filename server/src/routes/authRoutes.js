import bcrypt from 'bcryptjs';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { AppError } from '../errors.js';
import { requireLogin, SESSION_COOKIE } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { User } from '../models/User.js';
import { loginSchema } from '../schemas/auth.js';

const SESSION_HOURS = 12;
// httpOnly: page scripts cannot read the token. sameSite: other sites cannot send it.
const cookieOptions = { httpOnly: true, sameSite: 'strict' };

export const authRoutes = Router();

const publicUser = ({ _id, name, email, role }) => ({ _id, name, email, role });

authRoutes.post('/login', validate(loginSchema), async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+passwordHash');
  const correct = user && (await bcrypt.compare(req.body.password, user.passwordHash));
  // One message for every case, so it does not reveal which emails have accounts.
  if (!correct || !user.active) {
    throw new AppError(401, 'WRONG_LOGIN', 'The email or password is not correct.');
  }
  const token = jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: `${SESSION_HOURS}h` });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_HOURS * 3600 * 1000 });
  res.json(publicUser(user));
});

authRoutes.post('/logout', (req, res) => {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
  res.status(204).end();
});

authRoutes.get('/me', requireLogin, (req, res) => {
  res.json(publicUser(req.user));
});
