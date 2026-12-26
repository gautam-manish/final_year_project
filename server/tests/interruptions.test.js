// When a long job may pause for a quick one. Numbers in the names are those of section 12.
import { describe, expect, it } from 'vitest';
import {
  assignFreeMechanics,
  budgetLeft,
  findInterruption,
  timeUntilFree,
} from '../src/scheduler/scheduler.js';
import { at, makeJob, makeMechanic, makeRunningJob, settings } from './schedulerHelpers.js';

const busyFor = (estimate, id = 1, changes = {}) =>
  makeMechanic(id, { currentJob: makeRunningJob(estimate, '10:00'), ...changes });

const ask = (queue, mechanics, clockTime, changedSettings = settings) =>
  findInterruption(queue, mechanics, at(clockTime), changedSettings);

describe('5. the day with three quick jobs', () => {
  const noChangeover = { ...settings, changeover: 0 };

  // The same long job after a pause: what it had worked, how long it paused, when it resumed.
  const afterPause = (mechanic, workedMinutes, pausedMinutes, resumedAt) => ({
    ...mechanic,
    currentJob: { ...mechanic.currentJob, workedMinutes, pausedMinutes, resumedAt: at(resumedAt) },
  });

  const m1 = busyFor(180, 1);
  const m2 = busyFor(120, 2);
  const m1After = afterPause(m1, 45, 20, '11:05');
  const m2After = afterPause(m2, 80, 15, '11:35');

  it('10:40 asks M1, who has the most budget left', () => {
    const quickJob = makeJob(20, '10:40');
    expect(budgetLeft(m1.currentJob, settings)).toBe(36);
    expect(budgetLeft(m2.currentJob, settings)).toBe(24);
    expect(ask([quickJob], [m1, m2], '10:40', noChangeover)).toEqual({ quickJob, mechanic: m1 });
  });

  it('11:20 asks M2, because M1 resumed only 15 minutes ago', () => {
    const quickJob = makeJob(15, '11:20');
    const found = ask([quickJob], [m1After, m2], '11:20', noChangeover);
    expect(found).toEqual({ quickJob, mechanic: m2 });
  });

  it('11:50 asks nobody, because the budgets left are too small', () => {
    expect(budgetLeft(m1After.currentJob, settings)).toBe(16);
    expect(budgetLeft(m2After.currentJob, settings)).toBe(9);
    expect(ask([makeJob(20, '11:50')], [m1After, m2After], '11:50', noChangeover)).toBeNull();
  });

  it('M2 finishes at 12:15 and takes the waiting job; M1 finishes at 13:20', () => {
    expect(at('11:50') + timeUntilFree(m2After, at('11:50'), settings)).toBe(at('12:15'));
    expect(at('11:50') + timeUntilFree(m1After, at('11:50'), settings)).toBe(at('13:20'));
    const m2Free = { ...m2After, currentJob: null };
    const job = makeJob(20, '11:50');
    const assignments = assignFreeMechanics([job], [m1After, m2Free], at('12:15'), settings);
    expect(assignments).toEqual([{ mechanic: m2Free, job }]);
  });
});

describe('when nobody is asked', () => {
  const quickJob = makeJob(15, '10:40');

  it('6. a suitable mechanic is free in 15 minutes or less', () => {
    const soonFree = busyFor(55, 2); // free at 10:55
    expect(ask([quickJob], [busyFor(180), soonFree], '10:40')).toBeNull();
    expect(ask([quickJob], [busyFor(180), soonFree], '10:39')).not.toBeNull();
  });

  it('a job past its estimate counts as free soon for 15 more minutes, then no longer', () => {
    const late = busyFor(40, 2); // should have ended at 10:40
    const askAt = (clockTime) => ask([quickJob], [busyFor(180), late], clockTime);
    expect(askAt('10:54')).toBeNull();
    expect(askAt('10:55')).toBeNull();
    expect(askAt('10:56')).toMatchObject({ quickJob, mechanic: { id: 1 } });
  });

  it('a paused job far past its estimate is not believed either', () => {
    const paused = (workedMinutes) =>
      makeMechanic(2, {
        currentJob: makeRunningJob(15, '10:30'),
        pausedJob: makeJob(60, '09:00', { status: 'PAUSED', workedMinutes }),
      });
    expect(ask([quickJob], [busyFor(180), paused(75)], '10:40')).toBeNull();
    expect(ask([quickJob], [busyFor(180), paused(76)], '10:40')?.mechanic.id).toBe(1);
  });

  it('a mechanic who is free soon but lacks the skill does not count', () => {
    const wrongSkill = busyFor(55, 2, { skills: ['paint'] });
    expect(ask([quickJob], [busyFor(180), wrongSkill], '10:40')).not.toBeNull();
  });

  it('a mechanic with a paused job is not free soon and cannot pause again', () => {
    const pausedJob = makeJob(180, '09:00', { status: 'PAUSED', workedMinutes: 30 });
    const alreadyPaused = busyFor(45, 2, { pausedJob });
    expect(ask([quickJob], [alreadyPaused], '10:40')).toBeNull();
    expect(ask([quickJob], [busyFor(180), alreadyPaused], '10:40')?.mechanic.id).toBe(1);
  });

  it('nobody has the skill for the quick job', () => {
    const paint = makeJob(15, '10:40', { skills: ['paint'] });
    expect(ask([paint], [busyFor(180)], '10:40')).toBeNull();
  });

  it('the running job is short, not started, or started too recently', () => {
    expect(ask([quickJob], [busyFor(59)], '10:35')).toBeNull();
    const assigned = makeJob(180, '09:00', { status: 'ASSIGNED' });
    expect(ask([quickJob], [makeMechanic(1, { currentJob: assigned })], '10:40')).toBeNull();
    expect(ask([quickJob], [busyFor(180)], '10:29')).toBeNull();
    expect(ask([quickJob], [busyFor(180)], '10:30')).not.toBeNull();
  });

  it('the budget does not cover the quick job and the changeover', () => {
    const quickest = makeJob(20, '10:40');
    expect(ask([quickest], [busyFor(120)], '10:40')).toBeNull(); // budget 24, needs 25
    expect(ask([quickest], [busyFor(125)], '10:40')).not.toBeNull(); // budget 25
  });

  it('the mechanic declined a short time ago', () => {
    const declined = busyFor(180, 1, { cooldownUntil: at('10:50') });
    expect(ask([quickJob], [declined], '10:49')).toBeNull();
    expect(ask([quickJob], [declined], '10:50')).not.toBeNull();
  });
});

describe('open prompts', () => {
  it('does not ask a second mechanic about the same job', () => {
    const quickJob = makeJob(15, '10:40');
    const asked = busyFor(180, 1, { promptJobId: quickJob.id });
    expect(ask([quickJob], [asked, busyFor(180, 2)], '10:40')).toBeNull();
  });

  it('asks another mechanic about another quick job', () => {
    const [first, second] = [makeJob(15, '10:35'), makeJob(15, '10:40')];
    const asked = busyFor(180, 1, { promptJobId: first.id });
    const found = ask([first, second], [asked, busyFor(180, 2)], '10:40');
    expect(found.quickJob).toBe(second);
    expect(found.mechanic.id).toBe(2);
  });

  it('gives the quick job to a mechanic who becomes free while the prompt is open', () => {
    const quickJob = makeJob(15, '10:40');
    const asked = busyFor(180, 1, { promptJobId: quickJob.id });
    const free = makeMechanic(2);
    const assignments = assignFreeMechanics([quickJob], [asked, free], at('10:42'), settings);
    expect(assignments).toEqual([{ mechanic: free, job: quickJob }]);
  });
});
