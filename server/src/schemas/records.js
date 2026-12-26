import { z } from 'zod';
import { VEHICLE_TYPES } from '../models/Vehicle.js';
import { money, recordId, requiredText, skillList, wholeNumber } from './fields.js';

const vehicleType = z.enum(VEHICLE_TYPES, 'Choose bike or car.');

export const customerSchema = z.object({
  name: requiredText('Enter the name.'),
  phone: z
    .string('Enter the phone number.')
    .trim()
    .regex(/^\+?[0-9 -]{7,15}$/, 'Enter a phone number, for example 9841234567.'),
  address: z.string().trim().max(200, 'This is too long.').optional(),
  active: z.boolean().optional(),
});

export const vehicleSchema = z.object({
  customer: recordId('Choose the customer.'),
  type: vehicleType,
  // Stored in one spelling, so "ba 2  pa 4561" and "BA 2 PA 4561" are the same vehicle.
  registrationNo: requiredText('Enter the registration number.').transform((text) =>
    text.toUpperCase().replace(/\s+/g, ' '),
  ),
  make: requiredText('Enter the make, for example Honda.'),
  model: requiredText('Enter the model.'),
  active: z.boolean().optional(),
});

export const serviceSchema = z.object({
  name: requiredText('Enter the name.'),
  vehicleType,
  estimateMinutes: wholeNumber(1, 'Enter the minutes it usually takes.'),
  requiredSkills: skillList,
  parts: z.array(
    z.object({
      part: recordId('Choose the part.'),
      quantity: wholeNumber(1, 'Enter a quantity of 1 or more.'),
    }),
  ),
  labourPrice: money,
  active: z.boolean().optional(),
});

export const partSchema = z.object({
  name: requiredText('Enter the name.'),
  unit: requiredText('Enter the unit, for example piece or litre.'),
  reorderLevel: wholeNumber(0, 'Enter zero or more.'),
  price: money,
  active: z.boolean().optional(),
});

export const stockInSchema = z.object({
  quantity: wholeNumber(1, 'Enter how many arrived.'),
});

const password = z.string('Enter a password.').min(8, 'Use at least 8 characters.');

export const mechanicSchema = z.object({
  name: requiredText('Enter the name.'),
  email: z.email('Enter an email address.'),
  password,
  skills: skillList,
  onDuty: z.boolean().optional(),
  active: z.boolean().optional(),
});
