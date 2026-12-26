import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import request from 'supertest';
import { app } from '../src/app.js';
import { buildIndexes, connectDatabase } from '../src/db.js';
import { Customer } from '../src/models/Customer.js';
import { Job } from '../src/models/Job.js';
import { Part } from '../src/models/Part.js';
import { Service } from '../src/models/Service.js';
import { User } from '../src/models/User.js';
import { Vehicle } from '../src/models/Vehicle.js';
import { moveJob } from '../src/services/jobStatus.js';

export const PASSWORD = 'test-password';

export async function startDatabase() {
  await connectDatabase();
  await mongoose.connection.dropDatabase();
  await buildIndexes();
}

export async function stopDatabase() {
  await mongoose.disconnect();
}

// A Supertest agent that keeps the login cookie, like a browser.
export async function signIn(email) {
  const agent = request.agent(app);
  const response = await agent.post('/api/auth/login').send({ email, password: PASSWORD });
  if (response.status !== 200) throw new Error(`Could not sign in as ${email}`);
  return agent;
}

// A manager and the two mechanics of the spec, a bike, a car and two services.
export async function createGarage() {
  const passwordHash = await bcrypt.hash(PASSWORD, 4);
  const user = (name, role, skills) =>
    User.create({ name, email: `${name}@test.local`, role, skills, passwordHash });
  const manager = await user('manager', 'MANAGER', []);
  const ramesh = await user('ramesh', 'MECHANIC', ['general', 'engine']);
  const sita = await user('sita', 'MECHANIC', ['general', 'electrical']);

  const customer = await Customer.create({ name: 'Hari Thapa', phone: '9841000001' });
  const vehicle = (type, registrationNo) =>
    Vehicle.create({ customer, type, registrationNo, make: 'Honda', model: 'Test' });
  const bike = await vehicle('BIKE', 'BA 2 PA 4561');
  const car = await vehicle('CAR', 'BA 12 CHA 3456');

  const patch = await Part.create({ name: 'Patch', unit: 'piece', price: 5000, onHand: 10 });
  const clutch = await Part.create({ name: 'Clutch plate', unit: 'piece', price: 450000, onHand: 1 });
  const service = (name, vehicleType, estimateMinutes, skill, part) =>
    Service.create({
      name,
      vehicleType,
      estimateMinutes,
      requiredSkills: [skill],
      parts: [{ part, quantity: 1 }],
      labourPrice: 10000,
    });
  const puncture = await service('Puncture repair', 'BIKE', 15, 'general', patch);
  const clutchRepair = await service('Clutch repair', 'CAR', 180, 'engine', clutch);

  return { manager, ramesh, sita, customer, bike, car, patch, clutch, puncture, clutchRepair };
}

// Stands in for the scheduler: gives a READY job to a mechanic.
export async function assign(jobId, mechanic) {
  const job = await Job.findById(jobId);
  job.mechanic = mechanic._id;
  moveJob(job, 'ASSIGNED', { at: new Date() });
  await job.save();
}
