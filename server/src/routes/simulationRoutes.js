import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { simulationSchema } from '../schemas/scheduling.js';
import { getSettings } from '../services/settings.js';
import { compareAlgorithms } from '../simulator/compareAlgorithms.js';

export const simulationRoutes = Router();

// Uses the rules of the garage, so a change on the Settings page can be tried out here.
simulationRoutes.post('/', validate(simulationSchema), async (req, res) => {
  const { load, runs } = req.body;
  const settings = (await getSettings()).toObject();
  res.json({ load, runs, results: compareAlgorithms({ load, runs, settings }) });
});
