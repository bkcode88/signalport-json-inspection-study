'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const {spawnSync} = require('node:child_process');
const ROOT = path.resolve(__dirname, '..');
const CLI = path.join(ROOT, 'inspect.cjs');
const {inspectMessage} = require('../webhook-validator.js');
const fixtures = JSON.parse(fs.readFileSync(path.join(ROOT, 'fixture-results.json'), 'utf8'));

function cli(input, args = []) {
  return spawnSync(process.execPath, [CLI, ...args], {
    input, encoding: 'utf8', timeout: 5000, maxBuffer: 128 * 1024,
  });
}

test('the original public snapshot matches every recorded hash', () => {
  const provenance = JSON.parse(fs.readFileSync(path.join(ROOT, 'PROVENANCE.json')));
  assert.equal(provenance.original_files['webhook-validator.js'],
    '5e375bd14eb318c3c54bf0a9f0d505bd9ffd83799e50555fbceebff29c4c0304');
  for (const [name, expected] of Object.entries(provenance.original_files)) {
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, name))).digest('hex'), expected, name);
  }
});

for (const fixture of fixtures.results) {
  test('published fixture: ' + fixture.group + '/' + fixture.id, () => {
    assert.deepEqual(inspectMessage(fixture.input), {
      valid: fixture.valid, summary: fixture.summary, details: fixture.details,
    });
  });
}

test('the original runner independently reproduces the published result file', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'signalport-public-study-'));
  try {
    for (const name of ['run-fixtures.cjs', 'webhook-validator.js']) {
      fs.copyFileSync(path.join(ROOT, name), path.join(temp, name));
    }
    const run = spawnSync(process.execPath, ['run-fixtures.cjs'], {
      cwd: temp, encoding: 'utf8', timeout: 5000,
    });
    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual(fs.readFileSync(path.join(temp, 'fixture-results.json')),
      fs.readFileSync(path.join(ROOT, 'fixture-results.json')));
    const counts = JSON.parse(run.stdout);
    assert.deepEqual([counts.cases, counts.inspection_checked, counts.needs_review], [32, 20, 12]);
  } finally {
    fs.rmSync(temp, {recursive: true, force: true});
  }
});

test('valid syntax is reported without pretending that an unknown broker symbol is ready', () => {
  const run = cli('{"side":"buy","symbol":"NOT_A_REAL_BROKER_SYMBOL"}');
  assert.equal(run.status, 0);
  const result = JSON.parse(run.stdout);
  assert.equal(result.inspection, 'checked');
  assert.equal(result.scope, 'local_json_inspection_only');
  assert.match(result.details.join(' '), /does not establish delivery, supported semantics or broker readiness/);
  assert.equal(run.stdout.includes('NOT_A_REAL_BROKER_SYMBOL'), false);
});

test('credential-like input needs review without echoing the synthetic value', () => {
  const marker = 'SYNTHETIC_CLI_VALUE_DO_NOT_PRINT';
  const run = cli(JSON.stringify({password: marker}));
  assert.equal(run.status, 1);
  assert.equal(JSON.parse(run.stdout).inspection, 'needs_review');
  assert.equal((run.stdout + run.stderr).includes(marker), false);
});

test('documented secret-detection gaps remain explicit and still do not echo values', () => {
  const marker = 'SYNTHETIC_ARRAY_VALUE_DO_NOT_PRINT';
  const run = cli(JSON.stringify({items: [{password: marker}]}));
  assert.equal(run.status, 0); // A documented limitation, not a security clearance.
  assert.equal(JSON.parse(run.stdout).inspection, 'checked');
  assert.equal((run.stdout + run.stderr).includes(marker), false);
});

test('malformed JSON needs review rather than throwing or echoing the input', () => {
  const run = cli('{"event":"SYNTHETIC_BROKEN_VALUE",}');
  assert.equal(run.status, 1);
  assert.equal(JSON.parse(run.stdout).inspection, 'needs_review');
  assert.equal(run.stdout.includes('SYNTHETIC_BROKEN_VALUE'), false);
});

test('the CLI can read the included scrubbed example from a file', () => {
  const run = cli('', ['--file', path.join(ROOT, 'examples/informational.json')]);
  assert.equal(run.status, 0);
  assert.equal(JSON.parse(run.stdout).inspection, 'checked');
});

test('an input read error does not expose the path', () => {
  const marker = 'SYNTHETIC_PRIVATE_PATH_DO_NOT_PRINT';
  const run = cli('', ['--file', path.join(os.tmpdir(), marker, 'missing.json')]);
  assert.equal(run.status, 2);
  assert.equal((run.stdout + run.stderr).includes(marker), false);
  assert.match(JSON.parse(run.stderr).error, /Unable to read/);
});

test('oversized transport input is bounded before inspection', () => {
  const run = cli('x'.repeat(64 * 1024 + 1));
  assert.equal(run.status, 2);
  assert.match(JSON.parse(run.stderr).error, /64 KiB/);
});

test('the original 12000-character inspection limit is preserved', () => {
  const run = cli(JSON.stringify({event: 'x'.repeat(12000)}));
  assert.equal(run.status, 1);
  assert.match(JSON.parse(run.stdout).summary, /12,000 characters/);
  assert.ok(run.stdout.length < 1000);
});

test('help and malformed arguments do not wait for interactive input', () => {
  const help = cli('', ['--help']);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /not delivery/);
  const bad = cli('', ['--unexpected']);
  assert.equal(bad.status, 2);
  assert.match(JSON.parse(bad.stderr).error, /Use --file/);
});

test('inspection works with common Node network clients and fetch disabled', () => {
  const preload = `
    const Module = require('node:module');
    const load = Module._load;
    Module._load = function(name, ...args) {
      if (/^(node:)?(http|https|http2|net|tls|dgram|dns)$/.test(name)) throw new Error('Network forbidden in this test');
      return load.call(this, name, ...args);
    };
    global.fetch = () => { throw new Error('Network forbidden in this test'); };
    require(${JSON.stringify(CLI)});
  `;
  const run = spawnSync(process.execPath, ['-e', preload], {
    input: '{"event":"inspect_example"}', encoding: 'utf8', timeout: 5000,
  });
  assert.equal(run.status, 0, run.stderr);
  assert.equal(JSON.parse(run.stdout).inspection, 'checked');
});
