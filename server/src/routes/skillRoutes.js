import { Router } from 'express';
import { ROLES, User } from '../models/User.js';

export const skillRoutes = Router();

// The skills the working mechanics have, for the service and diagnosis forms.
skillRoutes.get('/', async (req, res) => {
  const skills = await User.distinct('skills', { role: ROLES.MECHANIC, active: true });
  res.json({ items: skills.sort() });
});
