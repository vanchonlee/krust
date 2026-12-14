#!/usr/bin/env node
// Packs the library for https://widgets.krust.io/: one signed index, and every file named by its
// SHA-256. Krust fetches the index when its Widget Store opens, and a version's files on install.
// CI runs this on main after the tag job, then uploads the folder.
//
//   node widget-dev/pack.mjs --make-cards cards                               the card pictures, with ImageMagick
//   node widget-dev/pack.mjs --out dist --first --cards cards                 the first index ever published
//   node widget-dev/pack.mjs --out dist --previous index.json --cards cards   every one after it
//   node widget-dev/pack.mjs --out dist --first --no-cards                    without card pictures
//   node widget-dev/pack.mjs --public-key                                     the public key, as Krust's source holds it
//
// It writes:
//   <out>/v1/index.json       {key, payload, signature}: the payload's JSON bytes in base64, and
//                             their Ed25519 signature
//   <out>/v1/files/<sha256>   one file's bytes
//
// Everything is read from git, never from the working tree: each version's files from its tag
// <name>/v<version>, and what changes without a version (README.md, screenshot.png, release.json,
// krust-widgets.json) from HEAD. A tag counts only if its commit is in HEAD's history, and the
// newest version's tag only if it holds the files HEAD holds: what is signed was on main.
//
// The private key is the PEM in WIDGETS_SIGNING_KEY (`openssl genpkey -algorithm ed25519`), and
// --key-name is the name Krust knows its public key by (krust-widgets-1). Without the variable
// nothing is signed: <out>/payload.json is written for you to read, and no index.
//
// --previous is the index now online. Its sequence is the last one Krust accepted, and Krust
// refuses an index with a lower one, so a wrong file here stops every user's updates: download it,
// never guess it. Before anything is signed its signature is checked, with the key in use or,
// after a new key, with the old public key in --previous-public-key <pem>. When nothing changed
// since, the same index is written again, byte for byte.
//
// --make-cards reads pictures a contributor sent, with a program that has had holes: it runs
// apart, where the signing key is not, and refuses to run where it is. Packing takes its pictures
// as files (--cards) and never starts ImageMagick.
import { execFileSync } from 'node:child_process';
import { createHash, createPrivateKey, createPublicKey, sign, verify } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync, rmSync, lstatSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ROOT, NAME, DOCS } from './lib.mjs';

const SCHEMA = 1;
// The same limits Krust holds a widget's folder to.
const MAX_FILES = 500;
const MAX_BYTES = 32 * 1024 * 1024;
// What Krust needs in every version, beside the docs.
const REQUIRED = ['index.html', 'widget.json'];
const MAX_PAYLOAD_BYTES = 1024 * 1024;
const CARD_WIDTH = 640;
const MAX_CARD_BYTES = 100 * 1024;

// The key leaves the environment before any program is started, so none inherits it.
const pem = process.env.WIDGETS_SIGNING_KEY;
delete process.env.WIDGETS_SIGNING_KEY;

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const fail = (message) => { console.error(`error: ${message}`); process.exit(1); };
const warn = (message) => console.error(`warning: ${message}`);

const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
const gitOr = (fallback, ...a) => { try { return git(...a); } catch { return fallback; } };
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

// MARK: Reading git

const HEAD = git('rev-parse', 'HEAD').toString().trim();
const blob = (id) => git('cat-file', 'blob', id);
// The blobs under a folder at a ref, by path from that folder.
function tree(ref, folder) {
  const listing = gitOr(null, 'ls-tree', '-r', '-z', ref, '--', `${folder}/`);
  if (listing == null) return null;
  const files = new Map();
  for (const entry of listing.toString().split('\0').filter(Boolean)) {
    const [meta, path] = entry.split('\t');
    const [mode, type, id] = meta.split(' ');
    files.set(path.slice(folder.length + 1), { mode, type, id });
  }
  return files;
}
const jsonAt = (ref, path) => {
  const bytes = gitOr(null, 'show', `${ref}:${path}`);
  if (bytes == null) return null;
  try { return JSON.parse(bytes.toString()); } catch (e) { fail(`${path} at ${ref} is not JSON: ${e.message}`); }
};
const inHistory = (commit) => gitOr(null, 'merge-base', '--is-ancestor', commit, HEAD) != null;
// A version's files as "path blob" lines: the same files, the same text.
const versionFiles = (files) =>
  [...files].filter(([path]) => !DOCS.has(path)).map(([path, entry]) => `${path} ${entry.id}`).sort().join('\n');
