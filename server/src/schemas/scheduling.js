import { z } from 'zod';

export const promptAnswerSchema = z.object({
  answer: z.enum(['ACCEPT', 'LATER', 'DECLINE'], 'Choose one of the answers.'),
});

export const simulationSchema = z.object({
  load: z.literal([0.7, 0.85, 0.95], 'Choose how busy the mechanics are.'),
  runs: z
    .number('Enter the number of runs.')
    .int('Enter a whole number.')
    .min(50, 'Use at least 50 runs, so that one odd week does not decide.')
    .max(500, 'Use at most 500 runs.'),
});
