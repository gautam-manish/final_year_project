// The mechanic's side of a job: start, done and the diagnosis result.
import { inTransaction } from '../db.js';
import { AppError, conflict, invalidField } from '../errors.js';
import { Job } from '../models/Job.js';
import { Part } from '../models/Part.js';
import { toWorkingMinutes } from '../scheduler/clock.js';
import { announceChange } from './changes.js';
import { requireSkilledMechanic } from './jobQuote.js';
import { loadJob } from './jobs.js';
import { moveJob, requireStatus } from './jobStatus.js';
import { learnFromJob } from './learning.js';
import { consumeParts } from './reservation.js';
import { getSettings } from './settings.js';
import { retryWaitingJobs } from './waitingJobs.js';

// A job can only be acted on by the mechanic it is given to.
export async function loadOwnJob(jobId, mechanicId, session) {
  const job = await loadJob(jobId, session);
  if (!job.mechanic?.equals(mechanicId)) {
    throw new AppError(403, 'NOT_YOUR_JOB', 'This job is not given to you.');
  }
  return job;
}

export async function startJob(jobId, mechanicId, now) {
  const job = await inTransaction(async (session) => {
    const found = await loadOwnJob(jobId, mechanicId, session);
    requireStatus(found, 'ASSIGNED');
    moveJob(found, 'IN_PROGRESS', { at: now, by: mechanicId });
    found.startedAt = now;
    found.lastResumedAt = now;
    return found.save({ session });
  });
  await announceChange('job started');
  return job;
}

// Marks the job DONE. Worked time counts only the minutes the garage was open.
function finishWork(job, { mechanicId, now, settings }) {
  moveJob(job, 'DONE', { at: now, by: mechanicId });
  job.finishedAt = now;
  job.workedMinutes +=
    toWorkingMinutes(now, settings) - toWorkingMinutes(job.lastResumedAt, settings);
}

// A planned part the mechanic does not mention counts as used as planned.
async function recordUsedParts(job, usedParts, session) {
  for (const line of job.parts) line.usedQty = line.reservedQty;
  for (const { part, usedQty } of usedParts) {
    const planned = job.parts.find((line) => line.part.equals(part));
    if (planned) {
      planned.usedQty = usedQty;
      continue;
    }
    const extra = await Part.findById(part).session(session);
    if (!extra) throw invalidField('parts', 'Choose parts from the list.');
    job.parts.push({ part, quantity: 0, usedQty, unitPrice: extra.price });
  }
}

export async function completeJob(jobId, mechanicId, usedParts, now) {
  const settings = await getSettings();
  const job = await inTransaction(async (session) => {
    const found = await loadOwnJob(jobId, mechanicId, session);
    requireStatus(found, 'IN_PROGRESS');
    if (found.type === 'DIAGNOSIS') {
      throw conflict('NEEDS_DIAGNOSIS', 'Send the diagnosis form to finish this job.');
    }
    await recordUsedParts(found, usedParts, session);
    await consumeParts(found, { userId: mechanicId, session });
    finishWork(found, { mechanicId, now, settings });
    return found.save({ session });
  });
  await learnFromJob(job, settings);
  // Parts that were reserved but not used are free again.
  await retryWaitingJobs(mechanicId, now);
  await announceChange('job done');
  return job;
}

// The repair found by a diagnosis. It keeps arrivedAt, so the customer keeps their place.
async function createRepair(diagnosis, result, { mechanicId, now, session }) {
  const lines = [];
  for (const { part, quantity } of result.parts) {
    const found = await Part.findById(part).session(session);
    if (!found?.active) throw invalidField('parts', 'Choose parts from the list.');
    lines.push({ part, quantity, unitPrice: found.price });
  }
  const repair = new Job({
    jobNumber: `${diagnosis.jobNumber}-R`,
    type: 'REPAIR',
    parentJob: diagnosis._id,
    customer: diagnosis.customer,
    vehicle: diagnosis.vehicle,
    reportedProblem: diagnosis.reportedProblem,
    diagnosisNotes: result.diagnosisNotes,
    estimateMinutes: result.estimateMinutes,
    requiredSkills: result.requiredSkills,
    parts: lines,
    labourPrice: result.labourPrice,
    arrivedAt: diagnosis.arrivedAt,
    deadline: diagnosis.deadline,
  });
  moveJob(repair, 'WAITING_APPROVAL', { at: now, by: mechanicId });
  return repair.save({ session });
}

// Finishes a diagnosis and, unless none is needed, creates the repair job.
export async function submitDiagnosis(jobId, mechanicId, result, now) {
  if (result.repairNeeded) await requireSkilledMechanic(result.requiredSkills);
  const settings = await getSettings();

  const outcome = await inTransaction(async (session) => {
    const job = await loadOwnJob(jobId, mechanicId, session);
    requireStatus(job, 'IN_PROGRESS');
    if (job.type !== 'DIAGNOSIS') throw conflict('NOT_A_DIAGNOSIS', 'This job is not a diagnosis.');
    job.diagnosisNotes = result.diagnosisNotes;
    finishWork(job, { mechanicId, now, settings });
    await job.save({ session });
    const context = { mechanicId, now, session };
    const repair = result.repairNeeded ? await createRepair(job, result, context) : null;
    return { job, repair };
  });
  await announceChange('diagnosis done');
  return outcome;
}
