import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

export const JOB_TYPES = ['SERVICE', 'DIAGNOSIS', 'REPAIR'];
export const JOB_STATUSES = [
  'WAITING_APPROVAL',
  'WAITING_PARTS',
  'READY',
  'ASSIGNED',
  'IN_PROGRESS',
  'PAUSED',
  'DONE',
  'CANCELLED',
];
// A mechanic with a job in one of these has that job in hand.
export const ACTIVE_STATUSES = ['ASSIGNED', 'IN_PROGRESS', 'PAUSED'];

const jobPartSchema = new mongoose.Schema(
  {
    part: { type: ObjectId, ref: 'Part', required: true },
    // Needed for the job; reservedQty stays 0 while the job waits for parts.
    quantity: { type: Number, required: true },
    reservedQty: { type: Number, default: 0 },
    usedQty: { type: Number, default: 0 },
    unitPrice: { type: Number, required: true },
  },
  { _id: false },
);

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: JOB_STATUSES, required: true },
    at: { type: Date, required: true },
    by: { type: ObjectId, ref: 'User' },
    note: String,
  },
  { _id: false },
);

const jobSchema = new mongoose.Schema(
  {
    jobNumber: { type: String, required: true, unique: true },
    type: { type: String, enum: JOB_TYPES, required: true },
    parentJob: { type: ObjectId, ref: 'Job' },
    customer: { type: ObjectId, ref: 'Customer', required: true },
    vehicle: { type: ObjectId, ref: 'Vehicle', required: true },
    services: [{ type: ObjectId, ref: 'Service' }],
    reportedProblem: String,
    diagnosisNotes: String,
    // Copied when the job is created, so later catalogue changes do not alter it.
    estimateMinutes: { type: Number, required: true },
    requiredSkills: [String],
    parts: [jobPartSchema],
    labourPrice: { type: Number, required: true },
    status: { type: String, enum: JOB_STATUSES, required: true, index: true },
    mechanic: { type: ObjectId, ref: 'User' },
    history: [historySchema],
    arrivedAt: { type: Date, required: true },
    deadline: Date,
    quotedReadyFrom: Date,
    quotedReadyTo: Date,
    startedAt: Date,
    lastResumedAt: Date,
    pausedAt: Date,
    finishedAt: Date,
    workedMinutes: { type: Number, default: 0 },
    pausedMinutes: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const Job = mongoose.model('Job', jobSchema);
