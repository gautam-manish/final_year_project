import { Router } from 'express';
import { invalidField } from '../errors.js';
import { validate } from '../middleware/validate.js';
import { settingsSchema } from '../schemas/settings.js';
import { announceChange } from '../services/changes.js';
import { getSettings } from '../services/settings.js';

export const settingsRoutes = Router();

settingsRoutes.get('/', async (req, res) => {
  res.json(await getSettings());
});

settingsRoutes.put('/', validate(settingsSchema), async (req, res) => {
  const settings = await getSettings();
  settings.set(req.body);
  // "HH:MM" texts compare in the same order as the times they stand for.
  if (settings.openTime >= settings.closeTime) {
    throw invalidField('closeTime', 'Closing time must be after opening time.');
  }
  if (settings.quickJobMax >= settings.longJobMin) {
    throw invalidField('longJobMin', 'A long job must be longer than a quick one.');
  }
  await settings.save();
  await announceChange('settings');
  res.json(settings);
});
