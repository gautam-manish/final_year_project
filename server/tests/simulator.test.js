import { describe, expect, it } from 'vitest';
import { defaultSettings as settings } from '../src/scheduler/defaultSettings.js';
import { algorithms } from '../src/simulator/algorithms.js';
import { compareAlgorithms } from '../src/simulator/compareAlgorithms.js';
import { measure } from '../src/simulator/measures.js';
import { simulate } from '../src/simulator/simulate.js';
import { createWorkload } from '../src/simulator/workload.js';

const [fcfs, sjf, hrrn, hrrnInterrupt] = algorithms;

function workloadOf(...jobs) {
  return jobs.map(([group, estimate, arrivedAt], index) => ({
    id: index + 1,
    jobNumber: `SIM-${index + 1}`,
    group,
    estimate,
    actual: estimate,
    arrivedAt,
  }));
}

const startsOf = (workload, algorithm) => {
  const { jobs } = simulate(workload, algorithm, settings);
  return Object.fromEntries(jobs.map((job) => [job.id, job.startedAt]));
};

describe('the workload', () => {
  it('is the same for the same seed and different for another seed', () => {
    expect(createWorkload(7, 0.85)).toEqual(createWorkload(7, 0.85));
    expect(createWorkload(7, 0.85)).not.toEqual(createWorkload(8, 0.85));
  });

  it('has about the planned mix and the planned amount of work', () => {
    const jobs = Array.from({ length: 200 }, (_, i) => createWorkload(i + 1, 0.85)).flat();
    const share = (group) => jobs.filter((job) => job.group === group).length / jobs.length;
    expect(share('QUICK')).toBeCloseTo(0.45, 1);
    expect(share('LONG')).toBeCloseTo(0.2, 1);
    const work = jobs.reduce((sum, job) => sum + job.actual, 0);
    expect(work / (200 * 2 * 2700)).toBeCloseTo(0.85, 1);
  });
});

describe('one simulation', () => {
  // Both mechanics are busy until 200, and three jobs wait for them.
  const workload = workloadOf(
    ['LONG', 200, 0],
    ['LONG', 200, 0],
    ['LONG', 150, 10],
    ['MEDIUM', 40, 100],
    ['QUICK', 10, 195],
  );

  it('starts jobs in the order of each algorithm', () => {
    expect(startsOf(workload, fcfs)).toMatchObject({ 3: 200, 4: 200, 5: 240 });
    expect(startsOf(workload, sjf)).toMatchObject({ 5: 200, 4: 200, 3: 210 });
    expect(startsOf(workload, hrrn)).toMatchObject({ 4: 200, 3: 200, 5: 240 });
  });

  it('pauses a long job for a quick one and counts the changeover', () => {
    const jobs = workloadOf(['LONG', 200, 0], ['LONG', 180, 0], ['QUICK', 10, 60]);
    const { jobs: finished } = simulate(jobs, hrrnInterrupt, settings);
    const [quick, , long] = finished; // the 180-minute job is second
    expect(quick).toMatchObject({ id: 3, startedAt: 65, finishedAt: 75 });
    expect(long).toMatchObject({ id: 1, pausedMinutes: 15, finishedAt: 215 });
  });

  it('finishes every job once and does not change the workload', () => {
    const jobs = createWorkload(3, 0.95);
    const before = structuredClone(jobs);
    for (const algorithm of algorithms) {
      const { jobs: finished } = simulate(jobs, algorithm, settings);
      expect(new Set(finished.map((job) => job.id)).size).toBe(jobs.length);
      for (const job of finished) {
        expect(job.finishedAt - job.startedAt).toBe(job.actual + job.pausedMinutes);
      }
    }
    expect(jobs).toEqual(before);
  });

  it('measures waits, turnaround and utilisation', () => {
    const jobs = workloadOf(['LONG', 100, 0], ['LONG', 100, 0], ['QUICK', 20, 40]);
    expect(measure(simulate(jobs, fcfs, settings))).toEqual({
      averageWait: 20,
      averageWaitQuick: 60,
      averageWaitLong: 0,
      turnaroundLong: 100,
      longestWait: 60,
      forecastError: 0,
      utilisation: 220 / 5400,
    });
  });
});

describe('the comparison', () => {
  it('gives one line for each algorithm and repeats exactly', () => {
    const options = { load: 0.85, runs: 3, settings };
    const results = compareAlgorithms(options);
    expect(results.map((line) => line.algorithm)).toEqual([
      'FCFS',
      'SJF',
      'HRRN',
      'HRRN_INTERRUPT',
    ]);
    expect(compareAlgorithms(options)).toEqual(results);
  });
});
