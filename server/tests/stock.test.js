// Spec test 11 and the other stock rules of section 6.
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { Job } from '../src/models/Job.js';
import { Part } from '../src/models/Part.js';
import { StockMovement } from '../src/models/StockMovement.js';
import { reserveOrWait } from '../src/services/waitingJobs.js';
import { assign, createGarage, signIn, startDatabase, stopDatabase } from './helpers.js';

let garage;
let manager;
let ramesh;

beforeEach(async () => {
  await startDatabase();
  garage = await createGarage();
  manager = await signIn('manager@test.local');
  ramesh = await signIn('ramesh@test.local');
});

afterAll(stopDatabase);

// One clutch plate is in stock.
const registerClutch = () =>
  manager
    .post('/api/jobs')
    .send({ vehicle: garage.car.id, services: [garage.clutchRepair.id] });

const clutchPlate = () => Part.findById(garage.clutch._id);

describe('reservation', () => {
  it('two simultaneous requests for the last item: one gets it, one waits', async () => {
    const responses = await Promise.all([registerClutch(), registerClutch()]);

    expect(responses.map((response) => response.status)).toEqual([201, 201]);
    const statuses = responses.map((response) => response.body.status).sort();
    expect(statuses).toEqual(['READY', 'WAITING_PARTS']);
    expect(await clutchPlate()).toMatchObject({ onHand: 1, reserved: 1 });
    expect(await StockMovement.countDocuments({ type: 'RESERVE' })).toBe(1);
    const numbers = responses.map((response) => response.body.jobNumber).sort();
    expect(numbers).toEqual(['GF-0001', 'GF-0002']);
  });

  it('never goes below zero when many requests arrive at once', async () => {
    await Part.updateOne({ _id: garage.clutch._id }, { onHand: 3 });
    const responses = await Promise.all(Array.from({ length: 8 }, registerClutch));

    const ready = responses.filter((response) => response.body.status === 'READY');
    expect(ready).toHaveLength(3);
    expect(await clutchPlate()).toMatchObject({ onHand: 3, reserved: 3 });
  });

  it('reserves all parts or none', async () => {
    const both = [
      { part: garage.patch.id, quantity: 2 },
      { part: garage.clutch.id, quantity: 2 },
    ];
    await manager.put(`/api/services/${garage.puncture.id}`).send({ parts: both });
    const job = await manager
      .post('/api/jobs')
      .send({ vehicle: garage.bike.id, services: [garage.puncture.id] });

    expect(job.body.status).toBe('WAITING_PARTS');
    expect((await Part.findById(garage.patch._id)).reserved).toBe(0);
    expect(await StockMovement.countDocuments()).toBe(0);
  });
});

describe('release and retry', () => {
  it('does not miss a delivery made while the job was being saved as waiting', async () => {
    await registerClutch();
    const existing = await Job.findOne();
    let attempts = 0;
    const loadJob = async () => {
      attempts += 1;
      // The second attempt saves the job as waiting. A delivery lands just before it does.
      if (attempts === 2) await Part.updateOne({ _id: garage.clutch._id }, { $inc: { onHand: 1 } });
      const { jobNumber, createdAt, updatedAt, _id, history, status, parts, ...rest } =
        existing.toObject();
      return new Job({ ...rest, jobNumber: 'GF-9999', parts: [{ ...parts[0], reservedQty: 0 }] });
    };

    const job = await reserveOrWait(loadJob, { now: new Date() });

    expect((await Job.findById(job._id)).status).toBe('READY');
    expect(await clutchPlate()).toMatchObject({ onHand: 2, reserved: 2 });
  });

  it('gives stock that comes in to the job that has waited longest', async () => {
    await registerClutch();
    const older = (await registerClutch()).body;
    const newer = (await registerClutch()).body;

    await manager.post(`/api/parts/${garage.clutch.id}/stock-in`).send({ quantity: 1 });

    expect((await manager.get(`/api/jobs/${older._id}`)).body.status).toBe('READY');
    expect((await manager.get(`/api/jobs/${newer._id}`)).body.status).toBe('WAITING_PARTS');
  });

  it('passes the part of a cancelled job to the waiting one', async () => {
    const first = (await registerClutch()).body;
    const second = (await registerClutch()).body;

    const cancelled = await manager.post(`/api/jobs/${first._id}/cancel`);

    expect(cancelled.body.status).toBe('CANCELLED');
    expect((await manager.get(`/api/jobs/${second._id}`)).body.status).toBe('READY');
    expect(await clutchPlate()).toMatchObject({ onHand: 1, reserved: 1 });
  });
});

describe('removing a part', () => {
  const remove = () => manager.delete(`/api/parts/${garage.clutch.id}`);

  it('is refused while a job that is not finished needs it', async () => {
    const reserved = (await registerClutch()).body;
    const waiting = (await registerClutch()).body;
    expect([reserved.status, waiting.status]).toEqual(['READY', 'WAITING_PARTS']);
    await manager.delete(`/api/services/${garage.clutchRepair.id}`);

    // Cancelling the first job gives its part to the second one.
    for (const job of [reserved, waiting]) {
      const switchedOff = await manager
        .put(`/api/parts/${garage.clutch.id}`)
        .send({ active: false });
      for (const response of [await remove(), switchedOff]) {
        expect(response.status).toBe(409);
        expect(response.body.error.message).toMatch(/^A job that is not finished needs this part/);
      }
      await manager.post(`/api/jobs/${job._id}/cancel`);
    }
    expect((await remove()).body).toEqual({ deactivated: true });
  });

  it('is refused for a waiting job that has nothing reserved', async () => {
    await Part.updateOne({ _id: garage.clutch._id }, { onHand: 0 });
    await registerClutch();
    await manager.delete(`/api/services/${garage.clutchRepair.id}`);
    expect(await clutchPlate()).toMatchObject({ reserved: 0 });
    expect((await remove()).status).toBe(409);
  });
});

describe('used parts', () => {
  async function startedPuncture() {
    const job = await manager
      .post('/api/jobs')
      .send({ vehicle: garage.bike.id, services: [garage.puncture.id] });
    await assign(job.body._id, garage.ramesh);
    await ramesh.post(`/api/jobs/${job.body._id}/start`);
    return job.body._id;
  }
  const done = (id, usedQty) =>
    ramesh.post(`/api/jobs/${id}/done`).send({ parts: [{ part: garage.patch.id, usedQty }] });
  const patch = () => Part.findById(garage.patch._id);

  it('consumes what was used and releases the rest', async () => {
    const response = await done(await startedPuncture(), 0);
    expect(response.body.parts[0]).toMatchObject({ usedQty: 0, reservedQty: 0 });
    expect(await patch()).toMatchObject({ onHand: 10, reserved: 0 });
  });

  it('refuses the same part listed twice', async () => {
    const id = await startedPuncture();
    const line = { part: garage.patch.id, usedQty: 1 };
    const upper = { ...line, part: garage.patch.id.toUpperCase() };
    const response = await ramesh.post(`/api/jobs/${id}/done`).send({ parts: [line, upper] });
    expect(response.body.error.fields.parts).toBe('Each part can be listed once.');
  });

  it('allows more than reserved only when it is free', async () => {
    const id = await startedPuncture();
    const tooMany = await done(id, 11);
    expect(tooMany.status).toBe(409);
    expect(tooMany.body.error.code).toBe('NOT_ENOUGH_STOCK');
    expect(await patch()).toMatchObject({ onHand: 10, reserved: 1 });

    expect((await done(id, 4)).status).toBe(200);
    expect(await patch()).toMatchObject({ onHand: 6, reserved: 0 });
  });
});
