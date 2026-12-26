// Bills, the dashboard, and spec test 9 (learning).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Job } from '../src/models/Job.js';
import { Service } from '../src/models/Service.js';
import { completeJob, startJob, submitDiagnosis } from '../src/services/jobWork.js';
import { approveJob, createJob } from '../src/services/jobs.js';
import { assign, createGarage, signIn, startDatabase, stopDatabase } from './helpers.js';

let garage;
let manager;

beforeAll(async () => {
  await startDatabase();
  garage = await createGarage();
  manager = await signIn('manager@test.local');
});

afterAll(stopDatabase);

// A working day (Sunday) in Nepal, so the minutes do not depend on when the test runs.
const at = (time) => new Date(`2026-03-01T${time}:00+05:45`);

async function register(body, time) {
  return createJob({ services: [], ...body }, garage.manager._id, at(time));
}

async function start(job, time) {
  await assign(job._id, garage.ramesh);
  await startJob(job._id, garage.ramesh._id, at(time));
}

const finish = (job, time) => completeJob(job._id, garage.ramesh._id, [], at(time));

describe('learning', () => {
  it('moves an estimate of 40 towards an actual time of 50, giving 43', async () => {
    await Service.updateOne({ _id: garage.puncture._id }, { estimateMinutes: 40 });
    const job = await register({ vehicle: garage.bike.id, services: [garage.puncture.id] }, '10:00');
    await start(job, '10:00');
    await finish(job, '10:50');

    expect((await Service.findById(garage.puncture._id)).estimateMinutes).toBe(43);
  });
});

describe('bills', () => {
  let diagnosis;
  let repair;

  it('waits until the diagnosis and its repair are both over', async () => {
    diagnosis = await register({ vehicle: garage.car.id, needsDiagnosis: true }, '11:00');
    await start(diagnosis, '11:00');
    const report = {
      repairNeeded: true,
      diagnosisNotes: 'Clutch worn',
      estimateMinutes: 180,
      requiredSkills: ['engine'],
      parts: [{ part: garage.clutch.id, quantity: 1 }],
      labourPrice: 300000,
    };
    ({ repair } = await submitDiagnosis(diagnosis._id, garage.ramesh._id, report, at('11:20')));

    const early = await manager.post('/api/bills').send({ job: diagnosis.id });
    expect(early.body.error.code).toBe('JOB_NOT_FINISHED');
  });

  it('puts both on one bill', async () => {
    await approveJob(repair._id, garage.manager._id, at('11:30'));
    await start(repair, '11:30');
    await finish(repair, '14:30');

    const tooMuch = await manager.post('/api/bills').send({ job: repair.id, discount: 99999999 });
    expect(tooMuch.body.error.fields.discount).toBeDefined();

    // Pressed twice at the same moment.
    const press = () => manager.post('/api/bills').send({ job: repair.id, discount: 5000 });
    const answers = await Promise.all([press(), press()]);
    const bill = answers.find((each) => each.status === 201);
    const refused = answers.find((each) => each.status !== 201);
    expect(refused.body.error.code).toBe('ALREADY_BILLED');
    expect(bill.body.lines.map((line) => [line.label, line.amount])).toEqual([
      ['Diagnosis', 30000],
      ['Repair labour', 300000],
      ['Clutch plate', 450000],
    ]);
    expect(bill.body).toMatchObject({ billNumber: 'B-0001', total: 775000, status: 'UNPAID' });

    const seen = await manager.get(`/api/jobs/${repair.id}`);
    expect(seen.body.bill.billNumber).toBe('B-0001');
  });

  it('bills a visit once and takes payment once', async () => {
    const again = await manager.post('/api/bills').send({ job: diagnosis.id });
    expect(again.body.error.code).toBe('ALREADY_BILLED');

    const [bill] = (await manager.get('/api/bills?status=UNPAID')).body.items;
    const paid = await manager.post(`/api/bills/${bill._id}/pay`);
    expect(paid.body.status).toBe('PAID');
    expect(paid.body.rootJob.vehicle.registrationNo).toBe('BA 12 CHA 3456');
    const twice = await manager.post(`/api/bills/${bill._id}/pay`);
    expect(twice.body.error.code).toBe('ALREADY_PAID');
  });
});

describe('dashboard', () => {
  it('counts the queue, the unpaid bills, the promises and the low stock', async () => {
    const job = await register({ vehicle: garage.bike.id, services: [garage.puncture.id] }, '15:00');
    await register({ vehicle: garage.bike.id, services: [garage.puncture.id] }, '15:05');
    await start(job, '15:10');
    await Job.updateOne({ _id: job._id }, { quotedReadyTo: at('16:00') });
    await finish(job, '15:30');
    await manager.post('/api/bills').send({ job: job.id });

    const { body } = await manager.get('/api/dashboard');

    expect(body.waitingNow).toBe(1);
    expect(body.unpaidBills).toEqual({ count: 1, total: 15000 });
    expect(body.finished[0]).toMatchObject({
      job: { jobNumber: job.jobNumber, vehicle: { registrationNo: 'BA 2 PA 4561' } },
      finishedAt: at('15:30').toISOString(),
    });
    expect(body.lowStock.map((part) => part.name)).toContain('Clutch plate');
    // Nothing above happened on the real current day.
    expect(body).toMatchObject({ doneToday: 0, averageWaitToday: null });
  });
});
