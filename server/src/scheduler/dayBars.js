// The bars of one mechanic on the day board: what they really did today, then what is expected.
// Kinds: DONE and WORK (work on a finished and an unfinished job), PAUSE, FORECAST.
import { toEndDate, toStartDate } from './clock.js';
import { withoutHistory } from './garage.js';
import { remainingMinutes } from './scheduler.js';

export function dayBars({ id, currentJob, pausedJob }, garage) {
  const { now, settings, plan, doneToday, date, dayStart, dayEnd } = garage;
  const inHand = [currentJob, pausedJob].filter((job) => job !== null);
  const finished = doneToday.filter((record) => String(record.mechanic) === id);

  const bars = finished.flatMap((record) => workBars(record, date));
  let freeAt = now;
  for (const job of inHand) {
    // A pause lasts until the mechanic can go back to the job.
    bars.push(...workBars(job.record, job === pausedJob ? toStartDate(freeAt, settings) : date));
    const start = freeAt;
    freeAt += remainingMinutes(job, now, settings);
    bars.push(forecastBar(job.record, start, freeAt, settings));
  }
  for (const { job, mechanic, start, end } of plan) {
    if (mechanic.id === id) bars.push(forecastBar(job.record, start, end, settings));
  }

  return bars
    .filter((bar) => bar.from < dayEnd && bar.to > dayStart)
    .sort((a, b) => a.from - b.from);
}

// The job's history says when it was started, paused, resumed and finished.
function workBars(record, openEnd) {
  const kinds = { IN_PROGRESS: record.status === 'DONE' ? 'DONE' : 'WORK', PAUSED: 'PAUSE' };
  return record.history
    .map(({ status, at }, index) => ({
      job: withoutHistory(record),
      kind: kinds[status],
      from: at,
      to: record.history[index + 1]?.at ?? openEnd,
    }))
    .filter((bar) => bar.kind !== undefined);
}

function forecastBar(record, start, end, settings) {
  return {
    job: withoutHistory(record),
    kind: 'FORECAST',
    from: toStartDate(start, settings),
    to: toEndDate(end, settings),
  };
}
