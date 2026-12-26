// Fills the past week with finished jobs and their bills.
import { Job } from '../models/Job.js';
import { Part } from '../models/Part.js';
import { createBill, payBill } from '../services/billing.js';
import { approveJob } from '../services/jobs.js';
import { completeJob, submitDiagnosis } from '../services/jobWork.js';
import { begin, pretendItIs, register } from './jobSteps.js';
import { PAST_REPAIR, PAST_VISITS } from './pastWeek.js';

const MS_PER_MINUTE = 60 * 1000;
const MS_PER_DAY = 24 * 60 * MS_PER_MINUTE;
const NEPAL = { timeZone: 'Asia/Kathmandu' };

// The last `count` working days before today, oldest first, as "2026-03-01".
export function pastWorkingDays(count, now) {
  const days = [];
  for (let back = 1; days.length < count; back += 1) {
    const date = new Date(now.getTime() - back * MS_PER_DAY);
    const weekday = date.toLocaleDateString('en-US', { ...NEPAL, weekday: 'long' });
    if (weekday !== 'Saturday') days.unshift(date.toLocaleDateString('en-CA', NEPAL));
  }
  return days;
}

// The date of a clock time in Nepal, such as dateInNepal('2026-03-01', '09:10').
export const dateInNepal = (day, clock) => new Date(`${day}T${clock}:00+05:45`);

// The promise the customer was given, which the dashboard compares with what happened.
async function recordQuote(jobId, finishedAt, minutesEarly) {
  const quotedReadyTo = new Date(finishedAt.getTime() + minutesEarly * MS_PER_MINUTE);
  const quotedReadyFrom = new Date(quotedReadyTo.getTime() - 15 * MS_PER_MINUTE);
  await Job.updateOne({ _id: jobId }, { quotedReadyFrom, quotedReadyTo });
}

async function makeBill(jobId, time, { paid = true } = {}) {
  pretendItIs(time);
  const bill = await createBill(jobId, 0);
  if (paid) await payBill(bill._id, time);
}

async function finishedVisit(day, row, users) {
  const [, plate, services, arrived, started, finished, name, minutesEarly] = row;
  const at = (clock) => dateInNepal(day, clock);
  const mechanicId = users[name]._id;

  const job = await register(plate, { services }, users.manager._id, at(arrived));
  await begin(job._id, mechanicId, at(started));
  await completeJob(job._id, mechanicId, [], pretendItIs(at(finished)));
  await recordQuote(job._id, at(finished), minutesEarly);
  return { job, finishedAt: at(finished) };
}

async function diagnosisAndRepair(day, users) {
  const { plate, problem, times, repair: work, result, part } = PAST_REPAIR;
  const at = (clock) => dateInNepal(day, clock);
  const mechanicId = users[PAST_REPAIR.mechanic]._id;
  const managerId = users.manager._id;

  const details = { needsDiagnosis: true, reportedProblem: problem };
  const diagnosis = await register(plate, details, managerId, at(times.arrived));
  await begin(diagnosis._id, mechanicId, at(times.started));
  const { _id } = await Part.findOne({ name: part });
  const report = { ...result, parts: [{ part: _id, quantity: 1 }] };
  const diagnosedAt = pretendItIs(at(times.diagnosed));
  const { repair } = await submitDiagnosis(diagnosis._id, mechanicId, report, diagnosedAt);

  await approveJob(repair._id, managerId, pretendItIs(at(times.approved)));
  await begin(repair._id, mechanicId, at(work.started));
  await completeJob(repair._id, mechanicId, [], pretendItIs(at(work.finished)));
  await recordQuote(repair._id, at(work.finished), 10);
  await makeBill(repair._id, at(work.finished));
}

export async function seedHistory(users, now) {
  const days = pastWorkingDays(6, now);
  for (const [index, day] of days.entries()) {
    if (index === PAST_REPAIR.day) await diagnosisAndRepair(day, users);
    for (const row of PAST_VISITS.filter((visit) => visit[0] === index)) {
      const { job, finishedAt } = await finishedVisit(day, row, users);
      // The customer of the very last visit has not paid yet.
      await makeBill(job._id, finishedAt, { paid: row !== PAST_VISITS.at(-1) });
    }
  }
}
