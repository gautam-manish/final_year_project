import { Router } from 'express';
import { AppError, findOrFail, invalidField } from '../errors.js';
import { validate } from '../middleware/validate.js';
import { Customer } from '../models/Customer.js';
import { Job } from '../models/Job.js';
import { Vehicle } from '../models/Vehicle.js';
import { vehicleSchema } from '../schemas/records.js';
import { activeFilter, registrationPattern, removeRecord } from '../services/records.js';

export const vehicleRoutes = Router();

async function requireCustomer(customerId) {
  if (customerId && !(await Customer.exists({ _id: customerId }))) {
    throw invalidField('customer', 'Choose the customer.');
  }
}

// "BA78PA9043" and "BA 78 PA 9043" are the same plate, which a unique index cannot see.
async function refuseKnownPlate(registrationNo, ownId) {
  const known = await Vehicle.findOne({
    _id: { $ne: ownId },
    registrationNo: registrationPattern(registrationNo, { whole: true }),
  });
  if (!known) return;
  const message = `This vehicle is already registered as ${known.registrationNo}.`;
  throw new AppError(409, 'DUPLICATE', message, { registrationNo: message });
}

vehicleRoutes.get('/', async (req, res) => {
  const filter = activeFilter(req.query);
  if (req.query.customer) filter.customer = String(req.query.customer);
  if (req.query.search) filter.registrationNo = registrationPattern(req.query.search);
  const items = await Vehicle.find(filter)
    .sort({ registrationNo: 1 })
    .populate('customer', 'name phone');
  res.json({ items });
});

vehicleRoutes.get('/:id', async (req, res) => {
  const vehicle = await findOrFail(Vehicle, req.params.id, 'Vehicle');
  res.json(await vehicle.populate('customer', 'name phone'));
});

vehicleRoutes.post('/', validate(vehicleSchema), async (req, res) => {
  await requireCustomer(req.body.customer);
  await refuseKnownPlate(req.body.registrationNo);
  res.status(201).json(await Vehicle.create(req.body));
});

vehicleRoutes.put('/:id', validate(vehicleSchema.partial()), async (req, res) => {
  const vehicle = await findOrFail(Vehicle, req.params.id, 'Vehicle');
  await requireCustomer(req.body.customer);
  if (req.body.registrationNo) await refuseKnownPlate(req.body.registrationNo, vehicle._id);
  res.json(await vehicle.set(req.body).save());
});

vehicleRoutes.delete('/:id', async (req, res) => {
  const vehicle = await findOrFail(Vehicle, req.params.id, 'Vehicle');
  res.json(await removeRecord(vehicle, await Job.exists({ vehicle: vehicle._id })));
});
