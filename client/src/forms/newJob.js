import { z } from 'zod';

const newJobSchema = z
  .object({
    vehicle: z.string('Choose the vehicle first'),
    services: z.array(z.string()),
    needsDiagnosis: z.boolean(),
    hasDeadline: z.boolean(),
    reportedProblem: z.string().trim().max(500, 'Use at most 500 letters'),
    deadline: z
      .date()
      .refine((date) => date > new Date(), 'Choose a time that is still to come')
      .optional(),
  })
  .refine((job) => !job.hasDeadline || job.deadline, {
    path: ['deadline'],
    message: 'Choose the day and the time',
  })
  .refine((job) => job.needsDiagnosis || job.services.length > 0, {
    path: ['services'],
    message: 'Choose at least one service',
  })
  .refine((job) => !job.needsDiagnosis || job.reportedProblem, {
    path: ['reportedProblem'],
    message: 'Write what the customer says is wrong',
  })
  // The tick box is a matter of this page. The server only wants the deadline itself.
  .transform(({ hasDeadline, ...job }) => job);

// Checks the new job page. Returns { body } for the server, or { errors } with one message for each field.
export function checkNewJob({ vehicle, kind, services, reportedProblem, hasDeadline, deadline }) {
  const checked = newJobSchema.safeParse({
    vehicle: vehicle?._id,
    needsDiagnosis: kind === 'DIAGNOSIS',
    services: kind === 'DIAGNOSIS' ? [] : services,
    reportedProblem,
    hasDeadline,
    // The input gives a time without a zone. It means the garage's own time in Kathmandu.
    deadline: deadline ? new Date(`${deadline}:00+05:45`) : undefined,
  });
  if (checked.success) return { body: checked.data };
  return {
    errors: Object.fromEntries(checked.error.issues.map((issue) => [issue.path[0], issue.message])),
  };
}
