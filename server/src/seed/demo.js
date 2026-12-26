// The busy day of "npm run demo", for showing an interruption live. The real scheduler gives out
// the jobs, only at earlier times, so the decision log and the stock are real as well.
import { Job } from '../models/Job.js';
import { Part } from '../models/Part.js';
import { runScheduler } from '../scheduler/schedulerService.js';
import { startJob } from '../services/jobWork.js';
import { getSettings } from '../services/settings.js';
import { stockIn } from '../services/stock.js';
import { pretendItIs, register } from './jobSteps.js';

export const DEMO_STEPS = `
Ramesh is 45 minutes into a clutch repair of about 3 hours. To show the interruption:
1. Sign in as the manager and register a "Puncture repair" for the bike BA 78 PA 9043.
2. Sign in as Ramesh in another browser. He is asked to pause the clutch repair.
3. Answer "Pause now", press Done on the puncture, then Resume.

The demo moved the opening hours, so that it works at any time of day.
The normal hours can be set again on the Settings page.`;

export async function seedBusyDay({ manager }, now) {
  const ago = (minutes) => new Date(now.getTime() - minutes * 60 * 1000);

  // Registers a job and lets the scheduler run at that moment.
  async function arrive(plate, service, minutes) {
    const job = await register(plate, { services: [service] }, manager._id, ago(minutes));
    await runScheduler(ago(minutes));
    return job;
  }
  async function start({ _id }, minutes) {
    const { mechanic } = await Job.findById(_id);
    await startJob(_id, mechanic, pretendItIs(ago(minutes)));
  }

  const settings = await getSettings();
  await settings.set(openingHoursAround(now)).save();
  // The past week used up the clutch plates.
  const clutchPlate = await Part.findOne({ name: 'Clutch plate' });
  await stockIn(clutchPlate._id, 1 - clutchPlate.available, manager._id, pretendItIs(ago(55)));

  await start(await arrive('BA 12 CHA 5621', 'Clutch repair', 50), 45);
  await start(await arrive('BA 45 PA 2318', 'Full servicing', 14), 10);
  await arrive('BA 16 CHA 1187', 'Oil change', 9);
  await arrive('BA 93 PA 4470', 'Brake pads', 6);
  // The only clutch plate is taken, so this job waits for parts.
  await arrive('BA 3 CHA 4409', 'Clutch repair', 4);
}

// Working minutes stand still while the garage is closed, and the demo must work at any hour. So
// the garage opens two hours before now, every day. Late in the evening and just after midnight it
// is open all day: work that goes on past midnight then continues at once, not the next evening.
function openingHoursAround(date) {
  const nepal = { timeZone: 'Asia/Kathmandu', hour: '2-digit', hourCycle: 'h23' };
  const hour = Number(date.toLocaleTimeString('en-GB', nepal));
  if (hour === 0 || hour >= 20) return { openTime: '00:00', closeTime: '23:59', closedDays: [] };
  const clockTime = (hours) => `${String(hours).padStart(2, '0')}:00`;
  return {
    openTime: clockTime(Math.max(hour - 2, 0)),
    closeTime: hour + 7 > 23 ? '23:59' : clockTime(hour + 7),
    closedDays: [],
  };
}
