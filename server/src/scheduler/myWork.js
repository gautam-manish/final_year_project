// GET /api/me/work: only this mechanic's jobs, their likely next job and an open question.
import { loadGarage, withoutHistory } from './garage.js';
import { budgetLeft, forecast, workedSoFar } from './scheduler.js';

export async function viewMyWork(mechanicId, date) {
  const { now, settings, mechanics, queue } = await loadGarage(date);
  const mechanic = mechanics.find((each) => each.id === String(mechanicId));
  const plan = forecast(queue, mechanics, now, settings);
  const next = plan.find((line) => line.mechanic === mechanic);

  // The database counts finished stretches of work. The page wants the running one as well.
  const inHand = (job) =>
    job && { ...withoutHistory(job.record), workedMinutes: workedSoFar(job, now) };

  return {
    now: date,
    current: inHand(mechanic.currentJob),
    paused: inHand(mechanic.pausedJob),
    next: withoutHistory(next?.job.record),
    prompt: openQuestion(mechanic, queue, settings, date),
  };
}

function openQuestion({ prompt, currentJob, promptJobId }, queue, settings, date) {
  const quickJob = queue.find((job) => job.id === promptJobId);
  if (prompt?.status !== 'PENDING' || prompt.expiresAt <= date) return null;
  // Between two runs, a question may still be open although one of its jobs has gone.
  if (!quickJob || !currentJob) return null;
  return {
    _id: prompt._id,
    quickJob: withoutHistory(quickJob.record),
    longJob: withoutHistory(currentJob.record),
    budgetLeft: budgetLeft(currentJob, settings),
    canAskLater: !prompt.askAgainAt,
    expiresAt: prompt.expiresAt,
  };
}
