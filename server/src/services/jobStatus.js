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

// How a status reads in the sentence "Job GF-0012 is ...".
const STATUS_WORDS = {
  WAITING_APPROVAL: 'waiting for approval',
  WAITING_PARTS: 'waiting for parts',
  READY: 'ready to start',
  ASSIGNED: 'given to a mechanic',
  IN_PROGRESS: 'in progress',
  PAUSED: 'paused',
  DONE: 'done',
  CANCELLED: 'cancelled',
};

function wrongStatus({ jobNumber, status }) {
  const message = `Job ${jobNumber} is ${STATUS_WORDS[status]}, so this cannot be done now.`;
  return conflict('WRONG_STATUS', message);
}

// Changes the status and notes it in the job's history. The caller saves the job.
export function moveJob(job, status, { at, by, note }) {
  const from = job.status ?? 'NEW';
  if (!NEXT_STATUSES[from].includes(status)) throw wrongStatus(job);
  job.status = status;
  job.history.push({ status, at, by, note });
}

// For an action that only makes sense in one status, such as Start on an assigned job.
export function requireStatus(job, status) {
  if (job.status !== status) throw wrongStatus(job);
}
