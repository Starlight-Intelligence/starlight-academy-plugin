// Static checks for the My path page. No browser, network or dependencies.
// Run: node --test tests/path_page.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PAGE, SOURCES, buildPage, inlineCore } from '../scripts/build_path_page.mjs';

const html = readFileSync(PAGE, 'utf8');
const block = id => {
  const m = html.match(new RegExp(`<script type="application/json" id="${id}">([\\s\\S]*?)</script>`));
  assert.ok(m, `missing ${id}`);
  return m[1];
};

test('the inlined catalogs equal seven-lights.json and quests.json', () => {
  assert.deepEqual(JSON.parse(block('lights-data')), JSON.parse(readFileSync(SOURCES.lights, 'utf8')));
  assert.deepEqual(JSON.parse(block('quests-data')), JSON.parse(readFileSync(SOURCES.quests, 'utf8')));
});

test('the page inlines the shared quest core verbatim and is up to date with the build', () => {
  assert.ok(html.includes(inlineCore(readFileSync(SOURCES.core, 'utf8'))));
  assert.equal(buildPage(html), html, 'run: node scripts/build_path_page.mjs');
});

test('the page has no network, external script, storage or analytics hooks', () => {
  for (const banned of ['fetch(', 'XMLHttpRequest', '<script src=', 'WebSocket', 'EventSource', 'sendBeacon',
    'localStorage', 'sessionStorage', 'indexedDB', 'document.cookie', '@import', '<link ', 'innerHTML', 'outerHTML',
    'insertAdjacentHTML', 'document.write', 'eval(', 'new Function']) {
    assert.equal(html.includes(banned), false, banned);
  }
  assert.match(html, /Content-Security-Policy" content="default-src 'none';[^"]*connect-src 'none'/);
});

test('the page copy follows the house style and never presents a grade', () => {
  const visible = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
  assert.equal(/[—–]/.test(html), false, 'no em or en dashes');
  assert.equal(/\p{Extended_Pictographic}/u.test(html), false, 'no emoji');
  for (const word of [/\bscore\b/i, /\bbadge\b/i, /\bcertificate\b/i, /\bunlock/i, /\bamazing\b/i, /\bpowerful\b/i, /\bseamless/i]) {
    assert.equal(word.test(visible), false, String(word));
  }
  assert.ok(visible.includes('Example record.'));
  assert.ok(html.includes('STUB: reading PR #37'));
});

test('the page meets the layout rules it promises', () => {
  const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  assert.equal(/100vh/.test(css), false, 'no bare 100vh');
  assert.match(css, /prefers-color-scheme: dark/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /input, select, textarea \{ font-size: 16px; \}/);
  const outsideHover = css.replace(/@media \(hover: hover\) \{[\s\S]*?\n\}/g, '');
  assert.equal(/:hover/.test(outsideHover), false, 'hover styles only under (hover: hover)');
  const vars = css.match(/:root \{([\s\S]*?)\n\}/)[1];
  assert.match(vars, /--accent:/);
  for (const id of ['quest-pick', 'file-pick', 'paste-text']) assert.match(html, new RegExp(`<label for="${id}">`));
});
