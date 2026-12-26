// The live scheduler through the API: questions, the return rule, the queue and access.
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Job } from '../src/models/Job.js';
import { Prompt } from '../src/models/Prompt.js';
import { runScheduler } from '../src/scheduler/schedulerService.js';
import { stopDatabase } from './helpers.js';
import { answer, clock, openGarage, press, time, workOf } from './liveSchedulerHelpers.js';

let garage;

beforeEach(async () => {
  garage = await openGarage();
});

afterAll(async () => {
  vi.useRealTimers();
  await stopDatabase();
});

const statusOf = async (job) => (await Job.findById(job._id)).status;
const promptStatuses = async () => (await Prompt.find().sort({ _id: 1 })).map((one) => one.status);

// Both mechanics work on a long job; at 10:40 a quick job arrives and Ramesh is asked.
async function askRamesh() {
  await garage.register(180);
  await garage.register(170);
  await press(garage.ramesh, 'start');
  await press(garage.sita, 'start');
  await clock('10:40');
  return garage.register(15);
}

describe('questions', () => {
  it('asks one mechanic only, however often the scheduler runs', async () => {
    await askRamesh();
    await Promise.all([runScheduler(), runScheduler(), runScheduler()]);
    expect(await promptStatuses()).toEqual(['PENDING']);
  });

  it('asks the other mechanic after a no, and waits before asking the first one again', async () => {
    await askRamesh();
    await answer(garage.ramesh, 'DECLINE');
    expect((await workOf(garage.sita)).prompt).not.toBeNull();
    await answer(garage.sita, 'DECLINE');
    await clock('10:54');
    expect(await promptStatuses()).toEqual(['DECLINED', 'DECLINED']);
    await clock('10:55');
    expect((await workOf(garage.ramesh)).prompt).not.toBeNull();
  });

  it('counts no answer as a no', async () => {
    await askRamesh();
    await clock('10:45');
    expect(await promptStatuses()).toEqual(['EXPIRED', 'PENDING']);
    expect((await workOf(garage.sita)).prompt).not.toBeNull();
  });

  it('withdraws the question when another mechanic becomes free', async () => {
    const quick = await askRamesh();
    await clock('10:42');
    await press(garage.sita, 'done');
    expect((await workOf(garage.sita)).current._id).toBe(quick._id);
    expect(await promptStatuses()).toEqual(['CANCELLED']);
  });

  it('withdraws the question when the quick job is cancelled', async () => {
    const quick = await askRamesh();
    await garage.manager.post(`/api/jobs/${quick._id}/cancel`);
    expect((await workOf(garage.ramesh)).prompt).toBeNull();
    expect(await promptStatuses()).toEqual(['CANCELLED']);
  });

  it('checks the rules again when the mechanic says yes', async () => {
    await askRamesh();
    // The manager gives long jobs less pause time while the question is open.
    await garage.manager.put('/api/settings').send({ interruptionBudgetPct: 0.05 });
    const response = await answer(garage.ramesh, 'PAUSE');
    expect(response.body.error.code).toBe('NO_PAUSE_NEEDED');
    expect((await workOf(garage.ramesh)).current.status).toBe('IN_PROGRESS');
  });

  it('refuses an answer to the question of another mechanic or to a closed one', async () => {
    await askRamesh();
    const { prompt } = await workOf(garage.ramesh);
    const send = (mechanic) =>
      mechanic.post(`/api/prompts/${prompt._id}/answer`).send({ answer: 'PAUSE' });
    expect((await send(garage.sita)).status).toBe(403);
    expect((await send(garage.ramesh)).status).toBe(200);
    expect((await send(garage.ramesh)).status).toBe(409);
  });
});

describe('7. the return rule', () => {
  it('gives a mechanic with a paused job nothing else before they resume', async () => {
    await askRamesh();
    await answer(garage.ramesh, 'PAUSE');
    const waiting = await garage.register(40);
    await clock('10:55');
    await press(garage.ramesh, 'done');
    await clock('11:30');

    const work = await workOf(garage.ramesh);
    expect(work.current).toBeNull();
    expect(work.paused.status).toBe('PAUSED');
    expect(await statusOf(waiting)).toBe('READY');

    const resumed = await press(garage.ramesh, 'resume');
    expect(resumed.current).toMatchObject({ status: 'IN_PROGRESS', workedSoFar: 40 });
    expect(resumed.paused).toBeNull();
    expect(resumed.current.pausedMinutes).toBe(50);
  });
});

describe('the queue', () => {
  it('gives each job to one mechanic when runs overlap', async () => {
    const jobs = [await garage.register(40), await garage.register(40), await garage.register(40)];
    await Promise.all([runScheduler(), runScheduler(), runScheduler()]);
    const statuses = await Promise.all(jobs.map(statusOf));
    expect(statuses).toEqual(['ASSIGNED', 'ASSIGNED', 'READY']);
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
      mechanic: { name: 'ramesh' },
      readyFrom: time('11:25').toISOString(), // 40 minutes from 10:15, not started yet, then 30
      readyTo: time('11:40').toISOString(),
    });
    expect(mechanics[0].lane.map((block) => block.kind)).toEqual(['ASSIGNED', 'FORECAST']);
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
      chosenJob: { jobNumber: fast.jobNumber },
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
