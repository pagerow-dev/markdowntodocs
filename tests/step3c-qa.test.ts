import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { describe, it, expect } from 'vitest';

const ROOT = path.resolve(__dirname, '..');
const DOCS = path.join(ROOT, 'docs');

const CONVERTER_IMG_PAIRS: Array<[string, string]> = [
  ['markdown-to-google-docs/index.html', 'guide-markdown-to-google-docs.png'],
  ['markdown-to-word/index.html', 'guide-markdown-to-word.png'],
  ['markdown-to-pdf/index.html', 'guide-markdown-to-pdf.png'],
  ['offline-markdown-to-pdf.html', 'guide-offline-markdown-to-pdf.png'],
  ['mermaid-to-png/index.html', 'guide-mermaid-to-png.png'],
  ['mermaid-to-svg/index.html', 'guide-mermaid-to-svg.png'],
  ['markdown-to-rich-text/index.html', 'guide-markdown-to-rich-text.png'],
  ['markdown-to-html/index.html', 'guide-markdown-to-html.png'],
  ['markdown-tables-to-excel/index.html', 'guide-tables-to-excel.png'],
  ['chatgpt-to-google-docs.html', 'guide-chatgpt-to-google-docs.png'],
  ['deepseek-kimi-to-word.html', 'guide-deepseek-kimi-to-word.png'],
];

