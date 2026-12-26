import { spawnSync } from 'node:child_process';

const [expected, separator, ...nodeArgs] = process.argv.slice(2);
if (!expected?.trim() || /[\r\n]/.test(expected) || separator !== '--' || !nodeArgs.length) {
  console.error('Usage: node check.mjs "expected stdout line" -- [Node flags] script [args]');
  process.exit(2);
}
const result = spawnSync(process.execPath, nodeArgs, {
  encoding: 'utf8', timeout: 30_000, maxBuffer: 4 * 1024 * 1024, windowsHide: true,
});
if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);
if (result.error || result.status === null) {
  console.error('CHECK RUNNER: could not complete:', result.error?.code ?? result.signal ?? 'unknown');
  process.exit(2);
}
if (result.status !== 0) process.exit(result.status);
if (!result.stdout.split(/\r?\n/).some(line => line === expected)) {
  console.error('CHECK RUNNER: child exited 0 without the expected stdout line:', expected);
  process.exit(1);
}
