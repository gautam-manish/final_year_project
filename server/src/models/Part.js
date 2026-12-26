import mongoose from 'mongoose';

const partSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    unit: { type: String, required: true },
    // Stock on the shelf, and the share of it already promised to jobs.
    onHand: { type: Number, default: 0, min: 0 },
    reserved: { type: Number, default: 0, min: 0 },
    reorderLevel: { type: Number, default: 0 },
    price: { type: Number, required: true },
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

// Strength 2 compares without capitals: "engine oil" and "Engine oil" are the same part.
partSchema.index(
  { name: 1 },
  { unique: true, name: 'unique_name', collation: { locale: 'en', strength: 2 } },
);

partSchema.virtual('available').get(function () {
  // A part filled into another record may come without its counts.
  if (this.onHand === undefined) return undefined;
  return this.onHand - this.reserved;
});

export const Part = mongoose.model('Part', partSchema);
