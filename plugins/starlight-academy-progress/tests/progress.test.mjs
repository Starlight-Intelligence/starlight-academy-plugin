// Every rule here has a case that passes and a case that fails.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { EXCERPT_LIMIT, MAX_FILE_BYTES, emptyRecord, excerpt, listCatalog, readProgress, renderText, toTile } from '../lib/progress.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const plugin = path.resolve(here, '..');
const repo = path.resolve(plugin, '..', '..');
const fixtures = path.join(here, 'fixtures', 'practice');
const cli = path.join(plugin, 'bin', 'academy.mjs');
const server = path.join(plugin, 'mcp', 'server.mjs');
const json = (file) => JSON.parse(readFileSync(file, 'utf8'));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', env: { ...process.env, STARLIGHT_PRACTICE_DIR: '' } });
const digest = (file) => createHash('sha256').update(readFileSync(file, 'utf8').replace(/\r\n/g, '\n')).digest('hex');
const scratch = () => mkdtempSync(path.join(tmpdir(), 'academy-progress-'));
const save = (dir, name, value) => { mkdirSync(path.dirname(path.join(dir, name)), { recursive: true }); writeFileSync(path.join(dir, name), typeof value === 'string' ? value : JSON.stringify(value)); };
const tree = (dir) => readdirSync(dir, { recursive: true }).sort().map((name) => { const s = statSync(path.join(dir, name)); return `${name}:${s.size}:${s.mtimeMs}`; });

const VENDORED = [
  ['vendor/starlight-department-lab/mcp/studio.mjs', 'plugins/starlight-department-lab/mcp/studio.mjs'],
  ['vendor/starlight-department-lab/mcp/studio-missions.json', 'plugins/starlight-department-lab/mcp/studio-missions.json'],
  ['vendor/starlight-academy/scripts/quest_record.mjs', 'plugins/starlight-academy/scripts/quest_record.mjs'],
  ['vendor/starlight-academy/skills/run-learning-quest/references/quests.json', 'plugins/starlight-academy/skills/run-learning-quest/references/quests.json'],
];

test('vendored validators are the same bytes as the plugins that own them', () => {
  for (const [copy, source] of VENDORED) assert.equal(digest(path.join(plugin, copy)), digest(path.join(repo, source)), `${copy} drifted from ${source}`);
  const dir = scratch();
  save(dir, 'studio.mjs', `${readFileSync(path.join(plugin, VENDORED[0][0]), 'utf8')}\n// local edit`);
  assert.notEqual(digest(path.join(dir, 'studio.mjs')), digest(path.join(repo, VENDORED[0][1])), 'an edited copy must be detected');
});

test('a valid record becomes steps, feedback and one next step', () => {
  const progress = readProgress(fixtures);
  assert.equal(progress.schema, 'starlight.academy_progress.v1');
  assert.deepEqual(progress.records.map((entry) => entry.file), ['frontier-operator.quest.json', 'keep-your-judgment.practice.json']);
  const mission = progress.records[1];
  assert.equal(mission.title, 'Keep your judgment');
  assert.deepEqual(mission.steps.filter((step) => !step.recorded).map((step) => step.id), ['transfer']);
  assert.deepEqual(mission.feedback, { count: 1, appliesToCurrentArtifact: false, latestExcerpt: 'CANARY-CRITIQUE No source check is listed. Send questions to [email removed]' });
  assert.equal(mission.next.step, 'transfer');
  const quest = progress.records[0];
  assert.deepEqual(quest.steps.filter((step) => step.recorded).map((step) => step.id), ['goal', 'firstAttempt']);
  assert.equal(quest.next.step, 'modelSetup');
  // The overall suggestion is the record with the fewest open steps.
  assert.deepEqual([progress.next.file, progress.next.step], ['keep-your-judgment.practice.json', 'transfer']);
});

test('a record that claims a credential or is malformed is reported, never counted as practice', () => {
  const progress = readProgress(fixtures);
  assert.deepEqual(progress.needsAttention, [{ file: 'notes/claims-a-credential.practice.json', kind: 'mission',
    reason: 'Practice cannot claim assessment, authentication, certification or authority.' }]);
  const dir = scratch();
  const quest = emptyRecord('frontier-operator');
  save(dir, 'ok.json', quest);
  save(dir, 'claims.json', { ...quest, truth: { ...quest.truth, assessed: true } });
  save(dir, 'extra-key.json', { ...quest, score: 97 });
  save(dir, 'old-edition.json', { ...quest, catalogVersion: '0.0.1' });
  const result = readProgress(dir);
  assert.deepEqual(result.records.map((entry) => entry.file), ['ok.json']);
  assert.deepEqual(result.needsAttention.map((item) => item.file), ['claims.json', 'extra-key.json', 'old-edition.json']);
  assert.match(result.needsAttention[0].reason, /cannot carry those/);
});

