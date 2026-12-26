// npm run setup: installs the server and the client, then creates server/.env once.
import { execSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

for (const folder of ['server', 'client']) {
  // ci installs exactly what the lock file says and never changes that file.
  execSync('npm ci', { cwd: folder, stdio: 'inherit' });
}

if (!existsSync('server/.env')) {
  const secret = randomBytes(32).toString('hex');
  const example = readFileSync('server/.env.example', 'utf8');
  writeFileSync('server/.env', example.replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${secret}`));
  console.log('Created server/.env');
}
