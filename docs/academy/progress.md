# Local progress and the Suite tile contract

`plugins/starlight-academy-progress` reads learner-owned practice files from one
folder and reports them three ways from the same function: readable terminal
text, a full JSON payload, and a counts-only tile payload. It is read-only and
offline. Run and permission details are in the
[plugin README](../../plugins/starlight-academy-progress/README.md).

Both payloads below are regenerated from
`plugins/starlight-academy-progress/tests/fixtures/practice` and compared in the
test suite, so the fixtures cannot go stale silently.

## `starlight.academy_progress.v1`

Fixture: [fixtures/progress.json](fixtures/progress.json). Produced by
`academy progress <folder> --json` and by the MCP tool `get_practice_progress`
(`structuredContent`).

| Field | Meaning |
| --- | --- |
| `scanned` | Counts: JSON files seen, records read, records needing attention, files skipped (`otherJson`, `tooLarge`, `unreadable`) and `truncated` when a bound was reached. |
| `records[]` | One entry per valid record: `file` (relative to the folder, `/` separators), `kind` (`mission` or `quest`), catalog `id`, `title`, `group`, `steps[]`, `feedback`, `next`. |
| `records[].steps[]` | `id`, `label`, `recorded`. `recorded` means text is present. It never means correct or reviewed. |
| `records[].feedback` | `count` of preserved critiques, `appliesToCurrentArtifact` (missions; `null` for quests), `latestExcerpt` (at most 240 characters, sanitized learner text) or `null`. |
| `records[].next` | `step` (first step with nothing recorded, or `null`) and `action` (one sentence for the learner). |
| `needsAttention[]` | `file`, `kind`, `reason` for records the validators refused. |
| `next` | The record with the fewest open steps: `file`, `title`, `step`, `action`. |
| `scope`, `assessed`, `authenticated`, `grantsAuthority`, `isCertification` | Fixed scope sentence and four literal `false` flags. |

This payload can contain learner text (`latestExcerpt`) and learner-chosen file
names. Keep it on the learner's machine.

## `starlight.academy_suite_tile.v1`

Fixture: [fixtures/suite-tile.json](fixtures/suite-tile.json). Produced by
`academy progress <folder> --tile` and by `get_practice_progress` with
`{"view": "tile"}`. This is the payload a desktop Suite tile may render.

| Field | Meaning |
| --- | --- |
| `app` | Always `starlight-academy`. |
| `label` | Always `Academy practice`. |
| `state` | `empty`, `in-practice`, `all-steps-recorded` or `needs-attention`. |
| `counts` | `records`, `withOpenSteps`, `needsAttention`. |
| `items[]` | Up to six records in file order: `kind`, `id`, `title`, `recordedSteps`, `totalSteps`, `nextStep`. `itemsOmitted` counts the rest. |
| `next` | `kind`, `id`, `title`, `step`, `label` for the suggested record, or `null`. |
| `scope` and four `false` flags | As above. |

Rules a consumer can rely on, each enforced by a test:

1. **No learner text.** Titles and labels come from the bundled catalogs. There
   are no excerpts, file names, reviewer names or paths.
2. **Read-only.** Producing the tile changes no file and opens no connection.
3. **No credential.** There is no score, level, badge or percentage, and the
   four flags are always `false`. Render `recordedSteps` of `totalSteps` as
   steps recorded. Do not label it as completion or mastery.
4. **Stable order.** Records are sorted by relative path, so the same folder
   gives the same payload.

How a Suite would obtain it: run
`node <checkout>/plugins/starlight-academy-progress/bin/academy.mjs progress <folder> --tile`
and parse stdout. Exit code 0 means a payload was printed. Exit code 2 means the
folder or arguments were refused; stdout is empty and stderr has one sentence
for the user. The learner chooses the folder. The tile should show the `scope`
sentence, or its meaning, wherever it shows step counts.

Not done here: nothing in `starlight-command-center` was changed, and this
contract has not been checked against that repository's app registry
(`apps/observatory/src/lib/suite-apps.json`). Field names may need mapping
when the tile is built.

## Bounds

Four folder levels, 500 JSON files, 128 KiB per file. Mission records keep
their own 96 KiB limit. Links, hidden folders and `node_modules` are skipped.
When a bound is reached, `scanned.truncated` is `true` and the terminal view
says so.
