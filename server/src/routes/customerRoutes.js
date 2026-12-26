import { Router } from 'express';
import { findOrFail } from '../errors.js';
import { validate } from '../middleware/validate.js';
import { Customer } from '../models/Customer.js';
import { Job } from '../models/Job.js';
import { Vehicle } from '../models/Vehicle.js';
import { customerSchema } from '../schemas/records.js';
import {
  activeFilter,
  escapeRegex,
  registrationPattern,
  removeRecord,
} from '../services/records.js';

export const customerRoutes = Router();

const VEHICLE_FIELDS = 'customer registrationNo type make model active';

// ?search= matches the name, the phone number or a number plate.
async function searchFilter(search) {
  const text = String(search).trim();
  const pattern = new RegExp(escapeRegex(text), 'i');
  const plates = await Vehicle.find({ registrationNo: registrationPattern(text) });
  const owners = plates.map((vehicle) => vehicle.customer);
  return [{ name: pattern }, { phone: pattern }, { _id: { $in: owners } }];
}

customerRoutes.get('/', async (req, res) => {
  const filter = activeFilter(req.query);
  if (req.query.search) filter.$or = await searchFilter(req.query.search);
  const items = await Customer.find(filter)
    .sort({ name: 1 })
    .populate({ path: 'vehicles', select: VEHICLE_FIELDS, match: activeFilter(req.query) });
  res.json({ items });
});

customerRoutes.get('/:id', async (req, res) => {
  const customer = await findOrFail(Customer, req.params.id, 'Customer');
  res.json(await customer.populate({ path: 'vehicles', select: VEHICLE_FIELDS }));
});

customerRoutes.post('/', validate(customerSchema), async (req, res) => {
  res.status(201).json(await Customer.create(req.body));
});

customerRoutes.put('/:id', validate(customerSchema.partial()), async (req, res) => {
  const customer = await findOrFail(Customer, req.params.id, 'Customer');
  res.json(await customer.set(req.body).save());
});

customerRoutes.delete('/:id', async (req, res) => {
  const customer = await findOrFail(Customer, req.params.id, 'Customer');
  const inUse =
    (await Vehicle.exists({ customer: customer._id })) ||
    (await Job.exists({ customer: customer._id }));
  res.json(await removeRecord(customer, inUse));
});
