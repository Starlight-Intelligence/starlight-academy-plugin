# Academy interfaces: what a learner can do today and what to build next

Read-only scout report, 2026-12-03, against `origin/main` at `1d1435e` (0.4.0) and open pull requests #34, #37 and #38. No code was changed.

Authority: Frank, 2026-12-03. His words: "academy not also local or mcp or more connected but interfaces useful drive massive action". **My reading, which is an assumption:** the Academy should not be only a local plugin or an MCP server. It should be more connected, and it should have interfaces a learner actually finds useful. If he meant something else, the ranking below changes.

Delivery note: the task asked for a GitHub issue created with GitHub MCP tools. No GitHub MCP tools were loaded in this session, so this file uses the fallback the task names: branch `agent/claude/academy-interfaces-scout`. No pull request was opened. The open pull requests were read as local `refs/pull/N/head` fetches, and their branches were not touched.

## (a) Four-sentence answer

Today a learner can practise in three ways: as a chat-guided learner through the hosted catalog MCP at `starlightintelligence.academy/mcp`, as a terminal user of the local Node helpers (`quest_record.mjs`, `learning_navigator.mjs`, and the Department Lab stdio MCP), or as a browser user at the Academy studio page, which lives outside this repository. Nothing connects these surfaces. There is no account, no sync and no shared progress record, and the repository has no Circle or Cockpit integration. Each surface uses its own record format, and progress lives only in the chat transcript or in JSON files the learner saves by hand. The first thing to build is a static, browser-only "My path" page: it takes any Academy practice record, shows where the learner stands on the Seven Lights, says what is missing and what to do next, and exports a redacted finished-work card, all without a terminal or an account.

## (b) Surfaces today

| Surface | How a learner starts | First five minutes | Where progress lives | What shows they learned something |
| --- | --- | --- | --- | --- |
| Claude Code plugin `starlight-academy` 0.4.0 (`plugins/starlight-academy/`) | `claude plugin marketplace add Starlight-Intelligence/starlight-academy-plugin`, then `claude plugin install starlight-academy@starlight-academy` (`docs/academy/connection.md`) | Terminal install, a restart, then asking "Use Starlight Academy...". The `learn-with-starlight` skill calls `get_academy` and asks for a first attempt. | Chat transcript only. The skill keeps attempt, critique and revision "in this conversation" (`skills/learn-with-starlight/SKILL.md`). | Self-reported. Every record states `assessed: false`. |
| Codex plugin (same package, `.codex-plugin/plugin.json`) | `codex plugin marketplace add ... --ref main`, then `codex plugin add starlight-academy@starlight-academy` | Same as Claude Code | Same | Same |
| ChatGPT | No verified path. Directory submission is "not submitted or approved" and ChatGPT host verification is pending (`README.md`, `docs/academy/connection.md`). PR #37 adds "paste a worksheet excerpt" as a plain-text route. | Copy and paste | Chat transcript | Nothing |
| Hosted catalog MCP `https://starlightintelligence.academy/mcp` (`plugins/starlight-academy/mcp.json`, `.mcp.json`) | `claude mcp add --transport http ...` or `codex mcp add ...`, or a host connector | Four read tools: `get_academy`, `get_teacher`, `get_challenge`, `get_feedback_guide`. It takes catalog IDs only and receives no learner text. | Nowhere. The server stores nothing. | Nothing |
| Quest record helper (`plugins/starlight-academy/scripts/quest_record.mjs`) | `node scripts/quest_record.mjs create frontier-operator` from the plugin root (needs Node 20 or later) | An empty JSON record printed to stdout | A file the learner saves by hand. The helper never writes files. | A `phase` label from `draft` to `transfer-recorded`, computed only from which fields are present |
| Learning navigator (`scripts/learning_navigator.mjs`, `connect-ai-architect` skill) | `node scripts/learning_navigator.mjs solution-engineer start` | JSON with a fictional case, an artifact, a task and a check. PR #34/#37 add a `--worksheet` Markdown output. | stdout; the learner keeps a copy | A stage the learner picks themselves (`start`, `draft`, `revised`) |
| Architect handoff (`scripts/architect_handoff.mjs`) | `node scripts/architect_handoff.mjs --academy-origin ... --lane agent` | Links and optional stdio configuration for AI Architect Academy | stdout | Nothing; it is a link-out |
| Department Lab plugin (`plugins/starlight-department-lab/`) | Commit-pinned marketplace install from `frankxai/...` (`docs/academy/README.md`) | Eight local stdio tools, including `get_mission_studio`, `inspect_mission_practice`, `run_acceptance_suite` and `check_evaluation_answers` (`mcp/server.mjs`) | Practice JSON the learner exports when they ask | Deterministic structure checks and multiple-choice answer comparison against a synthetic key |
| Browser studio `https://starlightintelligence.academy/academy/studio`, `/academy/connect`, `/academy/quests`, `/academy/journey/lights.json` | Linked from `README.md` and the skills | [OPEN] Not in this repository; not fetched (no external reads allowed) | [OPEN] | [OPEN] |
| Builder Lab (`plugins/starlight-builder-lab/`) | Source only; not in either marketplace | Developer packaging tool, not a learner surface | n/a | n/a |

