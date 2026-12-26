import { Settings } from '../models/Settings.js';
import { defaultSettings } from '../scheduler/defaultSettings.js';

// The scheduler's defaults, plus the price of a diagnosis (NPR 300), which only bills need.
const STARTING_VALUES = { ...defaultSettings, diagnosisPrice: 30000 };

// Returns the settings document, creating it with the starting values the first time.
export async function getSettings() {
  return Settings.findByIdAndUpdate(
    'garage',
    { $setOnInsert: STARTING_VALUES },
    { upsert: true, returnDocument: 'after' },
  );
}