test('only practice records are read; other JSON, oversized files, links and hidden folders are left alone', (t) => {
  const dir = scratch(); const outside = scratch();
  save(outside, 'secret.practice.json', emptyRecord('frontier-operator'));
  save(dir, 'mine.json', emptyRecord('frontier-operator'));
  save(dir, 'package.json', { name: 'x' });
  save(dir, 'broken.json', '{not json');
  save(dir, 'huge.json', JSON.stringify({ schema: 'starlight.academy_quest_practice.v1', pad: 'x'.repeat(MAX_FILE_BYTES) }));
  save(dir, '.hidden/also-mine.json', emptyRecord('frontier-operator'));
  save(dir, 'node_modules/pkg/record.json', emptyRecord('frontier-operator'));
  save(dir, 'a/b/c/d/too-deep.json', emptyRecord('frontier-operator'));
  let linked = true;
  try { symlinkSync(outside, path.join(dir, 'linked'), 'dir'); symlinkSync(path.join(outside, 'secret.practice.json'), path.join(dir, 'link.json'), 'file'); }
  catch { linked = false; t.diagnostic('symlinks unavailable on this platform; link case not exercised'); }
  const result = readProgress(dir);
  assert.deepEqual(result.records.map((entry) => entry.file), ['mine.json']);
  assert.deepEqual(result.scanned.skipped, { otherJson: 1, tooLarge: 1, unreadable: 1 });
  assert.equal(result.scanned.truncated, true, 'the fifth folder level is reported as not read');
  assert.equal(JSON.stringify(result).includes('secret'), false);
  if (linked) assert.equal(readProgress(outside).records.length, 1, 'the same file is read when its own folder is chosen');
});

