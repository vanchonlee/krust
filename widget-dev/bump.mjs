#!/usr/bin/env node
// Records a new version of a widget in its release.json, or its first one.
//
//   node widget-dev/bump.mjs <name> --by <your GitHub handle> --note "<what changed>"
//
// A pull request records one version per widget it changes. Run this once; to reword the note
// afterwards, edit the last entry of versions in release.json.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { WIDGETS, NAME, gitOr } from './lib.mjs';

const args = process.argv.slice(2);
const option = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const name = args[0];
const by = option('--by');
const note = option('--note');
const fail = (message) => { console.error(message); process.exit(1); };

if (!name || name.startsWith('--') || !by || !note) fail('Usage: node widget-dev/bump.mjs <name> --by <GitHub handle> --note "<what changed>"');
if (!NAME.test(name) || !existsSync(join(WIDGETS, name, 'index.html'))) fail(`No widget widgets/${name}/ with an index.html`);
if (!/^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(by)) fail(`${by} is not a GitHub handle (write it without @)`);

const file = join(WIDGETS, name, 'release.json');
const date = new Date().toISOString().slice(0, 10);
let release;
if (!existsSync(file)) {
  release = { id: randomUUID(), version: 1, owners: [by], variantOf: null, versions: [{ version: 1, note, publisher: by, date }] };
} else {
  release = JSON.parse(readFileSync(file, 'utf8'));
  const released = JSON.parse(gitOr('null', 'show', `origin/main:widgets/${name}/release.json`));
  if (released && release.version > released.version) {
    fail(`This branch already records version ${release.version} of ${name}; edit its note in release.json instead`);
  }
  release.version += 1;
  release.versions.push({ version: release.version, note, publisher: by, date });
}
writeFileSync(file, `${JSON.stringify(release, null, 2)}\n`);
console.log(`${name}: version ${release.version}`);
