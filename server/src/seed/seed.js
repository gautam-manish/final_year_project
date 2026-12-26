// npm run seed: fills an empty database with demo data.
// npm run demo: the same past week, but today is a busy day for showing an interruption live.
// With -- --reset, both delete everything first.
import mongoose from 'mongoose';
import { buildIndexes, connectDatabase } from '../db.js';
import { User } from '../models/User.js';
import { DEMO_STEPS, seedBusyDay } from './demo.js';
import { dateInNepal, pastWorkingDays, seedHistory } from './history.js';
import { findUsers, pretendItIs } from './jobSteps.js';
import { seedRecords } from './records.js';
import { seedToday } from './today.js';

const isDemo = process.argv.includes('--demo');

await connectDatabase();

if (process.argv.includes('--reset')) {
  await mongoose.connection.dropDatabase();
  await buildIndexes();
}

if (await User.exists({})) {
  console.log('The database already has data, so nothing was changed.');
  console.log(`To delete it and start again: npm run ${isDemo ? 'demo' : 'seed'} -- --reset`);
} else {
  const now = new Date();
  // Customers and the first stock date from before the sample week.
  const opening = pretendItIs(dateInNepal(pastWorkingDays(6, now)[0], '08:30'));
  await seedRecords(opening);
  const users = await findUsers();
  await seedHistory(users, now);
  await (isDemo ? seedBusyDay(users, now) : seedToday(users, now));
  console.log('Demo data added. The sign-ins are listed in the README.');
  if (isDemo) console.log(DEMO_STEPS);
}

await mongoose.disconnect();
