// A job as the pages show it: names filled in where only ids are stored.
import { Job } from '../models/Job.js';

export const JOB_LIST_NAMES = [
  { path: 'customer', select: 'name phone' },
  { path: 'vehicle', select: 'registrationNo type make model' },
  { path: 'mechanic', select: 'name' },
  { path: 'services', select: 'name' },
];

const JOB_DETAIL_NAMES = [
  ...JOB_LIST_NAMES,
  { path: 'parts.part', select: 'name unit' },
  { path: 'history.by', select: 'name' },
];

export async function jobDetails(job) {
  await job.populate(JOB_DETAIL_NAMES);
  // The diagnosis of a repair, or the repair of a diagnosis.
  const linked = await Job.find({ $or: [{ parentJob: job._id }, { _id: job.parentJob }] })
    .select('jobNumber type status')
    .sort({ jobNumber: 1 });
  return { ...job.toJSON(), linkedJobs: linked };
}
