// The figures of the dashboard page (spec section 10).
import { Bill } from '../models/Bill.js';
import { Job } from '../models/Job.js';
import { Part } from '../models/Part.js';
import { toWorkingMinutes } from '../scheduler/clock.js';
import { getSettings } from './settings.js';

const FINISHED_SHOWN = 10;

// Midnight in Nepal at the start of the current day.
function startOfToday(now) {
  const date = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kathmandu' });
  return new Date(`${date}T00:00:00+05:45`);
}

// Working minutes from arrival to start of the jobs started today. Repairs are left out:
// they keep the arrival time of their diagnosis, so their number would include the
// diagnosis and the customer's answer.
async function averageWait(today, settings) {
  const jobs = await Job.find({ startedAt: { $gte: today }, type: { $ne: 'REPAIR' } });
  if (jobs.length === 0) return null;
  const minutes = (date) => toWorkingMinutes(date, settings);
  const total = jobs.reduce((sum, job) => sum + minutes(job.startedAt) - minutes(job.arrivedAt), 0);
  return Math.round(total / jobs.length);
}

// The last finished jobs, with the ready time first promised and the time they were done.
async function lastFinished() {
  const jobs = await Job.find({ status: 'DONE', quotedReadyTo: { $ne: null } })
    .sort({ finishedAt: -1 })
    .limit(FINISHED_SHOWN)
    .select('jobNumber vehicle quotedReadyFrom quotedReadyTo finishedAt')
    .populate('vehicle', 'registrationNo');
  return jobs.map(({ _id, jobNumber, vehicle, quotedReadyFrom, quotedReadyTo, finishedAt }) => ({
    job: { _id, jobNumber, vehicle },
    quotedReadyFrom,
    quotedReadyTo,
    finishedAt,
  }));
}

async function unpaidBills() {
  const bills = await Bill.find({ status: 'UNPAID' }).select('total');
  return { count: bills.length, total: bills.reduce((sum, bill) => sum + bill.total, 0) };
}

function lowStockParts() {
  const free = { $subtract: ['$onHand', '$reserved'] };
  return Part.find({ active: true, $expr: { $lte: [free, '$reorderLevel'] } }).sort({ name: 1 });
}

export async function dashboardFigures(now) {
  const settings = await getSettings();
  const today = startOfToday(now);
  return {
    doneToday: await Job.countDocuments({ finishedAt: { $gte: today } }),
    averageWaitToday: await averageWait(today, settings),
    waitingNow: await Job.countDocuments({ status: 'READY' }),
    unpaidBills: await unpaidBills(),
    finished: await lastFinished(),
    lowStock: await lowStockParts(),
  };
}
