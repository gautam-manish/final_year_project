import { inTransaction } from '../db.js';
import { Job } from '../models/Job.js';
import { moveJob } from './jobStatus.js';
import { PartsShort, reserveAndMakeReady } from './reservation.js';

// Saves a job as READY with all its parts, or as WAITING_PARTS with none.
// loadJob(session) runs inside each transaction, so every attempt starts from fresh data.
export async function reserveOrWait(loadJob, { userId, now }) {
  try {
    return await inTransaction(async (session) => {
      const job = await loadJob(session);
      await reserveAndMakeReady(job, { userId, now, session });
      return job;
    });
  } catch (error) {
    if (!(error instanceof PartsShort)) throw error;
  }
  const waiting = await inTransaction(async (session) => {
    const job = await loadJob(session);
    moveJob(job, 'WAITING_PARTS', { at: now, by: userId });
    await job.save({ session });
    return job;
  });
  // Stock may have come in between the two transactions, before this job could be seen
  // as waiting. So the waiting jobs are tried once more, now that it is saved.
  await retryWaitingJobs(userId, now);
  return waiting;
}

// Called when stock becomes free: waiting jobs get it, the longest-waiting customer first.
export async function retryWaitingJobs(userId, now) {
  const waiting = await Job.find({ status: 'WAITING_PARTS' })
    .sort({ arrivedAt: 1, jobNumber: 1 })
    .select('_id');

  for (const { _id } of waiting) {
    try {
      await inTransaction(async (session) => {
        const job = await Job.findOne({ _id, status: 'WAITING_PARTS' }).session(session);
        if (job) await reserveAndMakeReady(job, { userId, now, session });
      });
    } catch (error) {
      // Still short: it keeps waiting, and a later job may need less.
      if (!(error instanceof PartsShort)) throw error;
    }
  }
}
