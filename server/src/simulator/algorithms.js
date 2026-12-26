// The four algorithms that are compared. They differ only in how the next job is picked and in
// whether a long job may pause. HRRN uses the very function of the live scheduler.
import { compareArrival, pickNextJob } from '../scheduler/scheduler.js';

// First Come First Served: the job that has been here longest.
function pickFirstArrival(mechanic, queue) {
  return [...queue].sort(compareArrival)[0] ?? null;
}

// Shortest Job First: the smallest estimate.
function pickShortest(mechanic, queue) {
  return [...queue].sort((a, b) => a.estimate - b.estimate || compareArrival(a, b))[0] ?? null;
}

export const algorithms = [
  { key: 'FCFS', name: 'First Come First Served', pick: pickFirstArrival, interrupts: false },
  { key: 'SJF', name: 'Shortest Job First', pick: pickShortest, interrupts: false },
  { key: 'HRRN', name: 'HRRN', pick: pickNextJob, interrupts: false },
  { key: 'HRRN_INTERRUPT', name: 'HRRN with interruptions', pick: pickNextJob, interrupts: true },
];
