// npm run seed: fills an empty database with demo data.
// npm run seed -- --reset: deletes everything first, for a fresh demo.
import mongoose from 'mongoose';
import { buildIndexes, connectDatabase } from '../db.js';
import { User } from '../models/User.js';
import { seedRecords } from './records.js';

await connectDatabase();

if (process.argv.includes('--reset')) {
  await mongoose.connection.dropDatabase();
  await buildIndexes();
}

if (await User.exists({})) {
  console.log('The database already has data, so nothing was changed.');
  console.log('To delete it and start again: npm run seed -- --reset');
} else {
  await seedRecords();
  console.log('Demo data added. The sign-ins are listed in the README.');
}

await mongoose.disconnect();
