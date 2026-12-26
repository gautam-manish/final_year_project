// The scheduling algorithm: HRRN (Highest Response Ratio Next, Per Brinch Hansen), adapted
// for several mechanics with different skills, with controlled interruptions added on top.
//
// Everything here is pure: no database, no real clock, nothing is changed. The live system and
// the simulator call the same functions. All times are whole working minutes (see clock.js).
//
// A job:       { id, jobNumber, status, estimate, skills, arrivedAt,
//                deadline,        the customer's own deadline, or null
//                resumedAt,       when work last started or resumed, or null
//                workedMinutes,   work done before resumedAt
//                pausedMinutes }  length of all finished pauses
// A mechanic:  { id, skills, onDuty,
//                currentJob,      the job that is ASSIGNED or IN_PROGRESS, or null
//                pausedJob,       the job they must return to, or null
//                promptJobId,     the quick job they are being asked about, or null
//                cooldownUntil }  do not ask them again before this minute, or null
// The settings: the names in defaultSettings.js.

// ---- 1. Which job is next

// HRRN: a job's score starts at 1 and grows while it waits. It grows faster for a short job,
// but every job's score grows without limit, so no job is postponed for ever.
export function scoreOf(job, now) {
  const waited = now - job.arrivedAt;
  return (waited + job.estimate) / job.estimate;
}

// The minutes a job may spend paused. Only long jobs can be interrupted at all.
function interruptionBudget(job, settings) {
  if (job.estimate < settings.longJobMin) return 0;
  return Math.round(job.estimate * settings.interruptionBudgetPct);
}

// The last minute at which the job can start and still meet the customer's deadline.
function latestStart(job, settings) {
  if (job.deadline === null) return Infinity;
  return job.deadline - job.estimate - interruptionBudget(job, settings);
}

// The READY jobs this mechanic is able to do, best choice first.
// The decision log shows this same list, so the owner can see why a job was chosen.
export function rankJobs(mechanic, queue, now, settings) {
  return queue
    .filter((job) => job.status === 'READY' && hasSkills(mechanic, job))
    .map((job) => {
      const startBy = latestStart(job, settings);
      return { job, score: scoreOf(job, now), startBy, urgent: startBy <= now };
    })
    .sort(compareCandidates);
}

// The job this mechanic should do next, or null.
export function pickNextJob(mechanic, queue, now, settings) {
  return rankJobs(mechanic, queue, now, settings)[0]?.job ?? null;
}

// Jobs that must start now to meet their deadline come first, then the highest score.
function compareCandidates(a, b) {
  if (a.urgent !== b.urgent) return a.urgent ? -1 : 1;
  if (a.urgent && a.startBy !== b.startBy) return a.startBy - b.startBy;
  if (!a.urgent && a.score !== b.score) return b.score - a.score;
  return compareArrival(a.job, b.job);
}

// Earlier arrival first, then the lower job number, so a tie always ends the same way.
export function compareArrival(a, b) {
  if (a.arrivedAt !== b.arrivedAt) return a.arrivedAt - b.arrivedAt;
  return a.jobNumber < b.jobNumber ? -1 : 1;
}

function hasSkills(mechanic, job) {
  return job.skills.every((skill) => mechanic.skills.includes(skill));
}

// ---- 2. Which mechanic does it

// Gives every free mechanic their next job, in the order of the list. A mechanic with a paused
// job is not free: they must return to it. Returns [{ mechanic, job }].
// `pick` is the rule that chooses a job. The simulator passes other rules to compare them.
export function assignFreeMechanics(queue, mechanics, now, settings, pick = pickNextJob) {
  let waiting = queue;
  const assignments = [];
  for (const mechanic of mechanics) {
    if (!mechanic.onDuty || mechanic.currentJob || mechanic.pausedJob) continue;
    const job = pick(mechanic, waiting, now, settings);
    if (!job) continue;
    assignments.push({ mechanic, job });
    waiting = waiting.filter((other) => other !== job);
  }
  return assignments;
}

// ---- 3. When a long job may pause for a quick one

// Looks for one quick job worth interrupting a long job for.
// Returns { quickJob, mechanic }, or null when nobody should be asked.
export function findInterruption(queue, mechanics, now, settings) {
  const jobsAlreadyAsked = mechanics.map((mechanic) => mechanic.promptJobId);
  const quickJobs = queue
    .filter((job) => job.status === 'READY' && job.estimate <= settings.quickJobMax)
    .filter((job) => !jobsAlreadyAsked.includes(job.id))
    .sort((a, b) => scoreOf(b, now) - scoreOf(a, now) || compareArrival(a, b));

  for (const quickJob of quickJobs) {
    if (isSomeoneFreeSoon(quickJob, mechanics, now, settings)) continue;
    const mechanic = mechanics
      .filter((one) => canBeAsked(one, now) && canPauseFor(quickJob, one, now, settings))
      .sort((a, b) => budgetLeft(b.currentJob, settings) - budgetLeft(a.currentJob, settings))[0];
    if (mechanic) return { quickJob, mechanic };
  }
  return null;
}

