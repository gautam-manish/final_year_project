// One bill per visit: a diagnosis and its repair are billed together (spec section 10).
import { inTransaction } from '../db.js';
import { conflict, findOrFail, invalidField } from '../errors.js';
import { Bill } from '../models/Bill.js';
import { nextNumber } from '../models/Counter.js';
import { Job } from '../models/Job.js';
import { loadJob } from './jobs.js';

const line = (label, quantity, unitPrice) => ({
  label,
  quantity,
  unitPrice,
  amount: quantity * unitPrice,
});

function labourLabel(job) {
  if (job.type === 'DIAGNOSIS') return 'Diagnosis';
  if (job.type === 'REPAIR') return 'Repair labour';
  return `Labour: ${job.services.map((service) => service.name).join(', ')}`;
}

// The labour of one finished job and the parts it really used.
function linesOfJob(job) {
  const parts = job.parts
    .filter((used) => used.usedQty > 0)
    .map((used) => line(used.part.name, used.usedQty, used.unitPrice));
  return [line(labourLabel(job), 1, job.labourPrice), ...parts];
}

// All jobs of the visit must be over. Cancelled ones cost nothing.
async function finishedJobsOfVisit(rootJobId) {
  const jobs = await Job.find({ $or: [{ _id: rootJobId }, { parentJob: rootJobId }] })
    .sort({ jobNumber: 1 })
    .populate('services', 'name')
    .populate('parts.part', 'name');
  const open = jobs.find((job) => !['DONE', 'CANCELLED'].includes(job.status));
  if (open) throw conflict('JOB_NOT_FINISHED', `Job ${open.jobNumber} is not finished yet.`);
  const done = jobs.filter((job) => job.status === 'DONE');
  if (done.length === 0) throw conflict('NOTHING_TO_BILL', 'No work was done on this job.');
  return done;
}

export async function createBill(jobId, discount) {
  const job = await loadJob(jobId);
  const rootJob = job.parentJob ?? job._id;
  const lines = (await finishedJobsOfVisit(rootJob)).flatMap(linesOfJob);
  const subtotal = lines.reduce((total, each) => total + each.amount, 0);
  if (discount > subtotal) {
    throw invalidField('discount', 'The discount is more than the bill.');
  }

  return inTransaction(async (session) => {
    // Checked inside, so the second of two requests at the same moment sees the first bill.
    if (await Bill.exists({ rootJob }).session(session)) {
      throw conflict('ALREADY_BILLED', 'This job already has a bill.');
    }
    const billNumber = `B-${await nextNumber('bill', session)}`;
    const total = subtotal - discount;
    const fields = { billNumber, rootJob, customer: job.customer, lines, discount, total };
    const [bill] = await Bill.create([fields], { session });
    return bill;
  });
}

export async function payBill(billId, now) {
  // The status is part of the filter, so two clicks cannot pay a bill twice.
  const paid = await Bill.findOneAndUpdate(
    { _id: billId, status: 'UNPAID' },
    { status: 'PAID', paidAt: now },
    { returnDocument: 'after' },
  );
  if (paid) return paid;
  await findOrFail(Bill, billId, 'Bill');
  throw conflict('ALREADY_PAID', 'This bill is already paid.');
}

// What the printed bill needs besides its own lines.
export const BILL_NAMES = [
  { path: 'customer', select: 'name phone address' },
  {
    path: 'rootJob',
    select: 'jobNumber vehicle',
    populate: { path: 'vehicle', select: 'registrationNo make model' },
  },
];
