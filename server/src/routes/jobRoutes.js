import { Router } from 'express';
import { AppError, findOrFail } from '../errors.js';
import { requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { Job } from '../models/Job.js';
import { ROLES } from '../models/User.js';
import { viewMyWork } from '../scheduler/garageView.js';
import { resumeJob } from '../scheduler/pauseAndResume.js';
import { diagnosisSchema, doneSchema, jobSchema } from '../schemas/jobs.js';
import { previewJob } from '../services/jobQuote.js';
import { approveJob, cancelJob, createJob, declineJob } from '../services/jobs.js';
import { jobDetails, listJobs } from '../services/jobView.js';
import { completeJob, startJob, submitDiagnosis } from '../services/jobWork.js';

export const jobRoutes = Router();
const managerOnly = requireRole(ROLES.MANAGER);
const mechanicOnly = requireRole(ROLES.MECHANIC);

jobRoutes.post('/preview', managerOnly, validate(jobSchema), async (req, res) => {
  res.json(await previewJob(req.body, new Date()));
});

jobRoutes.post('/', managerOnly, validate(jobSchema), async (req, res) => {
  const job = await createJob(req.body, req.user._id, new Date());
  res.status(201).json(await jobDetails(job._id, req.user));
});

jobRoutes.get('/', managerOnly, async (req, res) => {
  res.json(await listJobs(req.query));
});

jobRoutes.get('/:id', async (req, res) => {
  const job = await findOrFail(Job, req.params.id, 'Job');
  if (req.user.role === ROLES.MECHANIC && !job.mechanic?.equals(req.user._id)) {
    throw new AppError(403, 'NOT_YOUR_JOB', 'This job is not given to you.');
  }
  res.json(await jobDetails(job._id, req.user));
});

const managerActions = { approve: approveJob, decline: declineJob, cancel: cancelJob };

for (const [name, action] of Object.entries(managerActions)) {
  jobRoutes.post(`/:id/${name}`, managerOnly, async (req, res) => {
    const job = await action(req.params.id, req.user._id, new Date());
    res.json(await jobDetails(job._id, req.user));
  });
}

jobRoutes.post('/:id/start', mechanicOnly, async (req, res) => {
  const job = await startJob(req.params.id, req.user._id, new Date());
  res.json(await jobDetails(job._id, req.user));
});

jobRoutes.post('/:id/done', mechanicOnly, validate(doneSchema), async (req, res) => {
  const job = await completeJob(req.params.id, req.user._id, req.body.parts, new Date());
  res.json(await jobDetails(job._id, req.user));
});

jobRoutes.post('/:id/resume', mechanicOnly, async (req, res) => {
  const now = new Date();
  await resumeJob(req.params.id, req.user._id, now);
  res.json(await viewMyWork(req.user._id, now));
});

jobRoutes.post('/:id/diagnosis', mechanicOnly, validate(diagnosisSchema), async (req, res) => {
  const { job } = await submitDiagnosis(req.params.id, req.user._id, req.body, new Date());
  res.json(await jobDetails(job._id, req.user));
});
