// What check.mjs, bump.mjs and tag-releases.mjs share. Node 20 or later, no packages.
import { execFileSync } from 'node:child_process';
import { readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const WIDGETS = join(ROOT, 'widgets');

// A widget's name, as Krust takes it (ClaudeWidgets.isValidName).
export const NAME = /^[a-z0-9][a-z0-9-]{0,47}$/;

// Files of a widget's folder that are not part of its versions: a change to them alone is not a new version.
export const DOCS = new Set(['README.md', 'screenshot.png', 'release.json']);

export const git = (...args) =>
  execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

export const gitOr = (fallback, ...args) => {
  try { return git(...args); } catch { return fallback; }
};

// The widget folders under widgets/.
export const widgetNames = () =>
  readdirSync(WIDGETS).filter((name) => lstatSync(join(WIDGETS, name)).isDirectory()).sort();

const isVersionFile = (name, path) => !DOCS.has(path.slice(`widgets/${name}/`.length));
const asDigest = (pairs) =>
  pairs.length ? pairs.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map((p) => p.join(' ')).join('\n') : null;

// The files of a widget's version at a git ref, as "path blob" lines, or null when the widget is not there.
export function digestAt(ref, name) {
  const out = gitOr(null, 'ls-tree', '-r', ref, '--', `widgets/${name}/`);
  if (out == null) return null;
  const pairs = out.split('\n').filter(Boolean).map((line) => {
    const [meta, path] = line.split('\t');
    return [path, meta.split(' ')[2]];
  });
  return asDigest(pairs.filter(([path]) => isVersionFile(name, path)));
}

// The same, for the files on disk.
export function digestOnDisk(name, paths) {
  const own = paths.filter((path) => isVersionFile(name, path));
  if (!own.length) return null;
  const blobs = git('hash-object', '--', ...own).trim().split('\n');
  return asDigest(own.map((path, i) => [path, blobs[i]]));
}
