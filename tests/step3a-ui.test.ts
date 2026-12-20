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

  it('exposes unified 3-tier studio bar and lighter pane headers with preserved IDs', () => {
    for (const rel of ['docs/index.html', 'studio.html']) {
      const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      expect(html).toContain('id="btn-copy-rich"');
      expect(html).toContain('Copy for Google Docs');
      expect(html).toContain('id="btn-download-docx"');
      expect(html).toContain('id="btn-download-pdf"');
      expect(html).toContain('id="btn-merge-files"');
      expect(html).toContain('id="btn-quick-styles"');
      expect(html).toContain('id="btn-page-setup"');
      expect(html).toContain('id="page-setup-live-label"');
      expect(html).toContain('id="btn-tools-menu"');
      expect(html).toContain('id="tools-menu-popover"');
      expect(html).toContain('id="btn-find"');
      expect(html).toContain('id="btn-clear"');
      expect(html).toContain('id="outline-list"');
      expect(html).toContain('id="chk-strip-source-links"');
      expect(html).toContain('id="sample-status-badge"');
      expect(html).toContain('id="select-doc-font"');
      expect(html).toContain('id="select-font-size"');
      expect(html).toContain('id="mobile-bottom-bar"');
      expect(html).not.toContain('href="#"');
    }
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
