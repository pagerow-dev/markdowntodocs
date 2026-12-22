import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const RELEASE_DIR = path.join(ROOT, 'release');
const ZIP_PATH = path.join(RELEASE_DIR, 'markdown-docs-pdf-studio.zip');
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB (includes bundled local Mermaid + KaTeX + fflate + marked + DOMPurify)

if (!fs.existsSync(DIST)) {
  throw new Error('dist/ does not exist. Run npm run build first.');
}

// Verify zero external CDN references in built JS/HTML/CSS assets
const cdnRegex = /(?:cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|https:\/\/cdn\.)/i;
function scanDistForCdn(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanDistForCdn(full);
    } else if (/\.(js|css|html)$/i.test(entry.name)) {
      const content = fs.readFileSync(full, 'utf8');
      if (cdnRegex.test(content)) {
        throw new Error(`External CDN URL detected in ${path.relative(ROOT, full)}!`);
      }
    }
  }
}
scanDistForCdn(DIST);

fs.mkdirSync(RELEASE_DIR, { recursive: true });
if (fs.existsSync(ZIP_PATH)) {
  fs.unlinkSync(ZIP_PATH);
}

execSync(
  `zip -9 -r "${ZIP_PATH}" . -x '*.DS_Store' '*/.DS_Store' '__MACOSX/*' '*/__MACOSX/*' '*Thumbs.db' '*.map'`,
  { cwd: DIST, stdio: 'inherit' }
);

const stat = fs.statSync(ZIP_PATH);
const kb = (stat.size / 1024).toFixed(2);
console.log(`Packaged ${path.relative(ROOT, ZIP_PATH)}: ${stat.size} bytes (${kb} KB)`);

const listing = execSync(`unzip -l "${ZIP_PATH}"`, { encoding: 'utf8' });
for (const forbidden of [
  'store-listings/',
  'store-assets/',
  'video-sources/',
  'docs/',
  'docs/assets/img/',
  '404.html',
  'growth-kit/',
  'competitor_ux_audit.md',
  'markdown_seo_geo_masterplan.md',
  'markdown_seo_masterplan.md',
]) {
  if (listing.includes(forbidden)) {
    throw new Error(`Forbidden path "${forbidden}" found inside release ZIP!`);
  }
}
if (/\.(mp4|mov|webm)\b/i.test(listing)) {
  throw new Error('Video file (*.mp4/*.mov/*.webm) found inside release ZIP!');
}
for (const junk of ['.DS_Store', '__MACOSX', 'Thumbs.db']) {
  if (listing.includes(junk)) {
    throw new Error(`Forbidden OS junk "${junk}" found inside release ZIP!`);
  }
}
if (/\.map\b/i.test(listing)) {
  throw new Error('Source map (*.map) found inside release ZIP!');
}

if (stat.size >= MAX_BYTES) {
  throw new Error(`Release ZIP size ${stat.size} bytes (${kb} KB) exceeds 5 MB limit!`);
}

console.log(`ZIP verification passed: < 5 MB (${kb} KB), zero external CDNs, and zero store/docs folders.`);
