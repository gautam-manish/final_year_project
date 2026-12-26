import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

// PENDING: on the mechanic's screen. DEFERRED: "need 5 minutes", asked again at askAgainAt.
export const OPEN_PROMPTS = ['PENDING', 'DEFERRED'];
// The mechanic is left alone for a while after one of these.
export const REFUSED_PROMPTS = ['DECLINED', 'EXPIRED'];

// The question "may your long job pause for this quick one?" and its answer.
const promptSchema = new mongoose.Schema(
  {
    quickJob: { type: ObjectId, ref: 'Job', required: true },
    longJob: { type: ObjectId, ref: 'Job', required: true },
    mechanic: { type: ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: [...OPEN_PROMPTS, ...REFUSED_PROMPTS, 'ACCEPTED', 'CANCELLED'],
      default: 'PENDING',
    },
    expiresAt: { type: Date, required: true },
    askAgainAt: Date,
    answeredAt: Date,
  },
  { timestamps: true },
);
promptSchema.index({ mechanic: 1, status: 1, answeredAt: -1 });

export const Prompt = mongoose.model('Prompt', promptSchema);
