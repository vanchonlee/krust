#!/usr/bin/env node
// Checks the widgets in widgets/: their files, widget.json and release.json, and what their pages do.
// With --base, also that a changed widget records a new version and that every commit is signed off.
//
//   node widget-dev/check.mjs                       before you push
//   node widget-dev/check.mjs --deny <file>         also refuse the words in <file>, one per line
//   node widget-dev/check.mjs --base origin/main    what CI runs on a pull request
import { readFileSync, readdirSync, lstatSync, existsSync, appendFileSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { ROOT, WIDGETS, NAME, git, gitOr, digestAt, digestOnDisk } from './lib.mjs';

const MAX_FILES = 500;
const MAX_BYTES = 32 * 1024 * 1024;
const LIBS = new Set(['uPlot.iife.min.js', 'uPlot.min.css', 'echarts.min.js']);   // what Krust serves under _lib/
const CONNECTORS = new Set(['redis', 'postgres', 'mongodb', 'mysql', 'http-api', 'kafka', 'clickhouse']);
// Plugins in Krust's official marketplace whose connections a widget may read through.
const PLUGINS = new Set(['opensearch', 'opensearch-operations', 'datadog']);
const SEMVER = /^\d+\.\d+\.\d+$/;
const PARAM_TYPES = ['connection', 'namespace', 'prometheus', 'string', 'number'];
const TEXT = new Set(['.html', '.htm', '.js', '.mjs', '.css', '.json', '.md', '.txt', '.csv', '.svg']);
const CODE = new Set(['.html', '.htm', '.js', '.mjs', '.css']);
const README_SECTIONS = ['## Shows', '## Needs', '## Parameters', '## Reads', '## Load', '## Tested on'];
const HANDLE = /^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const SECRETS = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bgh[pousr]_[A-Za-z0-9]{30,}/,
  /\bxox[abprs]-[A-Za-z0-9-]{10,}/,
  /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/,
  /\b(?:password|passwd|secret|token|api[_-]?key)\s*[:=]\s*['"][^'"\s]{6,}['"]/i,
];
const PRIVATE_IP = /\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})\b/;
const PRIVATE_HOST = /\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:svc(?:\.cluster\.local)?|internal|corp|lan|intra|local)\b/gi;

const args = process.argv.slice(2);
const option = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const base = option('--base');
const denyFile = option('--deny');
const deny = denyFile
  ? readFileSync(denyFile, 'utf8').split(/\r?\n/).map((w) => w.trim()).filter((w) => w && !w.startsWith('#'))
  : [];

let errors = 0;
let warnings = 0;
const inActions = !!process.env.GITHUB_ACTIONS;
function report(level, file, message) {
  if (level === 'error') errors++; else warnings++;
  const where = file ? relative(ROOT, file) : '';
  if (inActions) console.log(`::${level}${where ? ` file=${where}` : ''}::${message.replace(/\r?\n/g, ' ')}`);
  else console.log(`${level}: ${where ? `${where}: ` : ''}${message}`);
}
const error = (file, message) => report('error', file, message);
const warn = (file, message) => report('warning', file, message);

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isText = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;

function readJson(file) {
  if (!existsSync(file)) return null;
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch (e) { error(file, `Not valid JSON: ${e.message}`); return null; }
}

function walk(dir) {
  const files = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const stat = lstatSync(path);
    if (stat.isSymbolicLink()) error(path, 'A link: a widget holds plain files and folders only');
    else if (stat.isDirectory()) files.push(...walk(path));
    else files.push({ path, size: stat.size });
  }
  return files;
}

// ---- widget.json ----------------------------------------------------------------------------------------------

