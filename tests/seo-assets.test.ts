import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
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
    ];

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
  });

  it('verifies GitHub Pages kit completeness & JSON-LD schemas', () => {
    const requiredDocs = [
      'index.html',
      'privacy.html',
      'PRIVACY.md',
      'uninstall.html',
      'llms.txt',
      'robots.txt',
      'sitemap.xml',
      'cws-submission-checklist.md',
    ];
    for (const f of requiredDocs) {
      expect(fs.existsSync(path.join(ROOT, 'docs', f))).toBe(true);
    }

    const indexHtml = fs.readFileSync(path.join(ROOT, 'docs', 'index.html'), 'utf8');
    expect(indexHtml).toContain('"@type": "SoftwareApplication"');
    expect(indexHtml).toContain('"@type": "FAQPage"');
    expect(indexHtml).toContain('https://www.youtube.com/@webutilitystudio');
    expect(indexHtml).toContain('https://markdowntodocs.com/');
    expect(indexHtml).toContain('Turn Markdown and AI responses into polished documents');
    expect(indexHtml).toContain('Why not just native Google Docs Markdown?');
    expect(indexHtml).toContain('AI Report &amp; Equations');
    expect(indexHtml).toContain('Wide 10-Column Table');
    expect(indexHtml).toContain('DeepSeek / Kimi Math');
    expect(indexHtml).toContain('DeepSeek');
    expect(indexHtml).toContain('Kimi');

    const chatgptGuide = fs.readFileSync(
      path.join(ROOT, 'docs', 'chatgpt-to-google-docs.html'),
      'utf8'
    );
    expect(chatgptGuide).toContain('https://markdowntodocs.com/chatgpt-to-google-docs.html');
    expect(chatgptGuide).toContain('Why not just native Google Docs Markdown?');

    const sitemap = fs.readFileSync(path.join(ROOT, 'docs', 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain('https://markdowntodocs.com/');
  });

  it('verifies content.ts does not import docx-export or fflate and studio.ts avoids noopener on welcome.html', () => {
    const contentTs = fs.readFileSync(path.join(ROOT, 'src', 'content.ts'), 'utf8');
    expect(contentTs).not.toContain('docx-export');
    expect(contentTs).not.toContain('fflate');

    const studioTs = fs.readFileSync(path.join(ROOT, 'src', 'studio.ts'), 'utf8');
    expect(studioTs).toContain("chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') })");
    expect(studioTs).not.toContain("'noopener'");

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
