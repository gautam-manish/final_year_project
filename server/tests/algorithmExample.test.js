// The example worked by hand in docs/algorithm.md. If this fails, correct the page as well.
import { expect, it } from 'vitest';
import {
  findInterruption,
  forecast,
  rankJobs,
  readyRange,
} from '../src/scheduler/scheduler.js';
import { at, makeJob, makeMechanic, makeRunningJob, settings } from './schedulerHelpers.js';

const long = makeRunningJob(180, '10:00');
const m1 = makeMechanic(1, { currentJob: long });
const m2 = makeMechanic(2, { currentJob: makeRunningJob(45, '10:00') });
const jobA = makeJob(120, '10:05');
const jobC = makeJob(40, '10:20');
const jobB = makeJob(15, '10:30');

it('10:30 asks nobody to pause, because M2 is free in 15 minutes', () => {
  expect(findInterruption([jobA, jobC, jobB], [m1, m2], at('10:30'), settings)).toBeNull();
});

it('10:45 scores the three jobs and forecasts them', () => {
  const m2Free = { ...m2, currentJob: null };
  const ranked = rankJobs(m2Free, [jobA, jobC, jobB], at('10:45'), settings);
  expect(ranked.map(({ job, score }) => [job, Number(score.toFixed(2))])).toEqual([
    [jobB, 2],
    [jobC, 1.63],
    [jobA, 1.33],
  ]);

  const plan = forecast([jobA, jobC, jobB], [m1, m2Free], at('10:45'), settings);
  expect(plan.map(({ job, start, end }) => [job, start, end])).toEqual([
    [jobB, at('10:45'), at('11:00')],
    [jobC, at('11:00'), at('11:40')],
    [jobA, at('11:40'), at('13:40')],
  ]);
  expect(readyRange(jobA, at('13:40'), settings).to).toBe(at('14:19'));
});

it('11:10 asks M1 to pause for job D', () => {
  const m2OnJobC = { ...m2, currentJob: makeRunningJob(40, '11:00') };
  const jobD = makeJob(20, '11:10');
  const found = findInterruption([jobA, jobD], [m1, m2OnJobC], at('11:10'), settings);
  expect(found).toEqual({ quickJob: jobD, mechanic: m1 });
});
