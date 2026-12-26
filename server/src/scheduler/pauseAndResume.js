// What a mechanic does with a question: pause, ask me later, or no. And the way back.
import { inTransaction } from '../db.js';
import { AppError, conflict, findOrFail } from '../errors.js';
import { Job } from '../models/Job.js';
import { Prompt } from '../models/Prompt.js';
import { moveJob, requireStatus } from '../services/jobStatus.js';
import { loadOwnJob } from '../services/jobWork.js';
import { getSettings } from '../services/settings.js';
import { minutesBetween } from './clock.js';
import { loadGarage } from './garage.js';
import { minutesAfter } from './prompts.js';
import { canPauseFor, isSomeoneFreeSoon } from './scheduler.js';
import { inTurn, schedule } from './schedulerService.js';

const LATER_MINUTES = 5;

export function answerPrompt(promptId, mechanicId, answer, date) {
  return inTurn(async () => {
    const prompt = await loadOpenPrompt(promptId, mechanicId, date);

    if (answer === 'DECLINE') {
      await prompt.set({ status: 'DECLINED', answeredAt: date }).save();
    } else if (answer === 'LATER') {
      await askLater(prompt, date);
    } else if (await isPauseStillRight(prompt, date)) {
      await pauseForQuickJob(prompt, date);
    } else {
      await prompt.set({ status: 'CANCELLED', answeredAt: date }).save();
      await schedule(date);
      throw conflict('NO_PAUSE_NEEDED', 'No need to pause any more. Carry on with your job.');
    }
    await schedule(date);
  });
}

async function loadOpenPrompt(promptId, mechanicId, date) {
  const prompt = await findOrFail(Prompt, promptId, 'Question');
  if (!prompt.mechanic.equals(mechanicId)) {
    throw new AppError(403, 'NOT_YOUR_PROMPT', 'This question is for another mechanic.');
  }
  if (prompt.status !== 'PENDING' || prompt.expiresAt <= date) {
    throw conflict('PROMPT_CLOSED', 'This question is closed. Carry on with your job.');
  }
  return prompt;
}

// A question can be put off once. The second time it needs a yes or a no.
async function askLater(prompt, date) {
  if (prompt.askAgainAt) {
    throw conflict('ALREADY_LATER', 'You were asked a second time. Please choose yes or no.');
  }
  const askAgainAt = minutesAfter(date, LATER_MINUTES);
  await prompt.set({ status: 'DEFERRED', askAgainAt }).save();
}

// Minutes may have passed since the question, so the rules are checked again.
async function isPauseStillRight(prompt, date) {
  const { now, settings, mechanics, queue } = await loadGarage(date);
  const quickJob = queue.find((job) => job.id === String(prompt.quickJob));
  const mechanic = mechanics.find((each) => each.id === String(prompt.mechanic));
  return (
    quickJob !== undefined &&
    mechanic?.currentJob?.id === String(prompt.longJob) &&
    !isSomeoneFreeSoon(quickJob, mechanics, now, settings) &&
    canPauseFor(quickJob, mechanic, now, settings)
  );
}

async function pauseForQuickJob(prompt, date) {
  const settings = await getSettings();
  const change = { at: date, by: prompt.mechanic };
  await inTransaction(async (session) => {
    const longJob = await Job.findById(prompt.longJob).session(session);
    requireStatus(longJob, 'IN_PROGRESS');
    moveJob(longJob, 'PAUSED', change);
    longJob.workedMinutes += minutesBetween(longJob.lastResumedAt, date, settings);
    longJob.pausedAt = date;
    await longJob.save({ session });

    const quickJob = await Job.findById(prompt.quickJob).session(session);
    requireStatus(quickJob, 'READY');
    moveJob(quickJob, 'IN_PROGRESS', change);
    quickJob.set({ mechanic: prompt.mechanic, startedAt: date, lastResumedAt: date });
    await quickJob.save({ session });

    const accepted = { status: 'ACCEPTED', answeredAt: date };
    await Prompt.updateOne({ _id: prompt._id }, accepted, { session });
  });
}

// The return rule: after the quick job, the mechanic goes back to the paused one.
export function resumeJob(jobId, mechanicId, date) {
  return inTurn(async () => {
    const settings = await getSettings();
    await inTransaction(async (session) => {
      const job = await loadOwnJob(jobId, mechanicId, session);
      requireStatus(job, 'PAUSED');
      const inHand = { mechanic: mechanicId, status: 'IN_PROGRESS' };
      const quickJob = await Job.findOne(inHand).session(session);
      if (quickJob) throw conflict('FINISH_FIRST', `Finish job ${quickJob.jobNumber} first.`);

      moveJob(job, 'IN_PROGRESS', { at: date, by: mechanicId });
      job.pausedMinutes += minutesBetween(job.pausedAt, date, settings);
      job.lastResumedAt = date;
      await job.save({ session });
    });
    await schedule(date);
  });
}
