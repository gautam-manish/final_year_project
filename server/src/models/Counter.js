import mongoose from 'mongoose';

// Running numbers for job cards and bills, one document per kind.
const counterSchema = new mongoose.Schema(
  { _id: String, value: { type: Number, default: 0 } },
  { versionKey: false },
);

export const Counter = mongoose.model('Counter', counterSchema);

// Takes the next number. Inside a transaction, a failed save gives the number back.
export async function nextNumber(kind, session) {
  const counter = await Counter.findByIdAndUpdate(
    kind,
    { $inc: { value: 1 } },
    { upsert: true, returnDocument: 'after', session },
  );
  return String(counter.value).padStart(4, '0');
}
