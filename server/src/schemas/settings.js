import { z } from 'zod';
import { money, wholeNumber } from './fields.js';

const minutes = wholeNumber(0, 'Enter whole minutes, zero or more.');
const someMinutes = wholeNumber(1, 'Enter at least 1 minute.');
const share = z
  .number('Enter a number between 0 and 1.')
  .min(0, 'Enter a number between 0 and 1.')
  .max(1, 'Enter a number between 0 and 1.');
const clockTime = z
  .string('Enter a time like 09:00.')
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Enter a time like 09:00.');

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const settingsSchema = z
  .object({
    quickJobMax: someMinutes,
    longJobMin: someMinutes,
    interruptionBudgetPct: share,
    minWorkGap: minutes,
    freeSoon: minutes,
    changeover: minutes,
    quoteBuffer: minutes,
    overrunFloor: minutes,
    learningRate: share,
    diagnosisMinutes: someMinutes,
    diagnosisPrice: money,
    promptExpiry: someMinutes,
    declineCooldown: minutes,
    openTime: clockTime,
    closeTime: clockTime,
    // With all seven days closed, no job could ever be given a ready time.
    closedDays: z.array(z.enum(DAYS)).max(6, 'At least one day must be open.'),
  })
  .partial();
