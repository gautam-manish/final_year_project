// Test 4 of the specification through the real API, with a clock moved by the test.
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { startDatabase, stopDatabase } from './helpers.js';
import { clock, openGarage, press, time, workOf } from './liveSchedulerHelpers.js';

let garage;
let diagnosis;
let job45;
let jobB;
let jobC;
let repair;

beforeAll(async () => {
  await startDatabase();
  garage = await openGarage();
});

afterAll(async () => {
  vi.useRealTimers();
  await stopDatabase();
});

const jobOf = async (job) => (await garage.manager.get(`/api/jobs/${job._id}`)).body;
const currentOf = async (mechanic) => (await workOf(mechanic)).current?._id;

it('10:00 gives the diagnosis to Ramesh and the 45-minute job to Sita', async () => {
  const body = { vehicle: garage.car.id, needsDiagnosis: true, reportedProblem: 'Strange noise' };
  diagnosis = (await garage.manager.post('/api/jobs').send(body)).body;
  job45 = await garage.register(45);
  expect(await currentOf(garage.ramesh)).toBe(diagnosis._id);
  expect(await currentOf(garage.sita)).toBe(job45._id);
  await press(garage.ramesh, 'start');
  await press(garage.sita, 'start');
});

it('10:05 and 10:10 put B and C in the queue', async () => {
  await clock('10:05');
  jobB = await garage.register(15);
  await clock('10:10');
  jobC = await garage.register(20);
  expect((await jobOf(jobB)).status).toBe('READY');
  expect((await jobOf(jobC)).status).toBe('READY');
});

it('10:30 the diagnosis finds a repair, Ramesh gets B and the customer approves', async () => {
  await clock('10:30');
  const found = await garage.ramesh.post(`/api/jobs/${diagnosis._id}/diagnosis`).send({
    repairNeeded: true,
    diagnosisNotes: 'The gearbox is worn.',
    estimateMinutes: 180,
    requiredSkills: ['general'],
    labourPrice: 200000,
    parts: [],
  });
  expect(found.status).toBe(200);
  expect(await currentOf(garage.ramesh)).toBe(jobB._id);
  await press(garage.ramesh, 'start');

  const { items } = (await garage.manager.get('/api/jobs?status=WAITING_APPROVAL')).body;
  repair = items[0];
  const approved = await garage.manager.post(`/api/jobs/${repair._id}/approve`);
  expect(approved.body.status).toBe('READY');
});

it('10:45 gives C to Ramesh and the repair to Sita', async () => {
  await clock('10:45');
  await press(garage.ramesh, 'done');
  expect(await currentOf(garage.ramesh)).toBe(jobC._id);
  await press(garage.sita, 'done');
  // Sita did not do the diagnosis, so her page must tell her what Ramesh found.
  expect((await workOf(garage.sita)).current).toMatchObject({
    _id: repair._id,
    diagnosisNotes: 'The gearbox is worn.',
  });
  await press(garage.ramesh, 'start');
  await press(garage.sita, 'start');
});

it('11:05 and 13:45 finish C and the repair at the expected times', async () => {
  await clock('11:05');
  await press(garage.ramesh, 'done');
  await clock('13:45');
  await press(garage.sita, 'done');

  for (const [job, mechanic, from, to] of [
    [jobB, garage.rameshId, '10:30', '10:45'],
    [jobC, garage.rameshId, '10:45', '11:05'],
    [repair, garage.sitaId, '10:45', '13:45'],
  ]) {
    const done = await jobOf(job);
    expect(done.mechanic._id).toBe(mechanic);
    expect([done.startedAt, done.finishedAt]).toEqual([from, to].map((at) => time(at).toISOString()));
  }
});
