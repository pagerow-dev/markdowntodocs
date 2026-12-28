import { describe, expect, it, vi, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  EARLY_ACCESS_POLICY_COPY,
  ENTITLEMENT_MATRIX,
} from '../src/licensing';
import {
  copyRichTextToClipboard,
  getCopyShortcutCaption,
} from '../src/clipboard-html';
import {
  detectUnsupportedWordEquations,
  isUnsupportedWordEquation,
} from '../src/omml';

const ROOT = process.cwd();
const DOCS_DIR = path.join(ROOT, 'docs');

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

const EXPECTED_EN_SHORT_DESC =
  'Open local .md files in Chrome and turn Markdown or AI answers into clean Google Docs, Word and PDF. Private, no uploads.';
const EXPECTED_EN_NAME =
  'Markdown Viewer, Editor & Converter to Google Docs, Word & PDF';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Day 3 release v1.0.1: Free/PRO parity, honesty & P1 fixes', () => {
  it('defines ENTITLEMENT_MATRIX with SVG and 2x PNG as Free and Word/Merge/Continuous PDF/3x PNG as PRO', () => {
    const byId = new Map(ENTITLEMENT_MATRIX.map((item) => [item.id, item.tier]));
    expect(byId.get('mermaid-svg')).toBe('free');
    expect(byId.get('mermaid-png-2x')).toBe('free');
    expect(byId.get('google-docs-copy')).toBe('free');
    expect(byId.get('pdf-multipage')).toBe('free');
    expect(byId.get('docx-export')).toBe('pro');
    expect(byId.get('batch-merge')).toBe('pro');
    expect(byId.get('pdf-continuous')).toBe('pro');
    expect(byId.get('headers-footers')).toBe('pro');
    expect(byId.get('quick-styles')).toBe('pro');
    expect(byId.get('doc-accent')).toBe('pro');
    expect(byId.get('mermaid-png-3x')).toBe('pro');

    // Never mark SVG as (PRO) or list SVG inside PRO-only summary across all 54 store listings
    const listingsDir = path.join(ROOT, 'store-listings');
    for (const file of fs.readdirSync(listingsDir)) {
      if (!file.endsWith('.md')) continue;
      const lines = fs.readFileSync(path.join(listingsDir, file), 'utf8').split('\n');
      for (const line of lines) {
        if (/svg/i.test(line)) {
          expect(line, `SVG labeled (PRO) in ${file}: ${line}`).not.toMatch(/SVG[^(\n]{0,45}[(（]\s*PRO\s*[)）]/i);
        }
      }
      if (lines[30]) {
        const proClause = lines[30].split(/[;；。]/)[1] ?? lines[30];
        if (file === 'en.md' || file === 'ja.md') {
          expect(proClause, `SVG still listed in PRO clause in ${file}: ${lines[30]}`).not.toMatch(/\bSVG\b/i);
        } else {
          expect(lines[30], `SVG still listed in PRO summary in ${file}: ${lines[30]}`).not.toMatch(/\bSVG\b/i);
        }
      }
    }

    // Verify docs & studio.html do not claim SVG is PRO
    for (const rel of ALL_SITE_HTML) {
      const html = fs.readFileSync(path.join(DOCS_DIR, rel), 'utf8');
      expect(html, `SVG marked PRO in docs/${rel}`).not.toMatch(/vector\s+SVG\s*\(\s*PRO\s*\)/i);
    }
    const studioHtml = fs.readFileSync(path.join(ROOT, 'studio.html'), 'utf8');
    expect(studioHtml).not.toMatch(/vector\s+SVG\s*\(\s*PRO\s*\)/i);
  });

  it('removes overstated Word equation claims across all HTML (including JSON-LD), studio, llms*.txt, and en.md', () => {
    const bannedPatterns = [
      /every\s+math\s+formula/i,
      /every\s+equation\s+converts\s+into\s+an\s+editable/i,
      /opens\s+every\s+equation\s+as/i,
    ];

    const files = [
      ...ALL_SITE_HTML.map((r) => path.join(DOCS_DIR, r)),
      path.join(DOCS_DIR, 'llms.txt'),
      path.join(DOCS_DIR, 'llms-full.txt'),
      path.join(ROOT, 'studio.html'),
      path.join(ROOT, 'store-listings', 'en.md'),
    ];
    for (const fp of files) {
      const text = fs.readFileSync(fp, 'utf8');
      for (const pat of bannedPatterns) {
        expect(text, `Overstated Word claim (${pat}) in ${fp}`).not.toMatch(pat);
      }
    }
    expect(fs.readFileSync(path.join(DOCS_DIR, 'index.html'), 'utf8')).toContain(
      'Edit supported equations'
    );
    expect(fs.readFileSync(path.join(ROOT, 'studio.html'), 'utf8')).toContain(
      'Edit supported equations'
    );
  });

  it('updates public/_locales/en/messages.json and store-listings/en.md without changing extName or adding "free"', () => {
    const enMsg = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'public', '_locales', 'en', 'messages.json'), 'utf8')
    );
    expect(enMsg.extName.message).toBe(EXPECTED_EN_NAME);
    expect(enMsg.extDescription.message).toBe(EXPECTED_EN_SHORT_DESC);
    expect(enMsg.extDescription.message.length).toBeLessThanOrEqual(132);
    expect(enMsg.extDescription.message).not.toMatch(/\bfree\b/i);

    const enListing = fs.readFileSync(path.join(ROOT, 'store-listings', 'en.md'), 'utf8');
    expect(enListing).toContain(EXPECTED_EN_SHORT_DESC);
    expect(enListing).not.toMatch(/\bfree\b/i);
  });

  it('distinguishes rich vs plain vs failed clipboard copy results', async () => {
    class MockClipboardItem {
      constructor(public readonly data: Record<string, Blob>) {}
    }

    vi.stubGlobal('ClipboardItem', MockClipboardItem);
    vi.stubGlobal('navigator', {
      clipboard: {
        write: vi.fn().mockResolvedValue(undefined),
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    });
    const richRes = await copyRichTextToClipboard('# Hello\n\nWorld');
    expect(richRes).toEqual({ ok: true, mode: 'rich' });

    vi.stubGlobal('navigator', {
      clipboard: {
        write: vi.fn().mockRejectedValue(new Error('HTML write blocked')),
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    });
    const plainRes = await copyRichTextToClipboard('# Hello\n\nWorld');
    expect(plainRes.ok).toBe(true);
    expect(plainRes.mode).toBe('plain');

    vi.stubGlobal('navigator', {
      clipboard: {
        write: vi.fn().mockRejectedValue(new Error('write denied')),
        writeText: vi.fn().mockRejectedValue(new Error('writeText denied')),
      },
    });
    const failedRes = await copyRichTextToClipboard('# Hello\n\nWorld');
    expect(failedRes.ok).toBe(false);
    expect(failedRes.mode).toBe('failed');
  });

  it('detects unsupported Word equations accurately without flagging simple math, supported matrices, currency, or code blocks', () => {
    expect(isUnsupportedWordEquation('\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}')).toBe(false);
    expect(isUnsupportedWordEquation('\\begin{cases} x & x>0 \\\\ 0 & x\\le 0 \\end{cases}')).toBe(false);
    expect(isUnsupportedWordEquation('\\begin{align} a &= b \\\\ c &= d \\end{align}')).toBe(true);
    expect(isUnsupportedWordEquation('\\begin{align*} a &= b \\end{align*}')).toBe(true);
    expect(isUnsupportedWordEquation('\\begin{gather} a = b \\\\ c = d \\end{gather}')).toBe(true);
    expect(isUnsupportedWordEquation('\\frac{a}{b} + \\sqrt{x}')).toBe(false);

    const unsupportedMd = [
      '$$\\begin{align} a &= b \\\\ c &= d \\end{align}$$',
      '\\[\\begin{align*} x &= 1 \\\\ y &= 2 \\end{align*}\\]',
      '$$\\binom{n}{k}$$',
    ].join('\n\n');
    const report = detectUnsupportedWordEquations(unsupportedMd);
    expect(report.count).toBe(3);
    expect(report.samples.length).toBe(3);

    const supportedAndIgnoredMd = [
      'Price is $100 and €50.',
      'Inline $\\frac{a}{b}$ and $\\sqrt{x}$ and $\\sum_{i=1}^n i$ and $\\int_0^1 x\\,dx$.',
      '$$\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}$$',
      '```tex\n$$\\begin{align} a &= b \\end{align}$$\n```',
    ].join('\n\n');
    expect(detectUnsupportedWordEquations(supportedAndIgnoredMd).count).toBe(0);
  });

  it('guards rating trigger against PDF print, plain copy, and demo sessions; adapts shortcut label by OS', () => {
    const studioTs = fs.readFileSync(path.join(ROOT, 'src', 'studio.ts'), 'utf8');
    expect(studioTs).toContain('if (isEphemeralDemoActive || isDemoSessionActive) return;');
    expect(studioTs).not.toMatch(/printCleanDocument\(\);\s*await trackExportSuccess\(\)/);
    expect(studioTs).not.toMatch(/printCleanDocument\(\)\.then\(\(\) => trackExportSuccess\(\)\)/);
    expect(studioTs).toContain("Print dialog opened — choose 'Save as PDF' to save.");
    expect(studioTs).toContain("if (result.mode === 'plain')");

    expect(getCopyShortcutCaption('MacIntel')).toBe('Then ⌘V in your doc');
    expect(getCopyShortcutCaption('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)')).toBe(
      'Then ⌘V in your doc'
    );
    expect(getCopyShortcutCaption('Win32')).toBe('Then Ctrl+V in your doc');
    expect(getCopyShortcutCaption('Linux x86_64')).toBe('Then Ctrl+V in your doc');
  });

  it('publishes Early Access policy copy, uninstall helper note, and ?v=20261227a across HTML and chunks', () => {
    const indexHtml = fs.readFileSync(path.join(DOCS_DIR, 'index.html'), 'utf8');
    const studioHtml = fs.readFileSync(path.join(ROOT, 'studio.html'), 'utf8');
    const uninstallHtml = fs.readFileSync(path.join(DOCS_DIR, 'uninstall.html'), 'utf8');

    expect(EARLY_ACCESS_POLICY_COPY).toBe(
      "PRO is free for everyone during Early Access. No card, no sign-up. We'll announce pricing at least 14 days ahead."
    );
    expect(indexHtml).toContain(EARLY_ACCESS_POLICY_COPY);
    expect(studioHtml).toContain(EARLY_ACCESS_POLICY_COPY);
    expect(indexHtml).toContain(
      'Paste your text, then paste the result into Google Docs or download Word / PDF.'
    );
    expect(uninstallHtml).toContain('https://forms.gle/gJb8syKJEdGC7fV6A');
    expect(uninstallHtml).toContain('opens a separate Google Form.');

    for (const rel of ALL_SITE_HTML) {
      const html = fs.readFileSync(path.join(DOCS_DIR, rel), 'utf8');
      expect(html, `docs/${rel} missing content-hash ?v=`).toMatch(/\?v=[0-9a-f]{8}/);
    }
    const chunksDir = path.join(DOCS_DIR, 'assets', 'chunks');
    for (const file of fs.readdirSync(chunksDir)) {
      if (!file.endsWith('.js')) continue;
      const content = fs.readFileSync(path.join(chunksDir, file), 'utf8');
      if (content.includes('../studio-web.js')) {
        expect(content, `${file} missing content-hash ?v=`).toMatch(/\.\.\/studio-web\.js\?v=[0-9a-f]{8}/);
      }
    }
  });
});
