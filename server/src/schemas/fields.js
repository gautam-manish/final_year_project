// Field types shared by the forms. Each message is what the user reads next to the field.
import { z } from 'zod';

// Several spaces in a row become one, so "Engine  oil" is saved as "Engine oil".
export const requiredText = (message) =>
  z
    .string(message)
    .trim()
    .overwrite((text) => text.replace(/\s+/g, ' '))
    .min(1, message)
    .max(100, 'This is too long.');

export const recordId = (message = 'Choose one from the list.') =>
  z.string(message).regex(/^[0-9a-f]{24}$/i, message).toLowerCase();

// The limits are those of the forms in the client.
export function wholeNumber(min, max, message = `Enter a whole number from ${min} to ${max}.`) {
  return z.number(message).int(message).min(min, message).max(max, message);
}

// How long a service or a repair takes: at most 40 hours.
export const estimateMinutes = wholeNumber(1, 2400);

// Money is kept in paisa, so it is always a whole number.
export const money = wholeNumber(0, 999999999, 'Enter an amount from 0 to 9999999.99 rupees.');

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