### What is connected to what

- **Plugin to website:** links only. Skills point to `/academy/connect` and `/academy/studio`. `quests.json` has a `webProjection` field with state `candidate-not-production-verified`, and `seven-lights.json` names `/academy/journey/lights.json` as its source. Nothing syncs either way.
- **Plugin to hosted MCP:** the only live network link. It reads the catalog. Its contract and `data-use.json` rule out learner text, accounts and storage.
- **Accounts, Circle, Cockpit, desktop app:** nothing in the repository. `manage-quest-curriculum/SKILL.md` says "Certificates and account-backed progress remain separate future services". `data-use.json` leaves `storage`, `retentionDays` and `processingRegions` unresolved.
- **Record formats:** three separate ones that do not interoperate: `starlight.academy_quest_practice.v1` (quests), the Department Lab mission practice record, and the navigator plan or worksheet. No component reads all three.

### Seven Lights, quests and missions (0.4.0, PR #35)

`skills/run-learning-quest/references/seven-lights.json` (status `curriculum-design-draft`) puts the nine quests and four Department Lab missions on seven levels, each with a guide, a door question and a proof list:

| Light | Becomes | Quests | Missions |
| --- | --- | --- | --- |
| 1 Spark | Uses AI with judgment | none | human.keep-your-judgment |
| 2 Companion | Briefs and critiques one agent | agent-and-skill-design | universe.read-an-unseen-world |
| 3 Second Brain | Owns their memory | private-second-brain | none |
| 4 Orchestrator | Runs a small team of agents | frontier-operator, agent-canvas | systems.design-one-ai-department |
| 5 Operator | Runs one trusted weekly workflow | service-business, owned-income-assets, product-studio | systems.bound-one-agentic-workflow |
| 6 Architect | Takes an agent system to production | living-web-design | none; hands off to AI Architect Academy |
| 7 Steward | Leads and teaches with care | portfolio-capstone | none |

Placement is editorial and progress is self-reported. Light 1 has no quest, so a beginner who is not a developer has no artifact quest at the entry level.

### The open pull requests (do not duplicate)

- **#34** adds the cross-host practice worksheet: `learning_navigator.mjs ROLE STAGE --worksheet` prints Markdown with "My evidence" fields, there are eight roles including founder, creator and enterprise lead, and `connection.md` gains a per-host handoff table. Its branch predates #35.
- **#37** reconciles #34 onto main without deleting #35's Seven Lights. It is a superset of #34. Its description says `scripts/verify_academy_connection.mjs` fails on clean main because the ledger pins `312d8aa`. [OPEN] I did not reproduce this.
- **#38** adds `docs/academy/capability-evidence-lab.md`, an optional offline Python lab next to the Operator light, which uses fixtures pinned in `frankxai/starlight-automation-agent-skills`.

None of the three adds a viewer, a hosted checker, storage or a portfolio page. The proposals below build on #37's worksheet and do not replace it.

### Where a learner gets stuck or sees nothing

