// npm run demo: a busy day for showing the interruption live. It uses the same services as the
// app and only gives them earlier times, so every job, decision and stock count is real.
// npm run demo -- --reset: deletes everything first.
import mongoose from 'mongoose';
import { buildIndexes, connectDatabase } from '../db.js';
import { Service } from '../models/Service.js';
import { ROLES, User } from '../models/User.js';
import { Vehicle } from '../models/Vehicle.js';
import { runScheduler } from '../scheduler/schedulerService.js';
import { createJob } from '../services/jobs.js';
import { startJob } from '../services/jobWork.js';
import { getSettings } from '../services/settings.js';
import { seedRecords } from './records.js';

const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60 * 1000);

// Registers a job for this vehicle some minutes ago and lets the scheduler run at that moment.
async function register(registrationNo, serviceName, date) {
  const vehicle = await Vehicle.findOne({ registrationNo });
  const service = await Service.findOne({ name: serviceName, vehicleType: vehicle.type });
  const manager = await User.findOne({ role: ROLES.MANAGER });
  const input = { vehicle: vehicle.id, services: [service.id], needsDiagnosis: false };
  const job = await createJob(input, manager._id, date);
  await runScheduler(date);
  return job;
}

async function start(job, date) {
  const { mechanic } = await job.model().findById(job._id);
  await startJob(job._id, mechanic, date);
}

// Working minutes stand still while the garage is closed, and the demo must work at any hour. So
// the garage opens two hours before now, every day. Just after midnight it is open all day,
// because the jobs of the demo were then started yesterday.
function openingHoursAround(date) {
  const nepal = { timeZone: 'Asia/Kathmandu', hour: '2-digit', hourCycle: 'h23' };
  const hour = Number(date.toLocaleTimeString('en-GB', nepal));
  if (hour === 0) return { openTime: '00:00', closeTime: '23:59', closedDays: [] };
  const clockTime = (hours) => `${String(hours).padStart(2, '0')}:00`;
  return {
    openTime: clockTime(Math.max(hour - 2, 0)),
    closeTime: hour + 7 > 23 ? '23:59' : clockTime(hour + 7),
    closedDays: [],
  };
}

async function createBusyDay() {
  const settings = await getSettings();
  await settings.set(openingHoursAround(new Date())).save();

  const clutchRepair = await register('BA 12 CHA 5621', 'Clutch repair', minutesAgo(50));
  await start(clutchRepair, minutesAgo(45));
  const servicing = await register('BA 45 PA 2318', 'Full servicing', minutesAgo(14));
  await start(servicing, minutesAgo(10));
  await register('BA 16 CHA 1187', 'Oil change', minutesAgo(9));
  await register('BA 93 PA 4470', 'Brake pads', minutesAgo(6));
  // The only clutch plate is taken, so this job waits for parts.
  await register('BA 3 CHA 4409', 'Clutch repair', minutesAgo(4));
}

await connectDatabase();

if (process.argv.includes('--reset')) {
  await mongoose.connection.dropDatabase();
  await buildIndexes();
}

if (await User.exists({})) {
  console.log('The database already has data, so nothing was changed.');
  console.log('To delete it and make the busy day: npm run demo -- --reset');
} else {
  await seedRecords();
  await createBusyDay();
  console.log(`The busy day is ready. Ramesh is 45 minutes into a clutch repair of 180 minutes.

To show the interruption:
1. Sign in as the manager and register a "Puncture repair" for the bike BA 78 PA 9043.
2. Sign in as Ramesh in another browser. He is asked to pause the clutch repair.
3. Answer "Pause now", press Done on the puncture, then Resume.

The demo moved the opening hours, so that it works at any time of day.
The normal hours can be set again on the Settings page.`);
}

await mongoose.disconnect();
