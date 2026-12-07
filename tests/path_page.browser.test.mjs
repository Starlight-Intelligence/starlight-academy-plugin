// Browser check for the My path page, loaded from file:// with Playwright.
// Run: node --test tests/path_page.browser.test.mjs
// Playwright is not a dependency of this repository. When it cannot be loaded,
// the test reports itself as skipped rather than passing.
// Set PATH_PAGE_SHOTS=<dir> to also save 375 px and 1440 px screenshots.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { PAGE } from '../scripts/build_path_page.mjs';

let playwright = null;
try { playwright = createRequire(import.meta.url)('playwright'); } catch { playwright = null; }
const url = pathToFileURL(PAGE).href;
const shots = process.env.PATH_PAGE_SHOTS;

async function open(browser, viewport) {
  const context = await browser.newContext({ viewport, acceptDownloads: true });
  const page = await context.newPage();
  const requests = [];
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url, { waitUntil: 'load' });
  page.on('request', r => requests.push(r.url()));
  return { context, page, requests, errors };
}

test('My path page: start, inspect, refuse, share and stay offline', { skip: playwright ? false : 'playwright is not installed' }, async () => {
  const browser = await playwright.chromium.launch();
  try {
    const { context, page, requests, errors } = await open(browser, { width: 375, height: 667 });

    // Opens in a realistic, clearly marked example state.
    assert.equal(await page.textContent('#notice strong'), 'Example record.');
    assert.equal(await page.textContent('#where-title'), 'Light 4, Orchestrator');
    assert.equal(await page.getAttribute('#phase', 'data-phase'), 'critique-recorded');

    // First view at 375 px shows the seven lights, the place and the next move without scrolling.
    assert.equal(await page.locator('#lights > li').count(), 7);
    for (const sel of ['#where-title', '#lights', '#steps', '#next-move']) {
      const box = await page.locator(sel).boundingBox();
      assert.ok(box && box.y + box.height <= 667, `${sel} is below the first view`);
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'no horizontal scroll');
    if (shots) await page.screenshot({ path: path.join(shots, 'path-375.png'), fullPage: false });
    if (shots) await page.screenshot({ path: path.join(shots, 'path-375-full.png'), fullPage: true });

    // Start frontier-operator, fill the first attempt, see light 4 and attempt-recorded.
    await page.selectOption('#quest-pick', 'frontier-operator');
    await page.click('#start-quest');
    assert.equal(await page.getAttribute('#phase', 'data-phase'), 'draft');
    assert.equal(await page.textContent('#notice strong'), 'Your record.');
    await page.fill('#f-attempt', 'I split the work three ways before reading the guide. <b>not markup</b>');
    assert.equal(await page.getAttribute('#phase', 'data-phase'), 'attempt-recorded');
    assert.equal(await page.getAttribute('#lights > li[data-light="4"]', 'aria-current'), 'step');
    assert.equal(await page.locator('#lights > li[aria-current]').count(), 1);
    assert.equal(await page.getAttribute('#steps > li[data-step="firstAttempt"]', 'data-done'), 'true');

    // Download record keeps the exact text.
    const [recordFile] = await Promise.all([page.waitForEvent('download'), page.click('#download-record')]);
    assert.equal(recordFile.suggestedFilename(), 'practice.json');
    const saved = JSON.parse(readFileSync(await recordFile.path(), 'utf8'));
    assert.equal(saved.firstAttempt, 'I split the work three ways before reading the guide. <b>not markup</b>');

    // Share card leaves out the first attempt by default and carries the truth flags verbatim.
    const card = await page.textContent('#share-card');
    assert.equal(card.includes('I split the work'), false);
    assert.match(card, /authenticated: false\nassessed: false\nisCertification: false\ngrantsAuthority: false/);
    const [cardFile] = await Promise.all([page.waitForEvent('download'), page.click('#download-card')]);
    assert.equal(cardFile.suggestedFilename(), 'share-card.md');
    const cardText = readFileSync(await cardFile.path(), 'utf8');
    assert.equal(cardText.includes('I split the work'), false);
    assert.equal(cardText, card);

    // An invalid record shows a plain-language error, not a stack trace, and keeps the view.
    await page.click('#paste-box summary');
    await page.fill('#paste-text', '{"schema": "nope"');
    await page.click('#paste-open');
    const parseMessage = await page.textContent('#load-status');
    assert.match(parseMessage, /not a readable record/);
    const forged = { ...saved, truth: { ...saved.truth, assessed: true } };
    await page.fill('#paste-text', JSON.stringify(forged));
    await page.click('#paste-open');
    const forgedMessage = await page.textContent('#load-status');
    assert.match(forgedMessage, /will not open it/);
    for (const m of [parseMessage, forgedMessage]) assert.equal(/Error|at \w+ \(|undefined|SyntaxError/.test(m), false, m);
    assert.equal(await page.getAttribute('#phase', 'data-phase'), 'attempt-recorded');

    // The worksheet reader is a marked stub until PR #37 merges.
    await page.fill('#paste-text', '# Practice worksheet\n\n## My evidence\n- item');
    await page.click('#paste-open');
    assert.match(await page.textContent('#load-status'), /not available yet/);

    // A valid pasted record opens, and learner text is shown as text, never as HTML.
    const mine = { ...saved, critiques: ['<img src=x onerror="window.__pwned=1">'] };
    await page.fill('#paste-text', JSON.stringify(mine));
    await page.click('#paste-open');
    assert.equal(await page.getAttribute('#phase', 'data-phase'), 'attempt-recorded');
    assert.equal(await page.inputValue('#critiques-0'), mine.critiques[0]);
    assert.equal(await page.evaluate(() => window.__pwned), undefined);
    assert.equal(await page.locator('main img').count(), 0);

    // An edit that breaks the record is explained, and download is held back.
    await page.click('text=Add an artifact');
    assert.equal(await page.isVisible('#edit-problem'), true);
    assert.match(await page.textContent('#edit-problem'), /reference, a revision and a summary/);
    assert.equal(await page.isDisabled('#download-record'), true);

    assert.deepEqual(requests.filter(u => !u.startsWith('blob:')), [], 'no network requests after load');
    assert.deepEqual(errors, []);

    if (shots) {
      const wide = await open(browser, { width: 1440, height: 900 });
      await wide.page.screenshot({ path: path.join(shots, 'path-1440.png'), fullPage: false });
      await wide.page.emulateMedia({ colorScheme: 'dark' });
      await wide.page.waitForTimeout(400); // let colour transitions settle
      await wide.page.screenshot({ path: path.join(shots, 'path-1440-dark.png'), fullPage: false });
      await wide.context.close();
    }
    await context.close();
  } finally {
    await browser.close();
  }
});
