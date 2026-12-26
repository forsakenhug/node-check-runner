# Node Check Runner

A tiny, dependency-free wrapper for legacy Node checks that print a stable success line. Exit zero alone cannot distinguish a check that ran from a module that only loaded and exported a function.

```sh
node check.mjs "ok   all lesson keys checked" -- ./tools/check-lessons.cjs
node --test check.test.mjs
```

Pass Node flags before the script and script arguments after it. The wrapper starts the same Node binary without a shell, forwards output, preserves a child failure, and requires the exact line on stdout for success. A launch error, signal, 30-second timeout, or output-limit failure returns 2. Run it only with test commands you trust.

This does not discover tests, count assertions, or prove coverage. Pick a line that the check prints only after its assertions pass. For TAP suites, prefer a TAP-aware runner. If a helper is registered as a test, point the runner at its real entry point instead; when keeping a separate entry point makes sense, use a small driver that actually calls the helper.

## Reproduced case

[Barkstreet Snakes #897](https://github.com/HaakTuah/barkstreet-snakes/issues/897): the issue's lesson helper is not itself a test entry point. At revision `5f1aa2bd`, on Windows / Node 24.20.0, the helper failed to load without the required Node flag; with the flag it exited 0 silently. A separate driver called the unchanged helper with two synthetic inputs: a matching Field guide row passed with the expected line; a missing row failed with its original diagnostic. This is a local reproduction of the lesson helper, not a run or patch of the upstream audit.

## Time-limit explicit Node test files

~~~sh
node run-test-files.mjs 300000 tests/first.test.mjs tests/second.test.mjs
~~~

With Node 24 or newer, this runs one independent Node process per file.
It fails the overall command if a file fails or exceeds the deadline, names
that file and continues to the next one. Keep discovery in the existing
runner. Do not use this for tests that require a shared process or that need
a whole subprocess tree cleaned up; the timeout targets the direct Node child.

For [Falcone #2344](https://github.com/gntik-ai/falcone/issues/2344), the
runner from `f18cba3a` waited for an extra open handle in a controlled fixture.
The per-file check named the slow file, returned failure and still ran a normal
file. The reproduction used fixture discovery in place of workspace discovery;
it did not reproduce the intermittent CI freeze or run the full Falcone suite.