test('reading progress changes nothing on disk and the code has no write or network path', () => {
  const dir = scratch();
  cpSync(fixtures, dir, { recursive: true });
  const before = tree(dir);
  readProgress(dir); run('progress', dir); run('progress', dir, '--json'); run('progress', dir, '--tile');
  assert.deepEqual(tree(dir), before);
  const forbidden = /writeFile|appendFile|createWriteStream|mkdir|rmSync|unlink|rename|copyFile|node:(net|http|https|dgram|dns|tls|child_process)|\bfetch\(|WebSocket/;
  for (const file of ['lib/progress.mjs', 'bin/academy.mjs', 'mcp/server.mjs']) assert.equal(forbidden.test(readFileSync(path.join(plugin, file), 'utf8')), false, `${file} must stay read-only and offline`);
  assert.equal(forbidden.test("import { writeFileSync } from 'node:fs'"), true, 'the guard recognises a write');
  assert.equal(forbidden.test("await fetch('https://example.org')"), true, 'the guard recognises a network call');
});

test('least data: no reviewer names, e-mail addresses, absolute paths or control characters leave the record', () => {
  const full = JSON.stringify(readProgress(fixtures));
  assert.equal(full.includes('Reviewer-Canary-Mira'), false);
  assert.equal(full.includes('mira@example.org'), false);
  assert.equal(full.includes(fixtures), false);
  assert.equal(readFileSync(path.join(fixtures, 'keep-your-judgment.practice.json'), 'utf8').includes('mira@example.org'), true, 'the source record does hold the address');
  assert.equal(excerpt('ask a.b+c@mail.example.co.uk now'), 'ask [email removed] now');
  assert.equal(excerpt('red \u001b[31malert\u0007\nline'), 'red [31malert line');
  assert.equal(excerpt('x'.repeat(1000)).length, EXCERPT_LIMIT);
  assert.equal(excerpt('plain feedback'), 'plain feedback');
});

test('the Suite tile carries no learner text or file names; the full view does carry the excerpt', () => {
  const progress = readProgress(fixtures);
  const tile = JSON.stringify(toTile(progress));
  for (const leak of ['CANARY', '.json', 'Reviewer', 'example.org', 'email removed']) assert.equal(tile.includes(leak), false, `tile leaked ${leak}`);
  assert.equal(JSON.stringify(progress).includes('CANARY-CRITIQUE'), true, 'the same check finds learner text where it is allowed');
  assert.deepEqual(toTile(progress), json(path.join(repo, 'docs/academy/fixtures/suite-tile.json')), 'documented tile fixture is current');
  assert.deepEqual(progress, json(path.join(repo, 'docs/academy/fixtures/progress.json')), 'documented progress fixture is current');
  assert.equal(toTile(readProgress(scratch())).state, 'empty');
});

test('nothing implies a grade, level, badge or credential', () => {
  const claims = (value) => /"(score|grade|level|badge|rank|points|percent|certificate|passed)"\s*:|"(assessed|authenticated|grantsAuthority|isCertification)":\s*true|\d\s?%/i.test(JSON.stringify(value));
  const progress = readProgress(fixtures);
  assert.equal(claims(progress), false);
  assert.equal(claims(toTile(progress)), false);
  assert.equal(claims(renderText(progress, 'x')), false);
  assert.equal(claims({ ...toTile(progress), isCertification: true }), true);
  assert.equal(claims({ ...toTile(progress), level: 3 }), true);
  assert.equal(claims('You are 88% done'), true);
  for (const view of [progress, toTile(progress)]) for (const flag of ['assessed', 'authenticated', 'grantsAuthority', 'isCertification']) assert.equal(view[flag], false);
});

test('command line: readable progress, JSON, a record you can start from, and exact refusals', () => {
  const text = run('progress', fixtures);
  assert.equal(text.status, 0);
  assert.match(text.stdout, /\[x\] First attempt preserved/);
  assert.match(text.stdout, /Where to go next\n {2}Keep your judgment: Try the method in a different situation/);
  assert.match(text.stdout, /wrote nothing and sent nothing/);
  assert.deepEqual(JSON.parse(run('progress', fixtures, '--json').stdout), readProgress(fixtures));
  assert.deepEqual(JSON.parse(run('progress', fixtures, '--tile').stdout), toTile(readProgress(fixtures)));
  const empty = scratch();
  assert.match(run('progress', empty).stdout, /No practice records here yet/);
  for (const entry of listCatalog()) {
    const made = run('new', entry.id);
    assert.equal(made.status, 0, entry.id);
    save(empty, `${entry.id}.json`, made.stdout);
  }
  const started = readProgress(empty);
  assert.equal(started.records.length, 13);
  assert.equal(started.needsAttention.length, 0);
  assert.equal(JSON.parse(run('missions', '--json').stdout).entries.length, 13);
  for (const [args, message] of [[['progress', path.join(empty, 'missing')], /Practice folder not found/], [['new', 'not-a-mission'], /Unknown mission or quest ID/],
    [['progress', fixtures, '--json', '--tile'], /Use: academy progress/], [['progress', fixtures, '--write'], /Unknown option --write/], [['grade'], /Unknown command/]]) {
    const refused = run(...args);
    assert.equal(refused.status, 2, args.join(' '));
    assert.equal(refused.stdout, '');
    assert.match(refused.stderr, message);
  }
});

function mcp(t, args, env = {}) {
  const child = spawn(process.execPath, [server, ...args], { stdio: ['pipe', 'pipe', 'inherit'], env: { ...process.env, STARLIGHT_PRACTICE_DIR: '', ...env } });
  let buffer = ''; let id = 0; const waiting = new Map();
  child.stdout.on('data', (chunk) => { buffer += chunk; let at; while ((at = buffer.indexOf('\n')) >= 0) { const message = JSON.parse(buffer.slice(0, at)); buffer = buffer.slice(at + 1); waiting.get(message.id)?.(message); } });
  t.after(() => child.kill()); // a failed assertion must not leave the server running
  child.on('exit', () => { for (const resolve of waiting.values()) resolve({ error: { code: 'server-exited' } }); });
  const rpc = (method, params) => new Promise((resolve) => { id += 1; waiting.set(id, resolve); child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`); });
  return { rpc, close: () => child.stdin.end(), init: () => rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '0' } }) };
}

test('MCP: one read-only tool serves the same data, and a call cannot choose another folder', { timeout: 20000 }, async (t) => {
  const session = mcp(t, ['--practice-dir', fixtures]);
  assert.equal((await session.rpc('tools/list')).error.code, -32002, 'initialize first');
  assert.equal((await session.init()).result.serverInfo.name, 'starlight-academy-progress');
  const { tools } = (await session.rpc('tools/list')).result;
  assert.deepEqual(tools.map((tool) => tool.name), ['get_practice_progress']);
  assert.deepEqual(tools[0].annotations, { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false });
  const full = (await session.rpc('tools/call', { name: 'get_practice_progress', arguments: {} })).result;
  assert.deepEqual(full.structuredContent, readProgress(fixtures));
  assert.match(full.content[0].text, /Where to go next/);
  const tile = (await session.rpc('tools/call', { name: 'get_practice_progress', arguments: { view: 'tile' } })).result;
  assert.deepEqual(tile.structuredContent, toTile(readProgress(fixtures)));
  for (const bad of [{ path: '/etc' }, { folder: '..' }, { view: 'everything' }, { view: 'tile', practiceDir: '/' }]) {
    assert.equal((await session.rpc('tools/call', { name: 'get_practice_progress', arguments: bad })).error.code, -32602, JSON.stringify(bad));
  }
  assert.equal((await session.rpc('tools/call', { name: 'write_practice', arguments: {} })).error.code, -32602);
  assert.equal((await session.rpc('resources/list')).error.code, -32601);
  session.close();
  const viaEnv = mcp(t, [], { STARLIGHT_PRACTICE_DIR: fixtures });
  await viaEnv.init();
  assert.equal((await viaEnv.rpc('tools/call', { name: 'get_practice_progress' })).result.structuredContent.records.length, 2);
  viaEnv.close();
  const lost = mcp(t, ['--practice-dir', path.join(fixtures, 'missing')]);
  await lost.init();
  const refused = (await lost.rpc('tools/call', { name: 'get_practice_progress', arguments: {} })).result;
  assert.equal(refused.isError, true);
  assert.match(refused.content[0].text, /--practice-dir <folder> or set STARLIGHT_PRACTICE_DIR/);
  assert.equal(refused.content[0].text.includes(fixtures), false, 'the refusal does not echo a local path');
  lost.close();
});
