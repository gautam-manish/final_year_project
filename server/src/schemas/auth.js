import { z } from 'zod';
import { requiredText } from './fields.js';

export const loginSchema = z.object({
  email: requiredText('Enter your email.').toLowerCase(),
  password: z.string('Enter your password.').min(1, 'Enter your password.'),
});
