// npm run seed: fills an empty database with demo data.
// npm run seed -- --reset: deletes everything first, for a fresh demo.
import mongoose from 'mongoose';
import { buildIndexes, connectDatabase } from '../db.js';
import { User } from '../models/User.js';
import { seedHistory, nepalTime, pastWorkingDays } from './history.js';
import { findUsers, pretendItIs } from './jobSteps.js';
import { seedRecords } from './records.js';
import { seedToday } from './today.js';

await connectDatabase();

if (process.argv.includes('--reset')) {
  await mongoose.connection.dropDatabase();
  await buildIndexes();
}

if (await User.exists({})) {
  console.log('The database already has data, so nothing was changed.');
  console.log('To delete it and start again: npm run seed -- --reset');
} else {
  const now = new Date();
  // Customers and the first stock date from before the sample week.
  const opening = pretendItIs(nepalTime(pastWorkingDays(6, now)[0], '08:30'));
  await seedRecords(opening);
  const users = await findUsers();
  await seedHistory(users, now);
  await seedToday(users, now);
  console.log('Demo data added. The sign-ins are listed in the README.');
}

await mongoose.disconnect();
