import { describe, it, expect } from 'vitest';
import {
  computeDocStats,
  computeDocStructure,
  computeSmartPageBreakPositions,
  countMarkdownArtifacts,
  extractHeadings,
  formatMarkdown,
  renderMarkdownToHtml,
  sanitizeRenderedHtml,
  SAMPLE_AI_DOC,
  SAMPLE_PRESETS,
} from '../src/markdown-engine';
import { buildRichTextHtml } from '../src/clipboard-html';
import { buildCleanHtmlSnippet, buildStandaloneHtmlDocument } from '../src/lib/htmlExport';
import { isSimpleInlineFormula, isSimpleSingleVariable } from '../src/omml';
import { OFFICE_FONTS, resolveEffectiveTheme, type DocFont } from '../src/storage';

describe('Markdown Engine & Rich Text Clipboard', () => {
  it('renders GFM tables with alignment, checklists, ==highlight==, callouts, clean code, heading IDs & KaTeX MathML', () => {
    const md =
      `${SAMPLE_AI_DOC}\n\n` +
      '- [x] Check\n\n' +
      '```ts\nconst x = 1;\n```\n\n' +
      '![Icon](data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7Z0xQAAAAASUVORK5CYII=)\n\n' +
      '> [!WARNING]\n> Watch out for edge cases.\n';
    const html = renderMarkdownToHtml(md);
    expect(html).toContain('<h1 id="md-h-0">');
    expect(html).toContain('<table>');
    expect(html).toContain('<thead>');
    expect(html).toContain('<mark>100% locally</mark>');
    expect(html).toContain('md-callout-tip');
    expect(html).toContain('md-callout-warning');
    expect(html).not.toContain('btn-copy-code');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('<pre><code');
    expect(html).toContain('<math');

    const outline = extractHeadings(md);
    expect(outline.length).toBeGreaterThanOrEqual(4);
    expect(outline[0]).toEqual({
      id: 'md-h-0',
      level: 1,
      text: 'Q4 Business & Revenue Report',
    });

    expect(SAMPLE_PRESETS.map((p) => p.id)).toEqual([
      'business-report',
      'university-paper',
      'math-homework',
      'meeting-notes',
      'technical-spec',
    ]);
    expect(SAMPLE_AI_DOC).not.toMatch(/OOXML|OMML|UTF-8 BOM/);
    expect(SAMPLE_AI_DOC).not.toContain('data:image/svg+xml;base64,');
    expect(html).toContain('<img src="data:image/png;base64,');
    expect(html).toContain('<div class="mermaid-block"');
  });

  it('sanitizes dangerous script/event handlers via DOMPurify', () => {
    const dirty = '# Hello\n\n<script>alert(1)</script><img src="x" onerror="alert(2)" />';
    const clean = renderMarkdownToHtml(dirty);
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onerror');
    expect(clean).toContain('<h1 id="md-h-0">Hello</h1>');
  });

  it('does not treat currency ($100) or math inside code blocks as KaTeX', () => {
    const md = 'Price is $100 and code is `$x^2$` and `==notmark==`.\n\n```js\nconst total = "$100";\n```';
    const html = renderMarkdownToHtml(md);
    expect(html).toContain('$100');
    expect(html).not.toContain('<math');
    expect(html).not.toContain('<mark>');
  });

  it('formats raw markdown cleanly without altering fenced code', () => {
    const raw = '#Title\u200B  \r\n\r\n\r\n-   item 1  \r\n```ts\nconst a = 1;  \n```\n';
    const formatted = formatMarkdown(raw);
    expect(formatted).toContain('# Title');
    expect(formatted).toContain('- item 1');
    expect(formatted).not.toContain('\u200B');
    expect(formatted).toContain('const a = 1;  ');
  });

  it('computes accurate word, character, reading time, and document structure stats', () => {
    const stats = computeDocStats('Hello world from Markdown Studio');
    expect(stats.words).toBe(5);
    expect(stats.chars).toBe(32);
    expect(stats.readingMinutes).toBe(1);

    const structure = computeDocStructure(SAMPLE_AI_DOC);
    expect(structure.headings).toBeGreaterThanOrEqual(4);
    expect(structure.tables).toBe(1);
    expect(structure.equations).toBeGreaterThanOrEqual(1);
  });

  it('eliminates KaTeX duplication (no NN or O(N)O(N)) and applies Word/Docs font, pt size & line spacing', () => {
    const md =
      '# Report\n\n- [x] Done\n- [ ] Todo\n\nFor $N$ tokens, complexity is $O(N)$ and ' +
      '$$T = \\frac{N}{t_{\\text{parse}} + t_{\\text{sanitize}}} \\approx 1.4 \\times 10^5 \\text{ tokens/s}$$\n\n' +
      'Highlighted ==key insight==.\n\n' +
      '| Left | Center | Right |\n|:---|:---:|---:|\n| 1 | 2 | 3 |';
    const { html, plainText } = buildRichTextHtml(md, {
      docFont: 'georgia',
      fontSizePt: 12,
      lineSpacing: '1.5',
    });

    expect(html).toContain('Georgia');
    expect(html).toContain('font-size: 12pt');
    expect(html).toContain('line-height: 1.5');
    expect(html).toContain('border-collapse: collapse');
    expect(html).toContain('☑ Done');
    expect(html).toContain('☐ Todo');
    expect(html).toContain('<sup>5</sup>');
    expect(html).toContain('≈');
    expect(html).toContain('×');
    expect(html).toContain('<mark');
    expect(html).toContain('text-align: center');
    expect(html).toContain('text-align: right');
    expect(html).toContain('<i>N</i>');

    // Critical: zero KaTeX MathML duplication
    expect(html).not.toContain('<math');
    expect(html).not.toContain('katex');
    expect(html).not.toContain('\\frac');
    expect(html).not.toContain('$$');
    expect(plainText).toContain('For N tokens, complexity is O(N)');
    expect(plainText).not.toContain('NN');
    expect(plainText).not.toContain('O(N)O(N)');
    expect(plainText).not.toContain('**');
    expect(plainText).not.toContain('###');
    expect(plainText).not.toContain('\\frac');
    expect(plainText).not.toContain('$');
  });

  it('supports 10 office fonts, 3-mode theme helper, and 3x Retina PNG math rendering for complex formulas', () => {
    const fontKeys = Object.keys(OFFICE_FONTS) as DocFont[];
    expect(fontKeys).toHaveLength(10);
    for (const key of fontKeys) {
      expect(OFFICE_FONTS[key].cssStack.length).toBeGreaterThan(5);
      expect(OFFICE_FONTS[key].docxName.length).toBeGreaterThan(3);
    }

    expect(resolveEffectiveTheme('light')).toBe('light');
    expect(resolveEffectiveTheme('dark')).toBe('dark');
    expect(['light', 'dark']).toContain(resolveEffectiveTheme('system'));

    expect(isSimpleSingleVariable('N')).toBe(true);
    expect(isSimpleSingleVariable('\\alpha')).toBe(true);
    expect(isSimpleSingleVariable('x_i')).toBe(false);
    expect(isSimpleSingleVariable('\\frac{N}{2}')).toBe(false);

    expect(isSimpleInlineFormula('N')).toBe(true);
    expect(isSimpleInlineFormula('O(N)')).toBe(true);
    expect(isSimpleInlineFormula('x^2 + a_i')).toBe(true);
    expect(isSimpleInlineFormula('\\frac{N}{2}')).toBe(false);
    expect(isSimpleInlineFormula('\\sqrt{x}')).toBe(false);
    expect(isSimpleInlineFormula('\\sum_{i=1}^n x_i')).toBe(false);

    const { html: navyHtml } = buildRichTextHtml('# Heading\n\n[Docs](https://docs.new)\n\n> Quoted line', {
      docAccent: 'navy',
    });
    expect(navyHtml).toContain('color: #4F46E5');
    expect(navyHtml).toContain('border-left: 4px solid #4F46E5');

    const md =
      'Simple $N$, $O(N)$, $x^2$, $a_i$, complex $\\frac{a}{b}$, and display:\n\n' +
      '$$T = \\frac{N}{t_{parse} + t_{sanitize}}$$';
    const { html } = buildRichTextHtml(md, {
      docFont: 'cambria',
      fontSizePt: 11,
      formulaPngRenderer: (tex, displayMode, fontSizePt) => ({
        dataUrl: `data:image/png;base64,MOCK_${displayMode ? 'BLOCK' : 'INLINE'}_${fontSizePt}`,
        cssWidth: 180,
        cssHeight: 48,
        alt: tex,
      }),
    });

    expect(html).toContain('Cambria');
    expect(html).toContain('>N</i>');
    expect(html).toContain('<i>O</i>(<i>N</i>)');
    expect(html).toContain('<i>x</i><sup>2</sup>');
    expect(html).toContain('<i>a</i><sub><i>i</i></sub>');
    expect(html).not.toContain('font-family: Georgia');
    expect(html).toContain('data:image/png;base64,MOCK_INLINE_11');
    expect(html).toContain('data:image/png;base64,MOCK_BLOCK_11');
    expect(html).toContain('width: 180px');
    expect(html).toContain('height: 48px');
  });

  it('wraps tables on screen, unwraps in Google Docs HTML, protects index columns (# / № / ID), and supports 22/24 pt', () => {
    const md = '| № | Feature | Status |\n|---|---|---|\n| 10 | Auto Margins | Active |\n| 11 | Single-Page PDF | Ready |';
    const previewHtml = renderMarkdownToHtml(md);
    expect(previewHtml).toContain('<div class="table-scroll-wrap"><table>');

    const { html: clip22 } = buildRichTextHtml(md, { docFont: 'arial', fontSizePt: 22 });
    expect(clip22).toContain('font-size: 22pt');
    expect(clip22).not.toContain('table-scroll-wrap');
    expect(clip22).toContain('width: 100%');
    expect(clip22).toContain('white-space: nowrap; min-width: 36px;');

    const { html: clip24 } = buildRichTextHtml(md, { docFont: 'times', fontSizePt: 24 });
    expect(clip24).toContain('font-size: 24pt');
  });

  it('escapes unclosed/dangerous raw HTML tags in prose so trailing document content is never truncated', () => {
    const md = [
      '# Technical Explanation',
      '',
      'First paragraph mentions an unclosed <iframe id="print-frame"> and <table class="print-layout-table"> along with <thead>, <tbody>, <tfoot>, <tr>, and <td>.',
      '',
      'Also mentions <script>console.log(1) and <style>.sheet { color: red; } plus <form><input type="text"> in prose.',
      '',
      '## Section After HTML Tags',
      '',
      'All subsequent paragraphs and tables must survive intact!',
      '',
      '| Item | Status |',
      '|---|---|',
      '| Print Frame | Fixed |',
      '',
      '```html',
      '<iframe id="inside-code"></iframe>',
      '<thead><tr><td>Code cell</td></tr></thead>',
      '```',
      '',
      'Inline code `<thead>` stays code.',
      '',
      'END_OF_DOCUMENT_MARKER',
    ].join('\n');

    const html = renderMarkdownToHtml(md);

    expect(html).toContain('Section After HTML Tags');
    expect(html).toContain('All subsequent paragraphs and tables must survive intact!');
    expect(html).toContain('END_OF_DOCUMENT_MARKER');
    expect(html).toContain('&lt;iframe id="print-frame"&gt;');
    expect(html).toContain('&lt;table class="print-layout-table"&gt;');
    expect(html).toContain('&lt;thead&gt;');
    expect(html).toContain('&lt;tbody&gt;');
    expect(html).toContain('&lt;tfoot&gt;');
    expect(html).toContain('&lt;tr&gt;');
    expect(html).toContain('&lt;td&gt;');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('&lt;style&gt;');
    expect(html).not.toContain('<iframe');
    expect(html).not.toContain('<script');
    // Real GFM pipe table after raw HTML mentions still renders normally
    expect(html).toContain('<div class="table-scroll-wrap"><table>');
    expect(html).toContain('<thead>');
    expect(html).toContain('Print Frame');
    // Code block & inline code stay safely inside <code>
    expect(html).toContain('<code class="language-html">&lt;iframe id="inside-code"&gt;');
    expect(html).toContain('<code>&lt;thead&gt;</code>');
  });

  it('wraps mermaid diagrams for live hydration, embeds PNGs in Google Docs HTML, and counts artifacts accurately', () => {
    const md = [
      '# System Spec :chatgpt-content-reference{index="2"}',
      '',
      'Equation $E = mc^2$ and diagram:',
      '',
      '```mermaid',
      'flowchart LR',
      '  A --> B',
      '```',
    ].join('\n');

    const previewHtml = renderMarkdownToHtml(md);
    expect(previewHtml).toContain('<div class="mermaid-block" data-mermaid-index="0">');

    const summary = countMarkdownArtifacts(md, md.replace(':chatgpt-content-reference{index="2"}', ''));
    expect(summary.equations).toBe(1);
    expect(summary.diagrams).toBe(1);
    expect(summary.cleanedAiArtifacts).toBe(true);

    const pngStub =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7Z0xQAAAAASUVORK5CYII=';
    const { html: richHtml } = buildRichTextHtml(md, {
      preRenderedMedia: {
        mermaidPngs: new Map([
          [
            0,
            {
              dataUrl: pngStub,
              pngBytes: new Uint8Array([1, 2, 3]),
              widthPx: 420,
              heightPx: 210,
              cssWidthPx: 420,
              cssHeightPx: 210,
              alt: 'Mermaid Diagram 1',
            },
          ],
        ]),
        imagePngs: new Map(),
      },
    });
    expect(richHtml).toContain(pngStub);
    expect(richHtml).toContain('alt="Mermaid Diagram 1"');
    expect(richHtml).not.toContain('mermaid-block');
  });

  it('blocks XSS tags, inline event attributes, and unsafe URI schemes across preview, Rich Text, and HTML export', () => {
    const pngUri =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7Z0xQAAAAASUVORK5CYII=';
    const rawHtmlEvil = [
      '<div>',
      '<script>alert(1)</script><style>body{display:none}</style><iframe src="https://evil.test"></iframe>',
      '<object data="x"></object><embed src="x" /><form action="https://evil.test"></form><base href="https://evil.test/" /><meta http-equiv="refresh" content="0" /><link rel="stylesheet" href="x" />',
      '<a href="javascript:alert(1)" onclick="alert(2)" onmouseover="alert(3)" onfocus="alert(4)" autofocus>Bad JS Link</a>',
      '<a href="vbscript:msgbox(1)">Bad VB Link</a>',
      '<img src="data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9ImFsZXJ0KDEpIj48L3N2Zz4=" onerror="alert(5)" onload="alert(6)" />',
      `<a href="https://markdowntodocs.com/">Safe HTTPS</a> <a href="mailto:support@markdowntodocs.com">Safe Mail</a> <a href="#top">Anchor</a>`,
      `<img src="${pngUri}" alt="png" /> <img src="data:image/jpeg;base64,/9j/4AAQ" alt="jpg" /> <img src="data:image/webp;base64,UklGRg==" alt="webp" />`,
      '<input type="checkbox" checked disabled />',
      '</div>',
    ].join('');

    const sanitizedDirect = sanitizeRenderedHtml(rawHtmlEvil);
    expect(sanitizedDirect).toContain('type="checkbox"');

    const xssMarkdown = [
      '# Security Audit',
      '',
      '<script>alert(1)</script><style>body{display:none}</style><iframe src="https://evil.test"></iframe>',
      '[Bad JS](javascript:alert(1)) · [Bad VB](vbscript:msgbox(1))',
      '<a href="https://example.com" onclick="alert(2)" onmouseover="alert(3)" onfocus="alert(4)" autofocus>Link</a>',
      '<img src="data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9ImFsZXJ0KDEpIj48L3N2Zz4=" onerror="alert(5)" onload="alert(6)" />',
      `[Safe HTTPS](https://markdowntodocs.com/) · [Safe Mail](mailto:support@markdowntodocs.com) · [Anchor](#top) · ![OK](${pngUri})`,
      '<img src="data:image/jpeg;base64,/9j/4AAQ" alt="jpg" /> <img src="data:image/webp;base64,UklGRg==" alt="webp" />',
    ].join('\n\n');

    const preview = renderMarkdownToHtml(xssMarkdown);
    const { html: rich } = buildRichTextHtml(xssMarkdown);
    const richBody = rich.split('<body>')[1] || rich;
    const snippet = buildCleanHtmlSnippet(preview);
    const standalone = buildStandaloneHtmlDocument({ renderedHtml: preview, title: 'Audit' });
    const standaloneBody = standalone.split('<body>')[1] || standalone;

    for (const output of [sanitizedDirect, preview, richBody, snippet, standaloneBody]) {
      expect(output).not.toMatch(/<(script|style|iframe|object|embed|form|base|meta|link)\b/i);
      expect(output).not.toMatch(/\bon(error|load|click|mouseover|focus)\b\s*=/i);
      expect(output).not.toContain('autofocus');
      expect(output).not.toMatch(/javascript:/i);
      expect(output).not.toMatch(/vbscript:/i);
      expect(output).not.toContain('data:image/svg+xml;');
      expect(output).toContain('https://markdowntodocs.com/');
      expect(output).toContain('mailto:support@markdowntodocs.com');
      expect(output).toContain('href="#top"');
      expect(output).toContain('data:image/png;base64,');
      expect(output).toContain('data:image/jpeg;base64,');
      expect(output).toContain('data:image/webp;base64,');
    }
  });

  it('computes smart visual page-break positions without slicing through indivisible blocks', () => {
    expect(computeSmartPageBreakPositions(920, 930, [{ top: 500, bottom: 720 }])).toEqual([]);

    const breaks = computeSmartPageBreakPositions(1520, 930, [
      { top: 180, bottom: 380 },
      { top: 860, bottom: 1040 },
    ]);
    expect(breaks).toEqual([852]);
  });

  it('adds aria-label and tabindex="-1" to disabled task-list checkboxes', () => {
    const html = renderMarkdownToHtml('- [x] Done item\n- [ ] Open item');
    expect(html).toContain('aria-label="Completed task"');
    expect(html).toContain('aria-label="Incomplete task"');
    expect((html.match(/tabindex="-1"/g) || []).length).toBe(2);
  });
});
