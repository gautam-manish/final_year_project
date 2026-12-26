import { Router } from 'express';
import { AppError, findOrFail } from '../errors.js';
import { requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { Job } from '../models/Job.js';
import { ROLES } from '../models/User.js';
import { diagnosisSchema, doneSchema, jobSchema } from '../schemas/jobs.js';
import { previewJob } from '../services/jobQuote.js';
import { approveJob, cancelJob, createJob, declineJob } from '../services/jobs.js';
import { jobDetails, JOB_LIST_NAMES } from '../services/jobView.js';
import { completeJob, startJob, submitDiagnosis } from '../services/jobWork.js';

export const jobRoutes = Router();
const managerOnly = requireRole(ROLES.MANAGER);
const mechanicOnly = requireRole(ROLES.MECHANIC);

jobRoutes.post('/preview', managerOnly, validate(jobSchema), async (req, res) => {
  res.json(await previewJob(req.body));
});

jobRoutes.post('/', managerOnly, validate(jobSchema), async (req, res) => {
  const job = await createJob(req.body, req.user._id, new Date());
  res.status(201).json(await jobDetails(job));
});

// ?status=READY,ASSIGNED, ?vehicle= and ?customer= narrow the list. Newest first.
jobRoutes.get('/', managerOnly, async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = { $in: String(req.query.status).split(',') };
  if (req.query.vehicle) filter.vehicle = String(req.query.vehicle);
  if (req.query.customer) filter.customer = String(req.query.customer);
  const items = await Job.find(filter).sort({ createdAt: -1 }).populate(JOB_LIST_NAMES);
  res.json({ items });
});

jobRoutes.get('/:id', async (req, res) => {
  const job = await findOrFail(Job, req.params.id, 'Job');
  if (req.user.role === ROLES.MECHANIC && !job.mechanic?.equals(req.user._id)) {
    throw new AppError(403, 'NOT_YOUR_JOB', 'This job is not given to you.');
  }
  res.json(await jobDetails(job));
});

const managerActions = { approve: approveJob, decline: declineJob, cancel: cancelJob };

for (const [name, action] of Object.entries(managerActions)) {
  jobRoutes.post(`/:id/${name}`, managerOnly, async (req, res) => {
    const job = await action(req.params.id, req.user._id, new Date());
    res.json(await jobDetails(job));
  });
}

jobRoutes.post('/:id/start', mechanicOnly, async (req, res) => {
  const job = await startJob(req.params.id, req.user._id, new Date());
  res.json(await jobDetails(job));
});

jobRoutes.post('/:id/done', mechanicOnly, validate(doneSchema), async (req, res) => {
  const job = await completeJob(req.params.id, req.user._id, req.body.parts, new Date());
  res.json(await jobDetails(job));
});

jobRoutes.post('/:id/diagnosis', mechanicOnly, validate(diagnosisSchema), async (req, res) => {
  const { job, repair } = await submitDiagnosis(
    req.params.id,
    req.user._id,
    req.body,
    new Date(),
  );
  res.json({ ...(await jobDetails(job)), repairNumber: repair?.jobNumber });
});
