// Test 5 of the specification through the real API, with a clock moved by the test.
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { startDatabase, stopDatabase } from './helpers.js';
import { answer, clock, openGarage, press, time, workOf } from './liveSchedulerHelpers.js';

let garage;
let long180;
let long120;
let quick;

beforeAll(async () => {
  await startDatabase();
  garage = await openGarage({ changeover: 0 });
});

afterAll(async () => {
  vi.useRealTimers();
  await stopDatabase();
});

const jobOf = async (job) => (await garage.manager.get(`/api/jobs/${job._id}`)).body;

it('10:00 gives the two long jobs to the two mechanics', async () => {
  long180 = await garage.register(180);
  long120 = await garage.register(120);
  await press(garage.ramesh, 'start');
  await press(garage.sita, 'start');
  expect((await workOf(garage.ramesh)).current._id).toBe(long180._id);
  expect((await workOf(garage.sita)).current._id).toBe(long120._id);
});

it('10:40 asks Ramesh, who needs 5 minutes', async () => {
  await clock('10:40');
  quick = await garage.register(20);
  const { prompt } = await workOf(garage.ramesh);
  expect(prompt).toMatchObject({ budgetLeft: 36, canAskLater: true });
  expect(prompt.quickJob._id).toBe(quick._id);
  expect((await workOf(garage.sita)).prompt).toBeNull();

  expect((await answer(garage.ramesh, 'LATER')).body.prompt).toBeNull();
});

it('10:45 asks once more, without the five minutes, and Ramesh pauses', async () => {
  await clock('10:45');
  expect((await workOf(garage.ramesh)).prompt.canAskLater).toBe(false);
  expect((await answer(garage.ramesh, 'LATER')).status).toBe(409);

  const { body } = await answer(garage.ramesh, 'ACCEPT');
  expect(body.current).toMatchObject({ _id: quick._id, status: 'IN_PROGRESS' });
  expect(body.paused).toMatchObject({ _id: long180._id, workedMinutes: 45 });
});

it('draws the day with the pause under the quick job', async () => {
  await clock('10:50');
  const { mechanics, dayStart, dayEnd } = (await garage.manager.get('/api/queue')).body;
  const iso = (clockTime) => time(clockTime).toISOString();
  expect([dayStart, dayEnd]).toEqual([iso('09:00'), iso('18:00')]);
  expect(mechanics[0].paused._id).toBe(long180._id);
  expect(mechanics[0].bars.map(({ job, kind, from, to }) => [job._id, kind, from, to])).toEqual([
    [long180._id, 'WORK', iso('10:00'), iso('10:45')],
    [quick._id, 'WORK', iso('10:45'), iso('10:50')],
    [long180._id, 'PAUSE', iso('10:45'), iso('11:05')],
    [quick._id, 'FORECAST', iso('10:50'), iso('11:05')],
    [long180._id, 'FORECAST', iso('11:05'), iso('13:20')],
  ]);
});

it('11:05 brings Ramesh back to the long job', async () => {
  await clock('11:05');
  const early = await garage.ramesh.post(`/api/jobs/${long180._id}/resume`);
  expect(early.body.error.code).toBe('FINISH_FIRST');
  await press(garage.ramesh, 'done');
  await press(garage.ramesh, 'resume');
  expect(await jobOf(long180)).toMatchObject({ status: 'IN_PROGRESS', pausedMinutes: 20 });
});

it('11:20 asks Sita, because Ramesh resumed 15 minutes ago', async () => {
  await clock('11:20');
  await garage.register(15);
  expect((await workOf(garage.ramesh)).prompt).toBeNull();
  await answer(garage.sita, 'ACCEPT');
  await clock('11:35');
  await press(garage.sita, 'done');
  await press(garage.sita, 'resume');
});

it('11:50 asks nobody, because the budgets are used up', async () => {
  await clock('11:50');
  quick = await garage.register(20);
  for (const minute of ['11:50', '12:00', '12:14']) {
    await clock(minute);
    expect((await workOf(garage.ramesh)).prompt).toBeNull();
    expect((await workOf(garage.sita)).prompt).toBeNull();
  }
});

it('12:15 to 13:20 finishes everything at the expected times', async () => {
  await clock('12:15');
  await press(garage.sita, 'done');
  expect((await workOf(garage.sita)).current._id).toBe(quick._id);
  await press(garage.sita, 'start');
  await clock('12:35');
  await press(garage.sita, 'done');
  await clock('13:20');
  await press(garage.ramesh, 'done');

  expect(await jobOf(long180)).toMatchObject({ workedMinutes: 180, pausedMinutes: 20 });
  expect(await jobOf(long120)).toMatchObject({ workedMinutes: 120, pausedMinutes: 15 });
  expect(await jobOf(quick)).toMatchObject({ status: 'DONE', workedMinutes: 20 });

  const { bars } = (await garage.manager.get('/api/queue')).body.mechanics[0];
  expect(bars.map((bar) => bar.kind)).toEqual(['DONE', 'PAUSE', 'DONE', 'DONE']);
});
