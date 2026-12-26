import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { conflict, notFound } from '../errors.js';
import { validate } from '../middleware/validate.js';
import { ACTIVE_STATUSES, Job } from '../models/Job.js';
import { ROLES, User } from '../models/User.js';
import { mechanicSchema } from '../schemas/records.js';
import { inTurn } from '../scheduler/schedulerService.js';
import { announceChange } from '../services/changes.js';
import { activeFilter, removeRecord } from '../services/records.js';

export const mechanicRoutes = Router();

async function findMechanic(id) {
  const mechanic = await User.findOne({ _id: id, role: ROLES.MECHANIC });
  if (!mechanic) throw notFound('Mechanic');
  return mechanic;
}

// A mechanic with a job in hand cannot leave the list of workers. Call it inside inTurn(), with
// the save: otherwise the scheduler could give out a job between the check and the save.
async function refuseWhileWorking(mechanic) {
  if (await Job.exists({ mechanic: mechanic._id, status: { $in: ACTIVE_STATUSES } })) {
    throw conflict('MECHANIC_BUSY', `${mechanic.name} has a job in hand. Finish it first.`);
  }
}

// Swaps the plain password of the form for its hash.
async function withPasswordHash({ password, ...fields }) {
  if (password) fields.passwordHash = await bcrypt.hash(password, 10);
  return fields;
}

mechanicRoutes.get('/', async (req, res) => {
  const filter = { role: ROLES.MECHANIC, ...activeFilter(req.query) };
  res.json({ items: await User.find(filter).sort({ name: 1 }) });
});

mechanicRoutes.get('/:id', async (req, res) => {
  res.json(await findMechanic(req.params.id));
});

mechanicRoutes.post('/', validate(mechanicSchema), async (req, res) => {
  const fields = await withPasswordHash(req.body);
  const mechanic = await User.create({ ...fields, role: ROLES.MECHANIC });
  await announceChange('mechanic');
  res.status(201).json(mechanic);
});

mechanicRoutes.put('/:id', validate(mechanicSchema.partial()), async (req, res) => {
  const fields = await withPasswordHash(req.body);
  const leaves = fields.onDuty === false || fields.active === false;
  const mechanic = await inTurn(async () => {
    const found = await findMechanic(req.params.id);
    if (leaves) await refuseWhileWorking(found);
    return found.set(fields).save();
  });
  await announceChange('mechanic');
  res.json(mechanic);
});

mechanicRoutes.delete('/:id', async (req, res) => {
  const result = await inTurn(async () => {
    const mechanic = await findMechanic(req.params.id);
    await refuseWhileWorking(mechanic);
    const inUse = await Job.exists({
      $or: [{ mechanic: mechanic._id }, { 'history.by': mechanic._id }],
    });
    return removeRecord(mechanic, inUse);
  });
  await announceChange('mechanic');
  res.json(result);
});
