import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const RELEASE_DIR = path.join(ROOT, 'release');
const MAX_BYTES = 5 * 1024 * 1024;
const EXPECTED_FILE_MATCHES = [
  'file:///*.md',
  'file:///*.markdown',
  'file:///*.mdown',
  'file:///*.mkd',
  'https://raw.githubusercontent.com/*',
];
const FORBIDDEN_MANIFEST_KEYS = ['update_url', 'key', 'oauth2'];
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

if (!fs.existsSync(DIST)) {
  throw new Error('dist/ does not exist. Do not run blindly — inspect dist/ first.');
}

const manifestPath = path.join(DIST, 'manifest.json');
if (!fs.existsSync(manifestPath)) {
  throw new Error('dist/manifest.json is missing.');
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
if (manifest.manifest_version !== 3) {
  throw new Error(`Expected manifest_version 3, got ${manifest.manifest_version}`);
}
if (!/^\d+\.\d+\.\d+/.test(String(manifest.version || ''))) {
  throw new Error(`Invalid manifest.version: ${manifest.version}`);
}
if (manifest.default_locale !== 'en') {
  throw new Error(`Expected default_locale "en", got ${manifest.default_locale}`);
}
if (manifest.name !== '__MSG_extName__' || manifest.description !== '__MSG_extDescription__') {
  throw new Error('manifest.json must use __MSG_extName__ and __MSG_extDescription__.');
}

for (const key of FORBIDDEN_MANIFEST_KEYS) {
  if (key in manifest) {
    throw new Error(`Chrome-only/forbidden manifest key "${key}" found in dist/manifest.json.`);
  }
}

const enMessagesPath = path.join(DIST, '_locales', 'en', 'messages.json');
if (!fs.existsSync(enMessagesPath)) {
  throw new Error('dist/_locales/en/messages.json is missing.');
}
const enMessages = JSON.parse(fs.readFileSync(enMessagesPath, 'utf8'));
const extName = enMessages.extName?.message || '';
const extDesc = enMessages.extDescription?.message || '';
if (!extName || extName.length > 75) {
  throw new Error(`Invalid en extName length (${extName.length}).`);
}
if (!extDesc || extDesc.length > 132) {
  throw new Error(`Invalid en extDescription length (${extDesc.length}).`);
}

if (JSON.stringify(manifest.permissions) !== JSON.stringify(['storage'])) {
  throw new Error(`Expected permissions ["storage"], got ${JSON.stringify(manifest.permissions)}`);
}

const matches = manifest.content_scripts?.[0]?.matches || [];
for (const m of EXPECTED_FILE_MATCHES) {
  if (!matches.includes(m)) {
    throw new Error(`Missing expected content_scripts match: ${m}`);
  }
}
if (matches.length !== EXPECTED_FILE_MATCHES.length) {
  throw new Error(`Unexpected extra content_scripts matches: ${JSON.stringify(matches)}`);
}

// Verify all declared icons exist, are valid PNGs, and have exact matching dimensions
const iconChecks = [];
function verifyIconMap(label, iconMap) {
  if (!iconMap || typeof iconMap !== 'object') {
    throw new Error(`Missing ${label} icon map in manifest.json`);
  }
  for (const [sizeStr, relPath] of Object.entries(iconMap)) {
    const expectedSize = Number(sizeStr);
    const fullPath = path.join(DIST, relPath);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`Missing icon for ${label}[${sizeStr}]: dist/${relPath}`);
    }
    const buf = fs.readFileSync(fullPath);
    if (buf.length < 24 || !buf.subarray(0, 8).equals(PNG_SIGNATURE)) {
      throw new Error(`Invalid PNG signature for dist/${relPath}`);
    }
    const w = buf.readUInt32BE(16);
    const h = buf.readUInt32BE(20);
    if (w !== expectedSize || h !== expectedSize) {
      throw new Error(
        `Icon dimension mismatch for ${label}[${sizeStr}] (dist/${relPath}): got ${w}x${h}`
      );
    }
    iconChecks.push(`${label}[${sizeStr}]=${relPath} (${w}x${h}, ${buf.length}B)`);
  }
}
verifyIconMap('icons', manifest.icons);
verifyIconMap('action.default_icon', manifest.action?.default_icon);

