// Turns the forecast into the dates people see.
import { Job } from '../models/Job.js';
import { toEndDate } from './clock.js';
import { loadGarage, toSchedulerJob } from './garage.js';
import { forecast, readyRange } from './scheduler.js';

// "Ready about 13:40 to 14:19" for a job that the forecast ends at this working minute.
export function readyDates(job, end, settings) {
  const { from, to } = readyRange(job, end, settings);
  return { readyFrom: toEndDate(from, settings), readyTo: toEndDate(to, settings) };
}

// The range for a job that is not saved yet. Both dates are null when nobody on duty can do it.
export async function readyDatesOfNewJob({ work, deadline }, date) {
  const { now, settings, mechanics, queue } = await loadGarage(date);
  const newJob = toSchedulerJob(
    {
      ...work,
      _id: 'new',
      jobNumber: 'new',
      status: 'READY',
      arrivedAt: date,
      deadline,
      workedMinutes: 0,
      pausedMinutes: 0,
    },
    settings,
  );
  const plan = forecast([...queue, newJob], mechanics, now, settings);
  const line = plan.find(({ job }) => job === newJob);
  return line ? readyDates(newJob, line.end, settings) : { readyFrom: null, readyTo: null };
}

// Keeps the first range the customer was told, to compare it with the real time later.
export async function saveFirstQuotes({ now, settings, mechanics, queue }) {
  if (queue.every((job) => job.record.quotedReadyFrom)) return;
  for (const { job, end } of forecast(queue, mechanics, now, settings)) {
    if (job.record.quotedReadyFrom) continue;
    const { readyFrom, readyTo } = readyDates(job, end, settings);
    await Job.updateOne({ _id: job.id }, { quotedReadyFrom: readyFrom, quotedReadyTo: readyTo });
  }
}
