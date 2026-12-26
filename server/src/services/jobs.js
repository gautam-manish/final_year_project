// The manager's side of a job: register, approve, decline, cancel.
import { inTransaction } from '../db.js';
import { notFound } from '../errors.js';
import { nextNumber } from '../models/Counter.js';
import { Job } from '../models/Job.js';
import { announceChange } from './changes.js';
import { quoteJob } from './jobQuote.js';
import { moveJob, requireStatus } from './jobStatus.js';
import { releaseParts } from './reservation.js';
import { reserveOrWait, retryWaitingJobs } from './waitingJobs.js';

export async function loadJob(jobId, session) {
  const job = await Job.findById(jobId).session(session);
  if (!job) throw notFound('Job');
  return job;
}

export async function createJob(input, userId, now) {
  const { vehicle, work } = await quoteJob(input);
  const newJob = async (session) =>
    new Job({
      ...work,
      jobNumber: `GF-${await nextNumber('job', session)}`,
      vehicle: vehicle._id,
      customer: vehicle.customer._id,
      reportedProblem: input.reportedProblem,
      deadline: input.deadline,
      arrivedAt: now,
    });
  const job = await reserveOrWait(newJob, { userId, now });
  await announceChange('job registered');
  return job;
}

// The customer agreed to the repair found by a diagnosis.
export async function approveJob(jobId, userId, now) {
  const waitingJob = async (session) => {
    const job = await loadJob(jobId, session);
    requireStatus(job, 'WAITING_APPROVAL');
    return job;
  };
  const job = await reserveOrWait(waitingJob, { userId, now });
  await announceChange('job approved');
  return job;
}

export async function declineJob(jobId, userId, now) {
  const job = await inTransaction(async (session) => {
    const found = await loadJob(jobId, session);
    requireStatus(found, 'WAITING_APPROVAL');
    moveJob(found, 'CANCELLED', { at: now, by: userId, note: 'Customer declined' });
    return found.save({ session });
  });
  await announceChange('job declined');
  return job;
}

export async function cancelJob(jobId, userId, now) {
  const job = await inTransaction(async (session) => {
    const found = await loadJob(jobId, session);
    moveJob(found, 'CANCELLED', { at: now, by: userId });
    await releaseParts(found, { userId, session });
    return found.save({ session });
  });
  await retryWaitingJobs(userId, now);
  await announceChange('job cancelled');
  return job;
}
