// Today's garage: every job status appears, so no page of the demo is empty.
import { Job } from '../models/Job.js';
import { Part } from '../models/Part.js';
import { createBill, payBill } from '../services/billing.js';
import { cancelJob } from '../services/jobs.js';
import { moveJob } from '../services/jobStatus.js';
import { completeJob, submitDiagnosis } from '../services/jobWork.js';
import { toWorkingMinutes } from '../scheduler/clock.js';
import { getSettings } from '../services/settings.js';
import { begin, handOver, pretendItIs, register } from './jobSteps.js';

// Stands in for the pause of an interruption: the long job waits for a quick one.
async function pause(jobId, time) {
  const settings = await getSettings();
  const job = await Job.findById(jobId);
  moveJob(job, 'PAUSED', { at: pretendItIs(time) });
  job.pausedAt = time;
  job.workedMinutes =
    toWorkingMinutes(time, settings) - toWorkingMinutes(job.lastResumedAt, settings);
  await job.save();
}

export async function seedToday({ manager, ramesh, sita }, now) {
  const ago = (minutes) => new Date(now.getTime() - minutes * 60 * 1000);
  const add = (plate, details, minutes) => register(plate, details, manager._id, ago(minutes));
  const service = (...services) => ({ services });
  const diagnosis = (reportedProblem) => ({ needsDiagnosis: true, reportedProblem });

  async function finish(job, mechanic, started, finished) {
    await begin(job._id, mechanic._id, ago(started));
    await completeJob(job._id, mechanic._id, [], pretendItIs(ago(finished)));
  }

  // Done, not yet billed: the manager can make this bill in the demo.
  const puncture = await add('BA 78 PA 9043', service('Puncture repair'), 200);
  await finish(puncture, sita, 195, 180);

  const oilChange = await add('BA 70 PA 5284', service('Oil change'), 170);
  await finish(oilChange, ramesh, 165, 150);
  const bill = await createBill(oilChange._id, 0);
  await payBill(bill._id, ago(145));

  // A diagnosis whose repair waits for the customer's answer.
  const checked = await add('BA 20 CHA 2745', diagnosis('Car is hard to start'), 140);
  await begin(checked._id, sita._id, ago(135));
  const battery = await Part.findOne({ name: 'Battery' });
  const report = {
    repairNeeded: true,
    diagnosisNotes: 'Battery does not hold its charge',
    estimateMinutes: 30,
    requiredSkills: ['electrical'],
    labourPrice: 30000,
    parts: [{ part: battery._id, quantity: 1 }],
  };
  await submitDiagnosis(checked._id, sita._id, report, pretendItIs(ago(110)));

  const cancelled = await add('BA 16 CHA 1187', service('Oil change'), 100);
  await cancelJob(cancelled._id, manager._id, pretendItIs(ago(90)));

  // Sita paused a long job for a quick one; Ramesh has a job waiting to be started.
  const servicing = await add('BA 88 PA 1596', service('Full servicing'), 80);
  await begin(servicing._id, sita._id, ago(75));
  const carOil = await add('BA 3 CHA 4409', service('Oil change'), 60);
  await handOver(carOil._id, ramesh._id, ago(55));

  // The clutch plate was used up this week, so this one waits for parts.
  await add('BA 12 CHA 5621', service('Clutch repair'), 50);
  await add('BA 45 PA 2318', service('Brake pads'), 45);
  await add('BA 9 CHA 8034', service('Battery replacement'), 35);

  const quick = await add('BA 34 PA 6125', service('Puncture repair'), 25);
  await pause(servicing._id, ago(20));
  await begin(quick._id, sita._id, ago(20));

  await add('BA 52 PA 8361', diagnosis('Strange noise from the engine'), 10);
}
