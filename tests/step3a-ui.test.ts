import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { formatPageSettingsLabel, formatPdfButtonCaption } from '../src/lib/uiLabels';

const ROOT = path.resolve(__dirname, '..');

describe('Step 3A Unified Light UI', () => {
  it('removes duplicate scenario bar and 12 tilted AI wings from site and extension', () => {
    const indexHtml = fs.readFileSync(path.join(ROOT, 'docs', 'index.html'), 'utf8');
    const studioHtml = fs.readFileSync(path.join(ROOT, 'studio.html'), 'utf8');

    expect(indexHtml).not.toContain('Try a scenario:');
    expect(studioHtml).not.toContain('Try a scenario:');
    expect(indexHtml).not.toContain('id="scenario-bar"');
    expect(studioHtml).not.toContain('id="scenario-bar"');
    expect(indexHtml).not.toContain('hero-wing-pill');
    expect(indexHtml).not.toContain('btn-hero-studio');
    expect(indexHtml).toContain('class="hero-ai-row"');
  });

  it('exposes unified 3-tier studio bar and polished pane headers with preserved IDs', () => {
    for (const rel of ['docs/index.html', 'studio.html']) {
      const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      expect(html).toContain('id="btn-copy-rich"');
      expect(html).toContain('Copy for Google Docs');
      expect(html).toContain('id="btn-download-docx"');
      expect(html).toContain('id="btn-download-pdf"');
      expect(html).toContain('id="btn-merge-files"');
      expect(html).toContain('id="btn-format-menu"');
      expect(html).toContain('id="format-menu-popover"');
      expect(html).toContain('id="btn-clear"');
      expect(html).toContain('id="btn-outline-menu"');
      expect(html).toContain('id="outline-menu-popover"');
      expect(html).toContain('id="btn-find"');
      expect(html).toContain('id="outline-list"');
      expect(html).toContain('class="sample-preset-badge"');
      expect(html).not.toContain('LaTeX matrices');
      expect(html).toContain('id="chk-strip-source-links"');
      expect(html).not.toContain('id="sample-status-badge"');
      expect(html).not.toContain('id="btn-tools-menu"');
      expect(html).toContain('Markdown Viewer, Editor &amp; Converter');
      expect(html).toContain('to Google Docs, Word &amp; PDF');

      // Right pane: Styles [PRO] ▾ with caret strictly after PRO
      expect(html).toContain('id="btn-quick-styles"');
      expect(html).toContain('PRO</span><span class="dropdown-caret" aria-hidden="true">▾</span>');
      expect(html).toContain('class="quick-style-aa"');

      // Paired font/size capsule synced with hidden selects
      expect(html).toContain('class="font-size-capsule"');
      expect(html).toContain('id="btn-font-picker"');
      expect(html).toContain('id="font-picker-popover"');
      expect(html).toContain('id="btn-size-picker"');
      expect(html).toContain('id="size-picker-popover"');
      expect(html).toContain('id="select-doc-font"');
      expect(html).toContain('id="select-font-size"');

      // 10 fonts grouped into Sans-Serif / Serif / Monospace with real font-family styles
      expect(html).toContain('>Sans-Serif<');
      expect(html).toContain('>Serif<');
      expect(html).toContain('>Monospace<');
      const fontOpts = [...html.matchAll(/data-font-value="([^"]+)"[^>]*style="font-family:[^"]+"/g)];
      expect(fontOpts).toHaveLength(10);

      // 10 sizes 10–24 pt
      const sizeOpts = [...html.matchAll(/data-size-value="(\d+)"/g)].map((m) => Number(m[1]));
      expect(sizeOpts).toEqual([10, 11, 12, 13, 14, 16, 18, 20, 22, 24]);

      // Page ▾ & calm Sync with dot
      expect(html).toContain('id="btn-page-setup"');
      expect(html).toContain('id="btn-sync-scroll"');
      expect(html).toContain('class="sync-dot"');
      expect(html).toContain('id="mobile-bottom-bar"');
      expect(html).not.toContain('href="#"');
    }

    const studioHtml = fs.readFileSync(path.join(ROOT, 'studio.html'), 'utf8');
    expect(studioHtml).toContain('Auto-Open: Off');
    expect(studioHtml).toContain('Local .md Auto-Open: Off');
    expect(studioHtml).not.toContain('id="btn-guide-tools"');
    expect(studioHtml).toContain('Copy Website Link');
    expect(studioHtml).not.toContain('data-more-action="merge"');
    expect(studioHtml).not.toContain('data-more-action="styles"');
    expect(studioHtml).toContain('data-mobile-action="merge"');
    expect(studioHtml).toContain('class="merge-modal-actions"');
    expect(studioHtml).toContain('Load 2 Demos');
    expect(studioHtml).toContain('<strong class="modal-pro-word">PRO</strong> · Early Access — unlocked free during launch');
    expect(studioHtml).toContain('Open local .md files automatically');
    expect(studioHtml).not.toContain('Early Access PRO Status &amp; License');
    expect(studioHtml).toContain('Normal · 25.4 mm');
    expect(studioHtml).toContain('Reset Page Style');
    expect(studioHtml).toContain('Default font, size &amp; margins — keeps your text');
    expect(studioHtml).not.toContain('<div class="studio-action-bar">');

    const studioCss = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'studio.css'), 'utf8');
    expect(studioCss).not.toContain('#2A2226');
    expect(studioCss).not.toContain('rgba(239, 83, 80,');
    expect(studioCss).toContain('background-color: #F1EFEA;');
    expect(studioCss).toContain('border: 1px solid #D9D6CE;');
    expect(studioCss).toContain('color: #EF4444;');
    expect(studioCss).toContain('background-color: #1A1F28;');
    expect(studioCss).toContain('border: 1px solid #B91C1C;');
    expect(studioCss).toContain('background: #C62828 !important;');
    expect(studioCss).toContain('background: #2A313E !important;');
    expect(studioCss).toContain('z-index: 21000;');

    const indexHtml = fs.readFileSync(path.join(ROOT, 'docs', 'index.html'), 'utf8');
    expect(indexHtml).toContain('class="studio-action-title"');
    expect(indexHtml).toContain('id="btn-studio-scroll-top"');
    expect(indexHtml).not.toContain('id="btn-focus-studio"');
    expect(indexHtml).toContain('href="/favicon.ico"');
    expect(indexHtml).toMatch(/\?v=[0-9a-f]{8}/);
    expect(indexHtml).toContain('class="merge-modal-actions"');
    expect(studioCss).not.toMatch(/\.editor-pane\s+\.btn-key-paste\s+svg\s*\{[^}]*display:\s*none/);
    expect(studioCss).toContain("[data-theme='dark'] .more-action-btn:hover:not(:disabled)");
    expect(studioCss).toContain("[data-theme='dark'] .btn-share-neutral:hover:not(:disabled)");
    expect(studioCss).toContain("[data-theme='dark'] .more-menu-popover .share-social-grid a:hover");
    expect(studioCss).toContain("[data-theme='dark'] .studio-tool-item:hover");
    expect(indexHtml).toContain('Load 2 Demos');
    expect(indexHtml).toContain('<strong class="modal-pro-word">PRO</strong> · Early Access — unlocked free during launch');
    expect(indexHtml).toContain('Reset Page Style');
    expect(indexHtml).toContain('Default font, size &amp; margins — keeps your text');
    expect(indexHtml).not.toContain('data-more-action="merge"');
    expect(indexHtml).not.toContain('data-more-action="styles"');
    expect(indexHtml).toContain('data-mobile-action="merge"');
    expect(indexHtml).toContain('Copilot');
    expect(indexHtml).toContain('Qwen');
    expect(indexHtml).not.toContain('3x Retina PNG');
    expect(indexHtml).not.toContain('Zero cloud roundtrips');
    expect(indexHtml).not.toContain('Marked + DOMPurify');
    expect(indexHtml).not.toContain('P95 Latency');
    expect(indexHtml).not.toContain('Primary burst pool');
    expect(indexHtml).not.toContain('OMML equations');
    expect(indexHtml).not.toContain('UTF-8 BOM');
    expect(indexHtml).not.toMatch(/OOXML|OMML|ClipboardItem/);
  });

  it('syncs site copy with Step 2 (14+ AI, 10–24 pt, no jargon, collapsed license key, no modal dup)', () => {
    const indexHtml = fs.readFileSync(path.join(ROOT, 'docs', 'index.html'), 'utf8');
    expect(indexHtml).toContain('14+ AI platforms');
    expect(indexHtml).not.toContain('20+ AI platforms');
    expect(indexHtml).toContain('10–24 pt (10 sizes)');
    expect(indexHtml).not.toContain('10–20 pt');
    expect(indexHtml).not.toMatch(/OOXML|OMML|Zero Browser URLs|Balanced tables/);
    expect(indexHtml).toContain('class="license-key-disclosure"');

    const modalMatch = indexHtml.match(/<div id="license-modal"[\s\S]*?<div id="merge-modal"/);
    expect(modalMatch).not.toBeNull();
    expect(modalMatch![0]).not.toContain('class="plan-compare-grid"');
  });

  it('formats live Page settings button and PDF caption dynamically', () => {
    expect(formatPageSettingsLabel('a4', 'arial', 11)).toBe('A4 · Arial 11 pt');
    expect(formatPageSettingsLabel('letter', 'georgia', 14)).toBe('Letter · Georgia 14 pt');
    expect(formatPageSettingsLabel('legal', 'times', 12)).toBe('Legal · Times New Roman 12 pt');
    expect(formatPdfButtonCaption('a4')).toBe('Clean A4 · No URL');
    expect(formatPdfButtonCaption('letter')).toBe('Clean Letter · No URL');
  });
});
