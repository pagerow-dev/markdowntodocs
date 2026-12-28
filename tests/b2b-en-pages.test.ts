import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const DOCS_DIR = path.join(ROOT, 'docs');

const NEW_PAGES = [
  {
    rel: 'chatgpt-to-word-editable-equations/index.html',
    canonical: 'https://markdowntodocs.com/chatgpt-to-word-editable-equations/',
    mustContain: [
      'London',
      'Berlin',
      'München',
      '007',
      '€2,020K',
      'G = \\frac{Q4 - Q3}{Q3}',
      'pmatrix',
      'github.com/pagerow-dev/markdown-ai-export-benchmarks',
    ],
  },
  {
    rel: 'pandoc-alternative-no-install/index.html',
    canonical: 'https://markdowntodocs.com/pandoc-alternative-no-install/',
    mustContain: [
      'Pandoc',
      'BibTeX',
      'CI/CD',
      'London',
      '007',
      '€2,020K',
      'pmatrix',
      'github.com/pagerow-dev/markdown-ai-export-benchmarks',
    ],
  },
  {
    rel: 'for-teams/index.html',
    canonical: 'https://markdowntodocs.com/for-teams/',
    mustContain: [
      'marked',
      'DOMPurify',
      'KaTeX',
      'Mermaid',
      'fflate',
      'storage',
      'file://',
      'support@markdowntodocs.com',
      '/#pro-comparison',
      'github.com/pagerow-dev/markdown-ai-export-benchmarks',
    ],
  },
];

function resolveLocalPath(fromRel: string, rawHref: string): string | null {
  const clean = rawHref.split('#')[0].split('?')[0];
  if (!clean) return null;
  if (
    clean.startsWith('http://') ||
    clean.startsWith('https://') ||
    clean.startsWith('mailto:') ||
    clean.startsWith('data:') ||
    clean.startsWith('tel:')
  ) {
    return null;
  }
  if (clean.startsWith('/')) {
    return path.join(DOCS_DIR, clean.slice(1));
  }
  return path.resolve(path.dirname(path.join(DOCS_DIR, fromRel)), clean);
}