function checkManifest(file, m) {
  for (const key of Object.keys(m)) {
    if (!['title', 'description', 'requires', 'params', 'reads', 'maintainer'].includes(key)) error(file, `Unknown field ${key}`);
  }
  if (!isText(m.title, 60)) error(file, 'title: a string of 1 to 60 characters');
  if (!isText(m.description, 200)) error(file, 'description: a string of 1 to 200 characters');

  const r = m.requires;
  if (!isObject(r)) error(file, 'requires: an object');
  else {
    for (const key of Object.keys(r)) if (!['krust', 'connectors', 'plugins'].includes(key)) error(file, `requires: unknown field ${key}`);
    if (!Number.isInteger(r.krust) || r.krust < 1) error(file, 'requires.krust: the apiVersion of window.krust the page was written for (1)');
    if (r.connectors !== undefined) {
      if (!isObject(r.connectors)) error(file, 'requires.connectors: an object, from connector to contract number');
      else for (const [name, contract] of Object.entries(r.connectors)) {
        if (!Number.isInteger(contract) || contract < 1) error(file, `requires.connectors.${name}: a contract number`);
        if (!CONNECTORS.has(name)) warn(file, `requires.connectors.${name}: not a connector Krust has (${[...CONNECTORS].join(', ')})`);
      }
    }
    if (r.plugins !== undefined) {
      if (!isObject(r.plugins)) error(file, 'requires.plugins: an object, from plugin to the lowest version the page works with');
      else for (const [name, version] of Object.entries(r.plugins)) {
        if (typeof version !== 'string' || !SEMVER.test(version)) error(file, `requires.plugins.${name}: a version such as 1.2.1`);
        if (!PLUGINS.has(name)) warn(file, `requires.plugins.${name}: not a plugin Krust has (${[...PLUGINS].join(', ')})`);
      }
    }
  }

  if (m.params !== undefined && !isObject(m.params)) error(file, 'params: an object');
  for (const [name, p] of Object.entries(isObject(m.params) ? m.params : {})) {
    const at = `params.${name}`;
    if (!/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(name)) error(file, `${at}: a name of letters, digits and _`);
    if (!isObject(p)) { error(file, `${at}: an object`); continue; }
    for (const key of Object.keys(p)) if (!['type', 'label', 'connector', 'plugin', 'default'].includes(key)) error(file, `${at}: unknown field ${key}`);
    if (!PARAM_TYPES.includes(p.type)) error(file, `${at}.type: one of ${PARAM_TYPES.join(', ')}`);
    if (!isText(p.label, 60)) error(file, `${at}.label: a string of 1 to 60 characters`);
    if (p.type === 'connection') {
      if (('connector' in p) === ('plugin' in p)) error(file, `${at}: a connection has either connector or plugin`);
      else if ('connector' in p) {
        if (typeof p.connector !== 'string') error(file, `${at}.connector: the connector of the connection`);
        else if (!isObject(r?.connectors) || !(p.connector in r.connectors)) error(file, `${at}.connector: ${p.connector} is not in requires.connectors`);
      } else if (typeof p.plugin !== 'string') error(file, `${at}.plugin: the plugin of the connection`);
      else if (!isObject(r?.plugins) || !(p.plugin in r.plugins)) error(file, `${at}.plugin: ${p.plugin} is not in requires.plugins`);
      if ('default' in p) error(file, `${at}: a connection has no default; whoever installs the widget chooses one`);
    } else if ('connector' in p || 'plugin' in p) error(file, `${at}: only a connection has a connector or plugin`);
    if ('default' in p && p.type !== 'connection') {
      const d = p.default;
      const fits = p.type === 'number' ? typeof d === 'number'
        : p.type === 'prometheus' ? d === null || isObject(d)
        : typeof d === 'string';
      if (!fits) error(file, `${at}.default: does not fit type ${p.type}`);
    }
  }

  if (!isObject(m.reads)) error(file, 'reads: an object, from each tool (or prometheus, kubernetes) to what the page reads through it');
  else for (const [key, list] of Object.entries(m.reads)) {
    if (!Array.isArray(list) || !list.length || !list.every((x) => isText(x, 200))) error(file, `reads.${key}: a list of what the page reads, not empty`);
  }
  if (!['krust', 'community'].includes(m.maintainer)) error(file, 'maintainer: "krust" or "community"');
}

// ---- release.json ---------------------------------------------------------------------------------------------

