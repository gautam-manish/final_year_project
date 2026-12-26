// Field types shared by the forms. Each message is what the user reads next to the field.
import { z } from 'zod';

export const requiredText = (message) =>
  z.string(message).trim().min(1, message).max(100, 'This is too long.');

export const recordId = (message = 'Choose one from the list.') =>
  z.string(message).regex(/^[0-9a-f]{24}$/i, message).toLowerCase();

export const wholeNumber = (min, message) => z.number(message).int(message).min(min, message);

// Money is kept in paisa, so it is always a whole number.
export const money = wholeNumber(0, 'Enter an amount of zero or more.');

export const skillList = z
  .array(requiredText('Enter the skill.').toLowerCase())
  .transform((skills) => [...new Set(skills)]);

// A list of { part, ... } lines. The same part twice would be counted wrongly.
export const partLines = (line) =>
  z
    .array(z.object(line))
    .refine(
      (lines) => new Set(lines.map((each) => each.part)).size === lines.length,
      'Each part can be listed once.',
    );
