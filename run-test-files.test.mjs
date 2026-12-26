import { spawnSync } from 'node:child_process';
import { mkdtempSync, unlinkSync, rmdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import test from 'node:test';
const script = fileURLToPath(new URL('./run-test-files.mjs', import.meta.url));

function scenario(t, ...fixtures) {
  const cwd = mkdtempSync(path.join(path.dirname(script), '.node-check-fixture-'));
  const created = [];
  t.after(() => {
    for (const file of created) unlinkSync(file);
    rmdirSync(cwd);
  });
  for (const [name, body] of fixtures) {
    const file = path.join(cwd, name);
    writeFileSync(file, body);
    created.push(file);
  }
  return (...args) => spawnSync(process.execPath, [script, ...args],
    { cwd, encoding: 'utf8', timeout: 6000, windowsHide: true });
}
const success = 'require("node:test")("fixture passes", () => {})';

test('normal test file passes', t => {
  const result = scenario(t, ['one file.cjs', success])('2000', 'one file.cjs');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /fixture passes/);
});

test('a passing test with a live handle times out, names the file, and does not skip the next file', t => {
  const result = scenario(t,
    ['stalled.cjs', success + '; setInterval(() => {}, 100)'],
    ['next.cjs', success.replace('fixture passes', 'next fixture ran')])('650', 'stalled.cjs', 'next.cjs');
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /TIMEOUT after 650 ms: stalled\.cjs/);
  assert.match(result.stdout, /next fixture ran/);
});

test('assertion failures are named and never become success', t => {
  const result = scenario(t, ['failed.cjs', 'require("node:test")("failure", () => { throw Error("test failure") })'])('2000','failed.cjs');
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /FAILED: failed\.cjs/);
});

test('invalid or missing arguments are rejected', t => {
  const run = scenario(t);
  for (const args of [['0','t.cjs'], ['1e3','t.cjs'], ['1000'], ['1000','--eval']]) {
    assert.equal(run(...args).status, 2, args.join(' '));
  }
});
