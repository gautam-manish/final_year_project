// A garage whose clock the test moves by hand. Only the date is faked; the database works as
// usual. 27 December 2026 is a Sunday, a working day.
import mongoose from 'mongoose';
import { vi } from 'vitest';
import { Service } from '../src/models/Service.js';
import { runScheduler } from '../src/scheduler/schedulerService.js';
import { onGarageChange } from '../src/services/changes.js';
import { getSettings } from '../src/services/settings.js';
import { createGarage, signIn } from './helpers.js';

export const time = (clockTime) => new Date(`2026-12-27T${clockTime}:00+05:45`);

onGarageChange(() => runScheduler());

// Moves the clock and does what the timer of the server does every minute.
export async function clock(clockTime) {
  vi.setSystemTime(time(clockTime));
  await runScheduler();
}

// Between two tests. Much lighter for MongoDB than building the database again each time.
async function emptyDatabase() {
  await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany()));
}

// A garage without jobs at 10:00 with Ramesh and Sita, who can both do every job of `register`.
export async function openGarage(settings = {}) {
  vi.useFakeTimers({ toFake: ['Date'], now: time('10:00') });
  await emptyDatabase();
  const garage = await createGarage();
  await (await getSettings()).set(settings).save();
  const manager = await signIn('manager@test.local');
  const ramesh = await signIn('ramesh@test.local');
  const sita = await signIn('sita@test.local');

  const register = async (estimateMinutes) => {
    const name = `Work of ${estimateMinutes} minutes`;
    const fields = { name, vehicleType: 'BIKE', estimateMinutes, requiredSkills: ['general'] };
    const service =
      (await Service.findOne({ name })) ??
      (await Service.create({ ...fields, parts: [], labourPrice: 10000 }));
    const body = { vehicle: garage.bike.id, services: [service.id] };
    const response = await manager.post('/api/jobs').send(body);
    if (response.status !== 201) throw new Error(JSON.stringify(response.body));
    return response.body;
  };

  const ids = { rameshId: garage.ramesh.id, sitaId: garage.sita.id };
  return { ...garage, ...ids, manager, ramesh, sita, register };
}

export const workOf = async (mechanic) => (await mechanic.get('/api/me/work')).body;

export async function answer(mechanic, choice) {
  const { prompt } = await workOf(mechanic);
  return mechanic.post(`/api/prompts/${prompt._id}/answer`).send({ answer: choice });
}

// Presses a button of the mechanic's current job ("start", "done") or paused job ("resume").
export async function press(mechanic, button) {
  const { current, paused } = await workOf(mechanic);
  const job = button === 'resume' ? paused : current;
  const response = await mechanic.post(`/api/jobs/${job._id}/${button}`).send({});
  if (response.status !== 200) throw new Error(JSON.stringify(response.body));
  return response.body;
}
