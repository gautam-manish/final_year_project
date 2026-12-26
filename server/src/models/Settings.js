import mongoose from 'mongoose';

// One document holds the garage's settings (spec section 7). Minutes unless named otherwise.
const settingsSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'garage' },
    quickJobMax: { type: Number, default: 20 },
    longJobMin: { type: Number, default: 60 },
    interruptionBudgetPct: { type: Number, default: 0.2 },
    minWorkGap: { type: Number, default: 30 },
    freeSoon: { type: Number, default: 15 },
    changeover: { type: Number, default: 5 },
    quoteBuffer: { type: Number, default: 15 },
    overrunFloor: { type: Number, default: 5 },
    learningRate: { type: Number, default: 0.3 },
    diagnosisMinutes: { type: Number, default: 30 },
    diagnosisPrice: { type: Number, default: 30000 },
    promptExpiry: { type: Number, default: 5 },
    declineCooldown: { type: Number, default: 15 },
    openTime: { type: String, default: '09:00' },
    closeTime: { type: String, default: '18:00' },
    closedDays: { type: [String], default: ['Saturday'] },
  },
  { timestamps: true, versionKey: false },
);

export const Settings = mongoose.model('Settings', settingsSchema);
