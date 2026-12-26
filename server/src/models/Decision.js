import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const candidateSchema = new mongoose.Schema(
  {
    job: { type: ObjectId, ref: 'Job', required: true },
    waited: { type: Number, required: true },
    estimate: { type: Number, required: true },
    score: { type: Number, required: true },
  },
  { _id: false },
);

// The scheduler's log. It answers the question "why was this job chosen?".
const decisionSchema = new mongoose.Schema(
  {
    at: { type: Date, required: true, index: true },
    kind: { type: String, enum: ['ASSIGN', 'INTERRUPT'], required: true },
    mechanic: { type: ObjectId, ref: 'User', required: true },
    chosenJob: { type: ObjectId, ref: 'Job', required: true },
    reason: { type: String, required: true },
    candidates: [candidateSchema],
  },
  { timestamps: true },
);

export const Decision = mongoose.model('Decision', decisionSchema);

// Saves one decision with the jobs it was chosen from, as rankJobs() returned them.
export async function logDecision({ candidates, ...decision }, now, session) {
  const lines = candidates.map(({ job, score }) => ({
    job: job.id,
    waited: now - job.arrivedAt,
    estimate: job.estimate,
    score,
  }));
  await Decision.create([{ ...decision, candidates: lines }], { session });
}
