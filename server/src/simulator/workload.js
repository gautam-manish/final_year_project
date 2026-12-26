// Makes the jobs of one simulated week. The numbers are those of section 11 of the spec.
import { createRandom, randomInteger } from './random.js';

export const MECHANIC_COUNT = 2;
export const WORKLOAD_MINUTES = 5 * 9 * 60; // five working days of nine hours

const JOB_GROUPS = [
  { group: 'QUICK', share: 0.45, min: 10, max: 20 },
  { group: 'MEDIUM', share: 0.35, min: 30, max: 50 },
  { group: 'LONG', share: 0.2, min: 120, max: 240 },
];

// The real time of a job is its estimate times a random factor in this range.
const ACTUAL_FACTOR = { min: 0.8, max: 1.3 };

// Returns the jobs in order of arrival. `load` is how busy the mechanics should be, such as 0.85.
export function createWorkload(seed, load) {
  const random = createRandom(seed);
  const averageGap = averageWorkPerJob() / (MECHANIC_COUNT * load);
  const jobs = [];

  let arrival = randomGap(random, averageGap);
  while (arrival < WORKLOAD_MINUTES) {
    jobs.push(createJob(random, jobs.length + 1, Math.floor(arrival)));
    arrival += randomGap(random, averageGap);
  }
  return jobs;
}

function createJob(random, number, arrivedAt) {
  const { group, min, max } = pickGroup(random);
  const estimate = randomInteger(random, min, max);
  const factor = ACTUAL_FACTOR.min + random() * (ACTUAL_FACTOR.max - ACTUAL_FACTOR.min);
  return {
    id: number,
    jobNumber: `SIM-${String(number).padStart(4, '0')}`,
    group,
    estimate,
    actual: Math.round(estimate * factor), // the scheduler never looks at this
    arrivedAt,
  };
}

function pickGroup(random) {
  let left = random();
  for (const group of JOB_GROUPS) {
    if (left < group.share) return group;
    left -= group.share;
  }
  return JOB_GROUPS.at(-1);
}

// The time until the next arrival. This formula (the exponential distribution) is the usual
// one for customers who come independently: many short gaps and a few long ones.
function randomGap(random, averageGap) {
  return -Math.log(1 - random()) * averageGap;
}

function averageWorkPerJob() {
  const averageEstimate = JOB_GROUPS.reduce(
    (sum, { share, min, max }) => sum + (share * (min + max)) / 2,
    0,
  );
  return (averageEstimate * (ACTUAL_FACTOR.min + ACTUAL_FACTOR.max)) / 2;
}
