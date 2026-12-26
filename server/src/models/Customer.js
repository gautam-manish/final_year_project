import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    address: String,
    active: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      // The virtuals option would also add "id", a second copy of "_id".
      transform: (document, json) => ({ ...json, id: undefined }),
    },
  },
);

// Lets a query fill in the customer's vehicles with populate('vehicles').
customerSchema.virtual('vehicles', {
  ref: 'Vehicle',
  localField: '_id',
  foreignField: 'customer',
});

export const Customer = mongoose.model('Customer', customerSchema);
