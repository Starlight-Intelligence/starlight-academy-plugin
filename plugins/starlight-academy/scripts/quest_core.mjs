// Pure quest record logic shared by the command line helper and the My path page.
// No dependencies, storage, network, model calls or assessment. Browser-safe: the
// size check uses TextEncoder. The page build inlines this file verbatim
// with the `export ` keywords removed, so keep it import-free.

export const MAX_BYTES = 128 * 1024;
export const RECORD_SCHEMA = 'starlight.academy_quest_practice.v1';
export const INSPECTION_SCHEMA = 'starlight.academy_quest_inspection.v1';
export const PHASES = ['attempt-recorded', 'artifact-recorded', 'critique-recorded', 'revision-recorded', 'transfer-recorded'];
export const PHASE_FIELDS = ['firstAttempt', 'artifact', 'critique', 'revision', 'transfer'];

export function createQuestCore(catalog) {
  const flags = { authenticated: false, assessed: false, isCertification: false, grantsAuthority: false };
  const fields = ['schema', 'catalogVersion', 'questId', 'goal', 'modelSetup', 'firstAttempt', 'assistance', 'artifacts', 'critiques', 'revisions', 'transfer', 'truth'];
  const object = x => x !== null && typeof x === 'object' && !Array.isArray(x) && Object.getPrototypeOf(x) === Object.prototype;
  const exact = (x, keys) => object(x) && Object.keys(x).length === keys.length && keys.every(k => Object.hasOwn(x, k));
  const text = x => typeof x === 'string' && x.length <= 8000;
  const texts = x => Array.isArray(x) && x.length <= 20 && x.every(text);
  const questExists = id => catalog.quests.some(q => q.id === id);
  const byteLength = s => new TextEncoder().encode(s).length;

  function createRecord(questId) {
    if (!questExists(questId)) throw new Error('Unknown quest ID.');
    return { schema: RECORD_SCHEMA, catalogVersion: catalog.version,
      questId, goal: '', modelSetup: '', firstAttempt: '', assistance: [], artifacts: [],
      critiques: [], revisions: [], transfer: { prompt: '', response: '' }, truth: { ...flags } };
  }

  function inspectRecord(record) {
    const fail = code => ({ schema: INSPECTION_SCHEMA, valid: false, error: code, truth: { ...flags } });
    if (!exact(record, fields)) return fail('record-fields');
    if (record.schema !== RECORD_SCHEMA || record.catalogVersion !== catalog.version) return fail('schema-or-edition');
    if (!questExists(record.questId)) return fail('quest-id');
    for (const field of ['goal', 'modelSetup', 'firstAttempt']) if (!text(record[field])) return fail('text-bounds');
    for (const field of ['assistance', 'critiques', 'revisions']) if (!texts(record[field])) return fail('list-bounds');
    if (!Array.isArray(record.artifacts) || record.artifacts.length > 20 || !record.artifacts.every(x => exact(x, ['reference', 'revision', 'summary']) && ['reference', 'revision', 'summary'].every(k => text(x[k]) && x[k].trim()))) return fail('artifact-fields');
    if (!exact(record.transfer, ['prompt', 'response']) || !text(record.transfer.prompt) || !text(record.transfer.response)) return fail('transfer-fields');
    if (!exact(record.truth, Object.keys(flags)) || Object.keys(flags).some(k => record.truth[k] !== false)) return fail('authority-claim');
    if (byteLength(JSON.stringify(record)) > MAX_BYTES) return fail('record-size');
    const present = { goal: Boolean(record.goal.trim()), modelSetup: Boolean(record.modelSetup.trim()),
      firstAttempt: Boolean(record.firstAttempt.trim()), artifact: record.artifacts.length > 0,
      critique: record.critiques.some(x => x.trim()), revision: record.revisions.some(x => x.trim()),
      transfer: Boolean(record.transfer.prompt.trim() && record.transfer.response.trim()) };
    let phase = 'draft';
    for (let i = 0; i < PHASE_FIELDS.length && present[PHASE_FIELDS[i]]; i++) phase = PHASES[i];
    return { schema: INSPECTION_SCHEMA, valid: true, questId: record.questId,
      catalogVersion: record.catalogVersion, phase, missing: Object.keys(present).filter(k => !present[k]),
      meaning: 'Presence and format only; no semantic grading, authenticated review or completion award.', truth: { ...flags } };
  }

  return { createRecord, inspectRecord };
}
