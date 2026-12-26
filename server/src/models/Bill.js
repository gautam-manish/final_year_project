import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

// The lines are copied from the jobs, so a bill never changes after it is made.
const lineSchema = new mongoose.Schema(
  { label: String, quantity: Number, unitPrice: Number, amount: Number },
  { _id: false },
);

const billSchema = new mongoose.Schema(
  {
    billNumber: { type: String, required: true, unique: true },
    // The diagnosis (or the only job) of the visit. Unique, so a visit is billed once.
    rootJob: { type: ObjectId, ref: 'Job', required: true, unique: true },
    customer: { type: ObjectId, ref: 'Customer', required: true },
    lines: [lineSchema],
    discount: { type: Number, default: 0 },
    total: { type: Number, required: true },
    status: { type: String, enum: ['UNPAID', 'PAID'], default: 'UNPAID' },
    paidAt: Date,
  },
  { timestamps: true },
);

export const Bill = mongoose.model('Bill', billSchema);
