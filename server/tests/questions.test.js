// Questions to mechanics and the return rule through the API.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Job } from '../src/models/Job.js';
import { Prompt } from '../src/models/Prompt.js';
import { runScheduler } from '../src/scheduler/schedulerService.js';
import { startDatabase, stopDatabase } from './helpers.js';
import { answer, clock, openGarage, press, workOf } from './liveSchedulerHelpers.js';

let garage;

beforeAll(startDatabase);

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
    const response = await answer(garage.ramesh, 'ACCEPT');
    expect(response.body.error.code).toBe('NO_PAUSE_NEEDED');
    expect((await workOf(garage.ramesh)).current.status).toBe('IN_PROGRESS');
  });

  it('asks nobody while the garage is closed, and withdraws an open question at closing', async () => {
    await askRamesh();
    await garage.manager.put('/api/settings').send({ closeTime: '10:42' });
    await clock('10:41');
    expect(await promptStatuses()).toEqual(['PENDING']);
    await clock('10:42');
    expect(await promptStatuses()).toEqual(['CANCELLED']);
    await clock('12:00');
    expect(await promptStatuses()).toEqual(['CANCELLED']);
  });

  it('refuses an answer to the question of another mechanic or to a closed one', async () => {
    await askRamesh();
    const { prompt } = await workOf(garage.ramesh);
    const send = (mechanic) =>
      mechanic.post(`/api/prompts/${prompt._id}/answer`).send({ answer: 'ACCEPT' });
    expect((await send(garage.sita)).status).toBe(403);
    expect((await send(garage.ramesh)).status).toBe(200);
    expect((await send(garage.ramesh)).status).toBe(409);
  });
});

describe('7. the return rule', () => {
  it('gives a mechanic with a paused job nothing else before they resume', async () => {
    await askRamesh();
    await answer(garage.ramesh, 'ACCEPT');
    const waiting = await garage.register(40);
    await clock('10:55');
    await press(garage.ramesh, 'done');
    await clock('11:30');

    const work = await workOf(garage.ramesh);
    expect(work.current).toBeNull();
    expect(work.paused.status).toBe('PAUSED');
    expect(await statusOf(waiting)).toBe('READY');

    const resumed = await press(garage.ramesh, 'resume');
    expect(resumed.current).toMatchObject({ status: 'IN_PROGRESS', workedMinutes: 40 });
    expect(resumed.paused).toBeNull();
    expect(resumed.current.pausedMinutes).toBe(50);
  });
});
