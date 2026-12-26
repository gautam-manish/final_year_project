// The questions to mechanics: asking, asking again, expiring and withdrawing them.
import { inTransaction } from '../db.js';
import { logDecision } from '../models/Decision.js';
import { OPEN_PROMPTS, Prompt } from '../models/Prompt.js';
import { isOpenAt } from './clock.js';
import { loadGarage } from './garage.js';
import { budgetLeft, findInterruption, rankJobs } from './scheduler.js';

export const minutesAfter = (date, minutes) => new Date(date.getTime() + minutes * 60 * 1000);

// Closes the questions nobody answered and repeats those that were put off.
export async function updatePrompts(date, settings) {
  await Prompt.updateMany(
    { status: 'PENDING', expiresAt: { $lte: date } },
    { status: 'EXPIRED', answeredAt: date },
  );
  await Prompt.updateMany(
    { status: 'DEFERRED', askAgainAt: { $lte: date } },
    { status: 'PENDING', expiresAt: minutesAfter(date, settings.promptExpiry) },
  );
}

// Withdraws questions that make no sense any more: the quick job has found another mechanic or
// was cancelled, the long job is finished, or the garage has closed. After closing, silence must
// not count as a no: the mechanic would then be left alone the next morning as well.
export async function withdrawPrompts(date, settings) {
  const isOpen = isOpenAt(date, settings);
  const open = await Prompt.find({ status: { $in: OPEN_PROMPTS } })
    .populate('quickJob', 'status')
    .populate('longJob', 'status');
  for (const prompt of open) {
    const { quickJob, longJob } = prompt;
    if (isOpen && quickJob.status === 'READY' && longJob.status === 'IN_PROGRESS') continue;
    prompt.set({ status: 'CANCELLED', answeredAt: date });
    await prompt.save();
  }
}

// Asks mechanics to pause, as long as the rules find a quick job and a mechanic for it.
export async function askToPause(date) {
  let garage = await loadGarage(date);
  if (!isOpenAt(date, garage.settings)) return;
  let found = findInterruption(garage.queue, garage.mechanics, garage.now, garage.settings);
  while (found) {
    await createPrompt(found, garage, date);
    garage = await loadGarage(date);
    found = findInterruption(garage.queue, garage.mechanics, garage.now, garage.settings);
  }
}

async function createPrompt({ quickJob, mechanic }, { queue, now, settings }, date) {
  const longJob = mechanic.currentJob;
  const isQuick = ({ job }) => job.estimate <= settings.quickJobMax;
  const reason =
    `Asks ${mechanic.record.name} to pause ${longJob.jobNumber}: nobody suitable is free within ` +
    `${settings.freeSoon} minutes, and the long job may still pause ` +
    `${budgetLeft(longJob, settings)} minutes.`;

  await inTransaction(async (session) => {
    const prompt = {
      quickJob: quickJob.id,
      longJob: longJob.id,
      mechanic: mechanic.id,
      expiresAt: minutesAfter(date, settings.promptExpiry),
    };
    await Prompt.create([prompt], { session });
    const decision = {
      at: date,
      kind: 'INTERRUPT',
      mechanic: mechanic.id,
      chosenJob: quickJob.id,
      reason,
      candidates: rankJobs(mechanic, queue, now, settings).filter(isQuick),
    };
    await logDecision(decision, now, session);
  });
}
