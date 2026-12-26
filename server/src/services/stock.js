import { inTransaction } from '../db.js';
import { notFound } from '../errors.js';
import { Part } from '../models/Part.js';
import { StockMovement } from '../models/StockMovement.js';
import { announceChange } from './changes.js';

// Adds delivered stock to a part and records the movement, both or neither.
export async function stockIn(partId, quantity, userId) {
  const part = await inTransaction(async (session) => {
    const updated = await Part.findByIdAndUpdate(
      partId,
      { $inc: { onHand: quantity } },
      { returnDocument: 'after', session },
    );
    if (!updated) throw notFound('Part');
    const movement = { part: partId, change: quantity, type: 'STOCK_IN', user: userId };
    await StockMovement.create([movement], { session });
    return updated;
  });
  await announceChange('stock-in');
  return part;
}