// True when a suitable mechanic will be free so soon that interrupting is not worth it.
export function isSomeoneFreeSoon(quickJob, mechanics, now, settings) {
  return mechanics.some(
    (mechanic) =>
      mechanic.onDuty &&
      hasSkills(mechanic, quickJob) &&
      isFreeSoon(mechanic, now, settings),
  );
}

// A job a little past its estimate should end any minute. One that is past it by more than
// `freeSoon` has shown that the estimate was wrong, so a quick job does not wait for it.
function isFreeSoon(mechanic, now, settings) {
  const isLate = (job) => workedSoFar(job, now) - job.estimate > settings.freeSoon;
  if (jobsInHand(mechanic).some(isLate)) return false;
  return timeUntilFree(mechanic, now, settings) <= settings.freeSoon;
}

// True when this mechanic's current job is allowed to pause for the quick job.
export function canPauseFor(quickJob, mechanic, now, settings) {
  const longJob = mechanic.currentJob;
  return (
    mechanic.onDuty &&
    hasSkills(mechanic, quickJob) &&
    mechanic.pausedJob === null &&
    longJob?.status === 'IN_PROGRESS' &&
    longJob.estimate >= settings.longJobMin &&
    now - longJob.resumedAt >= settings.minWorkGap &&
    budgetLeft(longJob, settings) >= quickJob.estimate + settings.changeover
  );
}

// The pause minutes a job still has. Below zero when a quick job took longer than planned.
export function budgetLeft(job, settings) {
  return interruptionBudget(job, settings) - job.pausedMinutes;
}

function canBeAsked(mechanic, now) {
  const coolingDown = mechanic.cooldownUntil !== null && now < mechanic.cooldownUntil;
  return mechanic.promptJobId === null && !coolingDown;
}

// ---- 4. When everything will be ready

// The work done on a job up to now, without its pauses.
export function workedSoFar(job, now) {
  const runningFor = job.status === 'IN_PROGRESS' ? now - job.resumedAt : 0;
  return job.workedMinutes + runningFor;
}

// The work a job still needs. A job past its estimate is not finished yet, so it counts as
// needing a few more minutes.
export function remainingMinutes(job, now, settings) {
  return Math.max(job.estimate - workedSoFar(job, now), settings.overrunFloor);
}

// Minutes until the mechanic has finished the current job and any paused job behind it.
export function timeUntilFree(mechanic, now, settings) {
  return jobsInHand(mechanic).reduce(
    (total, job) => total + remainingMinutes(job, now, settings),
    0,
  );
}

function jobsInHand(mechanic) {
  return [mechanic.currentJob, mechanic.pausedJob].filter((job) => job !== null);
}

// Plays the waiting jobs forward: the mechanic who is free first takes their next job, again
// and again. Returns [{ job, mechanic, start, end }] in starting order. A job that nobody on
// duty can do is not in the list.
export function forecast(queue, mechanics, now, settings, pick = pickNextJob) {
  let waiting = queue;
  let working = mechanics
    .filter((mechanic) => mechanic.onDuty)
    .map((mechanic) => ({ mechanic, freeAt: now + timeUntilFree(mechanic, now, settings) }));
  const plan = [];

  while (waiting.length > 0 && working.length > 0) {
    const next = working.reduce((first, one) => (one.freeAt < first.freeAt ? one : first));
    const job = pick(next.mechanic, waiting, next.freeAt, settings);
    if (!job) {
      working = working.filter((one) => one !== next);
      continue;
    }
    const start = next.freeAt;
    next.freeAt = start + job.estimate;
    plan.push({ job, mechanic: next.mechanic, start, end: next.freeAt });
    waiting = waiting.filter((other) => other !== job);
  }
  return plan;
}

// The range shown to the customer: long jobs may be paused, and every job may run a bit late.
export function readyRange(job, readyAt, settings) {
  return {
    from: readyAt,
    to: readyAt + interruptionBudget(job, settings) + settings.quoteBuffer,
  };
}

// ---- 5. Better estimates over time

// Moves a service's estimate a step towards the time it really took. The actual time is
// limited to between half and twice the old estimate, so one odd job cannot spoil it.
export function learnEstimate(oldEstimate, actual, settings) {
  const limited = Math.min(Math.max(actual, oldEstimate / 2), oldEstimate * 2);
  const learned = settings.learningRate * limited + (1 - settings.learningRate) * oldEstimate;
  return Math.max(Math.round(learned), 1);
}