function checkRelease(file, r) {
  for (const key of Object.keys(r)) {
    if (!['id', 'version', 'owners', 'variantOf', 'versions'].includes(key)) error(file, `Unknown field ${key}`);
  }
  if (typeof r.id !== 'string' || !UUID.test(r.id)) error(file, 'id: a UUID, which widget-dev/bump.mjs makes');
  if (!Number.isInteger(r.version) || r.version < 1) error(file, 'version: a whole number from 1');
  if (!Array.isArray(r.owners) || !r.owners.length || !r.owners.every((o) => typeof o === 'string' && HANDLE.test(o))) {
    error(file, 'owners: GitHub handles, without @, at least one');
  } else if (new Set(r.owners).size !== r.owners.length) error(file, 'owners: a handle twice');
  if (r.variantOf !== null && !(isObject(r.variantOf) && UUID.test(r.variantOf.id ?? '') && Number.isInteger(r.variantOf.version))) {
    error(file, 'variantOf: null, or { "id": <the original\'s id>, "version": <its version> }');
  }
  if (!Array.isArray(r.versions) || r.versions.length !== r.version) error(file, 'versions: one entry for each version, 1 to version');
  else r.versions.forEach((v, i) => {
    const at = `versions[${i}]`;
    if (!isObject(v)) return error(file, `${at}: an object`);
    if (v.version !== i + 1) error(file, `${at}.version: ${i + 1}`);
    if (!isText(v.note, 200)) error(file, `${at}.note: what changed, 1 to 200 characters`);
    if (typeof v.publisher !== 'string' || !HANDLE.test(v.publisher)) error(file, `${at}.publisher: a GitHub handle`);
    if (typeof v.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v.date)) error(file, `${at}.date: YYYY-MM-DD`);
  });
}

const CODEOWNERS = join(ROOT, '.github', 'CODEOWNERS');
const ownerLines = existsSync(CODEOWNERS)
  ? readFileSync(CODEOWNERS, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/))
  : [];
function checkOwners(name, release) {
  const line = ownerLines.find(([pattern]) => pattern === `/widgets/${name}/`);
  if (!line) return error(CODEOWNERS, `No line for /widgets/${name}/`);
  for (const owner of release.owners || []) {
    if (!line.includes(`@${owner}`)) error(CODEOWNERS, `/widgets/${name}/ does not name its owner @${owner}`);
  }
}

// ---- the page -------------------------------------------------------------------------------------------------

