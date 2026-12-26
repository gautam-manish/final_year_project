// The Express app without listen(), so that the tests can call it directly.
import cookieParser from 'cookie-parser';
import express from 'express';
import { notFound } from './errors.js';
import { requireLogin, requireRole } from './middleware/auth.js';
import { errorHandler } from './middleware/errorHandler.js';
import { ROLES } from './models/User.js';
import { authRoutes } from './routes/authRoutes.js';
import { billRoutes } from './routes/billRoutes.js';
import { customerRoutes } from './routes/customerRoutes.js';
import { dashboardRoutes } from './routes/dashboardRoutes.js';
import { decisionRoutes } from './routes/decisionRoutes.js';
import { jobRoutes } from './routes/jobRoutes.js';
import { mechanicRoutes } from './routes/mechanicRoutes.js';
import { partRoutes } from './routes/partRoutes.js';
import { myWorkRoutes } from './routes/myWorkRoutes.js';
import { promptRoutes } from './routes/promptRoutes.js';
import { queueRoutes } from './routes/queueRoutes.js';
import { serviceRoutes } from './routes/serviceRoutes.js';
import { settingsRoutes } from './routes/settingsRoutes.js';
import { simulationRoutes } from './routes/simulationRoutes.js';
import { skillRoutes } from './routes/skillRoutes.js';
import { vehicleRoutes } from './routes/vehicleRoutes.js';

export const app = express();
const managerOnly = requireRole(ROLES.MANAGER);
const mechanicOnly = requireRole(ROLES.MECHANIC);

app.use(express.json());
app.use(cookieParser());

app.use('/api/auth', authRoutes);
// Everything below needs a signed-in user.
app.use('/api', requireLogin);
app.use('/api/customers', managerOnly, customerRoutes);
app.use('/api/vehicles', managerOnly, vehicleRoutes);
app.use('/api/services', managerOnly, serviceRoutes);
app.use('/api/mechanics', managerOnly, mechanicRoutes);
app.use('/api/settings', managerOnly, settingsRoutes);
app.use('/api/queue', managerOnly, queueRoutes);
app.use('/api/decisions', managerOnly, decisionRoutes);
app.use('/api/simulations', managerOnly, simulationRoutes);
app.use('/api/me', mechanicOnly, myWorkRoutes);
app.use('/api/prompts', mechanicOnly, promptRoutes);
app.use('/api/bills', managerOnly, billRoutes);
app.use('/api/dashboard', managerOnly, dashboardRoutes);
// Mechanics may use parts of these, so the routers check the role themselves.
app.use('/api/parts', partRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/skills', skillRoutes);

app.use('/api', () => {
  throw notFound('This address');
});
app.use(errorHandler);
