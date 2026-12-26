// What the queue page and the mechanic's page show, worked out from the live forecast.
import { toEndDate, toStartDate } from './clock.js';
import { loadGarage } from './garage.js';
import { readyDates } from './readyTimes.js';
import {
  budgetLeft,
  forecast,
  remainingMinutes,
  scoreOf,
  workedSoFar,
} from './scheduler.js';

// GET /api/queue: a lane of work for each mechanic, and the waiting jobs in expected order.
export async function viewQueue(date) {
  const garage = await loadGarage(date);
  const { now, settings, mechanics, queue } = garage;
  const plan = forecast(queue, mechanics, now, settings);
  const unplanned = queue.filter((job) => !plan.some((line) => line.job === job));

  const waiting = [...plan, ...unplanned.map((job) => ({ job }))].map(({ job, mechanic, end }) => ({
    job: job.record,
    score: scoreOf(job, now),
    waitedMinutes: now - job.arrivedAt,
    mechanic: mechanic ? { _id: mechanic.id, name: mechanic.record.name } : null,
    ...(mechanic ? readyDates(job, end, settings) : { readyFrom: null, readyTo: null }),
  }));

  return {
    now: date,
    mechanics: mechanics.map((mechanic) => ({
      _id: mechanic.id,
      name: mechanic.record.name,
      onDuty: mechanic.onDuty,
      lane: laneOf(mechanic, plan, garage),
      question: questionOf(mechanic, queue),
    })),
    waiting,
  };
}

// The blocks of one mechanic's day. A paused job is two blocks, with the quick job between.
function laneOf({ id, currentJob, pausedJob }, plan, { now, settings }) {
  const lane = [];
  let freeAt = now;
  const addWork = (kind, job, start) => {
    freeAt += remainingMinutes(job, now, settings);
    lane.push({ kind, job: job.record, start, end: toEndDate(freeAt, settings) });
  };

  if (pausedJob) {
    const { startedAt, pausedAt } = pausedJob.record;
    lane.push({ kind: 'WORKED', job: pausedJob.record, start: startedAt, end: pausedAt });
  }
  if (currentJob?.status === 'IN_PROGRESS') {
    addWork('RUNNING', currentJob, currentJob.record.startedAt);
  } else if (currentJob) {
    addWork('ASSIGNED', currentJob, toStartDate(now, settings));
  }
  if (pausedJob) addWork('PAUSED', pausedJob, toStartDate(freeAt, settings));

  for (const { job, start, end } of plan.filter((line) => line.mechanic.id === id)) {
    const dates = { start: toStartDate(start, settings), end: toEndDate(end, settings) };
    lane.push({ kind: 'FORECAST', job: job.record, ...dates });
  }
  return lane;
}

function questionOf({ prompt, currentJob, promptJobId }, queue) {
  if (!prompt) return null;
  const quickJob = queue.find((job) => job.id === promptJobId);
  return {
    status: prompt.status,
    quickJob: quickJob?.jobNumber,
    longJob: currentJob?.jobNumber,
  };
}

// GET /api/me/work: only this mechanic's jobs, their likely next job and an open question.
export async function viewMyWork(mechanicId, date) {
  const { now, settings, mechanics, queue } = await loadGarage(date);
  const mechanic = mechanics.find((each) => each.id === String(mechanicId));
  const plan = forecast(queue, mechanics, now, settings);
  const next = plan.find((line) => line.mechanic === mechanic);

  const withProgress = (job) =>
    job && {
      ...job.record,
      workedSoFar: workedSoFar(job, now),
      remainingMinutes: remainingMinutes(job, now, settings),
    };

  return {
    current: withProgress(mechanic.currentJob),
    paused: withProgress(mechanic.pausedJob),
    next: next?.job.record ?? null,
    prompt: promptOf(mechanic, queue, settings, date),
  };
}

function promptOf({ prompt, currentJob, promptJobId }, queue, settings, date) {
  const quickJob = queue.find((job) => job.id === promptJobId);
  if (prompt?.status !== 'PENDING' || prompt.expiresAt <= date) return null;
  // Between two runs, a question may still be open although one of its jobs has gone.
  if (!quickJob || !currentJob) return null;
  return {
    _id: prompt._id,
    quickJob: quickJob.record,
    longJob: currentJob.record,
    budgetLeft: budgetLeft(currentJob, settings),
    canAskLater: !prompt.askAgainAt,
    expiresAt: prompt.expiresAt,
  };
}
