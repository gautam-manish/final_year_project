import { Router } from 'express';
import { viewMyWork } from '../scheduler/garageView.js';

export const myWorkRoutes = Router();

// The mechanic comes from the login, so nobody can ask for the work of someone else.
myWorkRoutes.get('/work', async (req, res) => {
  res.json(await viewMyWork(req.user._id, new Date()));
});
