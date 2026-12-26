import mongoose from 'mongoose';

export const VEHICLE_TYPES = ['BIKE', 'CAR'];

const vehicleSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    type: { type: String, enum: VEHICLE_TYPES, required: true },
    registrationNo: { type: String, required: true, unique: true },
    make: { type: String, required: true },
    model: { type: String, required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Vehicle = mongoose.model('Vehicle', vehicleSchema);
