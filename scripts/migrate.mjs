import { spawn } from 'node:child_process';

const remote = process.argv.includes('--remote');
const target = remote ? '--remote' : '--local';

function run(args) {
  return new Promise((resolve, reject) => {
    const child = spawn('npx', ['wrangler', 'd1', 'migrations', 'apply', 'technamooz_ai', target], {
      stdio: 'inherit',
      shell: process.platform === 'win32'
    });
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`wrangler migration failed (${signal || code})`));
    });
  });
}

try {
  if (remote) {
    console.error('Remote D1 migration selected. Confirm the target account and backup before continuing.');
  }
  await run([target]);
  console.log(`D1 migrations applied successfully (${target}).`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
