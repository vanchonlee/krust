#!/usr/bin/env node
// Packs the library for https://widgets.krust.io/: one signed index, and every file named by its
// SHA-256. Krust fetches the index when its Widget Store opens, and a version's files on install.
// CI's publish job runs this on main after the tag job, then uploads the folder.
//
//   node widget-dev/pack.mjs --out dist --first                  the first index ever published
//   node widget-dev/pack.mjs --out dist --previous index.json    every one after it
//   node widget-dev/pack.mjs --out dist --first --no-cards       without ImageMagick: no card pictures
//   node widget-dev/pack.mjs --public-key                        the public key, as Krust's source holds it
//
// It writes:
//   <out>/v1/index.json       {key, payload, signature}: the payload's JSON bytes in base64, and
//                             their Ed25519 signature
//   <out>/v1/files/<sha256>   one file's bytes
//
// Everything is read from git, never from the working tree: each version's files from its tag
// <name>/v<version>, and what changes without a version (README.md, screenshot.png, release.json,
// krust-widgets.json) from HEAD.
//
// The private key is the PEM in WIDGETS_SIGNING_KEY (`openssl genpkey -algorithm ed25519`), and
// --key-name is the name Krust knows its public key by (krust-widgets-1). Without the variable
// nothing is signed: <out>/payload.json is written for you to read, and no index.
//
// --previous is the index now online. Its sequence is the last one Krust accepted, and Krust
// refuses an index with a lower one, so a wrong file here stops every user's updates: download it,
// never guess it. When nothing changed since, the same index is written again, byte for byte.
import { execFileSync } from 'node:child_process';
import { createHash, createPrivateKey, createPublicKey, sign, verify } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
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

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const fail = (message) => { console.error(`error: ${message}`); process.exit(1); };
const warn = (message) => console.error(`warning: ${message}`);

const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
const gitOr = (fallback, ...a) => { try { return git(...a); } catch { return fallback; } };
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

// MARK: The key

const keyName = option('--key-name') ?? 'krust-widgets-1';
const pem = process.env.WIDGETS_SIGNING_KEY;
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
if (!out || flag('--first') === !!previousFile) {
  fail('Usage: node widget-dev/pack.mjs --out <folder> (--first | --previous <index.json>) [--no-cards] [--key-name <name>]');
}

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

// MARK: Card pictures

const noCards = flag('--no-cards');
let magick = null;
if (!noCards) {
  for (const candidate of [['magick'], ['convert']]) {
    try { execFileSync(candidate[0], ['-version'], { stdio: 'ignore' }); magick = candidate; break; } catch { /* the next one */ }
  }
  if (!magick) fail('ImageMagick (magick or convert) makes the card pictures and is not installed. --no-cards packs without them');
}
// The screenshot for a card: JPEG, 640 px wide at most, 100 KB at most.
function card(name, screenshot) {
  for (const quality of [82, 72, 62, 50, 38]) {
    let bytes;
    try {
      bytes = execFileSync(magick[0], [
        'png:-', '-resize', `${CARD_WIDTH}x>`, '-background', 'white', '-alpha', 'remove', '-alpha', 'off',
        '-strip', '-interlace', 'none', '-sampling-factor', '4:2:0', '-quality', String(quality), 'jpg:-',
      ], { input: screenshot, maxBuffer: 64 * 1024 * 1024, stdio: ['pipe', 'pipe', 'pipe'] });
    } catch (e) {
      fail(`${name}: ImageMagick could not read screenshot.png: ${String(e.stderr || e.message).trim()}`);
    }
    if (bytes.length <= MAX_CARD_BYTES) return file(bytes);
  }
  fail(`${name}: its card picture stays over 100 KB`);
}

// MARK: The payload

const library = jsonAt(HEAD, 'krust-widgets.json');
if (!library || typeof library.name !== 'string' || !library.name) fail('krust-widgets.json at HEAD has no name');

const names = [...new Set([...(tree(HEAD, 'widgets') ?? new Map()).keys()].filter((path) => path.includes('/')).map((path) => path.split('/')[0]))].sort();
const widgets = {};
let versionCount = 0;

for (const name of names) {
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
    const tagged = gitOr(null, 'rev-parse', '-q', '--verify', `${tag}^{commit}`) && tree(tag, at);
    if (!tagged) {
      // The newest version is what Krust offers: without its tag there is nothing to publish.
      if (number === release.version) fail(`${name}: version ${number} has no tag ${name}/v${number}. The tag job makes it after a merge to main`);
      warn(`${name}: version ${number} has no tag, so it is left out`);
      continue;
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

  widgets[name] = {
    id: release.id,
    owners: release.owners ?? [],
    variantOf: release.variantOf ?? null,
    docs,
    ...(noCards ? {} : { card: card(name, packed.get(docs['screenshot.png'].sha256)) }),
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
  // An index signed with the key in use is checked, so that a file from anywhere else cannot set the sequence.
  if (publicKey && envelope.key === keyName && !verify(null, bytes, publicKey, Buffer.from(envelope.signature, 'base64'))) {
    fail(`${previousFile} is not signed with ${keyName}`);
  }
  const last = JSON.parse(bytes.toString());
  if (last.schema !== SCHEMA || !Number.isInteger(last.sequence) || last.library !== library.name) {
    fail(`${previousFile} is not an index of ${library.name} in schema ${SCHEMA}`);
  }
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
