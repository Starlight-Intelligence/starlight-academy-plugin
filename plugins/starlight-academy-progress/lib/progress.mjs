// Read-only progress over learner-owned practice files. No writes, no network, no model calls.
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { STUDIO_MISSIONS, createPractice, getStudioMission, inspectPractice } from '../vendor/starlight-department-lab/mcp/studio.mjs';
import { createRecord, inspectRecord } from '../vendor/starlight-academy/scripts/quest_record.mjs';

export const MAX_FILE_BYTES = 128 * 1024;
export const MAX_JSON_FILES = 500;
export const MAX_DEPTH = 4;
export const EXCERPT_LIMIT = 240;
export const TILE_ITEMS = 6;
const MISSION_SCHEMA = 'starlight.mission_practice.v1';
const QUEST_SCHEMA = 'starlight.academy_quest_practice.v1';
const TRUTH = Object.freeze({ assessed: false, authenticated: false, grantsAuthority: false, isCertification: false });
const SCOPE = 'Presence and format only. Nothing here is graded, verified or a credential.';
const quests = JSON.parse(readFileSync(new URL('../vendor/starlight-academy/skills/run-learning-quest/references/quests.json', import.meta.url), 'utf8'));

const MISSION_NEXT = {
  orient: 'Name the real situation you are practising on. One or two sentences in fields.orient.text is enough.',
  attempt: 'Write your own first attempt, then preserve it as firstAttempt before you ask for help. It stays visible for the rest of the mission.',
  study: "Read the mission's sources and note what you found in fields.study.text.",
  build: 'Draft the artifact in your own words.',
  critique: 'Ask a person or an agent to critique the artifact, then preserve the critique beside the exact text it reviewed.',
  revision: 'Your latest critique still describes the current artifact. Revise the artifact so the change is visible.',
  reflect: 'Write what changed in your thinking, in your own voice, in fields.reflect.text.',
  transfer: 'Try the method in a different situation. Record the new context and your response.',
};
const QUEST_STEPS = [
  ['goal', 'Goal named', 'Say what you want to leave this quest with, in the goal field.'],
  ['modelSetup', 'Model setup noted', 'Note the model and effort you actually observed in modelSetup.'],
  ['firstAttempt', 'First attempt recorded', 'Write your own first decision or short draft in firstAttempt before asking for a solution.'],
  ['artifact', 'Artifact referenced', 'Build one bounded artifact and add its reference, revision and summary to artifacts.'],
  ['critique', 'Critique recorded', 'Compare the artifact with the quest checks and record one critique.'],
  ['revision', 'Revision recorded', 'Revise the artifact and record what changed and why.'],
  ['transfer', 'Transfer recorded', 'Change one material condition and record your fresh response in transfer.'],
];
const QUEST_REFUSALS = {
  'record-fields': 'The record has missing or unexpected fields.',
  'schema-or-edition': `The record was made for a different catalog edition. This copy reads edition ${quests.version}.`,
  'quest-id': 'The quest ID is not in the bundled catalog.',
  'text-bounds': 'A text field is missing or longer than 8,000 characters.',
  'list-bounds': 'A list is malformed or holds more than 20 entries.',
  'artifact-fields': 'An artifact entry needs a reference, a revision and a summary.',
  'transfer-fields': 'The transfer entry needs a prompt and a response field.',
  'authority-claim': 'The record claims assessment, certification or authority. A practice record cannot carry those.',
  'record-size': 'The record is larger than 128 KiB.',
};
const DONE = 'Every step has something recorded. That is presence, not a grade: ask a person to review the work, or start another record.';