// Verify zero external CDN URLs and pure-ASCII JS bundles in dist/
const cdnRegex = /(?:cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|https:\/\/cdn\.)/i;
let jsFileCount = 0;
function scanDist(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanDist(full);
      continue;
    }
    const rel = path.relative(ROOT, full);
    if (/\.(js|css|html)$/i.test(entry.name)) {
      const content = fs.readFileSync(full, 'utf8');
      if (cdnRegex.test(content)) {
        throw new Error(`External CDN URL detected in ${rel}`);
      }
    }
    if (/\.js$/i.test(entry.name)) {
      const buf = fs.readFileSync(full);
      for (let i = 0; i < buf.length; i++) {
        if (buf[i] > 0x7f) {
          throw new Error(`Non-ASCII byte 0x${buf[i].toString(16)} at offset ${i} in ${rel}`);
        }
      }
      jsFileCount++;
    }
  }
}
scanDist(DIST);

fs.mkdirSync(RELEASE_DIR, { recursive: true });
const outZip = path.join(RELEASE_DIR, `markdown-docs-pdf-studio-edge-v${manifest.version}.zip`);
if (fs.existsSync(outZip)) {
  fs.unlinkSync(outZip);
}

execSync(
  `zip -9 -r "${outZip}" . -x '*.DS_Store' '*/.DS_Store' '__MACOSX/*' '*/__MACOSX/*' '*Thumbs.db' '*.map'`,
  { cwd: DIST, stdio: 'pipe' }
);

const stat = fs.statSync(outZip);
const kb = (stat.size / 1024).toFixed(2);
const listing = execSync(`unzip -l "${outZip}"`, { encoding: 'utf8' });

if (!/^\s*\d+\s+\S+\s+\S+\s+manifest\.json$/m.test(listing)) {
  throw new Error('manifest.json is not at the root of the Edge ZIP!');
}
for (const forbidden of [
  'store-listings/',
  'store-assets/',
  'video-sources/',
  'docs/',
  'notes/',
  'growth-kit/',
  '.DS_Store',
  '__MACOSX',
  'Thumbs.db',
]) {
  if (listing.includes(forbidden)) {
    throw new Error(`Forbidden entry "${forbidden}" found inside Edge ZIP!`);
  }
}
if (/\.map\b/i.test(listing)) {
  throw new Error('Source map (*.map) found inside Edge ZIP!');
}
if (stat.size >= MAX_BYTES) {
  throw new Error(`Edge ZIP size ${stat.size} bytes exceeds 5 MB limit!`);
}

const fileCountMatch = listing.match(/(\d+)\s+files?\s*$/m);
const fileCount = fileCountMatch ? fileCountMatch[1] : 'unknown';

const localesCount = fs
  .readdirSync(path.join(DIST, '_locales'), { withFileTypes: true })
  .filter((d) => d.isDirectory()).length;

console.log('=== Edge Add-ons Verification Package Summary ===');
console.log(`ZIP: ${path.relative(ROOT, outZip)}`);
console.log(`Size: ${stat.size} bytes (${kb} KB)`);
console.log(`Files: ${fileCount}`);
console.log(`Manifest: MV${manifest.manifest_version}, v${manifest.version}, default_locale=${manifest.default_locale}`);
console.log(`Locales: ${localesCount}`);
console.log(`Permissions: ${JSON.stringify(manifest.permissions)}`);
console.log(`Content script matches: ${JSON.stringify(matches)}`);
console.log(`Pure-ASCII JS bundles checked: ${jsFileCount}`);
console.log(`Icons verified:`);
for (const line of iconChecks) {
  console.log(`  - ${line}`);
}
console.log(`en extName (${extName.length} chars): ${extName}`);
console.log(`en extDescription (${extDesc.length} chars): ${extDesc}`);
console.log('Edge Add-ons ZIP verification passed.');
