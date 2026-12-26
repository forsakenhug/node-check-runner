import { spawnSync } from 'node:child_process';

const [limit, ...files] = process.argv.slice(2);
const timeout = Number(limit);
if (!/^[1-9]\d*$/.test(limit ?? '') || !Number.isSafeInteger(timeout) ||
    timeout > 2_147_483_647 || !files.length || files.some(file => !file || file.startsWith('-'))) {
  console.error('Usage: node run-test-files.mjs <timeout-ms> <test-file>...');
  process.exit(2);
}
const env = { ...process.env };
delete env.NODE_TEST_CONTEXT;
let failed = false;
for (const file of files) {
  // One child per file; do not spawn another Node test-runner worker.
  const result = spawnSync(process.execPath,
    ['--test', '--test-isolation=none', '--', file],
    { stdio: 'inherit', env, timeout, killSignal: 'SIGKILL', windowsHide: true });
  if (result.error?.code === 'ETIMEDOUT') {
    console.error(`TIMEOUT after ${timeout} ms: ${file}`);
    failed = true;
  } else if (result.error || result.status !== 0) {
    console.error(`FAILED: ${file} (${result.error?.code ?? result.signal ?? result.status})`);
    failed = true;
  }
}
if (failed) process.exitCode = 1;