1. **Terminal at step one.** Every plugin path starts with `claude plugin ...` or `codex plugin ...`, and every record helper needs `node` from the plugin root. A learner who is not a developer stops here.
2. **No visible progress.** The Seven Lights exist only as JSON that a skill reads aloud on request. There is no screen showing "you are on light 2, three proofs, one done".
3. **Feedback is a field-presence label.** `inspectRecord` returns `phase` and `missing`. That is honest, but the learner sees a JSON blob, not a next step.
4. **Progress disappears with the chat.** The default home of progress is the transcript. Saving depends on the learner asking and the host having file tools.
5. **No place to show finished work.** `practice-record.md` describes a "redacted portfolio projection" but nothing produces one.
6. **Three record formats.** A learner who moves from a Department Lab mission (light 1 or 2) to a quest (light 2 or later) starts a new kind of file.
7. **Mixed owners and versions.** Install docs point to both `frankxai/` and `Starlight-Intelligence/` repositories, and `connection.md` still says 0.3.0 on main (#37 fixes this).
8. **ChatGPT, the largest audience of non-developers, has no verified path.**

## (c) Ranked proposals

| # | Interface | What the learner sees and does | Reuses | Needs that does not exist | Who else has a piece | Size |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **"My path" page: a static browser view of progress and finished work** | Opens one web page. Pastes or drops a quest record, a worksheet or a mission record, or starts a blank one from a quest picker. Sees the Seven Lights with their current light highlighted, the phase steps (attempt, artifact, critique, revision, transfer) ticked or empty, the light's proof list, the next move in one sentence, and a "Download record" button. A "Make a share card" button produces a redacted card (quest, light, artifact link, what changed, assistance disclosed) as Markdown or PNG. Nothing leaves the browser. | `quest_record.mjs` `createRecord`/`inspectRecord` (moved into a shared module), `seven-lights.json`, `quests.json`, the PR #37 worksheet fields | A static host. GitHub Pages works, or the page can be copied to the Academy site. No account or backend. | starlightintelligence.academy already publishes `/academy/journey/lights.json` and `/academy/quests` [OPEN: whether those pages already render this] | One session |
| 2 | **Hosted practice checkpoint tool on the existing public MCP** | Says in ChatGPT, Claude.ai or any MCP chat: "check my practice". The host calls `check_quest_practice` with the record. It returns the phase, what is missing, the light, the next move and a receipt (catalog version, SHA-256 of the record, timestamp, an "unsigned" flag). No terminal is needed. | The same shared inspection module as #1, the existing hosted MCP | A change to the public MCP's "catalog IDs only" contract and to `data-use.json` (the server would then receive learner text, even if it is processed and dropped). The server source is not in this repository. | The owner of `starlightintelligence.academy/mcp` [OPEN: which repository] | One session for the tool once the privacy decision is made; the decision comes first |
| 3 | **Quest checker with a signed receipt** | Same as #2, but the receipt is signed by an Academy key, so a learner can show "this record existed in this shape at this time". | #2, `inspectRecord` | Key management, a verification page and a published key. It still proves structure only, not learning. | [OPEN] Any signing service in the estate | One session after #2 |
| 4 | **Learner page of finished work (hosted portfolio)** | Has a public URL listing their share cards from #1 that they chose to publish. | #1's share card format | An account, storage, a deletion path and a retention policy (all `[OPEN]` in `data-use.json`), plus moderation for public content | Circle community [OPEN: whether Circle profiles or posts could host the cards with no Academy storage] | Two or more sessions plus a policy decision |
| 5 | **Progress and quest view in the Starlight desktop app or Cockpit** | Sees the same view as #1 inside the desktop app. | #1, built as an embeddable component | Code in another repository [OPEN: the desktop app and Cockpit are not visible from here] | Desktop app and Cockpit owners [OPEN] | One session to embed #1 once it exists |

**Build first: #1, the "My path" page.** It removes the terminal step and the "nothing visible" problem for every learner at once, whichever host they used, and it is the only proposal that needs no new account, storage or privacy decision. It sits entirely inside this repository and fits one agent session. It also creates the shared inspection module and share-card format that #2, #4 and #5 reuse, so later connection work starts on a tested core. It moves toward "more connected" honestly: every host feeds one view, and nothing is stored or sent.

**Refuse for now: account-backed progress sync and certificates**, meaning a hosted learner store that syncs plugin progress to a website account and issues completion badges. `data-use.json` leaves storage, retention and regions unresolved. Every record and skill states that nothing is assessed or authenticated, so a badge would claim something the system cannot back. Revisit after #2 shows that learners use a checkpoint and a privacy owner has signed off on storage. #5 is not refused, but it comes after #1, because a desktop view of nothing is still nothing.

## (d) First build spec: "My path" page

**Outcome.** A learner who is not a developer opens one web page, loads or starts a practice record, and within a minute sees which light they are on, which practice steps are done, what to do next, and a share card they can download. No terminal, account or network call is involved after the page loads.

**Scope.**
1. Move the pure logic of `plugins/starlight-academy/scripts/quest_record.mjs` (`createRecord`, `inspectRecord`, and a browser-safe size check that uses `TextEncoder` instead of `Buffer`) into `plugins/starlight-academy/scripts/quest_core.mjs`. `quest_record.mjs` keeps its command-line interface and output exactly, and imports the core.
2. Add `docs/academy/path/index.html`: a single file with inline CSS and JS and no external scripts. It inlines `seven-lights.json` and `quests.json` at build time through a small `node scripts/build_path_page.mjs` that writes the HTML, with a test that the inlined copy matches the source files.
3. Inputs: paste JSON, drop a file, or choose "start a quest", which calls `createRecord`. Recognise the quest record v1. Recognise PR #37's worksheet Markdown read-only, if it has merged by then; otherwise leave a clearly marked stub.
4. View: seven lights in a row, with the current one taken from the quest's light. The five phase steps come from `inspectRecord.phase` and `missing`. The light's door question and proof list are shown. The next-move sentence is a fixed mapping from the first missing field.
5. Editing: text areas for the record fields, re-inspected live. "Download record" saves `practice.json` with the exact text unchanged.
6. Share card: the learner ticks which fields to include (the default is the quest, the light, artifact references and summaries, and the assistance disclosure; the first attempt and critiques are excluded). Export as Markdown. The card carries the record's `truth` flags verbatim.
7. Accessibility: keyboard reachable, readable at phone width, works offline once loaded.
8. Link the page from `README.md` and `plugins/starlight-academy/README.md` as "See your path". Add one sentence to `run-learning-quest/SKILL.md`: "offer the My path page after a checkpoint".

**Non-goals.** No backend, account, storage, analytics or network calls. No grading, score, badge or certificate. No change to the hosted MCP or `data-use.json`. No Department Lab mission record support in this session (list it as a follow-up). No change to PR #34, #37 or #38 branches.

**Acceptance checks.**
- `node --test plugins/starlight-academy/tests/quest_record.test.mjs` passes unchanged, and a new `quest_core.test.mjs` covers the shared module.
- `node scripts/quest_record.mjs create frontier-operator` produces output byte-identical to `main`.
- A test asserts that the page's inlined catalog equals `seven-lights.json` and `quests.json`.
- A Playwright check loads the page from `file://`, starts `frontier-operator`, fills the first attempt, and sees light 4 highlighted and phase `attempt-recorded`. It loads an invalid record and sees a plain-language error, not a stack trace. It exports a share card and confirms the first attempt is absent by default. It confirms zero network requests after load.
- Grep confirms that `fetch(`, `XMLHttpRequest` and `<script src=` are absent from the page.
- A person who is not a developer can follow it without reading any JSON [OPEN: needs one real user test; record it as pending if not done].

**Rollback.** Revert the single commit. The CLI is protected by the byte-identical check, and removing the page and links restores the previous state. No data migration is needed because nothing is stored.

**Size.** One agent session: about 300 lines of HTML and JS, one module extraction, one build script, and three tests.

## (e) What I could not verify

- [OPEN] What `starlightintelligence.academy/academy/studio`, `/connect`, `/quests` and `/journey/lights.json` show today, and whether the website already has a progress view. External reads were outside this run's limits.
- [OPEN] Whether `https://starlightintelligence.academy/mcp` is live and which repository holds its source.
- [OPEN] Whether a Starlight desktop app, Cockpit or Circle space exists with a learner-facing surface. Nothing in this repository refers to them, and other repositories were out of scope.
- [OPEN] PR #37's claim that `verify_academy_connection.mjs` fails on clean main. Not reproduced.
- [OPEN] Real install and first-run behaviour in Claude Code, Codex and ChatGPT for 0.4.0. The repository's own receipts say full host verification is pending.
- [OPEN] The authenticated "pull request" and "issue" view of #34, #37 and #38 (titles, reviews, comments). I read their commits and diffs only.
- [OPEN] My reading of Frank's sentence is an assumption.
