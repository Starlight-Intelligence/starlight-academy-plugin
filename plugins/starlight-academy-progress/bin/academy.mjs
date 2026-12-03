#!/usr/bin/env node
// Offline learner command. Reads the folder you name and prints to stdout. Writes no files, opens no connection.
import { emptyRecord, listCatalog, readProgress, renderText, toTile } from '../lib/progress.mjs';

const HELP = `Starlight Academy, on your own machine.

  academy progress [folder] [--json | --tile]   What you have attempted, the feedback you kept, and one next step.
  academy missions [--json]                     The four missions and nine quests bundled with this copy.
  academy new <id>                              Print an empty practice record. Save it yourself: academy new <id> > my-practice.json

The folder defaults to STARLIGHT_PRACTICE_DIR, then the current folder. This command reads .json files
up to four folder levels deep, skips links and hidden folders, writes nothing and uses no network.
Progress is presence and format only. It is not a grade or a credential.
`;
const out = (value) => process.stdout.write(typeof value === 'string' ? value : `${JSON.stringify(value, null, 2)}\n`);

function main(argv) {
  const flags = new Set(argv.filter((arg) => arg.startsWith('--')));
  const args = argv.filter((arg) => !arg.startsWith('--'));
  const command = args.shift();
  const allow = (...names) => { for (const flag of flags) if (!names.includes(flag)) throw new Error(`Unknown option ${flag}. Run with --help to see the commands.`); };
  if (!command || flags.has('--help') || command === 'help') return out(HELP);
  if (command === 'progress') {
    allow('--json', '--tile');
    if (args.length > 1 || (flags.has('--json') && flags.has('--tile'))) throw new Error('Use: academy progress [folder] [--json | --tile]');
    const folder = args[0] || process.env.STARLIGHT_PRACTICE_DIR || '.';
    const progress = readProgress(folder);
    return out(flags.has('--tile') ? toTile(progress) : flags.has('--json') ? progress : renderText(progress, folder));
  }
  if (command === 'missions') {
    allow('--json');
    if (args.length) throw new Error('Use: academy missions [--json]');
    const catalog = listCatalog();
    if (flags.has('--json')) return out({ schema: 'starlight.academy_local_catalog.v1', entries: catalog });
    const width = Math.max(...catalog.map((entry) => entry.id.length));
    return out(`${catalog.map((entry) => `${entry.id.padEnd(width)}  ${entry.title} (${entry.group})`).join('\n')}\n\nStart one: academy new <id> > my-practice.json\n`);
  }
  if (command === 'new') {
    allow();
    if (args.length !== 1) throw new Error('Use: academy new <id>');
    return out(emptyRecord(args[0]));
  }
  throw new Error(`Unknown command ${JSON.stringify(command).slice(0, 60)}. Run with --help to see the commands.`);
}

try { main(process.argv.slice(2)); }
catch (error) { process.stderr.write(`${error.message}\n`); process.exitCode = 2; }
