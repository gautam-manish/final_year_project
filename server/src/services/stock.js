import { inTransaction } from '../db.js';
import { notFound } from '../errors.js';
import { Part } from '../models/Part.js';
import { recordMovement } from '../models/StockMovement.js';
import { announceChange } from './changes.js';
import { retryWaitingJobs } from './waitingJobs.js';

// Adds delivered stock to a part, then lets the jobs that waited for it have it.
export async function stockIn(partId, quantity, userId, now) {
  await inTransaction(async (session) => {
    const updated = await Part.findByIdAndUpdate(
      partId,
      { $inc: { onHand: quantity } },
      { returnDocument: 'after', session },
    );
    if (!updated) throw notFound('Part');
    const movement = { part: partId, change: quantity, type: 'STOCK_IN', user: userId };
    await recordMovement(movement, session);
  });
  await retryWaitingJobs(userId, now);
  await announceChange('stock-in');
  // Read again: the waiting jobs may just have reserved some of it.
  return Part.findById(partId);
}
