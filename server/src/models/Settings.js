import mongoose from 'mongoose';

// One document holds the garage's settings (spec section 7). Minutes unless named otherwise.
// The starting values are filled in by services/settings.js.
const settingsSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'garage' },
    quickJobMax: Number,
    longJobMin: Number,
    interruptionBudgetPct: Number,
    minWorkGap: Number,
    freeSoon: Number,
    changeover: Number,
    quoteBuffer: Number,
    overrunFloor: Number,
    learningRate: Number,
    diagnosisMinutes: Number,
    diagnosisPrice: Number,
    promptExpiry: Number,
    declineCooldown: Number,
    openTime: String,
    closeTime: String,
    closedDays: [String],
  },
  { timestamps: true, versionKey: false },
);

export const Settings = mongoose.model('Settings', settingsSchema);