describe('B2B EN pages, Step 0 audit fixes, sitemap & internal links', () => {
  it('validates SEO metadata, JSON-LD, honesty guardrails, and UTM script on all 3 new EN pages', () => {
    for (const page of NEW_PAGES) {
      const fullPath = path.join(DOCS_DIR, page.rel);
      expect(fs.existsSync(fullPath), `Missing docs/${page.rel}`).toBe(true);
      const html = fs.readFileSync(fullPath, 'utf8');

      const title = (html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || '')
        .replace(/&amp;/g, '&')
        .trim();
      expect(title.length, `${page.rel} title (${title.length}): ${title}`).toBeGreaterThanOrEqual(
        50
      );
      expect(title.length, `${page.rel} title (${title.length}): ${title}`).toBeLessThanOrEqual(62);

      const desc = (
        html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1] || ''
      )
        .replace(/&amp;/g, '&')
        .trim();
      expect(desc.length, `${page.rel} desc (${desc.length}): ${desc}`).toBeGreaterThanOrEqual(135);
      expect(desc.length, `${page.rel} desc (${desc.length}): ${desc}`).toBeLessThanOrEqual(158);

      expect(html).toContain(`<link rel="canonical" href="${page.canonical}" />`);
      expect(html.match(/<h1\b/gi)?.length).toBe(1);
      expect(html).toContain('property="og:title"');
      expect(html).toContain('name="twitter:card" content="summary_large_image"');
      expect(html).toMatch(/\.\.\/assets\/cws-utm\.js\?v=[0-9a-f]{8}/);
      expect(html).toContain('cws-desktop-only');

      const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
      expect(ldMatch, `Missing JSON-LD in ${page.rel}`).not.toBeNull();
      const graph = JSON.parse(ldMatch![1])['@graph'] as Array<Record<string, unknown>>;
      for (const schemaType of ['SoftwareApplication', 'FAQPage', 'HowTo', 'BreadcrumbList']) {
        expect(
          graph.some((n) => n['@type'] === schemaType),
          `Missing ${schemaType} in ${page.rel}`
        ).toBe(true);
      }

      // Guardrails: zero Celje, zero Coming Soon, zero active Edge links, zero hype claims
      expect(html).not.toMatch(/Celje/i);
      expect(html).not.toMatch(/coming\s+soon/i);
      expect(html).not.toContain('microsoftedge.microsoft.com');
      expect(html).not.toContain('edgeaddons');
      expect(html).not.toMatch(/#1\b/);
      expect(html).not.toMatch(/\bbest\b/i);
      expect(html).not.toMatch(/100%\s*guaranteed/i);

      if (page.rel !== 'for-teams/index.html') {
        expect(html).not.toMatch(/SOC\s*2|ISO\s*27001|GDPR\s*certified/i);
      } else {
        // Explicit honest disclaimer only — never claim to hold certifications
        expect(html).toContain('We do not claim SOC 2, ISO 27001');
      }

      for (const token of page.mustContain) {
        expect(html, `docs/${page.rel} missing "${token}"`).toContain(token);
      }

      // Mobile card tables on wide tables, zero self-link in Guides & converters
      expect(html, `docs/${page.rel} missing cmp-mobile-cards`).toContain('cmp-mobile-cards');
      expect(html, `docs/${page.rel} missing data-label=`).toContain('data-label="');
      const guidesSection = html.match(/<h2>Guides &amp; converters<\/h2>[\s\S]*?<\/section>/i)?.[0] || '';
      const selfSlug = page.rel.replace(/index\.html$/, '');
      expect(guidesSection, `Self-link found in Guides & converters on ${page.rel}`).not.toContain(
        `href="../${selfSlug}"`
      );
      expect(guidesSection.match(/class="tool-card"/g)?.length).toBe(12);
    }

    // Specific polish checks for /for-teams/, /pandoc-alternative-no-install/, and /#pro-comparison
    const teamsHtml = fs.readFileSync(path.join(DOCS_DIR, 'for-teams', 'index.html'), 'utf8');
    expect(teamsHtml).toContain('Key verification notes for IT and security reviewers:');
    expect(teamsHtml).toContain('sessionStorage (no network calls)');

    const pandocHtml = fs.readFileSync(
      path.join(DOCS_DIR, 'pandoc-alternative-no-install', 'index.html'),
      'utf8'
    );
    const londonIdx = pandocHtml.indexOf('| London | 007 | €500K |');
    const berlinIdx = pandocHtml.indexOf('| Berlin | 019 | €630K |');
    const munichIdx = pandocHtml.indexOf('| München | 042 | €890K |');
    expect(londonIdx).toBeGreaterThan(-1);
    expect(londonIdx).toBeLessThan(berlinIdx);
    expect(berlinIdx).toBeLessThan(munichIdx);

    const indexHtml = fs.readFileSync(path.join(DOCS_DIR, 'index.html'), 'utf8');
    expect(indexHtml).toContain('id="pro-comparison"');
    expect(indexHtml).toContain('at least 14 days ahead');
  });

  it('fixes DEFAULT_TESTED_NOTES overclaim and expands Claude Artifacts & Gemini coverage', () => {
    const chatgptHtml = fs.readFileSync(path.join(DOCS_DIR, 'chatgpt-to-google-docs.html'), 'utf8');
    expect(chatgptHtml).toContain('Claude Artifacts');
    expect(chatgptHtml).toContain('Gemini');
    expect(chatgptHtml).toContain('./chatgpt-to-word-editable-equations/');
    expect(chatgptHtml).not.toMatch(/formulas become real clickable equations/i);

    const gdocsHtml = fs.readFileSync(
      path.join(DOCS_DIR, 'markdown-to-google-docs', 'index.html'),
      'utf8'
    );
    expect(gdocsHtml).not.toMatch(/formulas become real clickable equations/i);
    expect(gdocsHtml).toMatch(/supported equations/i);
  });

  it('updates sitemap.xml to 20 URLs without verification files and keeps internal links intact across new and localized pages', () => {
    const sitemap = fs.readFileSync(path.join(DOCS_DIR, 'sitemap.xml'), 'utf8');
    expect(sitemap.match(/<url>/g)?.length).toBe(20);
    for (const page of NEW_PAGES) {
      expect(sitemap).toContain(`<loc>${page.canonical}</loc>`);
    }
    expect(sitemap).not.toContain('yandex_7a505e3a03f76389.html');
    expect(sitemap).not.toContain('74032b8df3c801ce6aaecc0aec7209e3.txt');
    expect(sitemap).not.toContain('?demo=');
    expect(sitemap).not.toContain('www.markdowntodocs.com');

    const pagesToLinkCheck = [
      ...NEW_PAGES.map((p) => p.rel),
      'index.html',
      'chatgpt-to-google-docs.html',
      'ru/index.html',
      'de/index.html',
      'ja/index.html',
    ];
    for (const rel of pagesToLinkCheck) {
      const html = fs.readFileSync(path.join(DOCS_DIR, rel), 'utf8');
      const attrs = [...html.matchAll(/\b(?:href|src)="([^"]+)"/gi)].map((m) => m[1]);
      for (const raw of attrs) {
        const target = resolveLocalPath(rel, raw);
        if (!target) continue;
        const exists =
          fs.existsSync(target) ||
          (fs.existsSync(path.join(target, 'index.html')) && !path.extname(target));
        expect(exists, `Broken local link/asset in docs/${rel}: ${raw} -> ${target}`).toBe(true);
      }
    }
  });
});
