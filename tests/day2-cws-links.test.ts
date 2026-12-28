import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getCwsReviewUrl } from '../src/rating';
import { CWS_EXTENSION_URL } from '../src/config/extension';
import { shouldRenderRawGithubUrl } from '../src/content';

const ROOT = process.cwd();
const DOCS_DIR = path.join(ROOT, 'docs');
const EXPECTED_CWS_ID = 'fiabfcimmdnngmdhbgkokbhljffkcffk';
const EXPECTED_CWS_BASE =
  'https://chromewebstore.google.com/detail/markdown-viewer-editor-co/fiabfcimmdnngmdhbgkokbhljffkcffk';
const EXPECTED_REVIEW_URL = `${EXPECTED_CWS_BASE}/reviews`;

const ALL_SITE_HTML = [
  'index.html',
  'markdown-to-google-docs/index.html',
  'markdown-to-word/index.html',
  'markdown-to-pdf/index.html',
  'mermaid-to-png/index.html',
  'mermaid-to-svg/index.html',
  'markdown-to-rich-text/index.html',
  'markdown-to-html/index.html',
  'markdown-tables-to-excel/index.html',
  'chatgpt-to-google-docs.html',
  'deepseek-kimi-to-word.html',
  'offline-markdown-to-pdf.html',
  'support.html',
  'privacy.html',
  'uninstall.html',
  '404.html',
];

