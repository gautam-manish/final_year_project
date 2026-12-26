// Short ways to write jobs, mechanics and clock times in the scheduler tests.
import { defaultSettings } from '../src/scheduler/defaultSettings.js';

export const settings = defaultSettings;

let jobCount = 0;

// at('10:45') is the working minute of that clock time on the first day: 105.
export function at(clockTime) {
  const [hours, minutes] = clockTime.split(':').map(Number);
  return hours * 60 + minutes - 9 * 60;
}

export function makeJob(estimate, arrivedAt, changes = {}) {
  jobCount += 1;
  return {
    id: jobCount,
    jobNumber: `GF-${String(jobCount).padStart(4, '0')}`,
    status: 'READY',
    estimate,
    skills: ['general'],
    arrivedAt: at(arrivedAt),
    deadline: null,
    resumedAt: null,
    workedMinutes: 0,
    pausedMinutes: 0,
    ...changes,
  };
}

export function makeRunningJob(estimate, startedAt, changes = {}) {
  return makeJob(estimate, startedAt, {
    status: 'IN_PROGRESS',
    resumedAt: at(startedAt),
    ...changes,
  });
}

export function makeMechanic(id, changes = {}) {
  return {
    id,
    skills: ['general', 'engine', 'electrical'],
    onDuty: true,
    currentJob: null,
    pausedJob: null,
    promptJobId: null,
    cooldownUntil: null,
    ...changes,
  };
}
