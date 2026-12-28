import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { PNG } from 'pngjs';
import { CWS_54_LOCALES, validateAllLocales } from '../scripts/validate-locales.mjs';

const ROOT = path.resolve(__dirname, '..');

describe('SEO Locales, Flat 24-bit RGB PNG Assets & GitHub Pages Kit', () => {
  it('passes strict validation across all 54 CWS locales', () => {
    const errors = validateAllLocales(ROOT);
    expect(errors).toEqual([]);
    expect(CWS_54_LOCALES.length).toBe(54);
  });

  it('verifies all store-assets PNGs are 24-bit RGB (colorType=2, bitDepth=8) with exact dimensions', () => {
    const expected = [
      { file: 'promo-440x280.png', w: 440, h: 280 },
      { file: 'screenshot-1-1280x800.png', w: 1280, h: 800 },
      { file: 'screenshot-2-1280x800.png', w: 1280, h: 800 },
      { file: 'screenshot-3-1280x800.png', w: 1280, h: 800 },
      { file: 'screenshot-4-1280x800.png', w: 1280, h: 800 },
      { file: 'screenshot-5-1280x800.png', w: 1280, h: 800 },
      { file: 'promo-marquee-1400x560.png', w: 1400, h: 560 },
    ];

    const actualPngs = fs
      .readdirSync(path.join(ROOT, 'store-assets'))
      .filter((f) => f.endsWith('.png'))
      .sort();
    expect(actualPngs).toEqual(expected.map((item) => item.file).sort());

    for (const item of expected) {
      const buf = fs.readFileSync(path.join(ROOT, 'store-assets', item.file));
      const width = buf.readUInt32BE(16);
      const height = buf.readUInt32BE(20);
      const bitDepth = buf[24];
      const colorType = buf[25];

      expect(width).toBe(item.w);
      expect(height).toBe(item.h);
      expect(bitDepth).toBe(8);
      expect(colorType).toBe(2);
    }
  });

  it('verifies manifest.json uses i18n keys and minimal permissions', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'public', 'manifest.json'), 'utf8')
    );
    expect(manifest.manifest_version).toBe(3);
    expect(manifest.name).toBe('__MSG_extName__');
    expect(manifest.description).toBe('__MSG_extDescription__');
    expect(manifest.permissions).toEqual(['storage']);
    expect(manifest.web_accessible_resources).toBeUndefined();
    expect(manifest.externally_connectable).toBeUndefined();
    expect(manifest.content_scripts[0].matches).toEqual([
      'file:///*.md',
      'file:///*.markdown',
      'file:///*.mdown',
      'file:///*.mkd',
      'https://raw.githubusercontent.com/*',
    ]);
  });

  it('verifies GitHub Pages kit completeness & JSON-LD schemas', () => {
    const requiredDocs = [
      'index.html',
      'privacy.html',
      'PRIVACY.md',
      'support.html',
      'uninstall.html',
      'llms.txt',
      'llms-full.txt',
      'robots.txt',
      'sitemap.xml',
      'CNAME',
      'favicon.svg',
      'apple-touch-icon.png',
      'cws-submission-checklist.md',
      'markdown-to-google-docs/index.html',
      'markdown-to-word/index.html',
      'markdown-to-pdf/index.html',
      'markdown-to-html/index.html',
      'markdown-to-rich-text/index.html',
      'markdown-tables-to-excel/index.html',
      'mermaid-to-png/index.html',
      'mermaid-to-svg/index.html',
    ];
    for (const f of requiredDocs) {
      expect(fs.existsSync(path.join(ROOT, 'docs', f))).toBe(true);
    }

    const cname = fs.readFileSync(path.join(ROOT, 'docs', 'CNAME'), 'utf8').trim();
    expect(cname).toBe('markdowntodocs.com');

    const indexHtml = fs.readFileSync(path.join(ROOT, 'docs', 'index.html'), 'utf8');
    expect(indexHtml).toContain('"@type": "SoftwareApplication"');
    expect(indexHtml).toContain('"@type": "FAQPage"');
    expect(indexHtml).toContain('PageRow');
    expect(indexHtml).toContain('support@markdowntodocs.com');
    expect(indexHtml).toContain('https://markdowntodocs.com/');
    expect(indexHtml).toContain('href="/favicon.svg"');
    expect(indexHtml).toContain('Add to Chrome — free');
    expect(indexHtml).toContain('Get PRO free in Chrome');
    expect(indexHtml).toContain('https://chromewebstore.google.com/detail/markdown-viewer-editor-co/fiabfcimmdnngmdhbgkokbhljffkcffk');
    expect(indexHtml).not.toMatch(/Coming Soon/i);
    expect(indexHtml).toContain('id="sample-menu-popover"');
    expect(indexHtml).toContain('data-sample-preset="business-report"');
    expect(indexHtml).toContain('data-sample-preset="technical-spec"');
    expect(indexHtml).toContain('id="chk-strip-source-links"');
    expect(indexHtml).toContain('id="cleanup-status-summary"');
    expect(indexHtml).toContain('class="dropdown-caret"');
    expect(indexHtml).toContain('Try a ready-made template by task:');
    expect(indexHtml).toContain('<span>Samples</span>');
    expect(indexHtml).toContain('UNLOCKED FREE NOW');
    expect(indexHtml).toContain('INCLUDED · $0');
    expect(indexHtml).toContain('Mermaid Charts &amp; Excel/CSV Export');
    expect(indexHtml).toContain('Clean copy for Google Docs');
    expect(indexHtml).toContain('Standard (2x) formulas');
    expect(indexHtml).toContain('Styles, Document Accent &amp; High-res (3x)');
    expect(indexHtml).toContain('License Key (Optional during Early Access)');
    expect(indexHtml).not.toContain('LemonSqueezy');
    expect(indexHtml).toContain('Start Free in');
    expect(indexHtml).toContain('Live Studio ↑');
    expect(indexHtml).not.toContain('Add to Chrome — Auto-Open Local .md Files');
    expect(indexHtml).toContain('Load AI → Google Docs Sample ↑');
    expect(indexHtml).toContain('Load Word (.docx) + Math Sample ↑');
    expect(indexHtml).toContain('Load Long Single-Page PDF Report ↑');
    expect(indexHtml).toContain('Load Mermaid Diagram Sample ↑');
    expect(indexHtml).toContain('Load Wide Sales Table Sample ↑');
    expect(indexHtml).toContain('btn-sample-load');
    expect(indexHtml).not.toContain('<code>Arial</code>');
    expect(indexHtml).not.toContain('<code>A4</code>');
    expect(indexHtml).toContain('id="btn-copy-rich"');
    expect(indexHtml).toContain('Copy for Google Docs');
    expect(indexHtml).toContain('id="btn-format-menu"');
    expect(indexHtml).toContain('id="btn-clear"');
    expect(indexHtml).toContain('id="btn-outline-menu"');
    expect(indexHtml).toContain('id="btn-find"');
    expect(indexHtml).toContain('id="btn-font-picker"');
    expect(indexHtml).toContain('id="btn-size-picker"');
    expect(indexHtml).toContain('id="btn-page-setup"');
    expect(indexHtml).toContain('id="mobile-bottom-bar"');
    expect(indexHtml).not.toContain('Try a scenario:');
    expect(indexHtml).not.toContain('class="hero-wing-pill');
    expect(indexHtml).not.toContain('class="btn btn-hero-studio"');
    expect(indexHtml).not.toContain('100% Local in Browser · Zero File Uploads');
    expect(indexHtml).toMatch(/href="\.\/assets\/studio-web\.css\?v=[0-9a-f]{8}"/);
    expect(indexHtml).toMatch(/href="\.\/assets\/landing\.css\?v=[0-9a-f]{8}"/);
    expect(indexHtml).toMatch(/src="\.\/assets\/studio-web\.js\?v=[0-9a-f]{8}"/);
    expect(indexHtml).toContain('class="hero-ai-row"');
    expect(indexHtml).toContain('<span class="nowrap">No sign-up.</span>');
    expect(indexHtml).toContain('class="header-actions"');
    expect(indexHtml).toContain('class="site-top-nav header-nav"');
    expect(indexHtml).toContain('class="chrome-cta-short"');
    expect(indexHtml).toContain('id="pro-comparison"');
    expect(indexHtml).toContain('Free vs PRO · Early Access');
    expect(indexHtml).not.toContain('PRO · Early Access: Unlocked Free ↓');
    expect(indexHtml).not.toContain('ai-output-bar');
    expect(indexHtml).toContain('Share Live Studio');
    expect(indexHtml).toContain('Copy Website Link');
    expect(indexHtml).toContain('id="btn-copy-share-link"');
    expect(indexHtml).toContain('id="share-telegram"');
    expect(indexHtml).toContain('id="share-reddit"');
    expect(indexHtml).not.toContain('href="#"');
    expect(indexHtml).toContain('Turn AI chats &amp; Markdown into clean Google Docs, Word, and PDF');
    expect(indexHtml).toContain('Why not just native Google Docs Markdown?');
    expect(indexHtml).toContain('<meta name="referrer" content="strict-origin-when-cross-origin" />');
    expect(indexHtml).toContain('<meta http-equiv="Content-Security-Policy"');
    expect(indexHtml).toContain('"name": "PRO · Early Access"');
    expect(indexHtml).toContain('"featureList"');

    // Sync FAQPage JSON-LD word-for-word with visible FAQ accordion
    const faqLdMatch = indexHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    expect(faqLdMatch).not.toBeNull();
    const ldGraph = JSON.parse(faqLdMatch![1])['@graph'] as Array<Record<string, unknown>>;
    const faqSchema = ldGraph.find((node) => node['@type'] === 'FAQPage') as {
      mainEntity: Array<{ name: string; acceptedAnswer: { text: string } }>;
    };
    const visibleFaq = [...indexHtml.matchAll(/<details class="faq-item"[^>]*>\s*<summary>(?:<h3>)?([\s\S]*?)(?:<\/h3>)?<\/summary>\s*<div class="faq-body">([\s\S]*?)<\/div>\s*<\/details>/g)].map(
      (m) => ({
        q: m[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(),
        a: m[2].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(),
      })
    );
    expect(visibleFaq.length).toBe(6);
    expect(faqSchema.mainEntity).toHaveLength(6);
    faqSchema.mainEntity.forEach((entry, idx) => {
      expect(entry.name).toBe(visibleFaq[idx].q);
      expect(entry.acceptedAnswer.text).toBe(visibleFaq[idx].a);
    });
    expect(indexHtml).toContain('id="btn-sample"');
    expect(indexHtml).toContain('id="btn-paste-ai"');
    expect(indexHtml).toContain('id="mobile-pane-switcher"');
    expect(indexHtml).toContain('id="btn-footer-theme-cycle"');
    expect(indexHtml).toContain('id="popover-mobile-backdrop"');
    expect(indexHtml).toContain('Batch Merge .md Files');
    expect(indexHtml).toContain('Single-Page Continuous PDF');
    expect(indexHtml).toContain('01-executive-summary.md');
    expect(indexHtml).toContain('Combined_Report.docx');
    expect(indexHtml).toContain('Free forever vs. PRO');
    expect(indexHtml).toContain('Support &amp; Legal');
    expect(indexHtml).not.toContain('Aleph Alpha');
    expect(indexHtml).not.toContain('Ernie Bot');
    expect(indexHtml).not.toContain('ChatGLM');
    expect(indexHtml).not.toContain('HuggingChat');
    expect(indexHtml).not.toContain('Meta AI');
    expect(indexHtml).not.toContain('ai-cascade-row');
    expect(indexHtml).not.toContain('guides-strip');
    expect(indexHtml).not.toMatch(/href="(\.\.?\/)?index\.html/i);
    expect(indexHtml).toContain(
      'Local Markdown studio and AI chat formatter for Chrome and the web. Your text stays in your browser and is never uploaded.'
    );
    expect(indexHtml).toContain('class="m-studio-badge"');
    expect(indexHtml).not.toContain('studio-live-dot');
    expect(indexHtml).toContain('data-export-scale="3"');
    expect(indexHtml).toContain('value="single-page"');
    expect(indexHtml).toContain('Headers, Footers &amp; Accent');
    expect(indexHtml).toContain('Document Accent');
    expect(indexHtml).toContain('class="feature-row"');
    expect(indexHtml).toContain('id="local-setup"');
    expect(indexHtml).toContain('class="site-footer"');
    expect(indexHtml).not.toContain('footer-contacts');
    expect(indexHtml).toContain('0 KB Uploaded · 100% Client-Side');
    expect(indexHtml).toContain('© 2026 PageRow');
    expect(indexHtml).toContain('#EA4335');
    expect(indexHtml).toContain('System');
    expect(indexHtml).not.toContain('./uninstall.html');

    const forbiddenPinkRegex = /#(FFF1F2|FFE4E6|FECDD3|FDA4AF|FCA5A5|F87171|FEF2F2|FECACA|FFEBEE|FFCDD2|FEE2E2|FFF5F5)\b|background(?:-color)?\s*:\s*rgba\(\s*198\s*,\s*40\s*,\s*40/i;

    const tokensCss = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'tokens.css'), 'utf8');
    expect(tokensCss).not.toMatch(forbiddenPinkRegex);

    const landingCss = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'landing.css'), 'utf8');
    const builtLandingCss = fs.readFileSync(path.join(ROOT, 'docs', 'assets', 'landing.css'), 'utf8');
    expect(builtLandingCss.length).toBeLessThan(landingCss.length);
    expect(builtLandingCss).toMatch(/--showcase-width:\s*1020px/);
    expect(builtLandingCss).toContain('.yt-facade-card');
    expect(landingCss).toContain('.nav-text-link');
    expect(landingCss).toContain('.feature-row');
    expect(landingCss).toContain('.btn-sample-load');
    expect(landingCss).toContain('.hero-ai-row');
    expect(landingCss).toContain('.hero-ai-item');
    expect(landingCss).toContain('height: 54px;');
    expect(landingCss).toContain('@media (min-width: 1120px)');
    expect(landingCss).toContain('.header-actions');
    expect(landingCss).toContain('flex-shrink: 0;');
    expect(landingCss).toContain('--border-subtle');
    expect(landingCss).toContain('text-overflow: clip;');
    expect(landingCss).toContain('@media (min-width: 980px)');
    expect(landingCss).toContain('@media (min-width: 640px) and (max-width: 979px)');
    expect(landingCss).toContain('@media (max-width: 639px)');
    expect(landingCss).toContain('width: 36px;');
    expect(landingCss).toContain('white-space: nowrap;');
    expect(landingCss).toContain('grid-template-columns: 1fr 1.15fr;');
    expect(landingCss).toContain('grid-template-columns: repeat(2, minmax(0, 1fr));');
    expect(landingCss).not.toContain('@media (max-width: 580px)');
    expect(landingCss).toContain('.site-footer');
    expect(landingCss).toContain('#14161B');
    expect(landingCss).toContain('#1C1F26');
    expect(landingCss).toContain('#232730');
    expect(landingCss).toContain('#323846');
    expect(landingCss).toContain('#262B36');
    expect(landingCss).toContain('#383F4E');
    expect(landingCss).toContain('#F3F1EC');
    expect(landingCss).toContain('#252932');
    expect(landingCss).not.toMatch(forbiddenPinkRegex);
    expect(landingCss).not.toContain('32px 32px');

    const webPagesCss = fs.readFileSync(path.join(ROOT, 'docs', 'assets', 'web-pages.css'), 'utf8');
    expect(webPagesCss).toContain('max-width: 1800px;');
    expect(webPagesCss).toContain('.header-actions');
    expect(webPagesCss).toContain('--border-subtle');
    expect(webPagesCss).toContain('text-overflow: clip;');
    expect(webPagesCss).toContain('@media (min-width: 1140px)');
    expect(webPagesCss).toContain('@media (min-width: 640px) and (max-width: 1139px)');
    expect(webPagesCss).toContain('@media (max-width: 639px)');
    expect(webPagesCss).toContain('width: 36px;');
    expect(webPagesCss).toContain('#14161B');
    expect(webPagesCss).toContain('#232730');
    expect(webPagesCss).toContain('#323846');
    expect(webPagesCss).toContain('#F3F1EC');
    expect(webPagesCss).toContain('#252932');
    expect(webPagesCss).toContain('grid-template-columns: repeat(2, minmax(0, 1fr));');
    expect(webPagesCss).not.toContain('@media (max-width: 580px)');
    expect(webPagesCss).not.toMatch(forbiddenPinkRegex);

    const studioCss = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'studio.css'), 'utf8');
    expect(studioCss).toContain('background: #C62828 !important;');
    expect(studioCss).toContain('background: #2A313E !important;');
    expect(studioCss).toContain('.select-size-ctrl {\n  width: 86px;\n  min-width: 86px;\n}');
    expect(studioCss).toContain("[data-theme='dark'] .mermaid-block,\n[data-theme='dark'] .mermaid-block.mermaid-ready,\n[data-theme='dark'] .mermaid-card {\n  background-color: #1A1D24;");
    expect(studioCss).toContain('#252A34');
    expect(studioCss).toContain('#3A4150');
    expect(studioCss).toContain('#F3F4F6');
    const darkMermaidReadyMatch = studioCss.match(/\[data-theme='dark'\]\s*\.mermaid-block,\s*\[data-theme='dark'\]\s*\.mermaid-block\.mermaid-ready[^}]*\}/)?.[0] || '';
    expect(darkMermaidReadyMatch).not.toContain('#FFFFFF');
    expect(studioCss).toContain('background-color: #FFFFFF');
    expect(studioCss).toContain('border: 1px solid #C62828');
    expect(studioCss).toContain('border: 1px solid #D6D3CB');
    expect(studioCss).toContain('border: 1px solid #383F4E');
    expect(studioCss).toContain("[data-theme='dark'] .btn-key-paste svg {\n  color: #C62828;\n}");
    expect(studioCss).toContain('.is-floating-popover');
    expect(studioCss).toContain('.font-size-capsule');
    expect(studioCss).toContain('.sync-dot');
    expect(studioCss).toContain('background-color: #C62828');
    expect(studioCss).toContain('#F3F1EC');
    expect(studioCss).toContain('#252932');
    expect(studioCss).not.toMatch(forbiddenPinkRegex);
    expect(studioCss).not.toContain('backdrop-filter: blur(2px)');
    expect(studioCss).toContain('z-index: 10000 !important');
    const previewScrollRule = studioCss.match(/\.preview-scroll\s*\{[^}]*\}/)?.[0] || '';
    expect(previewScrollRule).toContain('display: block;');
    expect(previewScrollRule).toContain('overflow-x: auto;');
    expect(previewScrollRule).not.toContain('justify-content: center');
    const sheetStageRule = studioCss.match(/\.sheet-stage\s*\{[^}]*\}/)?.[0] || '';
    expect(sheetStageRule).toContain('margin: 0 auto;');
    expect(studioCss).toContain('appearance: none;');
    expect(studioCss).toContain('padding: 0 30px 0 10px;');
    expect(studioCss).toContain('min-width: 164px;');
    expect(studioCss).toContain('.dropdown-caret');
    expect(studioCss).not.toContain('.scenario-bar');
    expect(studioCss).not.toContain('.scenario-chip');
    expect(studioCss).toContain('#F4F3EF !important;');
    expect(studioCss).toContain('#232730 !important;');

    expect(indexHtml).not.toContain('Try a scenario:');
    expect(indexHtml).not.toContain('class="scenario-chip is-active"');
    expect(webPagesCss).toContain('#F4F3EF !important;');
    expect(webPagesCss).toContain('#232730 !important;');

    const webHubCss = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'web-hub.css'), 'utf8');
    expect(webHubCss).toContain('scroll-margin-top: 8px;');
    expect(indexHtml).toContain('Mistral');
    expect(indexHtml).toContain('DeepL');
    expect(indexHtml).toContain('DeepSeek');
    expect(indexHtml).toContain('Kimi');
    expect(indexHtml).toContain('./markdown-tables-to-excel/');
    expect(indexHtml).not.toContain('Direct technical answer:');
    expect(indexHtml).not.toContain('Visual Before → After Demonstration');
    expect(indexHtml).not.toMatch(/webutilitystudio|zoronext|5cNPYt1mq9QMNvqy5/i);

    const studioSection = indexHtml.match(/<section id="live-studio"[\s\S]*?<\/section>\s*<!-- Airy/);
    expect(studioSection).not.toBeNull();
    expect(studioSection![0]).toContain('id="btn-copy-rich"');
    expect(studioSection![0]).toContain('id="btn-download-docx"');
    expect(studioSection![0]).toContain('id="btn-download-pdf"');
    expect(studioSection![0]).toContain('id="btn-merge-files"');

    const headerMatch = indexHtml.match(/<header[^>]*>[\s\S]*?<\/header>/);
    expect(headerMatch).not.toBeNull();
    expect(headerMatch![0]).toContain('Markdown Viewer, Editor &amp; Converter');
    expect(headerMatch![0]).toContain('to Google Docs, Word &amp; PDF');
    expect(headerMatch![0]).toContain('How It Works');
    expect(headerMatch![0]).toContain('Guides');
    expect(headerMatch![0]).toContain('Support');
    expect(headerMatch![0]).toContain('Privacy');
    expect(headerMatch![0]).toContain('Add to Chrome — free');
    expect(headerMatch![0]).toContain('utm_campaign=home_header');
    expect(headerMatch![0]).not.toMatch(/Coming Soon/i);

    const tablesPage = fs.readFileSync(
      path.join(ROOT, 'docs', 'markdown-tables-to-excel', 'index.html'),
      'utf8'
    );
    expect(tablesPage).toContain('"@type":"BreadcrumbList"');
    expect(tablesPage).toContain('"@type":"FAQPage"');
    expect(tablesPage).toContain('"@type":"HowTo"');
    expect(tablesPage).toContain('m-studio-badge');
    expect(tablesPage).toContain('Live Studio');
    expect(tablesPage).toContain('btn-chrome');
    expect(tablesPage).toContain('nav-text-link');
    expect(tablesPage).toContain('data-theme-toggle="true"');
    expect(tablesPage).toContain('class="site-footer"');
    expect(tablesPage).toContain('Support &amp; Legal');
    expect(tablesPage).not.toContain('footer-contacts');
    expect(tablesPage).toContain('© 2026 PageRow');
    expect(tablesPage).toMatch(/web-pages\.css\?v=[0-9a-f]{8}/);
    expect(tablesPage).toContain('class="nav header-nav"');
    expect(tablesPage).toContain('class="header-actions"');
    expect(tablesPage).toContain('chrome-cta-short');
    expect(tablesPage).not.toMatch(/href="(\.\.?\/)?index\.html/i);
    expect(tablesPage).toContain(
      'Local Markdown studio and AI chat formatter for Chrome and the web. Your text stays in your browser and is never uploaded.'
    );
    expect(tablesPage.match(/Try This Workflow in/g)?.length).toBe(1);
    const tablesHero = tablesPage.match(/<section class="page-hero">[\s\S]*?<\/section>/)?.[0] || '';
    expect(tablesHero).not.toContain('btn ');
    const tablesCard = tablesPage.match(/<section class="surface-card">[\s\S]*?<\/section>/)?.[0] || '';
    expect(tablesCard).toContain('Try This Workflow in');
    expect(tablesCard).toContain('m-studio-badge');
    expect(tablesCard).toContain('Live Studio →');
    expect(tablesCard).not.toContain('← Live Studio');
    expect(tablesCard).not.toContain('btn-key-action');
    expect(tablesPage).not.toContain('uninstall.html');
    expect(tablesPage).toContain('#EA4335');
    expect(tablesPage).toContain('<details class="faq-item"');
    expect(tablesPage).not.toContain('Direct technical answer:');
    expect(tablesPage).not.toContain('Visual Before → After Demonstration');

    const supportHtml = fs.readFileSync(path.join(ROOT, 'docs', 'support.html'), 'utf8');
    const privacyHtml = fs.readFileSync(path.join(ROOT, 'docs', 'privacy.html'), 'utf8');
    const uninstallHtml = fs.readFileSync(path.join(ROOT, 'docs', 'uninstall.html'), 'utf8');
    const bgTs = fs.readFileSync(path.join(ROOT, 'src', 'background.ts'), 'utf8');
    expect(supportHtml).toContain('https://forms.gle/zqfSjAYLtBGDnu7j8');
    expect(supportHtml).toContain('class="site-footer"');
    expect(supportHtml).toContain('data-theme-toggle="true"');
    expect(supportHtml).toContain('Still need help? Contact support');
    expect(supportHtml.indexOf('id="local-md"')).toBeLessThan(supportHtml.indexOf('id="faq"'));
    expect(supportHtml.indexOf('id="faq"')).toBeLessThan(supportHtml.indexOf('id="contact-support"'));
    expect(supportHtml).not.toContain('./uninstall.html');
    expect(supportHtml).not.toMatch(/href="(\.\.?\/)?index\.html/i);
    expect(supportHtml).toContain('class="header-actions"');
    expect(privacyHtml).toContain('https://forms.gle/zqfSjAYLtBGDnu7j8');
    expect(privacyHtml).toContain('class="header-actions"');
    expect(privacyHtml).toContain('class="site-footer"');
    expect(privacyHtml).toContain('optional locally stored PRO activation key');
    expect(privacyHtml).not.toContain('LemonSqueezy');
    expect(privacyHtml).toContain('>markdowntodocs.com</a>');
    expect(privacyHtml).not.toContain('./uninstall.html');
    expect(privacyHtml).not.toMatch(/href="(\.\.?\/)?index\.html/i);

    const welcomeHtml = fs.readFileSync(path.join(ROOT, 'welcome.html'), 'utf8');
    expect(welcomeHtml).toContain('Studio →');
    expect(welcomeHtml).not.toContain('3x Retina PNG');
    expect(welcomeHtml).not.toContain('OOXML');
    expect(welcomeHtml).not.toContain('OMML');
    expect(welcomeHtml).not.toContain('Copy for Google Docs / Word');
    expect(welcomeHtml).not.toContain('Zero Accounts · Zero Cloud Uploads');
    expect(welcomeHtml).toContain('m-studio-badge');
    expect(welcomeHtml).toContain('Allow access to file URLs');
    expect(welcomeHtml).toContain('What Is Included');
    expect(welcomeHtml).toContain('Web Studio &amp; Guides:');
    expect(welcomeHtml).toContain('https://markdowntodocs.com/');
    expect(welcomeHtml).toContain('support@markdowntodocs.com');
    expect(welcomeHtml).not.toContain('Web Converter &amp; Workflows');
    expect(welcomeHtml).not.toContain('Support &amp; Guides');
    expect(welcomeHtml).not.toContain('Open Markdown Workspace');
    expect(welcomeHtml).not.toContain('/index.html');
    const welcomeHeaderMatch = welcomeHtml.match(/<div class="brand-row">[\s\S]*?<\/div>\s*<button/)?.[0] || '';
    expect(welcomeHeaderMatch).not.toContain('<a');

    const studioHtml = fs.readFileSync(path.join(ROOT, 'studio.html'), 'utf8');
    const studioBrandGroup = studioHtml.match(/<div class="brand-group">[\s\S]*?<div class="actions-group">/)?.[0] || '';
    expect(studioBrandGroup).not.toContain('<a');
    expect(studioHtml).toContain('Online Live Studio ↗');
    expect(studioHtml).toContain('Guides &amp; Converters ↗');
    expect(studioHtml).toContain('Support &amp; Help Center ↗');
    expect(studioHtml).toContain('pro-badge');
    expect(studioHtml).toContain('INCLUDED · $0');
    expect(studioHtml).toContain('Mermaid Charts &amp; Excel/CSV Export');
    expect(studioHtml).toContain('Clean copy for Google Docs');
    expect(studioHtml).toContain('Standard (2x) formulas');
    expect(studioHtml).toContain('Styles, Document Accent &amp; High-res (3x)');
    expect(studioHtml).toContain('License Key (Optional during Early Access)');
    expect(studioHtml).not.toContain('LemonSqueezy');
    expect(studioHtml).toContain('id="sample-menu-popover"');
    expect(studioHtml).toContain('data-sample-preset="business-report"');
    expect(studioHtml).toContain('data-sample-preset="university-paper"');
    expect(studioHtml).toContain('data-sample-preset="math-homework"');
    expect(studioHtml).toContain('data-sample-preset="meeting-notes"');
    expect(studioHtml).toContain('data-sample-preset="technical-spec"');
    expect(studioHtml).toContain('id="chk-strip-source-links"');
    expect(studioHtml).toContain('id="cleanup-status-summary"');
    expect(studioHtml).toContain('class="dropdown-caret"');
    expect(studioHtml).toContain('id="btn-format-menu"');
    expect(studioHtml).toContain('id="btn-clear"');
    expect(studioHtml).toContain('id="btn-outline-menu"');
    expect(studioHtml).toContain('id="btn-find"');
    expect(studioHtml).toContain('id="btn-font-picker"');
    expect(studioHtml).toContain('id="btn-size-picker"');
    expect(studioHtml).toContain('id="btn-page-setup"');
    expect(studioHtml).not.toContain('Try a scenario:');
    expect(studioHtml).toContain('Try a ready-made template by task:');
    expect(studioHtml).toContain('<span>Samples</span>');
    expect(uninstallHtml).toContain('https://forms.gle/gJb8syKJEdGC7fV6A');
    expect(uninstallHtml).toContain('class="site-footer"');
    expect(uninstallHtml).not.toContain('./uninstall.html');
    expect(uninstallHtml).not.toMatch(/href="(\.\.?\/)?index\.html/i);

    const appleIcon = PNG.sync.read(fs.readFileSync(path.join(ROOT, 'docs', 'apple-touch-icon.png')));
    expect(appleIcon.width).toBe(180);
    expect(appleIcon.height).toBe(180);
    for (const [x, y] of [
      [0, 0],
      [179, 0],
      [0, 179],
      [179, 179],
    ]) {
      const idx = (y * appleIcon.width + x) * 4;
      expect(appleIcon.data[idx]).toBe(198);
      expect(appleIcon.data[idx + 1]).toBe(40);
      expect(appleIcon.data[idx + 2]).toBe(40);
      expect(appleIcon.data[idx + 3]).toBe(255);
    }
    expect(bgTs).toContain('https://forms.gle/gJb8syKJEdGC7fV6A');
    expect(supportHtml + privacyHtml + uninstallHtml + bgTs).not.toContain('5cNPYt1mq9QMNvqy5');

    const chatgptGuide = fs.readFileSync(
      path.join(ROOT, 'docs', 'chatgpt-to-google-docs.html'),
      'utf8'
    );
    expect(chatgptGuide).toContain('https://markdowntodocs.com/chatgpt-to-google-docs.html');
    expect(chatgptGuide).toContain('Why not just native Google Docs Markdown?');
    expect(chatgptGuide).not.toMatch(/webutilitystudio|zoronext|5cNPYt1mq9QMNvqy5/i);

    const sitemap = fs.readFileSync(path.join(ROOT, 'docs', 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain('https://markdowntodocs.com/');
    expect(sitemap).toContain('https://markdowntodocs.com/markdown-to-google-docs/');
    expect(sitemap).toContain('https://markdowntodocs.com/markdown-tables-to-excel/');
    expect(sitemap).toContain('https://markdowntodocs.com/mermaid-to-svg/');
    expect(sitemap).toContain('https://markdowntodocs.com/chatgpt-to-google-docs.html');
    expect(sitemap).toContain('https://markdowntodocs.com/deepseek-kimi-to-word.html');
    expect(sitemap).toContain('https://markdowntodocs.com/offline-markdown-to-pdf.html');
    expect(sitemap).toContain('https://markdowntodocs.com/support.html');
    expect(sitemap).toContain('https://markdowntodocs.com/privacy.html');
    expect(sitemap).toContain('https://markdowntodocs.com/ru/');
    expect(sitemap).toContain('https://markdowntodocs.com/de/');
    expect(sitemap).toContain('https://markdowntodocs.com/ja/');
    expect(sitemap).not.toContain('uninstall.html');
    expect(sitemap).not.toContain('/index.html');
    expect(sitemap.match(/<url>/g)?.length).toBe(20);

    // Uninstall noindex + security headers & SEO/heading checks across all 14 indexable HTML pages
    expect(uninstallHtml).toContain('<meta name="robots" content="noindex, follow" />');
    const indexableFiles = [
      'index.html',
      'support.html',
      'privacy.html',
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
    for (const rel of indexableFiles) {
      const html = fs.readFileSync(path.join(ROOT, 'docs', rel), 'utf8');
      expect(html).toContain('<meta name="referrer" content="strict-origin-when-cross-origin" />');
      expect(html).toContain('<meta http-equiv="Content-Security-Policy"');
      expect(html).not.toMatch(/DataDoc Lab|WebUtilityStudio|ZoroNext/i);
      expect(html).not.toMatch(/Coming Soon/i);
      expect(html).toContain('https://chromewebstore.google.com/detail/markdown-viewer-editor-co/fiabfcimmdnngmdhbgkokbhljffkcffk');
      expect(html).toContain('Add to Chrome — free');
      const titleText = (html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/&amp;/g, '&').trim();
      expect(titleText.length).toBeGreaterThanOrEqual(50);
      expect(titleText.length).toBeLessThanOrEqual(62);
      const descText = (html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1] || '').replace(/&amp;/g, '&').trim();
      expect(descText.length).toBeGreaterThanOrEqual(135);
      expect(descText.length).toBeLessThanOrEqual(158);
      expect(html.match(/<h1\b/gi)?.length).toBe(1);
      expect(html).not.toMatch(/<div class="footer-col">\s*<h4\b/i);
      const blankLinks = [...html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/gi)];
      for (const link of blankLinks) {
        expect(link[0]).toMatch(/rel="[^"]*noopener[^"]*noreferrer[^"]*"/i);
      }
    }

    // Verify Semrush low-KD FAQ clusters and PageRow branding across converters, GEO pages, and playbooks
    expect(tablesPage).toContain('How do I import a Markdown table into Excel or Google Sheets?');
    const pdfPage = fs.readFileSync(path.join(ROOT, 'docs', 'markdown-to-pdf', 'index.html'), 'utf8');
    expect(pdfPage).toContain('ChatGPT conversation to PDF');
    const offlinePdfPage = fs.readFileSync(path.join(ROOT, 'docs', 'offline-markdown-to-pdf.html'), 'utf8');
    expect(offlinePdfPage).toContain('long ChatGPT chat to PDF');
    const wordPage = fs.readFileSync(path.join(ROOT, 'docs', 'markdown-to-word', 'index.html'), 'utf8');
    expect(wordPage).toContain('Markdown and LaTeX math delimiters');
    const gdocsPage = fs.readFileSync(path.join(ROOT, 'docs', 'markdown-to-google-docs', 'index.html'), 'utf8');
    expect(gdocsPage).toContain('Markdown and LaTeX formulas');
    const htmlPage = fs.readFileSync(path.join(ROOT, 'docs', 'markdown-to-html', 'index.html'), 'utf8');
    expect(htmlPage).toContain('AI crawlers');

    const packageMjs = fs.readFileSync(path.join(ROOT, 'scripts', 'package.mjs'), 'utf8');
    expect(packageMjs).toContain('5 * 1024 * 1024');
    expect(packageMjs).toContain("'growth-kit/'");
    expect(packageMjs).toContain("'markdown_seo_geo_masterplan.md'");

    for (const docRel of [
      'markdown_seo_geo_masterplan.md',
      'markdown_seo_masterplan.md',
      'growth-kit/top-launch-playbook.md',
    ]) {
      const content = fs.readFileSync(path.join(ROOT, docRel), 'utf8');
      expect(content).not.toMatch(/DataDoc Lab|WebUtilityStudio|ZoroNext|@webutilitystudio/i);
    }

    const mediaExportTs = fs.readFileSync(path.join(ROOT, 'src', 'lib', 'mediaExport.ts'), 'utf8');
    expect(mediaExportTs).toContain("securityLevel: 'strict'");
    expect(mediaExportTs).toContain('startOnLoad: false');
    expect(mediaExportTs).toContain("edgeLabelBackground: '#F4F3EF'");
    expect(mediaExportTs).toContain('nodeSpacing: 44');
    expect(mediaExportTs).toContain('rankSpacing: 56');
    expect(mediaExportTs).toContain('applyOpaqueEdgeLabelPills');

    const markdownEngineTs = fs.readFileSync(path.join(ROOT, 'src', 'markdown-engine.ts'), 'utf8');
    expect(markdownEngineTs).toContain('trust: false');
    expect(markdownEngineTs).toContain('FORBID_TAGS');
    expect(markdownEngineTs).toContain('FORBID_ATTR');
    expect(markdownEngineTs).toContain('ALLOWED_URI_REGEXP');
  });

  it('verifies content.ts does not import docx-export or fflate and studio.ts avoids noopener on welcome.html', () => {
    const contentTs = fs.readFileSync(path.join(ROOT, 'src', 'content.ts'), 'utf8');
    expect(contentTs).not.toContain('docx-export');
    expect(contentTs).not.toContain('fflate');

    const studioTs = fs.readFileSync(path.join(ROOT, 'src', 'studio.ts'), 'utf8');
    expect(studioTs).toContain("chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') })");
    expect(studioTs).not.toContain("'noopener'");
    expect(studioTs).toContain('function scheduleRenderPreview');
    expect(studioTs).toContain('previewScroll.scrollLeft = 0');
    expect(studioTs).toContain('Math.max(0.2, avail / sheetWidthPx)');

    const auditMd = fs.readFileSync(path.join(ROOT, 'competitor_ux_audit.md'), 'utf8');
    expect(auditMd).toContain('MassiveMark');
    expect(auditMd).toContain('Typora');

    const enMsg = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'public', '_locales', 'en', 'messages.json'), 'utf8')
    );
    expect(enMsg.extName.message).toBe(
      'Markdown Viewer, Editor & Converter to Google Docs, Word & PDF'
    );

    const ruMsg = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'public', '_locales', 'ru', 'messages.json'), 'utf8')
    );
    expect(ruMsg.extName.message).toBe(
      'Markdown Просмотрщик, Редактор и Конвертер в Google Docs, Word и PDF'
    );
  });
});
