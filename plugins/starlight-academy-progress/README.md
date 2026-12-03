# Starlight Academy progress

See your practice on your own machine: what you have attempted, the feedback
you kept and one next step. It works from a terminal with no agent host, and an
agent can show the same view through one local MCP tool.

This is candidate source. It is not listed in the Codex or Claude marketplaces
yet, so run it from a checkout of this repository. Node.js 22 or later.

## From a terminal

```sh
cd plugins/starlight-academy-progress
node bin/academy.mjs missions                      # four missions, nine quests
node bin/academy.mjs new human.keep-your-judgment > ~/practice/judgment.json
node bin/academy.mjs progress ~/practice           # readable view
node bin/academy.mjs progress ~/practice --json    # starlight.academy_progress.v1
node bin/academy.mjs progress ~/practice --tile    # starlight.academy_suite_tile.v1
```

`new` prints an empty record; you choose where to save it. Fill it in with your
agent (`learn-starlight-mission` or `run-learning-quest`), in the
[browser studio](https://starlightintelligence.academy/academy/studio) or by hand.
`progress` reads mission records (`starlight.mission_practice.v1`) and quest
records (`starlight.academy_quest_practice.v1`) from the same folder.

## From an agent

```sh
claude mcp add starlight-academy-progress -- node /absolute/path/to/plugins/starlight-academy-progress/mcp/server.mjs --practice-dir /absolute/path/to/practice
```

The server offers one tool, `get_practice_progress`. Ask: "Show my Academy
progress." Without `--practice-dir` the server uses `STARLIGHT_PRACTICE_DIR`,
then the folder the host started it in. A tool call cannot choose a different
folder, so an agent can only see the folder you set.

## Exactly what it touches

- **Reads** `.json` files in the folder you name, at most four levels deep, 500
  files and 128 KiB each. It skips links, hidden folders and `node_modules`.
  JSON that is not a practice record is counted and left alone.
- **Writes nothing.** No practice store, cache, log or config file.
- **Sends nothing.** No network, account, model call or telemetry. It costs
  nothing to run; your agent host's own usage is separate.
- **Shows** your latest critique as a short excerpt, with control characters
  and e-mail addresses removed. Reviewer and sponsor names are never output.
  The tile output carries no learner text or file names at all.

A ticked step means something is recorded there. The validators check presence
and format only. Nothing here is graded, verified or a credential.

## Checks

```sh
node --test plugins/starlight-academy-progress/tests/progress.test.mjs
```

The validators under `vendor/` are byte-for-byte copies of the ones in
`starlight-department-lab` and `starlight-academy`; the test fails if they
drift. Payload contract and Suite tile: [docs/academy/progress.md](../../docs/academy/progress.md).

Apache-2.0; see LICENSE.
