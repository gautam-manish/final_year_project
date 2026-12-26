import { app } from './app.js';
import { config } from './config.js';
import { connectDatabase } from './db.js';

if (!config.jwtSecret) {
  throw new Error('JWT_SECRET is missing. Run "npm run setup" to create server/.env.');
}

await connectDatabase();

app.listen(config.port, () => {
  console.log(`GarageFlow server on http://localhost:${config.port}`);
});
