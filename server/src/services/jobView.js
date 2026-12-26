// A job as the pages show it: names filled in where only ids are stored.
import { Bill } from '../models/Bill.js';
import { Job } from '../models/Job.js';
import { ROLES } from '../models/User.js';
import { Vehicle } from '../models/Vehicle.js';
import { escapeRegex, registrationPattern } from './records.js';

const PAGE_SIZE = 20;

const JOB_LIST_NAMES = [
  { path: 'customer', select: 'name phone' },
  { path: 'vehicle', select: 'registrationNo type make model' },
  { path: 'mechanic', select: 'name' },
  { path: 'services', select: 'name' },
];

const JOB_DETAIL_NAMES = [
  ...JOB_LIST_NAMES,
  { path: 'parts.part', select: 'name unit' },
  { path: 'history.by', select: 'name' },
  { path: 'parentJob', select: 'jobNumber' },
];

// ?status=READY,ASSIGNED, ?vehicle=, ?customer=, ?search= (job number or plate) and ?page=.
export async function listJobs(query) {
  const filter = {};
  if (query.status) filter.status = { $in: String(query.status).split(',') };
  if (query.vehicle) filter.vehicle = String(query.vehicle);
  if (query.customer) filter.customer = String(query.customer);
  if (query.search) {
    const text = String(query.search).trim();
    const vehicles = await Vehicle.find({ registrationNo: registrationPattern(text) });
    filter.$or = [
      { jobNumber: new RegExp(escapeRegex(text), 'i') },
      { vehicle: { $in: vehicles.map((vehicle) => vehicle._id) } },
    ];
  }

  const page = Math.max(Number.parseInt(query.page, 10) || 1, 1);
  const items = await Job.find(filter)
    .sort({ arrivedAt: -1, jobNumber: -1 })
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE)
    .populate(JOB_LIST_NAMES);
  return { items, total: await Job.countDocuments(filter) };
}

// Mechanics do not see the garage's money, so their view of a job has no prices.
function withoutPrices(job) {
  const parts = job.parts.map((line) => ({ ...line, unitPrice: undefined }));
  return { ...job, labourPrice: undefined, parts };
}

// Reads the job afresh: after a change the scheduler may already have moved it on.
export async function jobDetails(jobId, viewer) {
  const job = await Job.findById(jobId).populate(JOB_DETAIL_NAMES);
  // The repair that came out of a diagnosis, if any.
  const repair = await Job.findOne({ parentJob: jobId }).select('jobNumber status');
  const details = { ...job.toJSON(), parentJob: job.parentJob ?? null, repair };
  if (viewer.role === ROLES.MECHANIC) return withoutPrices(details);
  // A repair shares the bill of its diagnosis.
  const rootJob = job.parentJob?._id ?? job._id;
  const bill = await Bill.findOne({ rootJob }).select('billNumber status');
  return { ...details, bill };
}
