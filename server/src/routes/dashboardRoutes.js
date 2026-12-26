import { Router } from 'express';
import { dashboardFigures } from '../services/dashboard.js';

export const dashboardRoutes = Router();

dashboardRoutes.get('/', async (req, res) => {
  res.json(await dashboardFigures(new Date()));
});
