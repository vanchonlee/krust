#!/usr/bin/env node
// Tags each widget's current version as <name>/v<version>. CI runs it on main after a merge.
// A version's tag never moves: if it exists and holds other files, this fails.
//
//   node widget-dev/tag-releases.mjs           make the tags here
//   node widget-dev/tag-releases.mjs --push    and push them to origin
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { WIDGETS, git, gitOr, digestAt, widgetNames } from './lib.mjs';

const push = process.argv.includes('--push');
const made = [];
let failed = false;

for (const name of widgetNames()) {
  const file = join(WIDGETS, name, 'release.json');
  if (!existsSync(file)) continue;
  const release = JSON.parse(readFileSync(file, 'utf8'));
  const tag = `${name}/v${release.version}`;
  if (gitOr(null, 'rev-parse', '-q', '--verify', `refs/tags/${tag}`)) {
    if (digestAt(tag, name) !== digestAt('HEAD', name)) {
      console.error(`${tag} exists and holds other files: a released version changed without a new version`);
      failed = true;
    }
    continue;
  }
  const note = release.versions?.[release.version - 1]?.note ?? '';
  git('tag', '-a', tag, '-m', `${name} v${release.version}: ${note}`);
  made.push(tag);
  console.log(`tagged ${tag}`);
}

if (push && made.length) git('push', 'origin', ...made.map((tag) => `refs/tags/${tag}`));
if (!made.length) console.log('No new versions to tag');
process.exit(failed ? 1 : 0);
