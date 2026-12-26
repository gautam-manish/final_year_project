import { inTransaction } from '../db.js';
import { Job } from '../models/Job.js';
import { PartsShort, reserveAndMakeReady } from './reservation.js';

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
