// Works out what a new job will contain, before anything is saved (spec section 6).
import { AppError, invalidField } from '../errors.js';
import { Part } from '../models/Part.js';
import { Service } from '../models/Service.js';
import { ROLES, User } from '../models/User.js';
import { Vehicle } from '../models/Vehicle.js';
import { readyDatesOfNewJob } from '../scheduler/readyTimes.js';
import { getSettings } from './settings.js';

const DIAGNOSIS_SKILLS = ['general'];

export async function requireSkilledMechanic(skills) {
  const filter = { role: ROLES.MECHANIC, active: true };
  if (skills.length > 0) filter.skills = { $all: skills };
  if (await User.exists(filter)) return;
  const message =
    skills.length > 0
      ? `No mechanic has all the skills this job needs (${skills.join(', ')}).`
      : 'There is no mechanic yet. Add a mechanic first.';
  throw new AppError(400, 'NO_MECHANIC', message);
}

async function diagnosisWork() {
  const settings = await getSettings();
  return {
    type: 'DIAGNOSIS',
    services: [],
    estimateMinutes: settings.diagnosisMinutes,
    requiredSkills: DIAGNOSIS_SKILLS,
    parts: [],
    labourPrice: settings.diagnosisPrice,
  };
}

// Adds up the chosen services: time, skills, labour price and parts.
async function serviceWork(serviceIds, vehicleType) {
  const filter = { _id: { $in: serviceIds }, active: true, vehicleType };
  const services = await Service.find(filter).populate('parts.part');
  if (services.length === 0 || services.length !== serviceIds.length) {
    throw invalidField('services', 'Choose services for this kind of vehicle.');
  }

  const parts = new Map();
  for (const { part, quantity } of services.flatMap((service) => service.parts)) {
    const line = parts.get(part.id) ?? { part: part._id, quantity: 0, unitPrice: part.price };
    line.quantity += quantity;
    parts.set(part.id, line);
  }

  const sum = (field) => services.reduce((total, service) => total + service[field], 0);
  return {
    type: 'SERVICE',
    services: services.map((service) => service._id),
    estimateMinutes: sum('estimateMinutes'),
    requiredSkills: [...new Set(services.flatMap((service) => [...service.requiredSkills]))],
    parts: [...parts.values()],
    labourPrice: sum('labourPrice'),
  };
}

export async function quoteJob({ vehicle: vehicleId, services, needsDiagnosis }) {
  const vehicle = await Vehicle.findById(vehicleId).populate('customer');
  if (!vehicle?.active || !vehicle.customer?.active) {
    throw invalidField('vehicle', 'Choose a vehicle that is in use.');
  }
  const work = needsDiagnosis ? await diagnosisWork() : await serviceWork(services, vehicle.type);
  await requireSkilledMechanic(work.requiredSkills);
  return { vehicle, work };
}

// The quote as the "new job" page shows it, with the stock of each part.
export async function previewJob(input, now) {
  const { work } = await quoteJob(input);
  const found = await Part.find({ _id: { $in: work.parts.map((line) => line.part) } });
  const parts = work.parts.map((line) => {
    const part = found.find((each) => each._id.equals(line.part));
    const { _id, name, unit, available } = part;
    return { ...line, part: { _id, name, unit }, available };
  });
  const partsTotal = parts.reduce((total, line) => total + line.quantity * line.unitPrice, 0);
  const partsShort = parts.some((line) => line.available < line.quantity);
  // Without the parts nobody can say when the job will start.
  const readyTimes = partsShort
    ? { readyFrom: null, readyTo: null }
    : await readyDatesOfNewJob({ work, deadline: input.deadline }, now);
  return {
    ...work,
    parts,
    total: work.labourPrice + partsTotal,
    partsShort,
    ...readyTimes,
  };
}
