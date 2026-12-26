import { z } from 'zod';
import { money, recordId, skillList, wholeNumber } from './fields.js';

const partId = recordId('Choose the part.');

export const jobSchema = z
  .object({
    vehicle: recordId('Choose the vehicle.'),
    needsDiagnosis: z.boolean().default(false),
    services: z
      .array(recordId('Choose the service.'))
      .default([])
      .transform((ids) => [...new Set(ids)]),
    reportedProblem: z.string().trim().max(500, 'This is too long.').optional(),
    // Only when the customer really needs the vehicle by then.
    deadline: z.iso
      .datetime({ offset: true, error: 'Choose a date and time.' })
      .refine((text) => new Date(text) > new Date(), 'The deadline must be later than now.')
      .optional(),
  })
  .refine((job) => job.needsDiagnosis || job.services.length > 0, {
    path: ['services'],
    message: 'Choose a service, or "Needs diagnosis".',
  })
  .refine((job) => !job.needsDiagnosis || job.reportedProblem, {
    path: ['reportedProblem'],
    message: 'Describe the problem.',
  });

export const doneSchema = z.object({
  parts: z
    .array(z.object({ part: partId, usedQty: wholeNumber(0, 'Enter zero or more.') }))
    .default([]),
});

const diagnosisNotes = z
  .string('Write what you found.')
  .trim()
  .min(1, 'Write what you found.')
  .max(500, 'This is too long.');

export const diagnosisSchema = z.discriminatedUnion(
  'repairNeeded',
  [
    z.object({ repairNeeded: z.literal(false), diagnosisNotes }),
    z.object({
      repairNeeded: z.literal(true),
      diagnosisNotes,
      estimateMinutes: wholeNumber(1, 'Enter the minutes the repair takes.'),
      requiredSkills: skillList.refine((skills) => skills.length > 0, 'Choose a skill.'),
      parts: z.array(
        z.object({ part: partId, quantity: wholeNumber(1, 'Enter a quantity of 1 or more.') }),
      ),
      labourPrice: money,
    }),
  ],
  'Say whether a repair is needed.',
);
