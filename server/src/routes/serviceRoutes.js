import { Router } from 'express';
import { findOrFail, invalidField } from '../errors.js';
import { validate } from '../middleware/validate.js';
import { Job } from '../models/Job.js';
import { Part } from '../models/Part.js';
import { Service } from '../models/Service.js';
import { serviceSchema } from '../schemas/records.js';
import { activeFilter, removeRecord } from '../services/records.js';

export const serviceRoutes = Router();

// Every part of a service must exist and be in use.
async function checkParts(parts) {
  const ids = parts.map((line) => line.part);
  const found = await Part.countDocuments({ _id: { $in: ids }, active: true });
  if (found !== ids.length) throw invalidField('parts', 'Choose parts from the list.');
}

serviceRoutes.get('/', async (req, res) => {
  const filter = activeFilter(req.query);
  if (req.query.vehicleType) filter.vehicleType = String(req.query.vehicleType);
  const items = await Service.find(filter)
    .sort({ vehicleType: 1, name: 1 })
    .populate('parts.part', 'name unit price');
  res.json({ items });
});

serviceRoutes.get('/:id', async (req, res) => {
  const service = await findOrFail(Service, req.params.id, 'Service');
  res.json(await service.populate('parts.part', 'name unit price'));
});

serviceRoutes.post('/', validate(serviceSchema), async (req, res) => {
  await checkParts(req.body.parts);
  res.status(201).json(await Service.create(req.body));
});

serviceRoutes.put('/:id', validate(serviceSchema.partial()), async (req, res) => {
  const service = await findOrFail(Service, req.params.id, 'Service');
  // Also when it is switched on again: one of its parts may have been switched off since.
  if (req.body.parts || req.body.active) await checkParts(req.body.parts ?? service.parts);
  res.json(await service.set(req.body).save());
});

serviceRoutes.delete('/:id', async (req, res) => {
  const service = await findOrFail(Service, req.params.id, 'Service');
  res.json(await removeRecord(service, await Job.exists({ services: service._id })));
});
