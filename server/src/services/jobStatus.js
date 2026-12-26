// The one table of job status changes (spec section 6). Anything not listed is refused.
import { conflict } from '../errors.js';

const NEXT_STATUSES = {
  NEW: ['READY', 'WAITING_PARTS', 'WAITING_APPROVAL'],
  WAITING_APPROVAL: ['READY', 'WAITING_PARTS', 'CANCELLED'],
  WAITING_PARTS: ['READY', 'CANCELLED'],
  READY: ['ASSIGNED', 'IN_PROGRESS', 'CANCELLED'],
  ASSIGNED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['PAUSED', 'DONE'],
  PAUSED: ['IN_PROGRESS'],
  DONE: [],
  CANCELLED: [],
};

const inWords = (status) => status.toLowerCase().replaceAll('_', ' ');

// Changes the status and notes it in the job's history. The caller saves the job.
export function moveJob(job, status, { at, by, note }) {
  const from = job.status ?? 'NEW';
  if (!NEXT_STATUSES[from].includes(status)) {
    const message = `A job that is ${inWords(from)} cannot become ${inWords(status)}.`;
    throw conflict('WRONG_STATUS', message);
  }
  job.status = status;
  job.history.push({ status, at, by, note });
}

// For an action that only makes sense in one status, such as Start on an assigned job.
export function requireStatus(job, status) {
  if (job.status === status) return;
  const message = `Job ${job.jobNumber} is ${inWords(job.status)}, so this cannot be done now.`;
  throw conflict('WRONG_STATUS', message);
}
