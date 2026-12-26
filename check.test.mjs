import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import test from 'node:test';

const cli = fileURLToPath(new URL('check.mjs', import.meta.url));
const run = (code) => spawnSync(process.execPath, [cli, 'assertions ran', '--', '-e', code],
  { encoding: 'utf8' });
test('accepts a full exact stdout line', () => assert.equal(run("console.log('assertions ran')").status, 0));
test('rejects a silently successful child', () => {
  const r = run('module.exports = () => {}');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /exited 0/);
});
test('does not accept stderr as a success signal', () => assert.equal(run("console.error('assertions ran')").status, 1));
test('does not accept a substring', () => assert.equal(run("console.log('no assertions ran')").status, 1));
test('preserves child failure even if its stdout matches', () => {
  const r = run("console.log('assertions ran'); console.error('missing data'); process.exit(7)");
  assert.equal(r.status, 7);
  assert.match(r.stderr, /missing data/);
});
test('rejects a missing separator', () => {
  const r = spawnSync(process.execPath, [cli, 'assertions ran', '-e', ''], { encoding: 'utf8' });
  assert.equal(r.status, 2);
});
test('preserves a Windows CRLF line', () => assert.equal(run("process.stdout.write('assertions ran\\r\\n')").status, 0));
