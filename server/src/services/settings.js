import { Settings } from '../models/Settings.js';

// Returns the settings document, creating it with the default values the first time.
export async function getSettings() {
  return Settings.findByIdAndUpdate('garage', {}, {
    upsert: true,
    returnDocument: 'after',
    setDefaultsOnInsert: true,
  });
}