describe('Day 2 release v1.0.1: live CWS links, UTM, raw GitHub & Bing alt', () => {
  it('configures exact CWS URL and review link without UTM', () => {
    expect(CWS_EXTENSION_URL).toBe(EXPECTED_CWS_BASE);
    const reviewUrl = getCwsReviewUrl();
    expect(reviewUrl).toBe(EXPECTED_REVIEW_URL);
    expect(reviewUrl).not.toContain('utm_');
    expect(reviewUrl).not.toContain('//reviews');
  });

  it('has zero Coming Soon occurrences across docs, generator, and extension config', () => {
    for (const rel of ALL_SITE_HTML) {
      const html = fs.readFileSync(path.join(DOCS_DIR, rel), 'utf8');
      expect(html, `Coming Soon found in docs/${rel}`).not.toMatch(/coming\s+soon/i);
    }
    const generator = fs.readFileSync(path.join(ROOT, 'scripts', 'build-geo-pages.mjs'), 'utf8');
    expect(generator).not.toMatch(/coming\s+soon/i);
    const extCfg = fs.readFileSync(path.join(ROOT, 'src', 'config', 'extension.ts'), 'utf8');
    expect(extCfg).not.toMatch(/coming\s+soon/i);
  });

  it('uses only the live CWS ID with required UTM params, target=_blank, rel=noopener noreferrer, and mobile-hide class across all 16 HTML pages', () => {
    for (const rel of ALL_SITE_HTML) {
      const html = fs.readFileSync(path.join(DOCS_DIR, rel), 'utf8');

      // Ensure no wrong or stale CWS IDs appear anywhere
      const detailMatches = [...html.matchAll(/chromewebstore\.google\.com\/detail\/[^"'?\s<]+/gi)];
      for (const m of detailMatches) {
        expect(m[0], `Wrong CWS URL in docs/${rel}: ${m[0]}`).toContain(EXPECTED_CWS_ID);
      }

      // Check every [data-cws-cta] or chromewebstore anchor
      const anchorMatches = [...html.matchAll(/<a\b[^>]*>/gi)].filter(
        (m) => m[0].includes('data-cws-cta') || m[0].includes('chromewebstore.google.com')
      );
      expect(anchorMatches.length, `Expected CWS CTAs in docs/${rel}`).toBeGreaterThanOrEqual(2);

      for (const m of anchorMatches) {
        const tag = m[0];
        const hrefMatch = tag.match(/href="([^"]+)"/i);
        expect(hrefMatch, `Missing href in ${rel}: ${tag}`).not.toBeNull();
        const decodedHref = hrefMatch![1].replace(/&amp;/g, '&');
        const parsed = new URL(decodedHref);
        expect(`${parsed.origin}${parsed.pathname}`, `Bad CWS base in ${rel}`).toBe(
          EXPECTED_CWS_BASE
        );
        expect(parsed.searchParams.get('utm_source'), `utm_source in ${rel}`).toBe('markdowntodocs');
        expect(parsed.searchParams.get('utm_medium'), `utm_medium in ${rel}`).toBe('referral');
        expect(parsed.searchParams.get('utm_campaign'), `utm_campaign in ${rel}`).toBeTruthy();
        expect(tag, `target="_blank" in ${rel}`).toMatch(/target="_blank"/i);
        expect(tag, `rel="noopener noreferrer" in ${rel}`).toMatch(
          /rel="[^"]*noopener[^"]*noreferrer[^"]*"/i
        );
        expect(tag, `cws-desktop-only in ${rel}`).toContain('cws-desktop-only');
      }
    }

    for (const cssRel of ['landing.css', 'web-pages.css']) {
      const css = fs.readFileSync(path.join(DOCS_DIR, 'assets', cssRel), 'utf8');
      expect(css, `${cssRel} must hide CWS CTAs at <=768px`).toMatch(
        /@media\s*\(max-width:\s*768px\)[\s\S]*?\[data-cws-cta\][\s\S]*?display:\s*none\s*!important/
      );
    }
  });

  it('gives every <img> across all 16 HTML pages a non-empty alt attribute', () => {
    for (const rel of ALL_SITE_HTML) {
      const html = fs.readFileSync(path.join(DOCS_DIR, rel), 'utf8');
      const imgs = [...html.matchAll(/<img\b[^>]*>/gi)];
      for (const m of imgs) {
        const tag = m[0];
        const altMatch = tag.match(/\balt="([^"]*)"/i);
        expect(altMatch, `Missing alt in docs/${rel}: ${tag}`).not.toBeNull();
        expect(altMatch![1].trim().length, `Empty alt in docs/${rel}: ${tag}`).toBeGreaterThan(0);
      }
    }
  });

  it('restricts raw.githubusercontent.com auto-render strictly to Markdown extensions', () => {
    const allowed = [
      'https://raw.githubusercontent.com/user/repo/main/README.md',
      'https://raw.githubusercontent.com/user/repo/main/docs/guide.markdown',
      'https://raw.githubusercontent.com/user/repo/main/notes.mdown',
      'https://raw.githubusercontent.com/user/repo/main/spec.mkd',
      'https://raw.githubusercontent.com/user/repo/main/README.MD',
      'https://raw.githubusercontent.com/user/repo/main/README.md?token=abc123',
      'https://raw.githubusercontent.com/user/repo/main/README.md#install',
      'https://raw.githubusercontent.com/user/repo/main/README.md?token=abc123#install',
    ];
    for (const u of allowed) {
      expect(shouldRenderRawGithubUrl(u), `Expected true for ${u}`).toBe(true);
    }

    const denied = [
      'https://raw.githubusercontent.com/user/repo/main/notes.txt',
      'https://raw.githubusercontent.com/user/repo/main/package.json',
      'https://raw.githubusercontent.com/user/repo/main/package.json?v=1',
      'https://raw.githubusercontent.com/user/repo/main/src/index.ts',
      'https://raw.githubusercontent.com/user/repo/main/app.js',
      'https://raw.githubusercontent.com/user/repo/main/styles.css',
      'https://raw.githubusercontent.com/user/repo/main/data.csv',
      'https://raw.githubusercontent.com/user/repo/main/LICENSE',
      'https://raw.githubusercontent.com/user/repo/main/Makefile',
      'https://raw.githubusercontent.com/user/repo/main/notes.md.txt',
      'https://raw.githubusercontent.com/user/repo/main/README?ext=.md',
      'https://raw.githubusercontent.com/user/repo/main/README#.md',
      'https://github.com/user/repo/blob/main/README.md',
      'not-a-url',
    ];
    for (const u of denied) {
      expect(shouldRenderRawGithubUrl(u), `Expected false for ${u}`).toBe(false);
    }
  });

  it('keeps chunk imports of studio-web.js version-pinned so the module never executes twice', () => {
    const chunksDir = path.join(DOCS_DIR, 'assets', 'chunks');
    const jsFiles = fs.readdirSync(chunksDir).filter((f) => f.endsWith('.js'));
    expect(jsFiles.length).toBeGreaterThan(0);
    for (const file of jsFiles) {
      const content = fs.readFileSync(path.join(chunksDir, file), 'utf8');
      expect(content, `Unversioned ../studio-web.js import in ${file}`).not.toMatch(
        /["']\.\.\/studio-web\.js["']/
      );
      if (content.includes('../studio-web.js')) {
        expect(content, `Expected version hash in ${file}`).toMatch(/\.\.\/studio-web\.js\?v=[0-9a-f]{8}/);
      }
    }
  });

  it('never leaks the English word "free" into public/_locales/ or store-listings/', () => {
    const localesDir = path.join(ROOT, 'public', '_locales');
    for (const entry of fs.readdirSync(localesDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const msgPath = path.join(localesDir, entry.name, 'messages.json');
      if (!fs.existsSync(msgPath)) continue;
      const txt = fs.readFileSync(msgPath, 'utf8');
      expect(txt, `Unexpected "free" in ${msgPath}`).not.toMatch(/\bfree\b/i);
    }

    const listingsDir = path.join(ROOT, 'store-listings');
    for (const file of fs.readdirSync(listingsDir)) {
      if (!file.endsWith('.md')) continue;
      const txt = fs.readFileSync(path.join(listingsDir, file), 'utf8');
      expect(txt, `Unexpected "free" in store-listings/${file}`).not.toMatch(/\bfree\b/i);
    }
  });
});
