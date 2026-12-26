import { Router } from 'express';
import { conflict, findOrFail } from '../errors.js';
import { requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { Job } from '../models/Job.js';
import { Part } from '../models/Part.js';
import { Service } from '../models/Service.js';
import { StockMovement } from '../models/StockMovement.js';
import { ROLES } from '../models/User.js';
import { partSchema, stockInSchema } from '../schemas/records.js';
import { activeFilter, removeRecord } from '../services/records.js';
import { stockIn } from '../services/stock.js';

export const partRoutes = Router();
const managerOnly = requireRole(ROLES.MANAGER);

async function refuseWhileNeeded(part) {
  // A reserved part always belongs to such a job, so this covers reservations too.
  const unfinished = { $nin: ['DONE', 'CANCELLED'] };
  if (await Job.exists({ 'parts.part': part._id, status: unfinished })) {
    const message = 'A job that is not finished needs this part. Finish or cancel that job first.';
    throw conflict('IN_USE', message);
  }
  if (await Service.exists({ 'parts.part': part._id, active: true })) {
    throw conflict('IN_USE', 'A service uses this part. Change the service first.');
  }
}

// Mechanics need the list to report used parts, but not the prices.
partRoutes.get('/', async (req, res) => {
  const parts = await Part.find(activeFilter(req.query)).sort({ name: 1 });
  if (req.user.role === ROLES.MANAGER) return res.json({ items: parts });
  const items = parts.map(({ _id, name, unit, available }) => ({ _id, name, unit, available }));
  res.json({ items });
});

partRoutes.get('/:id', managerOnly, async (req, res) => {
  res.json(await findOrFail(Part, req.params.id, 'Part'));
});

// onHand is not part of the form: stock only changes through stock-in and jobs.
partRoutes.post('/', managerOnly, validate(partSchema), async (req, res) => {
  res.status(201).json(await Part.create(req.body));
});

partRoutes.put('/:id', managerOnly, validate(partSchema.partial()), async (req, res) => {
  const part = await findOrFail(Part, req.params.id, 'Part');
  if (req.body.active === false) await refuseWhileNeeded(part);
  res.json(await part.set(req.body).save());
});

partRoutes.delete('/:id', managerOnly, async (req, res) => {
  const part = await findOrFail(Part, req.params.id, 'Part');
  await refuseWhileNeeded(part);
  const inUse =
    (await Job.exists({ 'parts.part': part._id })) ||
    (await StockMovement.exists({ part: part._id })) ||
    (await Service.exists({ 'parts.part': part._id }));
  res.json(await removeRecord(part, inUse));
});

partRoutes.post('/:id/stock-in', managerOnly, validate(stockInSchema), async (req, res) => {
  res.json(await stockIn(req.params.id, req.body.quantity, req.user._id, new Date()));
});

partRoutes.get('/:id/movements', managerOnly, async (req, res) => {
  await findOrFail(Part, req.params.id, 'Part');
  const items = await StockMovement.find({ part: req.params.id })
    .sort({ createdAt: -1 })
    .populate('job', 'jobNumber')
    .populate('user', 'name');
  res.json({ items });
});
