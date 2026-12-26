// The example worked by hand in docs/algorithm.md. If this fails, correct the page as well.
import { expect, it } from 'vitest';
import {
  budgetLeft,
  findInterruption,
  forecast,
  rankJobs,
  readyRange,
  remainingMinutes,
  scoreOf,
  workedSoFar,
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
  expect(scoreOf(jobA, at('11:00'))).toBeCloseTo(1.46, 2);
  expect(scoreOf(jobC, at('11:00'))).toBe(2);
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
  expect(workedSoFar(long, at('11:10'))).toBe(70);
  expect(budgetLeft(long, settings)).toBe(36);
});

it('11:35 M1 is back at the long job, which now ends at 13:25', () => {
  const resumed = { ...long, workedMinutes: 70, pausedMinutes: 25, resumedAt: at('11:35') };
  expect(at('11:35') + remainingMinutes(resumed, at('11:35'), settings)).toBe(at('13:25'));
  expect(budgetLeft(resumed, settings)).toBe(11);
});