describe('Step 3C: Dark custom Page dropdowns, 11 unique guide visuals, plain copy & clean ZIP', () => {
  it('replaces all 5 visible native <select> elements in Page ▾ with sr-only selects + accessible custom listbox triggers', () => {
    const ids = ['select-page-size', 'select-orientation', 'select-pagination', 'select-margin', 'select-line-spacing'];
    for (const rel of ['studio.html', 'docs/index.html', 'welcome.html']) {
      const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      const selectTags = [...html.matchAll(/<select\b[^>]*>/gi)].map((m) => m[0]);
      for (const tag of selectTags) {
        expect(tag, `${rel} visible native select: ${tag}`).toContain('sr-only');
        expect(tag, `${rel} missing aria-hidden: ${tag}`).toContain('aria-hidden="true"');
      }
      if (rel !== 'welcome.html') {
        for (const id of ids) {
          expect(html, `${rel} missing backing ${id}`).toContain(`id="${id}"`);
          expect(html, `${rel} missing custom trigger for ${id}`).toContain(`data-custom-select-for="${id}"`);
        }
        expect(html).toContain('aria-haspopup="listbox"');
      }
    }

    const studioCss = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'studio.css'), 'utf8');
    expect(studioCss).toContain('.custom-select-listbox');
    expect(studioCss).toContain("[data-theme='dark'] .custom-select-listbox");
    expect(studioCss).toContain('background-color: #1C212A;');
    expect(studioCss).not.toContain('.scenario-bar');
    expect(studioCss).not.toContain('.scenario-chip');
  });

  it('has exactly 11 dark + 11 light 1200x750 24-bit RGB guide visuals (<= 180 KB) mapped 1:1 with zero duplicates', () => {
    const imgDir = path.join(DOCS, 'assets', 'img');
    const actualFiles = fs.readdirSync(imgDir).filter((f) => f.endsWith('.png')).sort();
    const expectedDark = CONVERTER_IMG_PAIRS.map(([, f]) => f);
    const expectedLight = expectedDark.map((f) => f.replace(/\.png$/, '-light.png'));
    const expectedFiles = [...expectedDark, ...expectedLight].sort();
    expect(actualFiles).toEqual(expectedFiles);

    for (const file of expectedFiles) {
      const full = path.join(imgDir, file);
      const buf = fs.readFileSync(full);
      expect(buf.readUInt32BE(16), file).toBe(1200);
      expect(buf.readUInt32BE(20), file).toBe(750);
      expect(buf[24], file).toBe(8);
      expect(buf[25], file).toBe(2);
      const maxKb = file.endsWith('-light.png') ? 160 : 180;
      expect(buf.length, file).toBeLessThanOrEqual(maxKb * 1024);
    }

    const usedOnPages = new Set<string>();
    for (const [rel, expectedFile] of CONVERTER_IMG_PAIRS) {
      const expectedLightFile = expectedFile.replace(/\.png$/, '-light.png');
      const html = fs.readFileSync(path.join(DOCS, rel), 'utf8');
      expect(html, `${rel} must use dark ${expectedFile}`).toMatch(new RegExp(`assets/img/${expectedFile.replace('.', '\\.')}\\?v=[0-9a-f]{8}`));
      expect(html, `${rel} must use light ${expectedLightFile}`).toMatch(new RegExp(`assets/img/${expectedLightFile.replace('.', '\\.')}\\?v=[0-9a-f]{8}`));
      expect(usedOnPages.has(expectedFile)).toBe(false);
      usedOnPages.add(expectedFile);
    }
    expect(usedOnPages.size).toBe(11);

    const indexHtml = fs.readFileSync(path.join(DOCS, 'index.html'), 'utf8');
    const darkThumbs = [...indexHtml.matchAll(/class="tool-card-thumb guide-img-dark"[^>]*src="\.\/assets\/img\/([^"?]+)\?v=[0-9a-f]{8}"/g)].map((m) => m[1]);
    const lightThumbs = [...indexHtml.matchAll(/class="tool-card-thumb guide-img-light"[^>]*src="\.\/assets\/img\/([^"?]+)\?v=[0-9a-f]{8}"/g)].map((m) => m[1]);
    expect(darkThumbs.length).toBe(11);
    expect(lightThumbs.length).toBe(11);
    expect(new Set(darkThumbs).size).toBe(11);
    expect(new Set(lightThumbs).size).toBe(11);
    expect(indexHtml).toContain('More workflow guides');
  });

  it('removes leftover banned jargon across docs/ and studio UI', () => {
    const docsFiles = [
      'index.html',
      '404.html',
      'support.html',
      'privacy.html',
      'uninstall.html',
      'PRIVACY.md',
      'llms.txt',
      'llms-full.txt',
      ...CONVERTER_IMG_PAIRS.map(([rel]) => rel),
    ];
    for (const rel of docsFiles) {
      const txt = fs.readFileSync(path.join(DOCS, rel), 'utf8');
      expect(txt, `${rel} Client-Side Processing`).not.toMatch(/Client-Side Processing/i);
      expect(txt, `${rel} 3x Retina`).not.toMatch(/3x Retina/i);
      expect(txt, `${rel} 2x Retina`).not.toMatch(/2x Retina/i);
      expect(txt, `${rel} Zero Browser URLs`).not.toMatch(/Zero Browser URLs/i);
      expect(txt, `${rel} zero cloud`).not.toMatch(/zero cloud/i);
      expect(txt, `${rel} UTF-8 BOM`).not.toMatch(/UTF-8 BOM/i);
      expect(txt, `${rel} 10-20 pt`).not.toMatch(/10[–-]20\s*pt/i);
      expect(txt, `${rel} 20+ AI`).not.toMatch(/20\+\s*AI/i);
      expect(txt, `${rel} href="#"`).not.toContain('href="#"');
    }
  });

  it('keeps release ZIP clean of docs images, OG cover, 404.html, generator script, and OS junk', () => {
    const zipPath = path.join(ROOT, 'release', 'markdown-docs-pdf-studio.zip');
    if (!fs.existsSync(zipPath)) return;
    const listing = execSync(`unzip -l "${zipPath}"`, { encoding: 'utf8' });
    expect(listing).toContain('manifest.json');
    expect(listing).not.toContain('.DS_Store');
    expect(listing).not.toContain('docs/assets/img/');
    expect(listing).not.toContain('og-markdowntodocs-1200x630.png');
    expect(listing).not.toContain('404.html');
    expect(listing).not.toContain('generate-');
  });

  it('Step 3D: preserves PRO badge on Single-Page Continuous, removes visible dates & unifies footers', () => {
    for (const rel of ['studio.html', 'docs/index.html']) {
      const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      expect(html, `${rel} single-page option`).toContain(
        '<option value="single-page" data-pro="true" data-short-label="Single-Page">Single-Page Continuous</option>'
      );
    }

    const studioCss = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'studio.css'), 'utf8');
    expect(studioCss).toContain('min-width: 235px;');
    expect(studioCss).toContain('max-width: min(320px, calc(100vw - 24px));');

    const visualScript = fs.readFileSync(path.join(ROOT, 'scripts', 'generate-guide-visuals.mjs'), 'utf8');
    expect(visualScript).not.toContain('#3B181C');
    expect(visualScript).not.toContain('#DCFCE7');
    expect(visualScript).not.toContain('#15803D');
    expect(visualScript).not.toContain('Opt-In file://');
    expect(visualScript).not.toContain('Dark Bubble');
    expect(visualScript).not.toContain('Zero pixels · Scales infinitely');
    expect(visualScript).not.toContain('zero external requests');

    const indexHtml = fs.readFileSync(path.join(DOCS, 'index.html'), 'utf8');
    expect(indexHtml).not.toContain('Bracket math to editable Word equations');
    expect(indexHtml).not.toContain('keeping Cyrillic, accents &amp; 007');
    expect(indexHtml).toContain('DeepSeek &amp; Kimi formulas in Word');
    expect(indexHtml).toContain('Clean rows keeping Cyrillic &amp; accents');
    expect(indexHtml).toContain('Paste cleanly into Gmail, Notion &amp; Slack');
    expect(indexHtml).toMatch(/og-markdowntodocs-light-1200x630\.png\?v=[0-9a-f]{8}/);
    expect(indexHtml).toMatch(/og-markdowntodocs-1200x630\.png\?v=[0-9a-f]{8}/);

    const allHtml = [
      'index.html',
      '404.html',
      'support.html',
      'privacy.html',
      'uninstall.html',
      ...CONVERTER_IMG_PAIRS.map(([rel]) => rel),
    ];
    for (const rel of allHtml) {
      const html = fs.readFileSync(path.join(DOCS, rel), 'utf8');
      const localImgs = [...html.matchAll(/<img\b[^>]*src="([^"]+)"/gi)].map((m) => m[1]);
      for (const src of localImgs) {
        if (src.startsWith('http') || src.startsWith('data:')) continue;
        expect(src, `${rel} img missing content-hash ?v=: ${src}`).toMatch(/\?v=[0-9a-f]{8}/);
      }
      const visible = html.replace(/<script\b[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi, '');
      expect(visible, `${rel} visible Updated 2026-12-21`).not.toContain('Updated 2026-12-21');
      expect(visible, `${rel} raw 2026-12-21 in visible body`).not.toContain('(2026-12-21)');
      const footer = html.match(/<footer class="site-footer">[\s\S]*?<\/footer>/)?.[0] || '';
      expect(footer, `${rel} missing btn-chrome-soon in footer`).toContain('btn-chrome-soon');
      expect(footer, `${rel} missing unified footer desc`).toContain(
        'Local Markdown studio and AI chat formatter for Chrome and the web. Your text stays in your browser and is never uploaded.'
      );
      expect(footer, `${rel} missing unified footer bottom`).toContain(
        '© 2026 PageRow · markdowntodocs.com · Processed locally in your browser'
      );
    }

    const landingCss = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'landing.css'), 'utf8');
    const webCss = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'web-pages.css'), 'utf8');
    expect(landingCss).toContain('border: 1px solid #334155;');
    expect(webCss).toContain('.btn-chrome-soon');
    expect(webCss).toContain('border: 1px solid #334155;');
    expect(landingCss).toContain('border: 1px solid #DDD7CC;');
    expect(webCss).toContain('border: 1px solid #DDD7CC;');
    expect(landingCss).toContain('.tool-card:focus-visible');
    expect(landingCss).toContain('outline: 1px solid #94A3B8;');
    expect(landingCss).toContain('#CBD5E1');
    expect(landingCss).toContain("[data-theme='dark'] .tool-card:hover .tool-card-top strong");
    expect(webCss).toContain('.tool-card:focus-visible');
    expect(webCss).toContain('outline: 1px solid #94A3B8;');
    expect(webCss).toContain('#CBD5E1');
    expect(webCss).toContain("[data-theme='dark'] .tool-card:hover .tool-card-top strong");

    const ogScript = fs.readFileSync(path.join(ROOT, 'scripts', 'generate-og-image.mjs'), 'utf8');
    for (const [label, src] of [
      ['generate-guide-visuals.mjs', visualScript],
      ['generate-og-image.mjs', ogScript],
    ] as const) {
      expect(src, `${label} no #E6E0D5`).not.toContain('#E6E0D5');
      expect(src, `${label} no #FAF9F6`).not.toContain('#FAF9F6');
      expect(src, `${label} no #181A20`).not.toContain('#181A20');
      expect(src, `${label} no #181C24`).not.toContain('#181C24');
      expect(src, `${label} no #ECFDF5`).not.toContain('#ECFDF5');
      expect(src, `${label} no #047857`).not.toContain('#047857');
      expect(src, `${label} no #2563EB`).not.toContain('#2563EB');
      expect(src, `${label} no #FFF1F2`).not.toContain('#FFF1F2');
      expect(src, `${label} no #3B181C`).not.toContain('#3B181C');
      expect(src, `${label} has #E8EBF0`).toContain('#E8EBF0');
      expect(src, `${label} has #18202C`).toContain('#18202C');
      expect(src, `${label} has #FFFFFF`).toContain('#FFFFFF');
      expect(src, `${label} has #0F172A`).toContain('#0F172A');
      expect(src, `${label} no Variance`).not.toContain('Variance');
      expect(src, `${label} no Private Local PDF Offline`).not.toContain('Private Local PDF Offline');
    }
    expect(ogScript).toContain('APAC');
    expect(ogScript).toContain('Total');
    expect(visualScript).toContain('München');
    expect(visualScript).toContain('US');
    expect(visualScript).toContain('Std Dev');
    expect(visualScript).toContain('Error Bound');
    expect(visualScript).toContain('DeepSeek & Kimi to Word');
    expect(visualScript).toContain('No &lt;script&gt;');
    expect(visualScript).toContain('#F6F2EB');
    expect(visualScript).toContain('#EAE3D6');
    expect(visualScript).toContain('#1C1C1B');
    expect(visualScript).toContain('#C62828');
    expect(visualScript).not.toContain('#EEF1F5');
    expect(visualScript).not.toContain('#E2E6EC');
    expect(visualScript).not.toContain('#ECEFF3');
    expect(ogScript).toContain('#F6F2EB');
    expect(ogScript).toContain('#EAE3D6');
    expect(ogScript).toContain('#1C1C1B');
    expect(ogScript).toContain('#C62828');
    expect(ogScript).not.toContain('#EEF1F5');
    expect(ogScript).not.toContain('#E2E6EC');
    expect(ogScript).not.toContain('#ECEFF3');
    expect(visualScript).toContain('1px solid #D5CEC2');
    expect(visualScript).toContain('1px solid #DDD7CC');
    expect(visualScript).toContain('1px solid #CFC8BC');
    expect(visualScript).toContain('justify-content: center;');
    expect(visualScript).not.toContain('2px solid #1C1C1B');
    expect(visualScript).not.toContain('2px solid #8A8175');
    expect(ogScript).toContain('1px solid #D5CEC2');
    expect(ogScript).toContain('1px solid #DDD7CC');
    expect(ogScript).toContain('1px solid #CFC8BC');
    expect(ogScript).toContain('justify-content: center;');
    expect(ogScript).not.toContain('2px solid #1C1C1B');
    expect(ogScript).not.toContain('2px solid #8A8175');
    for (const ogFile of ['og-markdowntodocs-1200x630.png', 'og-markdowntodocs-light-1200x630.png']) {
      const full = path.join(DOCS, 'assets', ogFile);
      expect(fs.existsSync(full), ogFile).toBe(true);
      const buf = fs.readFileSync(full);
      expect(buf.readUInt32BE(16), ogFile).toBe(1200);
      expect(buf.readUInt32BE(20), ogFile).toBe(630);
      expect(buf[24], ogFile).toBe(8);
      expect(buf[25], ogFile).toBe(2);
      expect(buf.length, ogFile).toBeLessThanOrEqual(180 * 1024);
    }

    const mermaidSvgPage = fs.readFileSync(path.join(DOCS, 'mermaid-to-svg', 'index.html'), 'utf8');
    expect(mermaidSvgPage).toContain('A[User] --&gt;|Click| B[Studio]');
    const excelPage = fs.readFileSync(path.join(DOCS, 'markdown-tables-to-excel', 'index.html'), 'utf8');
    const buildGeoScript = fs.readFileSync(path.join(ROOT, 'scripts', 'build-geo-pages.mjs'), 'utf8');
    expect(excelPage).not.toContain('Real spreadsheet cells keeping 007');
    expect(buildGeoScript).not.toContain('Real spreadsheet cells keeping 007');
    expect(excelPage).toContain('Clean spreadsheet rows keeping Cyrillic &amp; accents');
    expect(buildGeoScript).toContain('Clean spreadsheet rows keeping Cyrillic & accents');
    expect(visualScript).toContain("diagMidFill: '#F5F1E9'");
    expect(visualScript).toContain("diagMidFill: '#F1F5F9'");
    expect(visualScript).toContain('.compare-grid');
    expect(visualScript).toContain('.bridge-col');
    expect(visualScript).toContain('.arrow-box');
    expect(visualScript).toContain('A[User] <span class="tok">--&gt;|</span>Click<span class="tok">|</span> B[Studio]');
    expect(ogScript).toContain('.compare-grid');
    expect(ogScript).toContain('.bridge-col');
    expect(ogScript).toContain('.arrow-box');
    const offlinePdfPage = fs.readFileSync(path.join(DOCS, 'offline-markdown-to-pdf.html'), 'utf8');
    expect(offlinePdfPage).toContain('Private Meeting Notes');
    expect(offlinePdfPage).not.toContain('Quarterly Architecture Review');
  });
});