const widgetNames = () =>
  [...new Set([...(tree(HEAD, 'widgets') ?? new Map()).keys()].filter((path) => path.includes('/')).map((path) => path.split('/')[0]))].sort();

// MARK: Card pictures

const cardFile = (folder, screenshotDigest) => join(folder, `${screenshotDigest}.jpg`);

if (flag('--make-cards')) {
  // Each widget's screenshot on HEAD as a card: JPEG, 640 px wide at most, 100 KB at most, named
  // by the screenshot's digest.
  if (pem) fail('--make-cards reads pictures a contributor sent: run it where WIDGETS_SIGNING_KEY is not set');
  const folder = option('--make-cards');
  if (!folder || folder.startsWith('--')) fail('Usage: node widget-dev/pack.mjs --make-cards <folder>');
  let magick = null;
  for (const candidate of ['magick', 'convert']) {
    try { execFileSync(candidate, ['-version'], { stdio: 'ignore' }); magick = candidate; break; } catch { /* the next one */ }
  }
  if (!magick) fail('ImageMagick (magick or convert) makes the card pictures and is not installed');
  mkdirSync(resolve(folder), { recursive: true });
  let made = 0;
  for (const name of widgetNames()) {
    const entry = tree(HEAD, `widgets/${name}`).get('screenshot.png');
    if (!entry || entry.type !== 'blob' || entry.mode === '120000') continue;
    const screenshot = blob(entry.id);
    let card = null;
    for (const quality of [82, 72, 62, 50, 38]) {
      let bytes;
      try {
        bytes = execFileSync(magick, [
          'png:-', '-resize', `${CARD_WIDTH}x>`, '-background', 'white', '-alpha', 'remove', '-alpha', 'off',
          '-strip', '-interlace', 'none', '-sampling-factor', '4:2:0', '-quality', String(quality), 'jpg:-',
        ], { input: screenshot, maxBuffer: 64 * 1024 * 1024, stdio: ['pipe', 'pipe', 'pipe'] });
      } catch (e) {
        fail(`${name}: ImageMagick could not read screenshot.png: ${String(e.stderr || e.message).trim()}`);
      }
      if (bytes.length <= MAX_CARD_BYTES) { card = bytes; break; }
    }
    if (!card) fail(`${name}: its card picture stays over 100 KB`);
    writeFileSync(cardFile(resolve(folder), sha256(screenshot)), card);
    made++;
  }
  console.log(`${made} card pictures in ${resolve(folder)}`);
  process.exit(0);
}

// MARK: The key

const keyName = option('--key-name') ?? 'krust-widgets-1';
let privateKey = null;
if (pem) {
  try { privateKey = createPrivateKey(pem); } catch (e) { fail(`WIDGETS_SIGNING_KEY is not a private key in PEM: ${e.message}`); }
  if (privateKey.asymmetricKeyType !== 'ed25519') fail('WIDGETS_SIGNING_KEY is not an Ed25519 key');
}
const publicKey = privateKey && createPublicKey(privateKey);

if (flag('--public-key')) {
  if (!publicKey) fail('Set WIDGETS_SIGNING_KEY to the private key');
  const raw = Buffer.from(publicKey.export({ format: 'jwk' }).x, 'base64url');
  console.log(`("${keyName}", [${[...raw].join(', ')}]),`);
  process.exit(0);
}

const out = option('--out');
const previousFile = option('--previous');
const cards = option('--cards');
if (!out || flag('--first') === !!previousFile || flag('--no-cards') === !!cards) {
  fail('Usage: node widget-dev/pack.mjs --out <folder> (--first | --previous <index.json>) (--cards <folder> | --no-cards) [--key-name <name>] [--previous-public-key <pem>]');
}

// A path Krust writes inside the widget's folder: plain names, nothing that leaves it.
const isFilePath = (path) =>
  path.length > 0 && path.length <= 255 && !path.includes('\\') &&
  path.split('/').every((part) => part && part !== '.' && part !== '..');

// MARK: Files

const packed = new Map();   // sha256 -> bytes
function file(bytes) {
  const digest = sha256(bytes);
  packed.set(digest, bytes);
  return { sha256: digest, size: bytes.length };
}

