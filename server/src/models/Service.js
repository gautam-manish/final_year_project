import mongoose from 'mongoose';
import { VEHICLE_TYPES } from './Vehicle.js';

const servicePartSchema = new mongoose.Schema(
  {
    part: { type: mongoose.Schema.Types.ObjectId, ref: 'Part', required: true },
    quantity: { type: Number, required: true },
  },
  { _id: false },
);

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    vehicleType: { type: String, enum: VEHICLE_TYPES, required: true },
    estimateMinutes: { type: Number, required: true },
    requiredSkills: [String],
    parts: [servicePartSchema],
    labourPrice: { type: Number, required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// "Oil change" exists once for bikes and once for cars, so the pair is unique.
serviceSchema.index({ name: 1, vehicleType: 1 }, { unique: true });

export const Service = mongoose.model('Service', serviceSchema);
