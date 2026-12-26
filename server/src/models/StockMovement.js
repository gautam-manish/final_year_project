import mongoose from 'mongoose';

export const MOVEMENT_TYPES = ['STOCK_IN', 'RESERVE', 'RELEASE', 'CONSUME'];

// The history of a part. The sign of `change` says which way the count went:
// STOCK_IN +n (shelf), RESERVE -n (free), RELEASE +n (free), CONSUME -n (shelf).
const stockMovementSchema = new mongoose.Schema(
  {
    part: { type: mongoose.Schema.Types.ObjectId, ref: 'Part', required: true, index: true },
    change: { type: Number, required: true },
    type: { type: String, enum: MOVEMENT_TYPES, required: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

export const StockMovement = mongoose.model('StockMovement', stockMovementSchema);

// Writes one history line, inside the transaction that changes the stock.
export async function recordMovement(movement, session) {
  await StockMovement.create([movement], { session });
}
