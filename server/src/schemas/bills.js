import { z } from 'zod';
import { money, recordId } from './fields.js';

export const billSchema = z.object({
  job: recordId('Choose the job.'),
  discount: money.default(0),
});
