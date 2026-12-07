import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { MAX_BYTES, PHASES, createQuestCore } from '../scripts/quest_core.mjs';
import * as cliModule from '../scripts/quest_record.mjs';

const catalog = JSON.parse(readFileSync(new URL('../skills/run-learning-quest/references/quests.json', import.meta.url), 'utf8'));
const coreSource = readFileSync(new URL('../scripts/quest_core.mjs', import.meta.url), 'utf8');
const cli = fileURLToPath(new URL('../scripts/quest_record.mjs', import.meta.url));
const core = createQuestCore(catalog);

// Exact stdout of `node scripts/quest_record.mjs create frontier-operator` on main at 1d1435e.
const MAIN_CREATE_OUTPUT = `{
  "schema": "starlight.academy_quest_practice.v1",
  "catalogVersion": "1.0.0",
  "questId": "frontier-operator",
  "goal": "",
  "modelSetup": "",
  "firstAttempt": "",
  "assistance": [],
  "artifacts": [],
  "critiques": [],
  "revisions": [],
  "transfer": {
    "prompt": "",
    "response": ""
  },
  "truth": {
    "authenticated": false,
    "assessed": false,
    "isCertification": false,
    "grantsAuthority": false
  }
}
`;

test('the core is import-free and uses no Node-only globals, so the page can inline it', () => {
  assert.equal(/^\s*import\s/m.test(coreSource), false);
  for (const nodeOnly of ['Buffer', 'process.', 'require(', 'fetch(', 'XMLHttpRequest']) assert.equal(coreSource.includes(nodeOnly), false, nodeOnly);
  assert.ok(coreSource.includes('TextEncoder'));
});

test('the CLI re-exports the shared core and its create output is byte-identical to main', () => {
  assert.equal(cliModule.MAX_BYTES, MAX_BYTES);
  for (const q of catalog.quests) assert.deepEqual(cliModule.createRecord(q.id), core.createRecord(q.id));
  const result = spawnSync(process.execPath, [cli, 'create', 'frontier-operator'], { encoding: 'utf8' });
  assert.equal(result.status, 0);
  assert.equal(result.stdout, MAIN_CREATE_OUTPUT);
  assert.equal(result.stderr, '');
});

test('core inspection matches the CLI inspection for the same record', () => {
  const r = core.createRecord('agent-canvas');
  r.firstAttempt = 'Mapped three agents before reading the guide.';
  r.artifacts.push({ reference: 'canvas.fig', revision: 'v1', summary: 'First map' });
  const viaCli = spawnSync(process.execPath, [cli, 'inspect'], { input: JSON.stringify(r), encoding: 'utf8' });
  assert.equal(viaCli.status, 0);
  assert.deepEqual(JSON.parse(viaCli.stdout), core.inspectRecord(r));
  assert.equal(core.inspectRecord(r).phase, 'artifact-recorded');
});

test('phases follow the fixed chain and missing lists every absent field in order', () => {
  const r = core.createRecord('frontier-operator');
  assert.deepEqual(core.inspectRecord(r).missing, ['goal', 'modelSetup', 'firstAttempt', 'artifact', 'critique', 'revision', 'transfer']);
  r.firstAttempt = 'x'; r.artifacts.push({ reference: 'a', revision: 'b', summary: 'c' });
  r.critiques.push('c'); r.revisions.push('r'); r.transfer = { prompt: 'p', response: 'q' };
  assert.equal(core.inspectRecord(r).phase, PHASES.at(-1));
  assert.deepEqual(core.inspectRecord(r).missing, ['goal', 'modelSetup']);
});

test('the TextEncoder size check refuses records over the byte limit, counting multibyte text', () => {
  const r = core.createRecord('product-studio');
  r.assistance = Array(20).fill('🧭'.repeat(1700));
  assert.ok(JSON.stringify(r).length < MAX_BYTES);
  assert.ok(new TextEncoder().encode(JSON.stringify(r)).length > MAX_BYTES);
  assert.equal(core.inspectRecord(r).error, 'record-size');
  r.assistance = Array(20).fill('🧭'.repeat(1000));
  assert.equal(core.inspectRecord(r).valid, true);
});

test('cores are bound to their catalog edition and never return a claim of authority', () => {
  const other = createQuestCore({ version: '9.9.9', quests: [{ id: 'frontier-operator' }] });
  assert.equal(other.inspectRecord(core.createRecord('frontier-operator')).error, 'schema-or-edition');
  assert.throws(() => core.createRecord('missing'), /Unknown quest ID/);
  for (const report of [core.inspectRecord(null), core.inspectRecord(core.createRecord('agent-canvas'))]) {
    assert.deepEqual(report.truth, { authenticated: false, assessed: false, isCertification: false, grantsAuthority: false });
  }
});
