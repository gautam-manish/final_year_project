import { Router } from 'express';
import { findOrFail } from '../errors.js';
import { validate } from '../middleware/validate.js';
import { Customer } from '../models/Customer.js';
import { Job } from '../models/Job.js';
import { Vehicle } from '../models/Vehicle.js';
import { customerSchema } from '../schemas/records.js';
import { activeFilter, escapeRegex, removeRecord } from '../services/records.js';

export const customerRoutes = Router();

// ?search= matches the name or the phone number.
customerRoutes.get('/', async (req, res) => {
  const filter = activeFilter(req.query);
  if (req.query.search) {
    const pattern = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
    filter.$or = [{ name: pattern }, { phone: pattern }];
  }
  res.json({ items: await Customer.find(filter).sort({ name: 1 }) });
});

customerRoutes.get('/:id', async (req, res) => {
  const customer = await findOrFail(Customer, req.params.id, 'Customer');
  const vehicles = await Vehicle.find({ customer: customer._id }).sort({ registrationNo: 1 });
  res.json({ ...customer.toJSON(), vehicles });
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
