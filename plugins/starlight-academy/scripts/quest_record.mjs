#!/usr/bin/env node
// Offline format inspection only. No storage, network, model calls or assessment.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAX_BYTES, createQuestCore } from './quest_core.mjs';

export { MAX_BYTES };
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const catalog = JSON.parse(readFileSync(path.join(root, 'skills/run-learning-quest/references/quests.json'), 'utf8'));
export const { createRecord, inspectRecord } = createQuestCore(catalog);

export function parseRecord(bytes) {
  if (!(typeof bytes === 'string' || Buffer.isBuffer(bytes)) || Buffer.byteLength(bytes, 'utf8') > MAX_BYTES) throw new Error('Record exceeds input limit.');
  const raw = Buffer.isBuffer(bytes) ? new TextDecoder('utf-8', { fatal: true }).decode(bytes) : bytes;
  const record = JSON.parse(raw);
  const report = inspectRecord(record);
  if (!report.valid) throw new Error('Invalid quest record.');
  return { record, report };
}

async function main(args) {
  if (args.length === 2 && args[0] === 'create') return createRecord(args[1]);
  if (args.length !== 1 || args[0] !== 'inspect') throw new Error('Invalid command.');
  const chunks = []; let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > MAX_BYTES) throw new Error('Record exceeds input limit.');
    chunks.push(chunk);
  }
  return parseRecord(Buffer.concat(chunks)).report;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.stdout.write(`${JSON.stringify(await main(process.argv.slice(2)), null, 2)}\n`); }
  catch { process.stderr.write('{"status":"refused","reason":"Invalid command or practice record."}\n'); process.exitCode = 1; }
}
