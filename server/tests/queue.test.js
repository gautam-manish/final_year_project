// The queue page, the decision log, quotes, access and the comparison through the API.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Job } from '../src/models/Job.js';
import { runScheduler } from '../src/scheduler/schedulerService.js';
import { startDatabase, stopDatabase } from './helpers.js';
import { clock, openGarage, press, time, workOf } from './liveSchedulerHelpers.js';

let garage;

beforeAll(startDatabase);

beforeEach(async () => {
  garage = await openGarage();
});

afterAll(async () => {
  vi.useRealTimers();
  await stopDatabase();
});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const statusOf = async (job) => (await Job.findById(job._id)).status;

describe('the queue', () => {
  it('gives each job to one mechanic when runs overlap', async () => {
    const jobs = [await garage.register(40), await garage.register(40), await garage.register(40)];
    await Promise.all([runScheduler(), runScheduler(), runScheduler()]);
    const statuses = await Promise.all(jobs.map(statusOf));
    expect(statuses).toEqual(['ASSIGNED', 'ASSIGNED', 'READY']);
  });

  it('gives no job to a mechanic who goes off duty at the same moment', async () => {
    const ramesh = `/api/mechanics/${garage.rameshId}`;
    await garage.manager.put(`/api/mechanics/${garage.sitaId}`).send({ onDuty: false });
    // A little later each time, to hit the moment between the scheduler's reading and saving.
    for (let delay = 0; delay < 45; delay += 3) {
      const [job, change] = await Promise.all([
        garage.register(40),
        wait(delay).then(() => garage.manager.put(ramesh).send({ onDuty: false })),
      ]);
      // Either they left first and got nothing, or they have the job and cannot leave.
      expect(await statusOf(job)).toBe(change.status === 200 ? 'READY' : 'ASSIGNED');
      await garage.manager.post(`/api/jobs/${job._id}/cancel`);
      await garage.manager.put(ramesh).send({ onDuty: true });
    }
  });

  it('shows the waiting jobs with score, wait and ready time', async () => {
    await garage.register(40);
    await garage.register(60);
    await garage.register(30);
    await clock('10:15');
    const { waiting, mechanics } = (await garage.manager.get('/api/queue')).body;
    expect(waiting).toHaveLength(1);
    expect(waiting[0]).toMatchObject({
      score: 1.5,
      waitedMinutes: 15,
      forecast: {
        mechanic: { name: 'ramesh' },
        start: time('10:55').toISOString(), // after 40 minutes that have not started yet
        readyFrom: time('11:25').toISOString(),
        readyTo: time('11:40').toISOString(),
      },
    });
    expect(mechanics[0].bars.map((bar) => bar.kind)).toEqual(['FORECAST', 'FORECAST']);
  });

  it('lists the jobs that wait for parts on hold', async () => {
    const body = { vehicle: garage.car.id, services: [garage.clutchRepair.id] };
    await garage.manager.post('/api/jobs').send(body); // takes the only clutch plate
    await garage.manager.post('/api/jobs').send(body);
    await clock('10:20');
    const { waiting, blocked } = (await garage.manager.get('/api/queue')).body;
    expect(waiting).toEqual([]);
    expect(blocked).toMatchObject([{ status: 'WAITING_PARTS', waitedMinutes: 20 }]);
  });

  it('keeps a job nobody on duty can do in the list, without a forecast', async () => {
    await garage.manager.put(`/api/mechanics/${garage.rameshId}`).send({ onDuty: false });
    const body = { vehicle: garage.car.id, services: [garage.clutchRepair.id] };
    await garage.manager.post('/api/jobs').send(body);
    const { waiting } = (await garage.manager.get('/api/queue')).body;
    expect(waiting).toMatchObject([{ status: 'READY', forecast: null }]);
  });

  it('explains each choice in the decision log', async () => {
    await garage.register(60);
    await garage.register(60);
    const slow = await garage.register(60);
    const fast = await garage.register(20);
    await press(garage.ramesh, 'start');
    await clock('10:50');
    await press(garage.ramesh, 'done');

    const { items } = (await garage.manager.get(`/api/decisions?job=${slow._id}`)).body;
    expect(items[0]).toMatchObject({
      kind: 'ASSIGN',
      mechanic: { name: 'ramesh' },
      chosenJob: {
        jobNumber: fast.jobNumber,
        vehicle: { registrationNo: 'BA 2 PA 4561' },
        services: [{ name: 'Work of 20 minutes' }],
      },
      reason: 'Highest score: 3.50.',
    });
    expect(items[0].candidates.map((line) => line.job.jobNumber)).toEqual([
      fast.jobNumber,
      slow.jobNumber,
    ]);
  });

  it('keeps the first range the customer was told', async () => {
    const job = await garage.register(120);
    const quote = {
      quotedReadyFrom: time('12:00').toISOString(),
      quotedReadyTo: time('12:39').toISOString(), // 24 minutes of pause and 15 of buffer
    };
    expect(job).toMatchObject(quote);
    await clock('11:00');
    expect((await garage.manager.get(`/api/jobs/${job._id}`)).body).toMatchObject(quote);
  });

  it('previews the ready range of a new job without saving it', async () => {
    const body = { vehicle: garage.bike.id, services: [garage.puncture.id] };
    const preview = (await garage.manager.post('/api/jobs/preview').send(body)).body;
    expect(preview.readyFrom).toBe(time('10:15').toISOString());
    expect(preview.readyTo).toBe(time('10:30').toISOString());
    expect(await Job.countDocuments()).toBe(0);
  });
});

describe('access and the comparison', () => {
  it('12. keeps each role to its own pages', async () => {
    for (const path of ['/api/queue', '/api/decisions']) {
      expect((await garage.ramesh.get(path)).status).toBe(403);
    }
    expect((await garage.ramesh.post('/api/simulations').send({})).status).toBe(403);
    expect((await garage.manager.get('/api/me/work')).status).toBe(403);
  });

  it('shows a mechanic no prices', async () => {
    await garage.register(40);
    expect((await workOf(garage.ramesh)).current.labourPrice).toBeUndefined();
  });

  it('compares the four algorithms and checks the form', async () => {
    const send = (body) => garage.manager.post('/api/simulations').send(body);
    const { body } = await send({ load: 0.85, runs: 50 });
    expect(body.results.map((line) => line.algorithm)).toHaveLength(4);
    expect((await send({ load: 2, runs: 3 })).body.error.fields).toMatchObject({
      load: expect.any(String),
      runs: expect.any(String),
    });
  });
});
