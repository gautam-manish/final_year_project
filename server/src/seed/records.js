import bcrypt from 'bcryptjs';
import { Customer } from '../models/Customer.js';
import { Part } from '../models/Part.js';
import { Service } from '../models/Service.js';
import { ROLES, User } from '../models/User.js';
import { Vehicle } from '../models/Vehicle.js';
import { getSettings } from '../services/settings.js';
import { stockIn } from '../services/stock.js';
import { PARTS, SERVICES } from './catalogue.js';
import { CUSTOMERS, MANAGER, MECHANICS } from './people.js';

async function createUser(person, role, password) {
  if (!password) throw new Error('The seed passwords are missing from server/.env.');
  const passwordHash = await bcrypt.hash(password, 10);
  return User.create({ ...person, role, passwordHash });
}

async function createCatalogue(managerId, openingTime) {
  const partIds = {};
  for (const { stock, ...fields } of PARTS) {
    const part = await Part.create(fields);
    partIds[part.name] = part._id;
    // Through stock-in, so every part starts with a movement in its history.
    await stockIn(part._id, stock, managerId, openingTime);
  }
  for (const { parts, ...fields } of SERVICES) {
    const lines = Object.entries(parts).map(([name, quantity]) => ({
      part: partIds[name],
      quantity,
    }));
    await Service.create({ ...fields, parts: lines });
  }
}

// Sign-ins, settings, catalogue, stock, customers and vehicles.
export async function seedRecords(openingTime) {
  const managerPassword = process.env.SEED_MANAGER_PASSWORD;
  const manager = await createUser(MANAGER, ROLES.MANAGER, managerPassword);
  for (const mechanic of MECHANICS) {
    await createUser(mechanic, ROLES.MECHANIC, process.env.SEED_MECHANIC_PASSWORD);
  }
  await getSettings();
  await createCatalogue(manager._id, openingTime);
  for (const { vehicles, ...fields } of CUSTOMERS) {
    const customer = await Customer.create(fields);
    for (const vehicle of vehicles) await Vehicle.create({ ...vehicle, customer: customer._id });
  }
}
