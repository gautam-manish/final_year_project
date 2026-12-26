import mongoose from 'mongoose';

export const ROLES = { MANAGER: 'MANAGER', MECHANIC: 'MECHANIC' };

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    // select: false keeps the hash out of every query unless it is asked for.
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: Object.values(ROLES), required: true },
    skills: [String],
    onDuty: { type: Boolean, default: true },
    active: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    // A freshly saved user still holds the hash, so it is also removed from every answer.
    toJSON: { transform: (document, json) => ({ ...json, passwordHash: undefined }) },
  },
);

export const User = mongoose.model('User', userSchema);
