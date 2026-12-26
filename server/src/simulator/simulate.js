// Runs one workload through one algorithm, minute by minute, until every job is done.
// The decisions come from scheduler.js. This file only plays the part of the garage: jobs
// arrive, mechanics work, and a mechanic who is asked to pause always says yes.
import { assignFreeMechanics, findInterruption, forecast } from '../scheduler/scheduler.js';
import { MECHANIC_COUNT, WORKLOAD_MINUTES } from './workload.js';

// Returns the finished jobs and the minutes mechanics spent working during the week.
export function simulate(workload, algorithm, settings) {
  const garage = { mechanics: createMechanics(), queue: [], finished: [], busyMinutes: 0 };
  const arrivals = workload.map(createWaitingJob);

  for (let now = 0; garage.finished.length < workload.length; now += 1) {
    finishJobs(garage, now);
    while (arrivals[0]?.arrivedAt === now) {
      receiveJob(garage, arrivals.shift(), now, algorithm, settings);
    }
    startJobs(garage, now, algorithm, settings);
    if (algorithm.interrupts) interruptJobs(garage, now, settings);
    if (now < WORKLOAD_MINUTES) garage.busyMinutes += countWorking(garage.mechanics, now);
  }
  return { jobs: garage.finished, busyMinutes: garage.busyMinutes };
}

// Everyone can do every job: the simulator tests the order of work, not the skills.
function createMechanics() {
  return Array.from({ length: MECHANIC_COUNT }, (_, index) => ({
    id: index + 1,
    skills: [],
    onDuty: true,
    currentJob: null,
    pausedJob: null,
    promptJobId: null,
    cooldownUntil: null,
  }));
}

// Copies the job, because each algorithm must start from the same untouched workload.
function createWaitingJob(job) {
  return {
    ...job,
    status: 'READY',
    skills: [],
    deadline: null,
    resumedAt: null,
    workedMinutes: 0,
    pausedMinutes: 0,
  };
}

// A new job joins the queue, and the customer is told when it should be ready.
function receiveJob(garage, job, now, algorithm, settings) {
  garage.queue.push(job);
  const plan = forecast(garage.queue, garage.mechanics, now, settings, algorithm.pick);
  job.forecastEnd = plan.find((line) => line.job === job).end;
}

function finishJobs(garage, now) {
  for (const mechanic of garage.mechanics) {
    const job = mechanic.currentJob;
    if (!job || job.workedMinutes + (now - job.resumedAt) < job.actual) continue;

    job.status = 'DONE';
    job.finishedAt = now;
    garage.finished.push(job);
    mechanic.currentJob = mechanic.pausedJob;
    mechanic.pausedJob = null;
    if (mechanic.currentJob) resume(mechanic.currentJob, now);
  }
}

function startJobs(garage, now, algorithm, settings) {
  const { queue, mechanics } = garage;
  const assignments = assignFreeMechanics(queue, mechanics, now, settings, algorithm.pick);
  for (const { mechanic, job } of assignments) start(garage, mechanic, job, now);
}

function interruptJobs(garage, now, settings) {
  let found = findInterruption(garage.queue, garage.mechanics, now, settings);
  while (found) {
    const { mechanic, quickJob } = found;
    pause(mechanic.currentJob, now);
    mechanic.pausedJob = mechanic.currentJob;
    // The changeover is lost before the quick job begins, so its customer waits those minutes
    // too. That is the less flattering choice for our own algorithm.
    start(garage, mechanic, quickJob, now + settings.changeover);
    found = findInterruption(garage.queue, garage.mechanics, now, settings);
  }
}

function start(garage, mechanic, job, startsAt) {
  job.status = 'IN_PROGRESS';
  job.startedAt = startsAt;
  job.resumedAt = startsAt;
  mechanic.currentJob = job;
  garage.queue = garage.queue.filter((other) => other !== job);
}

function pause(job, now) {
  job.status = 'PAUSED';
  job.workedMinutes += now - job.resumedAt;
  job.pausedAt = now;
}

function resume(job, now) {
  job.status = 'IN_PROGRESS';
  job.pausedMinutes += now - job.pausedAt;
  job.resumedAt = now;
}

// During a changeover the next job starts a few minutes from now, and nobody is working.
function countWorking(mechanics, now) {
  return mechanics.filter((mechanic) => mechanic.currentJob?.resumedAt <= now).length;
}
