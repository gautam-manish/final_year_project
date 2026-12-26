import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { onGarageChange } from '../src/services/changes.js';
import { assign, createGarage, signIn, startDatabase, stopDatabase } from './helpers.js';

let garage;
let manager;
let ramesh;
let sita;
const changes = [];

beforeAll(async () => {
  await startDatabase();
  garage = await createGarage();
  manager = await signIn('manager@test.local');
  ramesh = await signIn('ramesh@test.local');
  sita = await signIn('sita@test.local');
  onGarageChange((reason) => changes.push(reason));
});

afterAll(stopDatabase);

const register = (body) => manager.post('/api/jobs').send(body);

describe('registration', () => {
  it('previews the combined work of the chosen services without saving it', async () => {
    const body = { vehicle: garage.bike.id, services: [garage.puncture.id] };
    const preview = await manager.post('/api/jobs/preview').send(body);

    expect(preview.body).toMatchObject({
      estimateMinutes: 15,
      requiredSkills: ['general'],
      labourPrice: 10000,
      total: 15000,
      partsShort: false,
    });
    expect((await manager.get('/api/jobs')).body.items).toHaveLength(0);
  });

  it('refuses a service of the other vehicle type and an empty choice', async () => {
    const wrong = await register({ vehicle: garage.bike.id, services: [garage.clutchRepair.id] });
    expect(wrong.body.error.fields.services).toBeDefined();
    const empty = await register({ vehicle: garage.bike.id });
    expect(empty.body.error.fields.services).toBeDefined();
  });

  it('accepts only a deadline that is a time in the future', async () => {
    const body = { vehicle: garage.bike.id, services: [garage.puncture.id] };
    for (const deadline of [null, '2020-01-01T10:00:00Z']) {
      const response = await register({ ...body, deadline });
      expect(response.body.error.fields.deadline).toBeDefined();
    }
  });

  it('refuses a job that no mechanic has the skills for', async () => {
    await manager
      .put(`/api/services/${garage.puncture.id}`)
      .send({ requiredSkills: ['painting'] });
    const response = await register({ vehicle: garage.bike.id, services: [garage.puncture.id] });
    expect(response.body.error.code).toBe('NO_MECHANIC');
    await manager.put(`/api/services/${garage.puncture.id}`).send({ requiredSkills: ['general'] });
  });
});

describe('job list', () => {
  it('finds jobs by number or plate, newest first, twenty to a page', async () => {
    const body = { vehicle: garage.bike.id, services: [garage.puncture.id] };
    const job = (await register(body)).body;
    for (const search of [job.jobNumber, 'ba2pa']) {
      const found = await manager.get(`/api/jobs?search=${search}&status=READY`);
      expect(found.body.items[0].jobNumber).toBe(job.jobNumber);
      expect(found.body.total).toBeGreaterThan(0);
    }
    expect((await manager.get('/api/jobs?page=2')).body.items).toHaveLength(0);
    await manager.post(`/api/jobs/${job._id}/cancel`);
  });
});

describe('diagnosis, approval and repair', () => {
  let diagnosis;
  let repair;

  it('goes from a diagnosis to a repair that keeps arrivedAt', async () => {
    const body = { vehicle: garage.car.id, needsDiagnosis: true, reportedProblem: 'Noise' };
    diagnosis = (await register(body)).body;
    expect(diagnosis).toMatchObject({ status: 'READY', estimateMinutes: 30, parts: [] });

    await assign(diagnosis._id, garage.ramesh);
    await ramesh.post(`/api/jobs/${diagnosis._id}/start`);
    const plainDone = await ramesh.post(`/api/jobs/${diagnosis._id}/done`);
    expect(plainDone.body.error.code).toBe('NEEDS_DIAGNOSIS');

    const sent = await ramesh.post(`/api/jobs/${diagnosis._id}/diagnosis`).send({
      repairNeeded: true,
      diagnosisNotes: 'Clutch worn',
      estimateMinutes: 180,
      requiredSkills: ['engine'],
      parts: [{ part: garage.clutch.id, quantity: 1 }],
      labourPrice: 300000,
    });
    expect(sent.body.status).toBe('DONE');
    expect(sent.body.repair.jobNumber).toBe(`${diagnosis.jobNumber}-R`);

    repair = (await manager.get(`/api/jobs/${sent.body.repair._id}`)).body;
    expect(repair).toMatchObject({ type: 'REPAIR', status: 'WAITING_APPROVAL' });
    expect(repair.arrivedAt).toBe(diagnosis.arrivedAt);
    expect(repair.parentJob.jobNumber).toBe(diagnosis.jobNumber);
  });

  it('reserves parts on approval and accepts it only once', async () => {
    const approve = () => manager.post(`/api/jobs/${repair._id}/approve`);
    const statuses = (await Promise.all([approve(), approve()])).map((r) => r.status);
    expect(statuses.sort()).toEqual([200, 409]);

    const saved = (await manager.get(`/api/jobs/${repair._id}`)).body;
    expect(saved.status).toBe('READY');
    expect(saved.parts[0]).toMatchObject({ reservedQty: 1, unitPrice: 450000 });
    expect(saved.history.map((entry) => entry.status)).toEqual(['WAITING_APPROVAL', 'READY']);
  });
});

describe('status rules and access', () => {
  let job;

  it('announces a new job', async () => {
    changes.length = 0;
    job = (await register({ vehicle: garage.bike.id, services: [garage.puncture.id] })).body;
    expect(changes).toEqual(['job registered']);
  });

  it('refuses changes that the status table does not allow', async () => {
    for (const action of ['approve', 'decline']) {
      const response = await manager.post(`/api/jobs/${job._id}/${action}`);
      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('WRONG_STATUS');
    }
    await assign(job._id, garage.ramesh);
    expect((await ramesh.post(`/api/jobs/${job._id}/done`)).status).toBe(409);
    await ramesh.post(`/api/jobs/${job._id}/start`);
    expect((await ramesh.post(`/api/jobs/${job._id}/start`)).status).toBe(409);
    expect((await manager.post(`/api/jobs/${job._id}/cancel`)).status).toBe(409);
  });

  // Spec test 12 for the job endpoints.
  it('keeps a mechanic away from the job of another mechanic', async () => {
    expect((await sita.get(`/api/jobs/${job._id}`)).status).toBe(403);
    for (const action of ['start', 'done']) {
      const response = await sita.post(`/api/jobs/${job._id}/${action}`);
      expect(response.body.error.code).toBe('NOT_YOUR_JOB');
    }
    const report = { repairNeeded: false, diagnosisNotes: 'Fine' };
    const sent = await sita.post(`/api/jobs/${job._id}/diagnosis`).send(report);
    expect(sent.body.error.code).toBe('NOT_YOUR_JOB');
    const own = await ramesh.get(`/api/jobs/${job._id}`);
    expect(own.status).toBe(200);
    expect(own.body.labourPrice).toBeUndefined();
    expect(own.body.parts[0].unitPrice).toBeUndefined();
  });
});
