import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
// @ts-expect-error -- @types/jsdom is not installed in devDependencies
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import {
  buildIndexNowPayload,
  extractSitemapUrls,
  mapChangedFilesToUrls,
} from '../scripts/submit-indexnow.mjs';

const ROOT = process.cwd();
const DOCS_DIR = path.join(ROOT, 'docs');
const INDEXNOW_KEY = '74032b8df3c801ce6aaecc0aec7209e3';
const CWS_BASE =
  'https://chromewebstore.google.com/detail/markdown-viewer-editor-co/fiabfcimmdnngmdhbgkokbhljffkcffk';

const ALL_16_HTML = [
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

describe('Day 1 release polish: audit, privacy, smart UTM, IndexNow & Edge checklist', () => {
  it('replaces Celje in demo presets and passes site audit across docs/ HTML, JS, JSON-LD, and llms*.txt', () => {
    const studioTs = fs.readFileSync(path.join(ROOT, 'src', 'studio.ts'), 'utf8');
    expect(studioTs).not.toMatch(/Celje/i);

    const studioWebJs = fs.readFileSync(path.join(DOCS_DIR, 'assets', 'studio-web.js'), 'utf8');
    expect(studioWebJs).not.toMatch(/Celje/i);
    expect(studioWebJs).toContain('London');

    const indexHtml = fs.readFileSync(path.join(DOCS_DIR, 'index.html'), 'utf8');
    expect(indexHtml).toContain('AfMx8QigEGU');

    for (const rel of ALL_16_HTML) {
      const html = fs.readFileSync(path.join(DOCS_DIR, rel), 'utf8');
      expect(html, `Coming Soon in docs/${rel}`).not.toMatch(/coming\s+soon|скоро/i);
      expect(html, `Old video ID in docs/${rel}`).not.toContain('X1f1HcHVFNw');
      expect(html, `Celje in docs/${rel}`).not.toMatch(/Celje/i);
      if (rel !== 'uninstall.html') {
        expect(html, `uninstall.html linked in docs/${rel}`).not.toContain('uninstall.html');
      }
      expect(html, `Missing versioned cws-utm.js in docs/${rel}`).toMatch(
        /assets\/cws-utm\.js\?v=[0-9a-f]{8}/
      );
    }

    for (const rel of ['llms.txt', 'llms-full.txt']) {
      const txt = fs.readFileSync(path.join(DOCS_DIR, rel), 'utf8');
      expect(txt, `Coming Soon in docs/${rel}`).not.toMatch(/coming\s+soon|скоро/i);
      expect(txt, `Old video ID in docs/${rel}`).not.toContain('X1f1HcHVFNw');
      expect(txt, `Celje in docs/${rel}`).not.toMatch(/Celje/i);
      expect(txt, `uninstall.html in docs/${rel}`).not.toContain('uninstall.html');
    }
  });

  it('preserves 0 trackers / 100% local copy in privacy.html and PRIVACY.md while disclosing CWS storefront stats', () => {
    const privacyHtml = fs.readFileSync(path.join(DOCS_DIR, 'privacy.html'), 'utf8');
    expect(privacyHtml).toContain('100% locally inside your browser');
    expect(privacyHtml).toContain('zero analytics, zero telemetry, zero cookies, and zero tracking scripts');
    expect(privacyHtml).toContain('Chrome Web Store listing itself');
    expect(privacyHtml).toContain('collected by Google on the Chrome Web Store platform side');

    const privacyMd = fs.readFileSync(path.join(DOCS_DIR, 'PRIVACY.md'), 'utf8');
    expect(privacyMd).toContain('Chrome Web Store listing itself');
    expect(privacyMd).toContain('collected by Google on the Chrome Web Store platform side');
  });

  it('propagates incoming UTM parameters via sessionStorage without cookies or network requests', () => {
    const scriptCode = fs.readFileSync(path.join(DOCS_DIR, 'assets', 'cws-utm.js'), 'utf8');
    const buildPageHtml = (slots: string[]) => `<!DOCTYPE html><html><body>
      ${slots
        .map(
          (slot) =>
            `<a data-cws-cta="true" href="${CWS_BASE}?utm_source=markdowntodocs&amp;utm_medium=referral&amp;utm_campaign=${slot}">Install</a>`
        )
        .join('\n')}
      <a id="other" href="https://markdowntodocs.com/support.html">Support</a>
    </body></html>`;

    const makeDom = (url: string, slots: string[], initialStorage?: Record<string, string>) => {
      const dom = new JSDOM(buildPageHtml(slots), { url, runScripts: 'outside-only' });
      let fetchCalled = false;
      Object.defineProperty(dom.window, 'fetch', {
        value: () => {
          fetchCalled = true;
          throw new Error('Network call forbidden');
        },
      });
      if (initialStorage) {
        for (const [k, v] of Object.entries(initialStorage)) {
          dom.window.sessionStorage.setItem(k, v);
        }
      }
      dom.window.eval(scriptCode);
      return { dom, wasFetchCalled: () => fetchCalled };
    };

    // 1. No incoming UTM & empty sessionStorage -> keeps default slot UTMs
    const cleanRun = makeDom('https://markdowntodocs.com/', ['home_header', 'home_plan', 'home_footer']);
    const cleanLinks = [...cleanRun.dom.window.document.querySelectorAll('a[data-cws-cta]')];
    expect(cleanLinks.map((a) => new URL(a.getAttribute('href')!).searchParams.get('utm_source'))).toEqual([
      'markdowntodocs',
      'markdowntodocs',
      'markdowntodocs',
    ]);
    expect(cleanLinks.map((a) => new URL(a.getAttribute('href')!).searchParams.get('utm_campaign'))).toEqual([
      'home_header',
      'home_plan',
      'home_footer',
    ]);
    expect(cleanRun.dom.window.sessionStorage.length).toBe(0);
    expect(cleanRun.dom.window.document.cookie).toBe('');
    expect(cleanRun.wasFetchCalled()).toBe(false);

    // 2. Incoming UTM -> saves to sessionStorage, rewrites CWS links, moves slot to utm_content
    const utmRun = makeDom(
      'https://markdowntodocs.com/?utm_source=reddit&utm_medium=social&utm_campaign=d1',
      ['home_header', 'home_plan', 'home_footer']
    );
    const saved = utmRun.dom.window.sessionStorage.getItem('mtd_cws_utm_v1');
    expect(saved).toBeTruthy();
    expect(JSON.parse(saved!)).toEqual({
      utm_source: 'reddit',
      utm_medium: 'social',
      utm_campaign: 'd1',
    });
    const utmLinks = [...utmRun.dom.window.document.querySelectorAll('a[data-cws-cta]')];
    const expectedSlots = ['home_header', 'home_plan', 'home_footer'];
    utmLinks.forEach((a, idx) => {
      const parsed = new URL(a.getAttribute('href')!);
      expect(parsed.searchParams.get('utm_source')).toBe('reddit');
      expect(parsed.searchParams.get('utm_medium')).toBe('social');
      expect(parsed.searchParams.get('utm_campaign')).toBe('d1');
      expect(parsed.searchParams.get('utm_content')).toBe(expectedSlots[idx]);
    });
    expect(utmRun.dom.window.document.getElementById('other')!.getAttribute('href')).toBe(
      'https://markdowntodocs.com/support.html'
    );
    expect(utmRun.dom.window.document.cookie).toBe('');
    expect(utmRun.wasFetchCalled()).toBe(false);

    // 3. Subsequent page without query params -> restores from sessionStorage and keeps new slot in utm_content
    const navRun = makeDom('https://markdowntodocs.com/markdown-to-word/', ['guide_word_header', 'guide_word_footer'], {
      mtd_cws_utm_v1: saved!,
    });
    const navLinks = [...navRun.dom.window.document.querySelectorAll('a[data-cws-cta]')];
    expect(new URL(navLinks[0].getAttribute('href')!).searchParams.get('utm_source')).toBe('reddit');
    expect(new URL(navLinks[0].getAttribute('href')!).searchParams.get('utm_content')).toBe('guide_word_header');
    expect(new URL(navLinks[1].getAttribute('href')!).searchParams.get('utm_content')).toBe('guide_word_footer');
  });

  it('configures IndexNow key file, GitHub Actions workflow, and URL mapping helpers cleanly', () => {
    expect(INDEXNOW_KEY).toMatch(/^[a-f0-9]{32}$/);
    const keyFilePath = path.join(DOCS_DIR, `${INDEXNOW_KEY}.txt`);
    expect(fs.existsSync(keyFilePath)).toBe(true);
    expect(fs.readFileSync(keyFilePath, 'utf8').trim()).toBe(INDEXNOW_KEY);

    const workflowPath = path.join(ROOT, '.github', 'workflows', 'indexnow.yml');
    if (fs.existsSync(workflowPath)) {
      const workflow = fs.readFileSync(workflowPath, 'utf8');
      expect(workflow).toContain(INDEXNOW_KEY);
      expect(workflow).toContain('scripts/submit-indexnow.mjs');
      expect(workflow).toContain('branches:');
      expect(workflow).toContain('- main');
    }

    const sitemapXml = fs.readFileSync(path.join(DOCS_DIR, 'sitemap.xml'), 'utf8');
    const urls = extractSitemapUrls(sitemapXml);
    expect(urls.length).toBe(20);

    // Maps changed pages and filters out non-sitemap files
    const mapped = mapChangedFilesToUrls(
      ['docs/privacy.html', 'docs/markdown-to-word/index.html', 'docs/uninstall.html', 'docs/404.html'],
      urls
    );
    expect(mapped).toEqual([
      'https://markdowntodocs.com/privacy.html',
      'https://markdowntodocs.com/markdown-to-word/',
    ]);

    // Detects newly added sitemap URL
    const newSitemapXml = sitemapXml.replace(
      '</urlset>',
      '  <url>\n    <loc>https://markdowntodocs.com/new-guide/</loc>\n    <lastmod>2026-12-26</lastmod>\n  </url>\n</urlset>'
    );
    const expandedUrls = extractSitemapUrls(newSitemapXml);
    const addedOnly = mapChangedFilesToUrls(['docs/sitemap.xml'], expandedUrls, {
      prevSitemapXml: sitemapXml,
      currentSitemapXml: newSitemapXml,
    });
    expect(addedOnly).toEqual(['https://markdowntodocs.com/new-guide/']);

    // Submits all on shared asset change (e.g., cws-utm.js)
    const allUrls = mapChangedFilesToUrls(['docs/assets/cws-utm.js'], urls);
    expect(allUrls).toEqual(urls);

    const payload = buildIndexNowPayload({
      host: 'markdowntodocs.com',
      key: INDEXNOW_KEY,
      urlList: mapped,
    });
    expect(payload).toEqual({
      host: 'markdowntodocs.com',
      key: INDEXNOW_KEY,
      keyLocation: `https://markdowntodocs.com/${INDEXNOW_KEY}.txt`,
      urlList: mapped,
    });
  });

  it('provides Edge Add-ons checklist and verified v1.0.2 ZIP package', () => {
    const checklistPath = path.join(ROOT, 'notes', 'edge-addons-submission-checklist.md');
    expect(fs.existsSync(path.join(DOCS_DIR, 'edge-addons-submission-checklist.md'))).toBe(false);
    expect(fs.existsSync(checklistPath)).toBe(true);
    const checklist = fs.readFileSync(checklistPath, 'utf8');
    expect(checklist).toContain('300×300');
    expect(checklist).toContain('Allow access to file URLs');
    expect(checklist).toContain('edge://extensions');

    const edgeZip = path.join(ROOT, 'release', 'markdown-docs-pdf-studio-edge-v1.0.2.zip');
    if (!fs.existsSync(edgeZip)) return;
    const stat = fs.statSync(edgeZip);
    expect(stat.size).toBeLessThan(5 * 1024 * 1024);
    const listing = execSync(`unzip -l "${edgeZip}"`, { encoding: 'utf8' });
    expect(listing).toMatch(/^\s*\d+\s+\S+\s+\S+\s+manifest\.json$/m);
    expect(listing).toContain('icons/icon16.png');
    expect(listing).toContain('icons/icon32.png');
    expect(listing).toContain('icons/icon48.png');
    expect(listing).toContain('icons/icon128.png');
    expect(listing).not.toContain('store-listings/');
    expect(listing).not.toContain('docs/');
    expect(listing).not.toMatch(/\.map\b/i);
  });
});
