// Choosing jobs and mechanics, and the forecast. Numbers in the names are those of section 12.
import { describe, expect, it } from 'vitest';
import {
  assignFreeMechanics,
  forecast,
  learnEstimate,
  pickNextJob,
  rankJobs,
  readyRange,
  scoreOf,
  timeUntilFree,
} from '../src/scheduler/scheduler.js';
import { at, makeJob, makeMechanic, makeRunningJob, settings } from './schedulerHelpers.js';

const pick = (queue, clockTime, mechanic = makeMechanic(1)) =>
  pickNextJob(mechanic, queue, at(clockTime), settings);

describe('choosing the next job', () => {
  it('1. scores jobs by waiting time and estimate', () => {
    const long = makeJob(180, '10:00');
    const medium = makeJob(45, '10:35');
    expect(scoreOf(long, at('10:45'))).toBe(1.25);
    expect(scoreOf(medium, at('10:45'))).toBeCloseTo(1.22, 2);
    expect(pick([medium, long], '10:45')).toBe(long);
  });

  it('2. lets a long job win once it has waited long enough', () => {
    const long = makeJob(180, '10:00');
    const quick = makeJob(15, '12:50');
    expect(scoreOf(long, at('13:00'))).toBe(2);
    expect(scoreOf(quick, at('13:00'))).toBeCloseTo(1.67, 2);
    expect(pick([quick, long], '13:00')).toBe(long);
  });

  it('3. puts a job first when its deadline is close', () => {
    const quick = makeJob(15, '10:45');
    const medium = makeJob(45, '10:50');
    const mediumWithDeadline = { ...medium, deadline: at('11:40') };
    expect(pick([quick, mediumWithDeadline], '11:00')).toBe(mediumWithDeadline);
    expect(pick([quick, medium], '11:00')).toBe(quick);
  });

  it('takes the job with the earliest latest start when several deadlines are close', () => {
    const missed = makeJob(30, '10:00', { deadline: at('10:50') });
    const close = makeJob(30, '09:00', { deadline: at('11:30') });
    expect(pick([close, missed], '11:00')).toBe(missed);
  });

  it('keeps time for the interruption budget of a long job with a deadline', () => {
    const long = makeJob(100, '09:00', { deadline: at('12:00') }); // latest start 10:00
    const quick = makeJob(10, '09:00');
    expect(pick([quick, long], '09:59')).toBe(quick);
    expect(pick([quick, long], '10:00')).toBe(long);
  });

  it('breaks a tie by arrival and then by job number', () => {
    const later = makeJob(20, '09:20', { jobNumber: 'GF-0001' }); // both score 2 at 09:40
    const earlier = makeJob(40, '09:00', { jobNumber: 'GF-0009' });
    expect(pick([later, earlier], '09:40')).toBe(earlier);

    const second = makeJob(20, '09:00', { jobNumber: 'GF-0003' });
    const first = makeJob(20, '09:00', { jobNumber: 'GF-0002' });
    expect(pick([second, first], '09:40')).toBe(first);
  });

  it('8. never gives a mechanic a job that needs a skill they lack', () => {
    const engineJob = makeJob(180, '09:00', { skills: ['general', 'engine'] });
    const electrician = makeMechanic(1, { skills: ['general', 'electrical'] });
    expect(pick([engineJob], '12:00', electrician)).toBeNull();
    const queue = [engineJob];
    expect(assignFreeMechanics(queue, [electrician], at('12:00'), settings)).toEqual([]);
  });

  it('leaves out jobs that are not ready', () => {
    const noParts = makeJob(15, '09:00', { status: 'WAITING_PARTS' });
    expect(rankJobs(makeMechanic(1), [noParts], at('10:00'), settings)).toEqual([]);
  });
});

describe('giving work to free mechanics', () => {
  it('gives one job to the first of two free mechanics', () => {
    const job = makeJob(15, '10:00');
    const [first, second] = [makeMechanic(1), makeMechanic(2)];
    const assignments = assignFreeMechanics([job], [first, second], at('10:00'), settings);
    expect(assignments).toEqual([{ mechanic: first, job }]);
  });

  it('7. gives nothing to a mechanic who must return to a paused job', () => {
    const paused = makeJob(180, '09:00', { status: 'PAUSED', workedMinutes: 45 });
    const mechanic = makeMechanic(1, { pausedJob: paused });
    const queue = [makeJob(15, '09:00')];
    expect(assignFreeMechanics(queue, [mechanic], at('12:00'), settings)).toEqual([]);
  });

  it('gives nothing to a mechanic who is off duty', () => {
    const mechanic = makeMechanic(1, { onDuty: false });
    const queue = [makeJob(15, '09:00')];
    expect(assignFreeMechanics(queue, [mechanic], at('10:00'), settings)).toEqual([]);
    expect(forecast(queue, [mechanic], at('10:00'), settings)).toEqual([]);
  });
});

describe('the forecast', () => {
  it('4. shares one queue between two mechanics', () => {
    const m1 = makeMechanic(1);
    const m2 = makeMechanic(2, { currentJob: makeRunningJob(45, '10:00') });
    const jobB = makeJob(15, '10:05');
    const jobC = makeJob(20, '10:10');
    const repairA = makeJob(180, '10:00'); // keeps the arrival time of its diagnosis

    const plan = forecast([repairA, jobB, jobC], [m1, m2], at('10:30'), settings);

    expect(plan).toEqual([
      { job: jobB, mechanic: m1, start: at('10:30'), end: at('10:45') },
      { job: jobC, mechanic: m1, start: at('10:45'), end: at('11:05') },
      { job: repairA, mechanic: m2, start: at('10:45'), end: at('13:45') },
    ]);
  });

  it('counts the paused job in the time until a mechanic is free', () => {
    const mechanic = makeMechanic(1, {
      currentJob: makeRunningJob(20, '10:45'),
      pausedJob: makeJob(180, '10:00', { status: 'PAUSED', workedMinutes: 45 }),
    });
    expect(timeUntilFree(mechanic, at('10:55'), settings)).toBe(10 + 135);
  });

  it('counts the whole estimate of a job that is assigned but not started', () => {
    const mechanic = makeMechanic(1, { currentJob: makeJob(40, '10:00', { status: 'ASSIGNED' }) });
    expect(timeUntilFree(mechanic, at('11:00'), settings)).toBe(40);
  });

  it('expects a few more minutes when a job runs past its estimate', () => {
    const mechanic = makeMechanic(1, { currentJob: makeRunningJob(30, '10:00') });
    expect(timeUntilFree(mechanic, at('11:00'), settings)).toBe(settings.overrunFloor);
  });

  it('leaves out a job nobody can do and still plans the others', () => {
    const paint = makeJob(30, '09:00', { skills: ['paint'] });
    const normal = makeJob(30, '09:30');
    const plan = forecast([paint, normal], [makeMechanic(1)], at('10:00'), settings);
    expect(plan.map((line) => line.job)).toEqual([normal]);
  });

  it('adds the interruption budget and the buffer to the range of a long job', () => {
    expect(readyRange(makeJob(180, '10:00'), 500, settings)).toEqual({ from: 500, to: 551 });
    expect(readyRange(makeJob(20, '10:00'), 500, settings)).toEqual({ from: 500, to: 515 });
  });
});

describe('learning better estimates', () => {
  it('9. moves the estimate towards the actual time', () => {
    expect(learnEstimate(40, 50, settings)).toBe(43);
  });

  it('limits an odd job to half or twice the old estimate', () => {
    expect(learnEstimate(40, 400, settings)).toBe(52);
    expect(learnEstimate(40, 1, settings)).toBe(34);
  });
});