// Learner text is untrusted data. Strip control characters (terminal escapes included),
// remove e-mail addresses, collapse whitespace and bound the length.
export function excerpt(text) {
  const clean = String(text).replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ')
    .replace(/[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+/g, '[email removed]').replace(/\s+/g, ' ').trim();
  return clean.length > EXCERPT_LIMIT ? `${clean.slice(0, EXCERPT_LIMIT - 1)}…` : clean;
}

function missionEntry(file, raw) {
  const inspection = inspectPractice(raw);
  const record = JSON.parse(raw);
  const mission = getStudioMission(record.mission.id);
  const steps = inspection.checks.map(({ id, label, recorded }) => ({ id, label, recorded }));
  const open = steps.find((step) => !step.recorded);
  let action = open ? MISSION_NEXT[open.id] : DONE;
  if (open?.id === 'build' && inspection.artifactIsUnmodifiedStarter) action = 'The artifact is still the unchanged starter. Replace its prompts with your own work.';
  if (open?.id === 'transfer' && inspection.transferRepeatsInitialContext) action = 'Your transfer context repeats the first one. Choose a different situation and record your response.';
  const last = record.critiques.at(-1);
  return { file, kind: 'mission', id: record.mission.id, title: mission.packet.title, group: mission.school, steps,
    feedback: { count: record.critiques.length, appliesToCurrentArtifact: last ? inspection.critiqueAppliesToCurrentText : null,
      latestExcerpt: last ? excerpt(last.response.text) : null },
    next: { step: open ? open.id : null, action } };
}

function questEntry(file, record) {
  const report = inspectRecord(record);
  if (!report.valid) throw new Error(QUEST_REFUSALS[report.error] || 'The record is not a valid quest practice record.');
  const steps = QUEST_STEPS.map(([id, label]) => ({ id, label, recorded: !report.missing.includes(id) }));
  const open = QUEST_STEPS.find(([id]) => report.missing.includes(id));
  const given = record.critiques.filter((item) => item.trim());
  return { file, kind: 'quest', id: record.questId, title: quests.quests.find((quest) => quest.id === record.questId).title, group: 'Artifact quest', steps,
    feedback: { count: given.length, appliesToCurrentArtifact: null, latestExcerpt: given.length ? excerpt(given.at(-1)) : null },
    next: { step: open ? open[0] : null, action: open ? open[2] : DONE } };
}

function jsonFiles(root) {
  const found = []; let truncated = false;
  const walk = (dir, depth) => {
    for (const name of readdirSync(dir).sort()) {
      if (name.startsWith('.') || name === 'node_modules') continue;
      const full = path.join(dir, name);
      let stat;
      try { stat = lstatSync(full); } catch { continue; }
      if (stat.isSymbolicLink()) continue; // never follow a link out of the chosen folder
      if (stat.isDirectory()) { if (depth < MAX_DEPTH) walk(full, depth + 1); else truncated = true; }
      else if (stat.isFile() && name.toLowerCase().endsWith('.json')) {
        if (found.length >= MAX_JSON_FILES) { truncated = true; return; }
        found.push({ full, size: stat.size });
      }
    }
  };
  walk(root, 1);
  return { found, truncated };
}

export function readProgress(folder) {
  const root = path.resolve(folder);
  let stat;
  try { stat = lstatSync(root); } catch { stat = null; }
  if (!stat || !stat.isDirectory()) throw new Error(`Practice folder not found: ${folder}. Give the folder where you keep your practice JSON files.`);
  const { found, truncated } = jsonFiles(root);
  const records = []; const needsAttention = [];
  const skipped = { otherJson: 0, tooLarge: 0, unreadable: 0 };
  for (const { full, size } of found) {
    const file = path.relative(root, full).split(path.sep).join('/');
    if (size > MAX_FILE_BYTES) { skipped.tooLarge += 1; continue; }
    let raw; let value;
    try { raw = readFileSync(full, 'utf8'); if (raw.charCodeAt(0) === 0xFEFF) raw = raw.slice(1); value = JSON.parse(raw); } catch { skipped.unreadable += 1; continue; }
    const schema = value && typeof value === 'object' && !Array.isArray(value) ? value.schema : undefined;
    if (schema !== MISSION_SCHEMA && schema !== QUEST_SCHEMA) { skipped.otherJson += 1; continue; }
    const kind = schema === MISSION_SCHEMA ? 'mission' : 'quest';
    try { records.push(kind === 'mission' ? missionEntry(file, raw) : questEntry(file, value)); }
    catch (error) { needsAttention.push({ file, kind, reason: excerpt(error instanceof Error ? error.message : 'The record could not be read.') }); }
  }
  const pending = (entry) => entry.steps.filter((step) => !step.recorded).length;
  const candidate = records.filter((entry) => pending(entry) > 0).sort((a, b) => pending(a) - pending(b) || a.file.localeCompare(b.file))[0];
  const next = candidate ? { file: candidate.file, title: candidate.title, step: candidate.next.step, action: candidate.next.action }
    : records.length ? { file: null, title: null, step: null, action: 'Every record here has something in each step. Choose a new mission or quest with the `missions` command.' }
      : { file: null, title: null, step: null, action: 'No practice records here yet. List what you can practise with `missions`, then create an empty record with `new <id>`.' };
  return { schema: 'starlight.academy_progress.v1',
    scanned: { jsonFiles: found.length, records: records.length, needsAttention: needsAttention.length, skipped, truncated },
    records, needsAttention, next, scope: SCOPE, ...TRUTH };
}

// The Suite tile: counts, bundled titles and step IDs only. No learner text, file names or reviewer names.
export function toTile(progress) {
  const recorded = (entry) => entry.steps.filter((step) => step.recorded).length;
  const open = progress.records.filter((entry) => entry.next.step !== null);
  const state = progress.records.length === 0 ? (progress.needsAttention.length ? 'needs-attention' : 'empty')
    : progress.needsAttention.length ? 'needs-attention' : open.length ? 'in-practice' : 'all-steps-recorded';
  const lead = progress.next.step ? progress.records.find((entry) => entry.file === progress.next.file) : null;
  return { schema: 'starlight.academy_suite_tile.v1', app: 'starlight-academy', label: 'Academy practice', state,
    counts: { records: progress.records.length, withOpenSteps: open.length, needsAttention: progress.needsAttention.length },
    items: progress.records.slice(0, TILE_ITEMS).map((entry) => ({ kind: entry.kind, id: entry.id, title: entry.title,
      recordedSteps: recorded(entry), totalSteps: entry.steps.length, nextStep: entry.next.step })),
    itemsOmitted: Math.max(0, progress.records.length - TILE_ITEMS),
    next: lead ? { kind: lead.kind, id: lead.id, title: lead.title, step: lead.next.step, label: lead.steps.find((step) => step.id === lead.next.step).label } : null,
    scope: SCOPE, ...TRUTH };
}

export function listCatalog() {
  return [
    ...STUDIO_MISSIONS.map(({ packet, school }) => ({ kind: 'mission', id: packet.id, title: packet.title, group: school, artifact: packet.artifact.filename })),
    ...quests.quests.map((quest) => ({ kind: 'quest', id: quest.id, title: quest.title, group: 'Artifact quest', artifact: null })),
  ];
}

export function emptyRecord(id) {
  if (STUDIO_MISSIONS.some(({ packet }) => packet.id === id)) return createPractice(id);
  if (quests.quests.some((quest) => quest.id === id)) return createRecord(id);
  throw new Error(`Unknown mission or quest ID: ${excerpt(id)}. Run \`missions\` to see the bundled IDs.`);
}

export function renderText(progress, folderLabel) {
  const lines = [`Starlight Academy · practice in ${folderLabel}`];
  const { scanned } = progress;
  const left = scanned.skipped.otherJson + scanned.skipped.tooLarge + scanned.skipped.unreadable;
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  lines.push([plural(scanned.records, 'practice record'), scanned.needsAttention ? `${scanned.needsAttention} needing attention` : null,
    left ? `${plural(left, 'other JSON file')} left alone` : null].filter(Boolean).join(' · '));
  if (scanned.truncated) lines.push(`Stopped at ${MAX_JSON_FILES} JSON files or ${MAX_DEPTH} folder levels. Point this at a smaller folder to see everything.`);
  for (const entry of progress.records) {
    lines.push('', `${entry.title} — ${entry.group}${entry.kind === 'mission' ? ' mission' : ''}`, `  ${entry.file}`);
    for (const step of entry.steps) lines.push(`  [${step.recorded ? 'x' : ' '}] ${step.label}`);
    if (entry.feedback.count === 0) lines.push('  Feedback: none preserved yet.');
    else {
      const applies = entry.feedback.appliesToCurrentArtifact;
      lines.push(`  Feedback: ${plural(entry.feedback.count, 'critique')} preserved.${applies === true ? ' The latest still describes the current artifact.' : applies === false ? ' The artifact has changed since the latest one.' : ''}`,
        `    Latest: "${entry.feedback.latestExcerpt}"`);
    }
    lines.push(`  Next: ${entry.next.action}`);
  }
  if (progress.needsAttention.length) {
    lines.push('', 'Needs attention (the files are untouched)');
    for (const item of progress.needsAttention) lines.push(`  ${item.file} — ${item.kind} record: ${item.reason}`);
  }
  lines.push('', 'Where to go next', `  ${progress.next.title ? `${progress.next.title}: ` : ''}${progress.next.action}`);
  lines.push('', `${progress.scope} This read ${plural(scanned.jsonFiles, 'JSON file')} in that folder, wrote nothing and sent nothing.`);
  return `${lines.join('\n')}\n`;
}
