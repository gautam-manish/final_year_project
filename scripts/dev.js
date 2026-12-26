// npm run dev: runs the server and the client together. Ctrl+C stops both.
import { spawn } from 'node:child_process';

for (const folder of ['server', 'client']) {
  spawn('npm run dev', { cwd: folder, shell: true, stdio: 'inherit' });
}
