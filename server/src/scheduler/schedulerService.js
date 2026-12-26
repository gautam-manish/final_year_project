// The live scheduler: loads the garage, asks scheduler.js what to do, and saves the answer.
import { inTransaction } from '../db.js';
import { logDecision } from '../models/Decision.js';
import { Job } from '../models/Job.js';
import { onGarageChange } from '../services/changes.js';
import { moveJob } from '../services/jobStatus.js';
import { loadGarage } from './garage.js';
import { askToPause, updatePrompts, withdrawPrompts } from './prompts.js';
import { saveFirstQuotes } from './readyTimes.js';
import { assignFreeMechanics, rankJobs } from './scheduler.js';

const RUN_EVERY_MS = 60 * 1000;

// The lock: each piece of work starts when the one before it has ended, so two runs can never
// give out the same job. One server process is enough for one garage.
let lastWork = Promise.resolve();

export function inTurn(work) {
  const result = lastWork.then(work);
  lastWork = result.catch(() => {}); // a failure must not block the work behind it
  return result;
}

export function runScheduler(date = new Date()) {
  return inTurn(() => schedule(date));
}

// Runs after every change in the garage, and every minute because the rules depend on time.
export async function startScheduler() {
  onGarageChange(() => runScheduler());
  const run = () => runScheduler().catch((error) => console.error('Scheduler run:', error));
  setInterval(run, RUN_EVERY_MS);
  await run();
}

// One run. Call it only inside inTurn().
export async function schedule(date) {
  const garage = await loadGarage(date);
  await updatePrompts(date, garage.settings);
  await saveFirstQuotes(garage);
  await assignJobs(garage, date);
  await withdrawPrompts(date, garage.settings);
  await askToPause(date);
}

async function assignJobs({ queue, mechanics, now, settings }, date) {
  let waiting = queue;
  for (const { mechanic, job } of assignFreeMechanics(queue, mechanics, now, settings)) {
    const candidates = rankJobs(mechanic, waiting, now, settings);
    await inTransaction(async (session) => {
      // Still READY? The manager may have cancelled it a moment ago.
      const record = await Job.findOne({ _id: job.id, status: 'READY' }).session(session);
      if (!record) return;
      moveJob(record, 'ASSIGNED', { at: date });
      record.mechanic = mechanic.id;
      await record.save({ session });
      const decision = {
        at: date,
        kind: 'ASSIGN',
        mechanic: mechanic.id,
        chosenJob: job.id,
        reason: explainChoice(candidates),
        candidates,
      };
      await logDecision(decision, now, session);
    });
    waiting = waiting.filter((other) => other !== job);
  }
}

function explainChoice([chosen, ...others]) {
  if (chosen.urgent) return 'It must start now to meet the deadline of the customer.';
  if (others.length === 0) return 'The only waiting job this mechanic can do.';
  return `Highest score: ${chosen.score.toFixed(2)}.`;
}
