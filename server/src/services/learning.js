import { Service } from '../models/Service.js';
import { learnEstimate } from '../scheduler/scheduler.js';

// Spec 8.5: only a job with exactly one service says how long that service takes.
export async function learnFromJob(job, settings) {
  if (job.type !== 'SERVICE' || job.services.length !== 1) return;
  // No working minutes means it was done outside opening hours, so there is nothing to learn.
  if (job.workedMinutes === 0) return;

  const service = await Service.findById(job.services[0]);
  service.estimateMinutes = learnEstimate(service.estimateMinutes, job.workedMinutes, settings);
  await service.save();
}
