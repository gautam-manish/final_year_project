import { z } from 'zod';

// Inputs always hold text. These pieces check the text and turn it into what the server wants.

export function requiredText(message, max = 100) {
  return z.string().trim().min(1, message).max(max, `Use at most ${max} letters`);
}

export function wholeNumber({ min = 0, max = 100000 } = {}) {
  const message = `Write a whole number from ${min} to ${max}`;
  return z.coerce
    .string()
    .trim()
    .regex(/^\d+$/, message)
    .transform(Number)
    .refine((number) => number >= min && number <= max, message);
}

// The user writes rupees, the server keeps paisa: 450.50 becomes 45050.
export const moneyInPaisa = z.coerce
  .string()
  .trim()
  .regex(/^\d{1,7}(\.\d{1,2})?$/, 'Write an amount in rupees, like 450 or 450.50')
  .transform((rupees) => Math.round(Number(rupees) * 100));

export function paisaToInput(paisa) {
  return paisa === undefined ? '' : String(paisa / 100);
}

// The lines of PartLines.jsx: every line needs a part, and no part stands there twice.
function listOfParts({ fewest }) {
  const line = z.object({
    part: z.string().min(1, 'Choose a part or remove the line'),
    quantity: wholeNumber({ min: fewest, max: 100 }),
  });
  return z.array(line).superRefine((lines, context) => {
    lines.forEach(({ part }, index) => {
      if (lines.findIndex((other) => other.part === part) < index) {
        const message = 'This part is already in the list';
        context.addIssue({ code: 'custom', path: [index, 'part'], message });
      }
    });
  });
}

// What a job needs, for a catalogue service and for a diagnosis.
export const partLines = listOfParts({ fewest: 1 });
// What was really used on a job. That can be none.
export const usedPartLines = listOfParts({ fewest: 0 });
