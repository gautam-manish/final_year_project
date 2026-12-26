import mongoose from 'mongoose';
import { config } from './config.js';

export const DUPLICATE_KEY = 11000; // MongoDB's number for "this unique value exists already"

// Mongoose would build the indexes on its own after connecting. We do it in buildIndexes(), so
// that the seed can delete the old data first.
const OPTIONS = { serverSelectionTimeoutMS: 5000, autoIndex: false, autoCreate: false };

export async function connectDatabase() {
  try {
    await mongoose.connect(config.mongoUri, OPTIONS);
  } catch (error) {
    if (error.name !== 'MongooseServerSelectionError') throw error;
    stop(
      'Cannot reach MongoDB. Is it running? Start it with: docker compose up -d',
      'If it is running, compare MONGODB_URI in server/.env with server/.env.example.',
    );
  }
}

// Unique indexes must exist before the first write, so call this after connecting and wait.
export async function buildIndexes() {
  for (const model of Object.values(mongoose.models)) {
    try {
      await model.createCollection();
      await model.createIndexes();
    } catch (error) {
      if (error.code !== DUPLICATE_KEY) throw error;
      stop(
        `The database holds the same record twice, in "${model.collection.name}".`,
        'To delete ALL data and start again with the demo data: npm run seed -- --reset',
      );
    }
  }
}

function stop(...lines) {
  for (const line of lines) console.error(line);
  process.exit(1);
}

// Runs `work(session)` in one transaction: either all of its writes are saved or none.
// MongoDB may run it again after a clash with another request, so `work` reads fresh data.
export async function inTransaction(work) {
  let result;
  await mongoose.connection.transaction(async (session) => {
    result = await work(session);
  });
  return result;
}
