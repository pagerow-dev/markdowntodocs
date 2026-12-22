import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { describe, it, expect } from 'vitest';
import {
  ALL_TRACKED_AI_BRANDS,
  CWS_54_LOCALES,
  REGIONAL_BRAND_MAP,
  validateAllLocales,
} from '../scripts/validate-locales.mjs';

const ROOT = path.resolve(__dirname, '..');
const LISTINGS_DIR = path.join(ROOT, 'store-listings');
const LOCALES_DIR = path.join(ROOT, 'public', '_locales');

const BANNED_CONTENT_PATTERNS: Array<[RegExp, string]> = [
  [/10[–-]20/i, 'stale 10-20 pt range'],
  [/20\+/i, 'stale 20+ AI count'],
  [/8 paper sizes/i, 'stale 8 paper sizes'],
  [/Tabloid/i, 'stale Tabloid paper size'],
  [/http\(s\):\/\/\*/i, 'stale http(s)://* wildcard claim'],
  [/5cNPYt1mq9QMNvqy5/i, 'foreign Google Form ID'],
  [/Rated 4\.9/i, 'unverified rating claim'],
  [/\b(TODO|TBD|PLACEHOLDER)\b/, 'placeholder marker'],
  [/LemonSqueezy/i, 'internal billing vendor name'],
  [/DataDoc Lab/i, 'old brand DataDoc Lab'],
  [/WebUtilityStudio/i, 'old brand WebUtilityStudio'],
  [/ZoroNext/i, 'old brand ZoroNext'],
  [/Zero OAuth/i, 'banned phrase Zero OAuth'],
  [/Zero Cloud Uploads/i, 'banned phrase Zero Cloud Uploads'],
  [/OOXML/i, 'low-level jargon OOXML'],
  [/OMML/i, 'low-level jargon OMML'],
  [/ClipboardItem/i, 'low-level jargon ClipboardItem'],
  [/Retina PNG/i, 'jargon Retina PNG'],
  [/UTF-8 BOM/i, 'jargon UTF-8 BOM'],
  [/100%\s*lossless/i, 'unproven claim 100% lossless'],
  [/zero cloud roundtrips/i, 'jargon zero cloud roundtrips'],
  [/#1\b/i, 'superlative #1'],
  [/\bbest\b/i, 'superlative best'],
  [/\brecommended\b/i, 'superlative recommended'],
  [/\bpremium\b/i, 'banned word premium'],
  [/microsoft/i, 'trademark microsoft'],
  [/free/i, 'promo word free'],
];

const LEFTOVER_EN_MARKERS = [
  'ClipboardItem Rich Text Bridge',
  'Why Teams Switch From Legacy Viewers',
  'Click the crimson',
  'Transform raw notes',
  'Core Workspace & Conversion Engine',
  'Guided file:// Onboarding',
];

function extractFullDescriptionFromMd(mdContent: string): string {
  const marker = '## Full Description';
  const idx = mdContent.indexOf(marker);
  if (idx === -1) return '';
  let rest = mdContent.slice(idx + marker.length).trim();
  const nextH2 = rest.search(/\n##\s+/);
  if (nextH2 !== -1) rest = rest.slice(0, nextH2).trim();
  return rest;
}

function extractSection(md: string, headingPrefix: string): string {
  const lines = md.split(/\r?\n/);
  const idx = lines.findIndex((l) => l.startsWith(headingPrefix));
  if (idx === -1) return '';
  return (lines[idx + 1] || '').trim();
}

describe('Step 4: CWS 54 store listings, promo script & clean release ZIP', () => {
  it('contains exactly 54 *.md listing files matching CWS_54_LOCALES', () => {
    const actual = fs
      .readdirSync(LISTINGS_DIR)
      .filter((f) => f.endsWith('.md'))
      .map((f) => f.replace(/\.md$/, ''))
      .sort();
    expect(actual).toEqual([...CWS_54_LOCALES].sort());
  });

  it('keeps all 54 listings within CWS limits, synced to _locales, accurate, clean of jargon and "free"', () => {
    for (const loc of CWS_54_LOCALES) {
      const md = fs.readFileSync(path.join(LISTINGS_DIR, `${loc}.md`), 'utf8');
      const msg = JSON.parse(fs.readFileSync(path.join(LOCALES_DIR, loc, 'messages.json'), 'utf8'));

      const name = extractSection(md, '## Name');
      const shortDesc = extractSection(md, '## Short Description');
      const fullDesc = extractFullDescriptionFromMd(md);

      expect(name.length, `${loc} Name > 75`).toBeGreaterThan(0);
      expect(name.length, `${loc} Name > 75`).toBeLessThanOrEqual(75);
      expect(name, `${loc} Name mismatch`).toBe(msg.extName.message);

      expect(shortDesc.length, `${loc} Short Desc > 132`).toBeGreaterThan(0);
      expect(shortDesc.length, `${loc} Short Desc > 132`).toBeLessThanOrEqual(132);
      expect(shortDesc, `${loc} Short Desc mismatch`).toBe(msg.extDescription.message);

      expect(fullDesc.length, `${loc} Full Desc too short`).toBeGreaterThanOrEqual(3800);
      expect(fullDesc.length, `${loc} Full Desc too long`).toBeLessThanOrEqual(4500);
      expect(fullDesc.length, `${loc} Full Desc exceeds CWS 16k`).toBeLessThanOrEqual(16000);

      for (const [rx, reason] of BANNED_CONTENT_PATTERNS) {
        expect(fullDesc, `${loc} has ${reason}`).not.toMatch(rx);
      }

      expect(fullDesc, `${loc} missing 10–24`).toMatch(/10[–-]24/);
      expect(fullDesc, `${loc} missing 14+`).toContain('14+');
      expect(fullDesc, `${loc} missing homepage`).toContain('https://markdowntodocs.com/');
      expect(fullDesc, `${loc} missing privacy`).toContain('https://markdowntodocs.com/privacy.html');
      expect(fullDesc, `${loc} missing support`).toContain('https://markdowntodocs.com/support.html');
      expect(fullDesc, `${loc} missing email`).toContain('support@markdowntodocs.com');

      if (!/^en(_GB|_US)?$/.test(loc)) {
        for (const marker of LEFTOVER_EN_MARKERS) {
          expect(fullDesc, `${loc} leftover English template "${marker}"`).not.toContain(marker);
        }
      }
    }
  });

  it('enforces Yellow Argon regional 2-3 AI brand matrix, zero Copilot, zero _locales brands, and natural es_419 "todo"', () => {
    expect(validateAllLocales(ROOT)).toEqual([]);

    for (const loc of CWS_54_LOCALES) {
      const msg = JSON.parse(fs.readFileSync(path.join(LOCALES_DIR, loc, 'messages.json'), 'utf8'));
      const metaText = `${msg.extName.message} ${msg.extDescription.message}`;
      for (const brand of ALL_TRACKED_AI_BRANDS) {
        expect(metaText, `${loc} _locales contains "${brand}"`).not.toMatch(new RegExp(`\\b${brand}\\b`, 'i'));
      }

      const fullDesc = extractFullDescriptionFromMd(fs.readFileSync(path.join(LISTINGS_DIR, `${loc}.md`), 'utf8'));
      const allowed = REGIONAL_BRAND_MAP[loc];
      expect(allowed?.length, `${loc} regional brand map`).toBeGreaterThanOrEqual(2);
      expect(allowed?.length, `${loc} regional brand map`).toBeLessThanOrEqual(3);
      expect(fullDesc, `${loc} must not mention Copilot`).not.toMatch(/\bcopilot\b/i);
      expect(fullDesc, `${loc} missing markdowntodocs.com pointer`).toContain('markdowntodocs.com');
    }

    const es419 = extractFullDescriptionFromMd(fs.readFileSync(path.join(LISTINGS_DIR, 'es_419.md'), 'utf8'));
    expect(es419, 'es_419.md should use natural Spanish lowercase "todo"').toMatch(/\btodo\b/);
    expect(es419, 'es_419.md must not contain uppercase placeholder TODO').not.toMatch(/\bTODO\b/);
  });

  it('keeps ru.md fully translated into natural Cyrillic without бесплатн* or English paragraphs', () => {
    const ruMd = fs.readFileSync(path.join(LISTINGS_DIR, 'ru.md'), 'utf8');
    const ruFull = extractFullDescriptionFromMd(ruMd);
    expect(ruFull).not.toMatch(/бесплатн/i);
    expect(ruFull).not.toMatch(/free/i);

    const cyrillicChars = (ruFull.match(/[А-Яа-яЁё]/g) || []).length;
    const latinChars = (ruFull.match(/[A-Za-z]/g) || []).length;
    expect(cyrillicChars).toBeGreaterThan(latinChars * 1.5);

    for (const line of ruFull.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.includes('https://') || trimmed.includes('support@')) continue;
      // No line composed predominantly of plain English prose words
      const alphaWords = trimmed.match(/[A-Za-z]{3,}/g) || [];
      const cyrWords = trimmed.match(/[А-Яа-яЁё]{2,}/g) || [];
      if (alphaWords.length >= 6) {
        expect(cyrWords.length, `ru.md untranslated line: "${trimmed}"`).toBeGreaterThan(0);
      }
    }
  });

  it('includes a clean 28-30 second promo video script outside docs/', () => {
    const oldScriptPath = path.join(ROOT, 'store-assets', 'promo-video-script-25s.md');
    const scriptPath = path.join(ROOT, 'store-assets', 'promo-video-script-28s.md');
    expect(fs.existsSync(oldScriptPath)).toBe(false);
    expect(fs.existsSync(scriptPath)).toBe(true);
    const txt = fs.readFileSync(scriptPath, 'utf8');
    expect(txt).toContain('0:00–0:03');
    expect(txt).toContain('0:25–0:30');
    expect(txt).toContain('Q4 → Q5');
    expect(txt).toContain('markdowntodocs.com');
    expect(txt).toContain('Add to Chrome');
    expect(txt).toContain('007');
    expect(txt).toContain('München');
    expect(txt).toContain('1280');
    expect(txt).toContain('1920');
    expect(txt).not.toMatch(/\bfree\b/i);
    expect(fs.existsSync(path.join(ROOT, 'docs', 'promo-video-script-28s.md'))).toBe(false);
  });

  it('verifies all 7 regenerated CWS store-assets PNGs are 24-bit RGB and generator is clean of banned strings', () => {
    const expected = [
      { file: 'promo-440x280.png', w: 440, h: 280 },
      { file: 'screenshot-1-1280x800.png', w: 1280, h: 800 },
      { file: 'screenshot-2-1280x800.png', w: 1280, h: 800 },
      { file: 'screenshot-3-1280x800.png', w: 1280, h: 800 },
      { file: 'screenshot-4-1280x800.png', w: 1280, h: 800 },
      { file: 'screenshot-5-1280x800.png', w: 1280, h: 800 },
      { file: 'promo-marquee-1400x560.png', w: 1400, h: 560 },
    ];
    for (const item of expected) {
      const full = path.join(ROOT, 'store-assets', item.file);
      expect(fs.existsSync(full), item.file).toBe(true);
      const buf = fs.readFileSync(full);
      expect(buf.readUInt32BE(16), item.file).toBe(item.w);
      expect(buf.readUInt32BE(20), item.file).toBe(item.h);
      expect(buf[24], item.file).toBe(8);
      expect(buf[25], item.file).toBe(2);
    }

    const genSrc = fs.readFileSync(path.join(ROOT, 'scripts', 'generate-store-assets.mjs'), 'utf8');
    for (const banned of [
      'OMML',
      'OOXML',
      'Retina',
      'Microsoft',
      'Variance',
      'LATAM',
      'Zero OAuth',
      'Zero Cloud Uploads',
      'Zero Browser URLs',
      'unlimited',
      'Double-click any Markdown file',
      '#DCFCE7',
      '#10B981',
      '#ECFDF5',
    ]) {
      expect(genSrc, `generate-store-assets.mjs banned string: ${banned}`).not.toContain(banned);
    }
    expect(genSrc).not.toMatch(/\bfree\b/i);
  });

  it('keeps release ZIP free of store-listings/, store-assets/, .DS_Store, docs/assets/img/ and promo scripts', () => {
    const zipPath = path.join(ROOT, 'release', 'markdown-docs-pdf-studio.zip');
    if (!fs.existsSync(zipPath)) return;
    const listing = execSync(`unzip -l "${zipPath}"`, { encoding: 'utf8' });
    expect(listing).toContain('manifest.json');
    expect(listing).not.toContain('store-listings/');
    expect(listing).not.toContain('store-assets/');
    expect(listing).not.toContain('.DS_Store');
    expect(listing).not.toContain('docs/assets/img/');
    expect(listing).not.toContain('og-markdowntodocs');
    expect(listing).not.toContain('promo-video-script');
  });
});
