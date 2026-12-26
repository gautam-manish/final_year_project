// What jobs do to stock: reserve, release and consume. All of it runs inside transactions.
import { inTransaction } from '../db.js';
import { conflict } from '../errors.js';
import { Part } from '../models/Part.js';
import { recordMovement } from '../models/StockMovement.js';
import { moveJob } from './jobStatus.js';

export class PartsShort extends Error {}

// Free stock of a part, written as a MongoDB expression so it can be part of an update.
const FREE = { $subtract: ['$onHand', '$reserved'] };

// Reserves every part of the job and makes it READY. If one part is not available it throws
// PartsShort, and the transaction takes back what was already reserved: all or nothing.
export async function reserveAndMakeReady(job, { userId, now, session }) {
  for (const line of job.parts) {
    // The check is inside the update, so two jobs can never reserve the same item.
    const { matchedCount } = await Part.updateOne(
      { _id: line.part, $expr: { $gte: [FREE, line.quantity] } },
      { $inc: { reserved: line.quantity } },
      { session },
    );
    if (matchedCount === 0) throw new PartsShort();
    line.reservedQty = line.quantity;
    const movement = { part: line.part, type: 'RESERVE', change: -line.quantity };
    await recordMovement({ ...movement, job: job._id, user: userId }, session);
  }
  moveJob(job, 'READY', { at: now, by: userId });
  await job.save({ session });
}

// Saves a job as READY with all its parts, or as WAITING_PARTS with none.
// loadJob(session) runs inside each transaction, so every attempt starts from fresh data.
export async function reserveOrWait(loadJob, { userId, now }) {
  try {
    return await inTransaction(async (session) => {
      const job = await loadJob(session);
      await reserveAndMakeReady(job, { userId, now, session });
      return job;
    });
  } catch (error) {
    if (!(error instanceof PartsShort)) throw error;
  }
  return inTransaction(async (session) => {
    const job = await loadJob(session);
    moveJob(job, 'WAITING_PARTS', { at: now, by: userId });
    await job.save({ session });
    return job;
  });
}

// Gives back everything a cancelled job had reserved.
export async function releaseParts(job, { userId, session }) {
  for (const line of job.parts.filter((each) => each.reservedQty > 0)) {
    await Part.updateOne({ _id: line.part }, { $inc: { reserved: -line.reservedQty } }, { session });
    const movement = { part: line.part, type: 'RELEASE', change: line.reservedQty };
    await recordMovement({ ...movement, job: job._id, user: userId }, session);
    line.reservedQty = 0;
  }
}

// Takes the used quantities off the shelf and frees the rest of the reservation.
export async function consumeParts(job, { userId, session }) {
  for (const line of job.parts) {
    const { part, usedQty, reservedQty } = line;
    // Using more than was reserved is allowed only when that much extra is free.
    const { matchedCount } = await Part.updateOne(
      { _id: part, $expr: { $gte: [{ $add: [FREE, reservedQty] }, usedQty] } },
      { $inc: { onHand: -usedQty, reserved: -reservedQty } },
      { session },
    );
    if (matchedCount === 0) {
      const { name } = await Part.findById(part).session(session);
      throw conflict('NOT_ENOUGH_STOCK', `There is not enough ${name} in stock.`);
    }
    const movement = { part, job: job._id, user: userId };
    if (usedQty > 0) {
      await recordMovement({ ...movement, type: 'CONSUME', change: -usedQty }, session);
    }
    if (reservedQty > usedQty) {
      const change = reservedQty - usedQty;
      await recordMovement({ ...movement, type: 'RELEASE', change }, session);
    }
    line.reservedQty = 0;
  }
}
