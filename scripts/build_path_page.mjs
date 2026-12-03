#!/usr/bin/env node
// Inline the Seven Lights map, the quest catalog and the shared quest core into
// docs/academy/path/index.html. No network, no dependencies.
// Usage: node scripts/build_path_page.mjs          rewrite the page in place
//        node scripts/build_path_page.mjs --check  exit 1 if the page is out of date
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const plugin = path.join(root, 'plugins', 'starlight-academy');
export const PAGE = path.join(root, 'docs', 'academy', 'path', 'index.html');
export const SOURCES = {
  lights: path.join(plugin, 'skills', 'run-learning-quest', 'references', 'seven-lights.json'),
  quests: path.join(plugin, 'skills', 'run-learning-quest', 'references', 'quests.json'),
  core: path.join(plugin, 'scripts', 'quest_core.mjs'),
};

// JSON stays byte-for-byte the same except that "<" is escaped, so no catalog
// text can close the surrounding <script> element. The escaped text parses to
// exactly the same value.
export const inlineJson = text => {
  JSON.parse(text);
  return text.replace(/</g, '\\u003c').trimEnd();
};
export const inlineCore = text => text.replace(/^export /gm, '').trimEnd();

function replaceBlock(html, pattern, body, name) {
  if (!pattern.test(html)) throw new Error(`Missing ${name} block in the page.`);
  return html.replace(pattern, (_, open, close) => `${open}\n${body}\n${close}`);
}

export function buildPage(html) {
  const read = file => readFileSync(file, 'utf8');
  let out = html;
  out = replaceBlock(out, /(<script type="application\/json" id="lights-data">)[\s\S]*?(<\/script>)/, inlineJson(read(SOURCES.lights)), 'lights-data');
  out = replaceBlock(out, /(<script type="application\/json" id="quests-data">)[\s\S]*?(<\/script>)/, inlineJson(read(SOURCES.quests)), 'quests-data');
  out = replaceBlock(out, /(\/\/ quest-core:begin)[\s\S]*?(\/\/ quest-core:end)/, inlineCore(read(SOURCES.core)), 'quest-core');
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const current = readFileSync(PAGE, 'utf8');
  const next = buildPage(current);
  if (check) {
    if (next !== current) {
      process.stderr.write('docs/academy/path/index.html is out of date. Run: node scripts/build_path_page.mjs\n');
      process.exitCode = 1;
    } else process.stdout.write('docs/academy/path/index.html is up to date.\n');
  } else {
    writeFileSync(PAGE, next);
    process.stdout.write(`Wrote ${path.relative(root, PAGE)} (${Buffer.byteLength(next)} bytes).\n`);
  }
}