function checkCode(dir, files, manifest, manifestFile) {
  const index = join(dir, 'index.html');
  const code = files.filter((f) => CODE.has(extname(f.path).toLowerCase())).map((f) => [f.path, readFileSync(f.path, 'utf8')]);
  const all = code.map(([, src]) => src).join('\n');

  for (const [file, src] of code) {
    if (/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|importScripts)\s*\(|\bnew\s+(?:XMLHttpRequest|WebSocket|EventSource)\b|navigator\.sendBeacon/.test(src)) {
      error(file, 'Uses the network (fetch, XMLHttpRequest, WebSocket…), which Krust blocks: read data through window.krust');
    }
    if (/\b(?:src|href|action)\s*=\s*["']\s*(?:https?:)?\/\//i.test(src) || /url\(\s*["']?\s*(?:https?:)?\/\//i.test(src) || /@import\s+["']\s*(?:https?:)?\/\//i.test(src)) {
      error(file, 'Loads something from another host, which Krust blocks: put it in the folder or use _lib/');
    }
    // Redis CONFIG GET, however it is split: 'CONFIG GET', 'CONFIG', 'get', or 'config', 'get'.
    // A lowercase 'config' alone is something else, such as MongoDB's config database.
    if (/['"`]\s*config\s+get\b/i.test(src) || /['"`]CONFIG['"`]/.test(src) || /['"`]config['"`]\s*,\s*['"`]get['"`]/i.test(src)) {
      error(file, 'Runs CONFIG GET, which Krust refuses to widgets: put the value in CONFIG for whoever installs the widget to set');
    }
    if (/\._data\s*=(?!=)/.test(src)) error(file, 'Sets _data on an object: uPlot keeps its own data there; use another name');
    if (/\beval\s*\(|\bnew\s+Function\s*\(/.test(src)) warn(file, 'Uses eval or new Function');
  }

  const html = existsSync(index) ? readFileSync(index, 'utf8') : '';
  for (const m of html.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)) {
    const ref = m[1].trim();
    if (/^(?:[a-z]+:)?\/\//i.test(ref) || /^data:/i.test(ref)) continue;
    if (ref.startsWith('_lib/')) {
      if (!LIBS.has(ref.slice(5))) error(index, `_lib/ serves ${[...LIBS].join(', ')}, not ${ref.slice(5)}`);
    } else if (!existsSync(join(dir, ref.split(/[?#]/)[0]))) error(index, `Refers to ${ref}, which is not in the folder`);
  }

  if (!/\bkrust\.report\s*\(/.test(all)) error(index, 'Never calls krust.report: give Claude and VoiceOver a one-line summary');

  const used = new Set();
  for (const m of all.matchAll(/\bkrust\.(?:call|subscribe)\(\s*['"]([^'"]+)['"]/g)) used.add(m[1]);
  if (/\bkrust\.prometheus\.(?:get|subscribe|query|queryRange)\s*\(/.test(all)) used.add('prometheus');
  if (/\bkrust\.k8s\.(?:list|subscribe)\s*\(/.test(all)) used.add('kubernetes');
  if (/\bkrust\.(?:call|subscribe)\(\s*[^'"\s)]/.test(all)) warn(index, 'Calls a tool whose name is not written out: list it in reads and check it by hand');
  if (manifest && isObject(manifest.reads)) {
    for (const u of used) if (!(u in manifest.reads)) error(manifestFile, `The page reads through ${u}, which reads does not list`);
    for (const key of Object.keys(manifest.reads)) if (!used.has(key)) warn(manifestFile, `reads lists ${key}, which the page does not seem to use`);
  }

  const params = Object.keys(isObject(manifest?.params) ? manifest.params : {});
  if (params.length && !/\bkrust\.config\b/.test(all)) error(index, 'widget.json declares params, but the page never reads krust.config');
  for (const p of params) {
    if (!/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(p)) continue;   // reported with widget.json
    if (!new RegExp(`\\b${p}\\s*:`).test(all) && !all.includes(`CONFIG.${p}`)) warn(index, `Parameter ${p} is not in CONFIG`);
  }
}

// What must not be published, in every text file of the widget.
function checkPrivate(files) {
  for (const f of files) {
    if (!TEXT.has(extname(f.path).toLowerCase())) continue;
    const src = readFileSync(f.path, 'utf8');
    if (SECRETS.some((re) => re.test(src))) error(f.path, 'Looks like a credential');
    if (PRIVATE_IP.test(src)) error(f.path, 'Holds a private IP address: use 192.0.2.x in examples');
    for (const m of src.matchAll(PRIVATE_HOST)) {
      if (!/\bwidget-lab\b/.test(m[0])) error(f.path, `Names a host of a private network: ${m[0]}`);
    }
    const lower = src.toLowerCase();
    for (const word of deny) if (lower.includes(word.toLowerCase())) error(f.path, `Holds a word of ${denyFile}: ${word}`);
  }
}

function checkReadme(file) {
  if (!existsSync(file)) return;
  const text = readFileSync(file, 'utf8');
  for (const section of README_SECTIONS) {
    if (!text.split('\n').some((line) => line.trim() === section)) error(file, `Missing section ${section}`);
  }
}

function checkScreenshot(file) {
  if (!existsSync(file)) return;
  const head = readFileSync(file).subarray(0, 8);
  if (!head.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) error(file, 'Not a PNG');
  if (lstatSync(file).size > 2 * 1024 * 1024) warn(file, 'Larger than 2 MB');
}

// ---- versions against the base branch ---------------------------------------------------------------------------

function checkVersion(name, files, release, releaseFile) {
  const before = digestAt(base, name);
  const now = digestOnDisk(name, files.map((f) => relative(ROOT, f.path)));
  const previous = JSON.parse(gitOr('null', 'show', `${base}:widgets/${name}/release.json`));
  if (!previous) {
    if (release.version !== 1) error(releaseFile, 'A new widget starts at version 1: run widget-dev/bump.mjs');
    return;
  }
  if (release.id !== previous.id) error(releaseFile, 'id changed: it never does');
  if (JSON.stringify(release.variantOf) !== JSON.stringify(previous.variantOf)) error(releaseFile, 'variantOf changed: it never does');
  const kept = JSON.stringify((release.versions || []).slice(0, previous.versions.length)) === JSON.stringify(previous.versions);
  if (!kept) error(releaseFile, 'An earlier version changed: a version is never edited once it is released');
  if (before !== now) {
    if (release.version !== previous.version + 1) {
      error(releaseFile, `The page or widget.json changed: record version ${previous.version + 1} with widget-dev/bump.mjs`);
    }
  } else if (release.version !== previous.version) {
    error(releaseFile, 'A new version, but neither the page nor widget.json changed');
  }
}

function checkSignOff() {
  const commits = gitOr('', 'rev-list', '--no-merges', `${base}..HEAD`).split('\n').filter(Boolean);
  for (const commit of commits) {
    const message = git('show', '-s', '--format=%B', commit);
    if (!/^Signed-off-by: .+ <.+>$/m.test(message)) {
      error(null, `Commit ${commit.slice(0, 7)} is not signed off: use git commit -s, or git rebase --signoff ${base}`);
    }
  }
}

// ---- run ------------------------------------------------------------------------------------------------------

const library = readJson(join(ROOT, 'krust-widgets.json'));
if (!library || !isText(library.name, 60)) error(join(ROOT, 'krust-widgets.json'), 'Missing, or without a name: it marks the library');

const rows = [];
for (const entry of readdirSync(WIDGETS).sort()) {
  const dir = join(WIDGETS, entry);
  if (!lstatSync(dir).isDirectory()) {
    if (!['LICENSE', 'README.md'].includes(entry)) error(dir, 'Only widget folders, LICENSE and README.md belong in widgets/');
    continue;
  }
  if (!NAME.test(entry)) error(dir, 'A widget name is lowercase letters, digits and -, at most 48, as Krust takes it');
  const files = walk(dir);
  if (files.length > MAX_FILES) error(dir, `${files.length} files: Krust copies at most ${MAX_FILES}`);
  const bytes = files.reduce((sum, f) => sum + f.size, 0);
  if (bytes > MAX_BYTES) error(dir, `${(bytes / 1048576).toFixed(1)} MB: Krust copies at most 32 MB`);
  for (const required of ['index.html', 'widget.json', 'release.json', 'README.md', 'screenshot.png']) {
    if (!existsSync(join(dir, required))) error(join(dir, required), 'Missing');
  }
  const manifestFile = join(dir, 'widget.json');
  const releaseFile = join(dir, 'release.json');
  const manifest = readJson(manifestFile);
  const release = readJson(releaseFile);
  if (manifest) checkManifest(manifestFile, manifest);
  if (release) { checkRelease(releaseFile, release); checkOwners(entry, release); }
  checkCode(dir, files, manifest, manifestFile);
  checkPrivate(files);
  checkReadme(join(dir, 'README.md'));
  checkScreenshot(join(dir, 'screenshot.png'));
  if (base && release && Array.isArray(release.versions)) checkVersion(entry, files, release, releaseFile);
  rows.push(`| ${entry} | ${release?.version ?? '?'} | ${manifest?.title ?? '?'} | ${manifest?.maintainer ?? '?'} | ${(release?.owners || []).map((o) => `@${o}`).join(' ')} |`);
}

if (base) {
  const before = gitOr('', 'ls-tree', '-d', '--name-only', base, 'widgets/').split('\n').filter(Boolean).map((p) => p.slice('widgets/'.length));
  for (const name of before) if (!existsSync(join(WIDGETS, name))) error(null, `widgets/${name} was removed: removing a widget is not supported yet`);
  checkSignOff();
}

if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY,
    `### Widgets\n\n| Widget | Version | Title | Maintainer | Owners |\n|---|---|---|---|---|\n${rows.join('\n')}\n\n${errors} errors, ${warnings} warnings\n`);
}
console.log(`${rows.length} widgets: ${errors} errors, ${warnings} warnings`);
process.exit(errors ? 1 : 0);
