// The figures of the dashboard page (spec section 10).
import { Job } from '../models/Job.js';
import { Part } from '../models/Part.js';
import { toWorkingMinutes } from '../scheduler/clock.js';
import { getSettings } from './settings.js';

const DAYS_COUNTED = 7;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Midnight in Nepal at the start of the current day.
function startOfToday(now) {
  const date = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kathmandu' });
  return new Date(`${date}T00:00:00+05:45`);
}

const minutesBetween = (from, to, settings) =>
  toWorkingMinutes(to, settings) - toWorkingMinutes(from, settings);

// Working minutes from arrival to start. Repairs are left out: they keep the arrival time
// of their diagnosis, so their number would include the diagnosis and the customer's answer.
async function averageWait(since, settings) {
  const jobs = await Job.find({ startedAt: { $gte: since }, type: { $ne: 'REPAIR' } });
  if (jobs.length === 0) return null;
  const waits = jobs.map((job) => minutesBetween(job.arrivedAt, job.startedAt, settings));
  return Math.round(waits.reduce((total, wait) => total + wait, 0) / waits.length);
}

// The ready time first promised to the customer against the time the job really finished.
async function quotedAgainstActual(since, settings) {
  const jobs = await Job.find({ finishedAt: { $gte: since }, quotedReadyTo: { $ne: null } })
    .sort({ finishedAt: -1 })
    .select('jobNumber quotedReadyFrom quotedReadyTo finishedAt');
  const rows = jobs.map((job) => {
    const late = job.finishedAt > job.quotedReadyTo;
    const lateMinutes = late ? minutesBetween(job.quotedReadyTo, job.finishedAt, settings) : 0;
    return { ...job.toJSON(), lateMinutes };
  });
  const onTime = rows.filter((row) => row.finishedAt <= row.quotedReadyTo).length;
  return { total: rows.length, onTime, jobs: rows.slice(0, 10) };
}

async function openJobCounts() {
  const counts = await Job.aggregate([
    { $match: { status: { $nin: ['DONE', 'CANCELLED'] } } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(counts.map(({ _id, count }) => [_id, count]));
}

function lowStockParts() {
  const free = { $subtract: ['$onHand', '$reserved'] };
  return Part.find({ active: true, $expr: { $lte: [free, '$reorderLevel'] } }).sort({ name: 1 });
}

export async function dashboardFigures(now) {
  const settings = await getSettings();
  const since = new Date(now.getTime() - DAYS_COUNTED * MS_PER_DAY);
  return {
    doneToday: await Job.countDocuments({ finishedAt: { $gte: startOfToday(now) } }),
    averageWaitMinutes: await averageWait(since, settings),
    quotes: await quotedAgainstActual(since, settings),
    openJobs: await openJobCounts(),
    lowStock: await lowStockParts(),
  };
}
