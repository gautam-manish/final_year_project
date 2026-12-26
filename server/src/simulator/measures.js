// Turns the finished jobs of one run into the numbers of the comparison. Times are in minutes.
import { MECHANIC_COUNT, WORKLOAD_MINUTES } from './workload.js';

export function measure({ jobs, busyMinutes }) {
  const quickJobs = jobs.filter((job) => job.group === 'QUICK');
  const longJobs = jobs.filter((job) => job.group === 'LONG');
  return {
    averageWait: average(jobs.map(waitOf)),
    averageWaitQuick: average(quickJobs.map(waitOf)),
    averageWaitLong: average(longJobs.map(waitOf)),
    turnaroundLong: average(longJobs.map((job) => job.finishedAt - job.arrivedAt)),
    longestWait: Math.max(...jobs.map(waitOf)),
    forecastError: average(jobs.map((job) => Math.abs(job.finishedAt - job.forecastEnd))),
    utilisation: busyMinutes / (MECHANIC_COUNT * WORKLOAD_MINUTES),
  };
}

// The average, or null for an empty list: a run without long jobs has no long wait to report.
export function average(numbers) {
  if (numbers.length === 0) return null;
  return numbers.reduce((sum, number) => sum + number, 0) / numbers.length;
}

// From arrival to the first start. Later pauses count in the turnaround, not here.
function waitOf(job) {
  return job.startedAt - job.arrivedAt;
}
