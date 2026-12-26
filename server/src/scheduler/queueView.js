// GET /api/queue: the day of each mechanic, the waiting jobs in expected order, and the jobs
// that cannot be planned yet.
import { toStartDate, workingDay } from './clock.js';
import { dayBars } from './dayBars.js';
import { findJobs, loadGarage, toSchedulerJob, withoutHistory } from './garage.js';
import { readyDates } from './readyTimes.js';
import { forecast, scoreOf } from './scheduler.js';

export async function viewQueue(date) {
  const garage = await loadGarage(date);
  const { now, settings, mechanics, queue } = garage;
  const plan = forecast(queue, mechanics, now, settings);
  const { dayStart, dayEnd } = workingDay(now, settings);
  const doneToday = await findJobs({ status: 'DONE', finishedAt: { $gte: dayStart } });

  return {
    now: date,
    dayStart,
    dayEnd,
    mechanics: mechanics.map((mechanic) => ({
      _id: mechanic.id,
      name: mechanic.record.name,
      onDuty: mechanic.onDuty,
      current: withoutHistory(mechanic.currentJob?.record),
      paused: withoutHistory(mechanic.pausedJob?.record),
      bars: dayBars(mechanic, { ...garage, plan, doneToday, date, dayStart, dayEnd }),
    })),
    waiting: waitingLines(queue, plan, now, settings),
    blocked: await blockedLines(now, settings),
  };
}

// The jobs in the order they are expected to start. A job nobody on duty can do comes last.
function waitingLines(queue, plan, now, settings) {
  const unplanned = queue.filter((job) => !plan.some((line) => line.job === job));
  const waitingLine = (job) => ({
    ...withoutHistory(job.record),
    waitedMinutes: now - job.arrivedAt,
    score: scoreOf(job, now),
    forecast: null,
  });
  return [
    ...plan.map(({ job, mechanic, start, end }) => ({
      ...waitingLine(job),
      forecast: {
        mechanic: { name: mechanic.record.name },
        start: toStartDate(start, settings),
        ...readyDates(job, end, settings),
      },
    })),
    ...unplanned.map(waitingLine),
  ];
}

async function blockedLines(now, settings) {
  const records = await findJobs({ status: { $in: ['WAITING_PARTS', 'WAITING_APPROVAL'] } });
  return records
    .map((record) => toSchedulerJob(record, settings))
    .sort((a, b) => a.arrivedAt - b.arrivedAt)
    .map((job) => ({ ...withoutHistory(job.record), waitedMinutes: now - job.arrivedAt }));
}
