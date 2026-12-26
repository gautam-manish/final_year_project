import { app } from './app.js';
import { config } from './config.js';
import { buildIndexes, connectDatabase } from './db.js';
import { startScheduler } from './scheduler/schedulerService.js';

if (!config.jwtSecret) {
  throw new Error('JWT_SECRET is missing. Run "npm run setup" to create server/.env.');
}

await connectDatabase();
await buildIndexes();
await startScheduler();

app.listen(config.port, (error) => {
  if (error?.code === 'EADDRINUSE') {
    console.error(`Port ${config.port} is already in use. Is GarageFlow already running?`);
    console.error('Stop the program that uses it, then start again.');
    process.exit(1);
  }
  if (error) throw error;
  console.log(`GarageFlow server on http://localhost:${config.port}`);
});
