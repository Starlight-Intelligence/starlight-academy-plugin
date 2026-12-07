# Starlight Academy

Public teaching material for your AI conversation: choose a challenge, make your
own first attempt, practice with a guide, critique, revise and test transfer.

Version 0.4.0 provides four skills and connects four public MCP tools:
`get_academy`, `get_teacher`, `get_challenge`, `get_feedback_guide`.
The server is `https://starlightintelligence.academy/mcp` (Streamable HTTP).
It accepts catalog IDs only. No drafts, accounts, private data, model calls,
student database, automatic training, credentials or external actions.

Your chosen host provides the AI conversation under its own data policy.
Teachers are fictional teaching methods, not separately running models or human
instructors. Switching teacher roles is not independent review.

## See your path

See your path: download [`docs/academy/path/index.html`](https://github.com/Starlight-Intelligence/starlight-academy-plugin/blob/main/docs/academy/path/index.html)
and open it in any browser. Load or start a quest record to see your light, the
practice steps you have recorded and your next move, and to make a share card.
It works offline, needs no account and sends nothing. Nothing on it is graded.

## Connect and practice

Use https://starlightintelligence.academy/academy/connect for the current
connection instructions and a matching browser challenge. The root `plugin.json`
and `mcp.json` use Agent Plugins 1.0.0. Codex and Claude compatibility manifests
are included. Host support varies; a standard manifest is not proof of execution
in every host.

For Codex CLI, connect the remote tools directly:

```sh
codex mcp add starlight-academy --url https://starlightintelligence.academy/mcp
```

For Claude Code:

```sh
claude mcp add --transport http starlight-academy https://starlightintelligence.academy/mcp
```

The commands connect MCP tools. To install the bundled teaching skill as well,
use a compatible plugin host with this complete folder or the public directory
after it is published. A direct MCP connection is not a plugin-directory install.

Start a fresh conversation: “Use Starlight Academy. Help me choose a challenge
and ask for my own first attempt before showing a solution.”

## Continue into AI architecture

`connect-ai-architect` preserves this learning record and prepares a handoff to
the separate [AI Architect Academy](https://github.com/frankxai/ai-architect-academy)
human or sponsored-agent lane and the canonical
[AI Architect team](https://github.com/frankxai/ai-architect). The local script
prints links and optional stdio configuration without installation or networking:

```sh
node scripts/architect_handoff.mjs --academy-origin https://aiarchitectacademy.com --lane agent --architect-root /absolute/path/to/ai-architect
```

Node 20+ is required for this local helper. `--architect-root` is optional; omit
it when the canonical checkout is not present. Read the
[handoff contract](skills/connect-ai-architect/references/handoff.md) before use.
The Academy origin is explicitly supplied so preview deployments work too.
This helper does not authenticate private resources or validate a tenant.
The four public remote tools retain their existing contract.

Verify the local behavior with `node --test tests/architect_handoff.test.mjs`.

## Publication status

This package is independently developed by Starlight Intelligence Systems.
OpenAI directory submission is being prepared. It has not been submitted,
approved or publicly listed; there is no OpenAI Verified claim. The existing
offline `starlight-department-lab` package remains a separate five-skill toolkit.

## Privacy and feedback

Read https://starlightintelligence.academy/academy/connect and
https://starlightintelligence.academy/privacy. The server returns public material
and processes selected catalog IDs. Hosting may process technical request data.
The plugin does not collect feedback text or opt you into model training.
You choose what to preserve or share through your host's tools.

## Artifact quests in version 0.2.0

`run-learning-quest` adds nine advanced practice paths: frontier orchestration, capability packaging,
product studios, designed experiences, private memory atlases, agent canvases,
accepted paid work, owned asset releases and a portfolio capstone. `manage-quest-curriculum` maintains
versioned teaching content and facilitator plans. Specialist plugin names are
method-routing suggestions; each host discovers actual available skills/tools.

The offline record inspector preserves exact learner text and checks bounded
record structure, never correctness or learning. It has no network or storage:

```sh
node scripts/quest_record.mjs create frontier-operator
node scripts/quest_record.mjs inspect < practice.json
node --test tests/quest_record.test.mjs
```

The existing public MCP remains four catalog tools and receives no learner text.
Quests run in the learner's host conversation. No account, hosted evaluation,
certificate, paid entitlement or autonomous business service is added. Private
account saving, website deployment and public directory approval are separate.

## Free professional learning navigator

Choose an account manager, solution engineer, AI architect, technical consultant
student, founder, creator or enterprise lead route in the existing `connect-ai-architect` skill. Take a fictional
help desk from an initial brief to an evidence-backed decision. A learner can
use the case offline with Node 20+ from this folder.

```sh
node scripts/learning_navigator.mjs --help
node scripts/learning_navigator.mjs solution-engineer start
```

The JSON output includes the source brief, the selected artifact, a task and a
check for the current stage. Keep the output and your attempts in your own
workspace. Advance to `draft` when you have an attempt and `revised` after
critique. The helper reads its bundled curriculum and prints to stdout.

Print a self-contained worksheet for a learner and their next host with
`node scripts/learning_navigator.mjs founder start --worksheet`. Share only
the evidence the learner chooses. Read the changed constraint with the same
role and `revised` stage after recording a critique and revision.