// The card --make-cards made of this screenshot, or null: Krust then shows the screenshot. The
// picture comes from where the key is not, so it is taken only as a JPEG of a card's size.
function card(name, screenshotDigest) {
  const path = cardFile(resolve(cards), screenshotDigest);
  if (!existsSync(path)) { warn(`${name}: no card picture for its screenshot, so its card shows the screenshot`); return null; }
  if (!lstatSync(path).isFile()) fail(`${name}: its card picture is not a plain file`);
  const bytes = readFileSync(path);
  const isJpeg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (!isJpeg || bytes.length > MAX_CARD_BYTES) fail(`${name}: its card picture is not a JPEG of at most 100 KB`);
  return file(bytes);
}

// MARK: The payload

const library = jsonAt(HEAD, 'krust-widgets.json');
if (!library || typeof library.name !== 'string' || !library.name) fail('krust-widgets.json at HEAD has no name');

const widgets = {};
let versionCount = 0;

for (const name of widgetNames()) {
  const at = `widgets/${name}`;
  if (!NAME.test(name)) fail(`${at}: not a widget's name`);
  const head = tree(HEAD, at);
  const release = jsonAt(HEAD, `${at}/release.json`);
  if (!release) { warn(`${name}: no release.json on HEAD, so it is not published`); continue; }
  if (!Number.isInteger(release.version) || release.version < 1 || !Array.isArray(release.versions)) fail(`${at}/release.json: no version`);

  const docs = {};
  for (const doc of [...DOCS].sort()) {
    const entry = head.get(doc);
    if (!entry || entry.type !== 'blob' || entry.mode === '120000') fail(`${at}: no ${doc} on HEAD`);
    docs[doc] = file(blob(entry.id));
  }

  const versions = {};
  for (const listed of [...release.versions].sort((a, b) => a.version - b.version)) {
    const number = listed.version;
    if (!Number.isInteger(number) || number < 1 || number > release.version) fail(`${at}/release.json: version ${number} is not one of its versions`);
    const tag = `refs/tags/${name}/v${number}`;
    const commit = gitOr(null, 'rev-parse', '-q', '--verify', `${tag}^{commit}`)?.toString().trim();
    const tagged = commit && tree(tag, at);
    if (!tagged) {
      // The newest version is what Krust offers: without its tag there is nothing to publish.
      if (number === release.version) fail(`${name}: version ${number} has no tag ${name}/v${number}. The tag job makes it after a merge to main`);
      warn(`${name}: version ${number} has no tag, so it is left out`);
      continue;
    }
    // A tag can be pushed without a pull request. Only what was merged is signed.
    if (!inHistory(commit)) fail(`${name}: the tag ${name}/v${number} is not a commit of this branch's history`);
    if (number === release.version && versionFiles(tagged) !== versionFiles(head)) {
      fail(`${name}: the tag ${name}/v${number} holds other files than HEAD: a released version changed without a new version`);
    }
    const files = {};
    let bytes = 0;
    for (const [path, entry] of [...tagged].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))) {
      if (DOCS.has(path)) continue;
      if (entry.type !== 'blob' || entry.mode === '120000') fail(`${name} v${number}: ${path} is not a plain file`);
      if (!isFilePath(path)) fail(`${name} v${number}: ${path} is not a path Krust takes`);
      files[path] = file(blob(entry.id));
      bytes += files[path].size;
    }
    for (const required of REQUIRED) if (!files[required]) fail(`${name} v${number}: no ${required}`);
    const docBytes = Object.values(docs).reduce((sum, doc) => sum + doc.size, 0);
    if (Object.keys(files).length + DOCS.size > MAX_FILES || bytes + docBytes > MAX_BYTES) {
      fail(`${name} v${number}: more than a widget may hold, over ${MAX_FILES} files or 32 MB`);
    }
    let widget;
    try { widget = JSON.parse(packed.get(files['widget.json'].sha256).toString()); } catch (e) { fail(`${name} v${number}: widget.json is not JSON: ${e.message}`); }
    // JSON.parse moves keys that are whole numbers first, and Krust shows params in this order.
    if (Object.keys(widget.params ?? {}).some((key) => /^\d+$/.test(key))) fail(`${name} v${number}: a parameter is named with digits only`);
    versions[number] = {
      note: listed.note ?? '',
      publisher: listed.publisher ?? '',
      date: listed.date ?? '',
      widget,
      files,
    };
    versionCount++;
  }

  const picture = cards ? card(name, docs['screenshot.png'].sha256) : null;
  widgets[name] = {
    id: release.id,
    owners: release.owners ?? [],
    variantOf: release.variantOf ?? null,
    docs,
    ...(picture ? { card: picture } : {}),
    versions,
  };
}

