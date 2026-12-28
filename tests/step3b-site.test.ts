import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { describe, it, expect } from 'vitest';

const ROOT = path.resolve(__dirname, '..');
const DOCS = path.join(ROOT, 'docs');

const ALL_16_HTML = [
  'index.html',
  '404.html',
  'support.html',
  'privacy.html',
  'uninstall.html',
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
];

const CONVERTER_11_HTML = [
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
];

describe('Step 3B: Dark color-scheme, OG cover, Before-After visuals, 404, SEO/GEO & honest privacy sync', () => {
  it('enables dark color-scheme and dark select option styling across CSS bundles', () => {
    for (const rel of ['docs/assets/studio-web.css', 'docs/assets/landing.css', 'docs/assets/web-pages.css']) {
      const css = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      expect(css).toMatch(/color-scheme:\s*dark/i);
      expect(css.toLowerCase()).toContain('#1c212a');
      expect(css.toLowerCase()).toContain('select option');
    }
  });

  it('has crisp 1200x630 24-bit RGB OG cover (<= 300 KB) and all 5 SEO images in docs/assets/img/', () => {
    const ogPath = path.join(DOCS, 'assets', 'og-markdowntodocs-1200x630.png');
    expect(fs.existsSync(ogPath)).toBe(true);
    const ogBuf = fs.readFileSync(ogPath);
    expect(ogBuf.readUInt32BE(16)).toBe(1200);
    expect(ogBuf.readUInt32BE(20)).toBe(630);
    expect(ogBuf[24]).toBe(8);
    expect(ogBuf[25]).toBe(2);
    expect(ogBuf.length).toBeLessThanOrEqual(300 * 1024);

    const expectedImgs = [
      'guide-markdown-to-google-docs.png',
      'guide-markdown-to-word.png',
      'guide-markdown-to-pdf.png',
      'guide-offline-markdown-to-pdf.png',
      'guide-mermaid-to-png.png',
      'guide-mermaid-to-svg.png',
      'guide-markdown-to-rich-text.png',
      'guide-markdown-to-html.png',
      'guide-tables-to-excel.png',
      'guide-chatgpt-to-google-docs.png',
      'guide-deepseek-kimi-to-word.png',
    ];
    for (const name of expectedImgs) {
      const p = path.join(DOCS, 'assets', 'img', name);
      expect(fs.existsSync(p)).toBe(true);
      const stat = fs.statSync(p);
      expect(stat.size).toBeLessThanOrEqual(180 * 1024);
    }
  });

  it('has complete OG/Twitter tags, valid JSON-LD without aggregateRating, noindex on 404, and zero stale copy across all 16 HTML pages', () => {
    const indexHtml = fs.readFileSync(path.join(DOCS, 'index.html'), 'utf8');
    expect(indexHtml).toContain('id="before-after-gallery"');
    const modalMatch = indexHtml.match(/<div id="license-modal"[\s\S]*?<div id="merge-modal"/);
    expect(modalMatch).not.toBeNull();
    expect(modalMatch![0]).not.toContain('class="plan-compare-grid"');
    expect(modalMatch![0]).not.toContain('class="plans-compare-grid"');

    const imgCountIndex = (indexHtml.match(/<img\b/gi) || []).length;
    expect(imgCountIndex).toBeGreaterThanOrEqual(3);

    for (const rel of CONVERTER_11_HTML) {
      const html = fs.readFileSync(path.join(DOCS, rel), 'utf8');
      const imgs = [...html.matchAll(/<img\b[^>]*src="([^"]+)"/gi)];
      expect(imgs.length, `${rel} must have >= 1 <img>`).toBeGreaterThanOrEqual(1);
      for (const m of imgs) {
        const src = m[1];
        expect(src).not.toContain('../store-assets/');
        const cleanSrc = src.split('?')[0];
        const resolved = path.resolve(path.dirname(path.join(DOCS, rel)), cleanSrc);
        expect(fs.existsSync(resolved), `${rel} broken img ${src}`).toBe(true);
      }
      expect(html).toContain('"@type":"SoftwareApplication"');
      expect(html).toContain('<summary><h3>');
    }

    // PDF intent split cross-links
    const pdfGuide = fs.readFileSync(path.join(DOCS, 'markdown-to-pdf', 'index.html'), 'utf8');
    const offlinePdf = fs.readFileSync(path.join(DOCS, 'offline-markdown-to-pdf.html'), 'utf8');
    expect(pdfGuide).toContain('../offline-markdown-to-pdf.html');
    expect(offlinePdf).toContain('./markdown-to-pdf/');

    for (const rel of ALL_16_HTML) {
      const html = fs.readFileSync(path.join(DOCS, rel), 'utf8');
      expect(html, `${rel} og:title`).toContain('property="og:title"');
      expect(html, `${rel} og:description`).toContain('property="og:description"');
      expect(html, `${rel} og:image`).toContain('https://markdowntodocs.com/assets/og-markdowntodocs-1200x630.png');
      expect(html, `${rel} twitter:card`).toContain('name="twitter:card" content="summary_large_image"');
      expect(html, `${rel} content-hash ?v=`).toMatch(/\?v=[0-9a-f]{8}/);
      expect(html, `${rel} no href="#"`).not.toContain('href="#"');
      expect(html, `${rel} no 10-20 pt`).not.toMatch(/10[–-]20\s*pt/i);
      expect(html, `${rel} no 20+ AI`).not.toMatch(/20\+\s*AI/i);
      expect(html, `${rel} no Rated 4.9`).not.toMatch(/Rated 4\.9/i);
      expect(html, `${rel} no foreign form`).not.toContain('5cNPYt1mq9QMNvqy5');
      expect(html, `${rel} no old wildcard`).not.toContain('http(s)://*/*.md');
      expect(html, `${rel} no aggregateRating`).not.toContain('aggregateRating');

      // Validate all local <img src> resolve
      const imgs = [...html.matchAll(/<img\b[^>]*src="([^"]+)"/gi)];
      for (const m of imgs) {
        const src = m[1];
        if (src.startsWith('http') || src.startsWith('data:')) continue;
        const cleanSrc = src.split('?')[0];
        const resolved = cleanSrc.startsWith('/')
          ? path.join(DOCS, cleanSrc.slice(1))
          : path.resolve(path.dirname(path.join(DOCS, rel)), cleanSrc);
        expect(fs.existsSync(resolved), `${rel} missing img ${src}`).toBe(true);
      }

      // Validate JSON-LD parses cleanly
      const ldMatches = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
      for (const m of ldMatches) {
        const parsed = JSON.parse(m[1]);
        expect(parsed['@context']).toBe('https://schema.org');
      }
    }

    const notFound = fs.readFileSync(path.join(DOCS, '404.html'), 'utf8');
    expect(notFound).toContain('<meta name="robots" content="noindex" />');
  });

  it('syncs privacy.html, PRIVACY.md, llms.txt, llms-full.txt, sitemap.xml & cws checklist with manifest.json', () => {
    for (const rel of ['privacy.html', 'PRIVACY.md', 'llms.txt', 'llms-full.txt', 'cws-submission-checklist.md']) {
      const txt = fs.readFileSync(path.join(DOCS, rel), 'utf8');
      expect(txt, `${rel} should mention storage`).toContain('storage');
      expect(txt, `${rel} should mention raw.githubusercontent.com`).toContain('raw.githubusercontent.com');
      expect(txt, `${rel} should mention an ISO date`).toMatch(/2026-12-(?:21|28)/);
      expect(txt, `${rel} no 10-20 pt`).not.toMatch(/10[–-]20\s*pt/i);
      expect(txt, `${rel} no 20+ AI`).not.toMatch(/20\+\s*AI/i);
      expect(txt, `${rel} no old wildcard`).not.toContain('http(s)://*/*.md');
      expect(txt, `${rel} no foreign form`).not.toContain('5cNPYt1mq9QMNvqy5');
      expect(txt, `${rel} has PageRow`).toContain('PageRow');
    }

    const sitemap = fs.readFileSync(path.join(DOCS, 'sitemap.xml'), 'utf8');
    expect(sitemap.match(/<url>/g)?.length).toBe(20);
    expect(sitemap).toContain('https://markdowntodocs.com/ru/');
    expect(sitemap).toContain('https://markdowntodocs.com/de/');
    expect(sitemap).toContain('https://markdowntodocs.com/ja/');
    expect(sitemap).toContain('<lastmod>2026-12-21</lastmod>');
    expect(sitemap).not.toContain('404.html');
    expect(sitemap).not.toContain('uninstall.html');
  });

  it('excludes docs/assets/img/, og-*.png, and 404.html from release ZIP', () => {
    const zipPath = path.join(ROOT, 'release', 'markdown-docs-pdf-studio.zip');
    if (!fs.existsSync(zipPath)) return;
    const listing = execSync(`unzip -l "${zipPath}"`, { encoding: 'utf8' });
    expect(listing).not.toContain('docs/assets/img/');
    expect(listing).not.toContain('og-markdowntodocs-1200x630.png');
    expect(listing).not.toContain('404.html');
    expect(listing).not.toContain('.DS_Store');
  });
});
