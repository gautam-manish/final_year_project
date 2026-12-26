import mongoose from 'mongoose';
import { config } from './config.js';

export async function connectDatabase() {
  try {
    await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 5000 });
  } catch (error) {
    if (error.name !== 'MongooseServerSelectionError') throw error;
    console.error('Cannot reach MongoDB. Is it running? Start it with: docker compose up -d');
    console.error('If it is running, compare MONGODB_URI in server/.env with server/.env.example.');
    process.exit(1);
  }
  await buildIndexes();
}

// Unique indexes must exist before the first write, so wait for them.
export async function buildIndexes() {
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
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