const featured = Array.isArray(library.featured) ? library.featured.filter((name) => widgets[name]) : [];
const content = { library: library.name, featured, widgets };

// MARK: The sequence

let sequence = 1;
let unchanged = false;
let published = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
if (previousFile) {
  let envelope;
  try { envelope = JSON.parse(readFileSync(previousFile, 'utf8')); } catch (e) { fail(`${previousFile} is not an index: ${e.message}`); }
  if (typeof envelope.payload !== 'string' || typeof envelope.signature !== 'string') fail(`${previousFile} is not a signed index`);
  const bytes = Buffer.from(envelope.payload, 'base64');
  if (privateKey) {
    // The next sequence is signed, so the one it follows has to be one this library signed: a
    // file from anywhere else could set a sequence no later index can pass, or one Krust refuses.
    let checker = envelope.key === keyName ? publicKey : null;
    const oldKeyFile = option('--previous-public-key');
    if (!checker && oldKeyFile) {
      try { checker = createPublicKey(readFileSync(oldKeyFile)); } catch (e) { fail(`${oldKeyFile} is not a public key in PEM: ${e.message}`); }
      if (checker.asymmetricKeyType !== 'ed25519') fail(`${oldKeyFile} is not an Ed25519 key`);
    }
    if (!checker) fail(`${previousFile} is signed as ${envelope.key}, not ${keyName}. After a new key, give the old public key with --previous-public-key`);
    if (!verify(null, bytes, checker, Buffer.from(envelope.signature, 'base64'))) fail(`The signature of ${previousFile} does not verify`);
  }
  let last;
  try { last = JSON.parse(bytes.toString()); } catch (e) { fail(`${previousFile}: its payload is not JSON: ${e.message}`); }
  if (last?.schema !== SCHEMA || last.library !== library.name) fail(`${previousFile} is not an index of ${library.name} in schema ${SCHEMA}`);
  if (!Number.isSafeInteger(last.sequence) || last.sequence < 1 || !Number.isSafeInteger(last.sequence + 1)) fail(`${previousFile}: its sequence is not a number an index can follow`);
  const { schema: _schema, sequence: lastSequence, published: lastPublished, ...lastContent } = last;
  if (JSON.stringify(lastContent) === JSON.stringify(content)) {
    // Nothing changed: the same index again, not a new number for the same widgets.
    unchanged = true;
    sequence = lastSequence;
    published = lastPublished;
  } else {
    sequence = lastSequence + 1;
  }
}

const payload = Buffer.from(JSON.stringify({ schema: SCHEMA, sequence, published, ...content }));
if (payload.length >= MAX_PAYLOAD_BYTES) fail(`The payload is ${payload.length} bytes; Krust's index stays under 1 MB`);

// MARK: Writing

const root = resolve(out);
const filesDir = join(root, 'v1', 'files');
mkdirSync(filesDir, { recursive: true });
for (const [digest, bytes] of packed) writeFileSync(join(filesDir, digest), bytes);

const indexFile = join(root, 'v1', 'index.json');
const payloadFile = join(root, 'payload.json');
if (privateKey) {
  const signature = sign(null, payload, privateKey);
  writeFileSync(indexFile, JSON.stringify({ key: keyName, payload: payload.toString('base64'), signature: signature.toString('base64') }));
  if (existsSync(payloadFile)) rmSync(payloadFile);
} else {
  writeFileSync(payloadFile, payload);
  if (existsSync(indexFile)) rmSync(indexFile);
  warn('WIDGETS_SIGNING_KEY is not set: wrote payload.json to read, and no index');
}

const total = [...packed.values()].reduce((sum, bytes) => sum + bytes.length, 0);
console.log(`${Object.keys(widgets).length} widgets, ${versionCount} versions, ${packed.size} files (${(total / 1024 / 1024).toFixed(1)} MB), from ${HEAD.slice(0, 12)}`);
console.log(`sequence ${sequence}, published ${published}, payload ${payload.length} bytes${unchanged ? ' (nothing changed since the previous index)' : ''}`);
console.log(privateKey ? `signed as ${keyName}: ${indexFile}` : `not signed: ${payloadFile}`);
