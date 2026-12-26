import { Router } from 'express';
import { viewQueue } from '../scheduler/queueView.js';

export const queueRoutes = Router();

queueRoutes.get('/', async (req, res) => {
  res.json(await viewQueue(new Date()));
});
