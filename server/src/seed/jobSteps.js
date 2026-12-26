// The steps of a sample job. They use the same services as the app, at a pretended time,
// so the history, the stock and the bills agree with each other.
import mongoose from 'mongoose';
import { Job } from '../models/Job.js';
import { Service } from '../models/Service.js';
import { User } from '../models/User.js';
import { Vehicle } from '../models/Vehicle.js';
import { createJob } from '../services/jobs.js';
import { moveJob } from '../services/jobStatus.js';
import { startJob } from '../services/jobWork.js';
import { MANAGER, MECHANICS } from './people.js';

// Mongoose stamps createdAt and updatedAt with mongoose.now(), so the seed can set "now".
export function pretendItIs(time) {
  mongoose.now = () => time;
  return time;
}

export async function findUsers() {
  const manager = await User.findOne({ email: MANAGER.email });
  const [ramesh, sita] = await Promise.all(
    MECHANICS.map((mechanic) => User.findOne({ email: mechanic.email })),
  );
  return { manager, ramesh, sita };
}

// `details` holds the services by name, or needsDiagnosis and the reported problem.
export async function register(plate, details, managerId, time) {
  const vehicle = await Vehicle.findOne({ registrationNo: plate });
  const services = await Service.find({
    name: { $in: details.services ?? [] },
    vehicleType: vehicle.type,
  });
  const input = { ...details, vehicle: vehicle.id, services: services.map((each) => each.id) };
  return createJob(input, managerId, pretendItIs(time));
}

// Stands in for the scheduler, which is not running while the database is seeded.
export async function handOver(jobId, mechanicId, time) {
  const job = await Job.findById(jobId);
  job.mechanic = mechanicId;
  moveJob(job, 'ASSIGNED', { at: pretendItIs(time) });
  await job.save();
}

export async function begin(jobId, mechanicId, time) {
  await handOver(jobId, mechanicId, time);
  await startJob(jobId, mechanicId, pretendItIs(time));
}
