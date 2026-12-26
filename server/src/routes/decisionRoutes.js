import { Router } from 'express';
import { Decision } from '../models/Decision.js';

const LIST_SIZE = 50;
const JOB_NAMES = {
  select: 'jobNumber type vehicle services',
  populate: [
    { path: 'vehicle', select: 'registrationNo' },
    { path: 'services', select: 'name' },
  ],
};

export const decisionRoutes = Router();

// The newest decisions. With ?job= only those where this job was chosen or was a candidate.
decisionRoutes.get('/', async (req, res) => {
  const job = req.query.job && String(req.query.job);
  const filter = job ? { $or: [{ chosenJob: job }, { 'candidates.job': job }] } : {};
  const items = await Decision.find(filter)
    .sort({ at: -1, _id: -1 })
    .limit(LIST_SIZE)
    .populate('mechanic', 'name')
    .populate({ path: 'chosenJob', ...JOB_NAMES })
    .populate({ path: 'candidates.job', ...JOB_NAMES });
  res.json({ items });
});
