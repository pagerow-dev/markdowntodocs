import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const DOCS_DIR = path.join(ROOT, 'docs');

function countVisibleWords(html: string): number {
  const withoutHead = html.replace(/<head[\s\S]*?<\/head>/gi, ' ');
  const cleaned = withoutHead
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z0-9#]+;/gi, ' ');
  return cleaned
    .trim()
    .split(/\s+/)
    .filter((w) => /[A-Za-z0-9]/.test(w)).length;
}

describe('Day 3 SEO/GEO expansion: 3 EN guides (1,200+ words), RU/DE/JA hubs, hreflang & notes', () => {
  it('expands markdown-to-word, markdown-to-pdf, and chatgpt-to-google-docs to >= 1,200 visible words with neutral examples & schema', () => {
    const pages = [
      'markdown-to-word/index.html',
      'markdown-to-pdf/index.html',
      'chatgpt-to-google-docs.html',
    ];
    for (const rel of pages) {
      const html = fs.readFileSync(path.join(DOCS_DIR, rel), 'utf8');
      const words = countVisibleWords(html);
      expect(words, `docs/${rel} word count (${words}) must be >= 1200`).toBeGreaterThanOrEqual(
        1200
      );
      expect(html, `docs/${rel} should contain London`).toContain('London');
      expect(html, `docs/${rel} should contain Berlin`).toContain('Berlin');
      expect(html, `docs/${rel} should contain 007`).toContain('007');
      expect(html, `docs/${rel} should contain formula G =`).toContain('G = \\frac{Q4 - Q3}{Q3}');
      expect(html, `docs/${rel} must not contain Celje`).not.toMatch(/Celje/i);
      expect(html, `docs/${rel} must include cws-utm.js`).toMatch(/assets\/cws-utm\.js\?v=[0-9a-f]{8}/);
      expect(html, `docs/${rel} must include cws-desktop-only`).toContain('cws-desktop-only');

      const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
      expect(ldMatch, `Missing JSON-LD in docs/${rel}`).not.toBeNull();
      const graph = JSON.parse(ldMatch![1])['@graph'] as Array<Record<string, unknown>>;
      expect(graph.some((n) => n['@type'] === 'FAQPage')).toBe(true);
      expect(graph.some((n) => n['@type'] === 'HowTo')).toBe(true);
    }
  });

  it('publishes RU, DE, and JA hubs with mutual hreflang, JSON-LD, UTM script, and honest limitations', () => {
    const indexHtml = fs.readFileSync(path.join(DOCS_DIR, 'index.html'), 'utf8');
    const expectedHreflangs = [
      'hreflang="en" href="https://markdowntodocs.com/"',
      'hreflang="ru" href="https://markdowntodocs.com/ru/"',
      'hreflang="de" href="https://markdowntodocs.com/de/"',
      'hreflang="ja" href="https://markdowntodocs.com/ja/"',
      'hreflang="x-default" href="https://markdowntodocs.com/"',
    ];
    for (const h of expectedHreflangs) {
      expect(indexHtml, `docs/index.html missing ${h}`).toContain(h);
    }

    const hubs = [
      { lang: 'ru', rel: 'ru/index.html', mustContain: 'ChatGPT' },
      { lang: 'de', rel: 'de/index.html', mustContain: 'DSGVO' },
      { lang: 'ja', rel: 'ja/index.html', mustContain: 'A4 PDF' },
    ];
    for (const hub of hubs) {
      const fullPath = path.join(DOCS_DIR, hub.rel);
      expect(fs.existsSync(fullPath), `Missing docs/${hub.rel}`).toBe(true);
      const html = fs.readFileSync(fullPath, 'utf8');
      expect(html).toContain(`<html lang="${hub.lang}">`);
      expect(html).toContain(`<link rel="canonical" href="https://markdowntodocs.com/${hub.lang}/" />`);
      for (const h of expectedHreflangs) {
        expect(html, `docs/${hub.rel} missing ${h}`).toContain(h);
      }
      expect(html).toContain(hub.mustContain);
      expect(html).toContain('London');
      expect(html).toContain('007');
      expect(html).not.toMatch(/Celje/i);
      expect(html).toMatch(/\.\.\/assets\/web-pages\.css\?v=[0-9a-f]{8}/);
      expect(html).toMatch(/\.\.\/assets\/cws-utm\.js\?v=[0-9a-f]{8}/);
      expect(html).toContain('cws-desktop-only');

      const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
      expect(ldMatch).not.toBeNull();
      const graph = JSON.parse(ldMatch![1])['@graph'] as Array<Record<string, unknown>>;
      expect(graph.some((n) => n['@type'] === 'FAQPage')).toBe(true);
      expect(graph.some((n) => n['@type'] === 'HowTo')).toBe(true);
    }
  });

  it('keeps verification files out of sitemap.xml, updates llms*.txt, and stores directory copy in notes/', () => {
    const sitemap = fs.readFileSync(path.join(DOCS_DIR, 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain('https://markdowntodocs.com/ru/');
    expect(sitemap).toContain('https://markdowntodocs.com/de/');
    expect(sitemap).toContain('https://markdowntodocs.com/ja/');
    expect(sitemap).not.toContain('yandex_7a505e3a03f76389.html');
    expect(sitemap).not.toContain('74032b8df3c801ce6aaecc0aec7209e3.txt');

    expect(fs.existsSync(path.join(DOCS_DIR, 'yandex_7a505e3a03f76389.html'))).toBe(true);
    expect(fs.existsSync(path.join(DOCS_DIR, '74032b8df3c801ce6aaecc0aec7209e3.txt'))).toBe(true);

    for (const rel of ['llms.txt', 'llms-full.txt']) {
      const txt = fs.readFileSync(path.join(DOCS_DIR, rel), 'utf8');
      expect(txt).toContain('https://markdowntodocs.com/ru/');
      expect(txt).toContain('https://markdowntodocs.com/de/');
      expect(txt).toContain('https://markdowntodocs.com/ja/');
    }

    const dirCopyPath = path.join(ROOT, 'notes', 'free-directories-copy.md');
    expect(fs.existsSync(dirCopyPath)).toBe(true);
    expect(fs.existsSync(path.join(DOCS_DIR, 'free-directories-copy.md'))).toBe(false);
    const dirCopy = fs.readFileSync(dirCopyPath, 'utf8');
    for (const name of ['SaaSHub', 'Launching Next', 'DevHunt', 'SourceForge', 'AlternativeTo']) {
      expect(dirCopy).toContain(name);
    }
  });
});
