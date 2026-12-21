import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { strFromU8, unzipSync } from 'fflate';
import { cleanAiArtifacts, isExportedHtmlPayload, normalizeMermaidSyntax } from '../src/ai-cleaner';
import { buildRichTextHtml } from '../src/clipboard-html';
import { generateDocxBytes } from '../src/docx-export';
import { buildCleanHtmlSnippet, buildStandaloneHtmlDocument } from '../src/lib/htmlExport';
import { repairMermaidCode } from '../src/lib/mediaExport';
import { generateXlsxBytes, matrixToCsv, matrixToTsv } from '../src/lib/tableExport';
import {
  applyProportionalTableLayoutToHtml,
  computeProportionalColumnWidths,
  computeSmartColumnWidths,
} from '../src/lib/tableLayout';
import { renderMarkdownToHtml } from '../src/markdown-engine';
import { buildPrintDocumentHtml } from '../src/print-document';
import { getShareUrl } from '../src/share';

const ROOT = path.resolve(__dirname, '..');

describe('Studio Polish, Smart Tables, Preserved Dark Mode & markdowntodocs.com Hub', () => {
  it('computes bounded smart column widths (12%..40%, sum 100%) and disables mid-word breaking across Preview, Clipboard, PDF & DOCX', () => {
    const pcts = computeSmartColumnWidths({
      headers: ['#', 'Component', 'Detailed Architectural Explanation'],
      rows: [
        ['1', 'Lexer', 'Linear pass preserving fenced code blocks, math, and tables cleanly across exports.'],
        ['2', 'Bridge', 'Sanitizes HTML and builds proportional fixed-width table columns for Google Docs & Word.'],
      ],
    });
    expect(pcts).toHaveLength(3);
    expect(pcts.reduce((a, b) => a + b, 0)).toBe(100);
    for (const p of pcts) {
      expect(p).toBeGreaterThanOrEqual(12);
      expect(p).toBeLessThanOrEqual(40);
    }
    expect(pcts[2]).toBeGreaterThan(pcts[0]);

    const layout = computeProportionalColumnWidths(
      ['#', 'Feature', 'Notes'],
      [['1', 'Tables', 'Причина различия между колонками без разрыва слов по буквам.']],
      9000
    );
    expect(layout.compactCols).toEqual([true, false, false]);
    expect(layout.twips.reduce((a, b) => a + b, 0)).toBe(9000);

    const previewHtml = applyProportionalTableLayoutToHtml(
      '<table><thead><tr><th>№</th><th>Параметр</th><th>Причина различия</th></tr></thead><tbody><tr><td>1</td><td>Width</td><td>Длинное описание без разрыва слов</td></tr></tbody></table>'
    );
    expect(previewHtml).toContain('<colgroup>');
    expect(previewHtml).toContain('<col style="width:');

    const { html: richHtml } = buildRichTextHtml(
      '| # | Feature | Причина различия |\n|---|---|---|\n| 1 | Grid | Содержимое ячейки |',
      { docFont: 'arial', fontSizePt: 11, lineSpacing: '1.15', docAccent: 'slate' }
    );
    expect(richHtml).toContain('<colgroup>');
    expect(richHtml).toContain('overflow-wrap: break-word; word-break: normal;');
    expect(richHtml).not.toContain('overflow-wrap: anywhere');

    const printHtml = buildPrintDocumentHtml({
      renderedHtml: renderMarkdownToHtml('| A | B |\n|---|---|\n| 1 | Причина различия |'),
      docFont: 'arial',
      fontSizePt: 11,
      pageSize: 'a4',
      orientation: 'portrait',
      paginationMode: 'multi-page',
      pageMargin: 'normal',
      lineSpacing: '1.15',
      docAccent: 'slate',
      singlePageHeightMm: 297,
    });
    expect(printHtml).toContain('<colgroup>');
    expect(printHtml).toContain('word-break: normal;');
    expect(printHtml).not.toContain('overflow-wrap: anywhere');

    const docxBytes = generateDocxBytes(
      '| # | Причина различия |\n|---|---|\n| 1 | Длинное значение внутри таблицы |',
      { pageSize: 'a4', orientation: 'landscape', pageMargin: 'narrow' }
    );
    const unzipped = unzipSync(docxBytes);
    const docXml = strFromU8(unzipped['word/document.xml']);
    expect(docXml).toContain('<w:gridCol w:w="');
    expect(docXml).toContain('<w:tcW w:w="');
  });

  it('soft-repairs AI Mermaid syntax inside ```mermaid blocks without touching prose or TS code', () => {
    const brokenAiMd = [
      'Here is prose with (parens) that must stay intact.',
      '',
      '```mermaid',
      'flowchart',
      '  A[Start Step (v2)] → B(Validate Input (UTF-8))',
      '  B --> C{Check: OK/Fail?}',
      '  subgraph Pipeline',
      '    C --> D[Done]',
      '```',
      '',
      '```ts',
      'const fn = (x: number) => x + 1;',
      '```',
    ].join('\n');

    const cleaned = cleanAiArtifacts(brokenAiMd);
    expect(cleaned).toContain('Here is prose with (parens) that must stay intact.');
    expect(cleaned).toContain('const fn = (x: number) => x + 1;');
    expect(cleaned).toContain('flowchart TD');
    expect(cleaned).toContain('A["Start Step (v2)"]');
    expect(cleaned).toContain('B("Validate Input (UTF-8)")');
    expect(cleaned).toContain('C{"Check: OK/Fail?"}');
    expect(cleaned).toContain('\nend\n```');

    const fixedDirect = normalizeMermaidSyntax('graph\n  N1[Node (A)] --> N2{Decide: X/Y}');
    expect(fixedDirect).toContain('graph TD');
    expect(fixedDirect).toContain('N1["Node (A)"]');
    expect(fixedDirect).toContain('N2{"Decide: X/Y"}');
    expect(repairMermaidCode('flowchart\n  A[Step (1)] --> B[Step (2)]')).toContain('A["Step (1)"]');
  });

  it('builds CSV, TSV and XLSX table exports cleanly', () => {
    const matrix = [
      ['Item', 'Notes', 'Score'],
      ['Alpha, v1', 'Contains "quotes"', '98.5'],
      ['Beta', 'Line two', '42'],
    ];

    const csv = matrixToCsv(matrix);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('"Alpha, v1"');
    expect(csv).toContain('"Contains ""quotes"""');

    const tsv = matrixToTsv(matrix);
    expect(tsv).toContain('Item\tNotes\tScore');
    expect(tsv).toContain('Beta\tLine two\t42');

    const xlsxBytes = generateXlsxBytes(matrix, 'Telemetry');
    const entries = unzipSync(xlsxBytes);
    expect(entries['[Content_Types].xml']).toBeDefined();
    expect(entries['xl/workbook.xml']).toBeDefined();
    expect(entries['xl/styles.xml']).toBeDefined();
    expect(entries['xl/worksheets/sheet1.xml']).toBeDefined();
  });

  it('builds clean HTML snippets and self-contained standalone HTML documents', () => {
    const rawPreview =
      '<h1>Summary</h1><div class="table-scroll-wrap"><table><thead><tr><th>A</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table><div class="table-hover-toolbar"><button>CSV</button></div></div><div class="mermaid-hover-toolbar"><button>PNG</button></div>';

    const snippet = buildCleanHtmlSnippet(rawPreview);
    expect(snippet).toContain('<h1>Summary</h1>');
    expect(snippet).toContain('<table><thead><tr><th>A</th></tr></thead>');
    expect(snippet).not.toContain('table-scroll-wrap');
    expect(snippet).not.toContain('table-hover-toolbar');
    expect(snippet).not.toContain('mermaid-hover-toolbar');

    const full = buildStandaloneHtmlDocument({
      renderedHtml: rawPreview,
      title: 'Q4 Report',
      docFont: 'georgia',
      fontSizePt: 12,
      lineSpacing: '1.5',
      docAccent: 'slate',
      pageSize: 'a4',
      orientation: 'portrait',
    });
    expect(full).toContain('<title>Q4 Report</title>');
    expect(full).toContain('overflow-wrap: break-word;');
    expect(full).not.toContain('mermaid-hover-toolbar');
  });

  it('verifies full studio title, 3-tier buttons, preserved Dark Mode & More menu, Document Accent in PRO, Outline, Zoom stage, and markdowntodocs.com hub', () => {
    expect(getShareUrl()).toContain('https://markdowntodocs.com/');

    const studioHtml = fs.readFileSync(path.join(ROOT, 'studio.html'), 'utf8');
    expect(studioHtml).toContain('Markdown Viewer, Editor &amp; Converter to Google Docs, Word &amp; PDF');
    expect(studioHtml).toContain('markdowntodocs.com');
    expect(studioHtml).not.toContain('PageRow');
    expect(studioHtml).toContain('btn-key-paste');
    expect(studioHtml).toContain('btn-tier2');
    expect(studioHtml).toContain('btn-tier3');
    expect(studioHtml).toContain('btn-utility');
    expect(studioHtml).toContain('header-divider');
    expect(studioHtml).toContain('id="btn-help"');
    expect(studioHtml).toContain('id="btn-plan-badge"');
    expect(studioHtml).toContain('id="btn-local-setup"');
    expect(studioHtml).toContain('id="btn-copy-share-link"');
    expect(studioHtml).toContain('id="doc-accent-row"');
    expect(studioHtml).toContain('#C62828');
    expect(studioHtml).toContain('#4F46E5');
    expect(studioHtml).toContain('#059669');
    expect(studioHtml).toContain('#1E293B');
    expect(studioHtml).toContain('Styles, Document Accent &amp; High-res (3x)');
    expect(studioHtml).toContain('id="btn-format-menu"');
    expect(studioHtml).toContain('id="format-menu-popover"');
    expect(studioHtml).toContain('id="btn-clear"');
    expect(studioHtml).toContain('id="btn-outline-menu"');
    expect(studioHtml).toContain('id="outline-menu-popover"');
    expect(studioHtml).toContain('id="btn-find"');
    expect(studioHtml).toContain('id="btn-font-picker"');
    expect(studioHtml).toContain('id="btn-size-picker"');
    expect(studioHtml).toContain('id="outline-list"');
    expect(studioHtml).toContain('id="sheet-stage"');
    expect(studioHtml).toContain('id="btn-zoom-out"');
    expect(studioHtml).toContain('id="btn-zoom-auto"');
    expect(studioHtml).toContain('id="btn-zoom-in"');
    expect(studioHtml).toContain('id="copy-landscape-hint"');
    expect(studioHtml).toContain('id="mermaid-zoom-modal"');
    expect(studioHtml).not.toContain('wide-table-banner');
    expect(studioHtml).not.toMatch(/webutilitystudio/i);

    const studioCss = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'studio.css'), 'utf8');
    expect(studioCss).toContain('.btn-key-paste');
    expect(studioCss).toContain('.btn-key-action');
    expect(studioCss).toContain('.btn-utility');
    expect(studioCss).toContain('.preview-float-toolbar');
    expect(studioCss).toContain('.mermaid-bg-toggle');
    expect(studioCss).toContain('[data-theme=\'dark\'] .pro-tag');
    expect(studioCss).toContain('.sheet-stage');
    expect(studioCss).toContain('minmax(0, 1fr)');
    expect(studioCss).toContain('backdrop-filter: blur(4px)');

    const docsIndex = fs.readFileSync(path.join(ROOT, 'docs', 'index.html'), 'utf8');
    expect(docsIndex).toContain('PageRow');
    expect(docsIndex).toContain('./assets/studio-web.js');
    expect(docsIndex).toContain('./assets/studio-web.css');
    expect(docsIndex).toContain('id="btn-copy-rich"');
    expect(docsIndex).toContain('id="btn-download-docx"');
    expect(docsIndex).toContain('id="btn-download-pdf"');
    expect(docsIndex).toContain('id="btn-merge-files"');
    expect(docsIndex).toContain('id="btn-paste-ai"');
    expect(docsIndex).toContain('id="btn-format-menu"');
    expect(docsIndex).toContain('id="btn-clear"');
    expect(docsIndex).toContain('id="btn-outline-menu"');
    expect(docsIndex).toContain('id="btn-find"');
    expect(docsIndex).toContain('id="btn-font-picker"');
    expect(docsIndex).toContain('id="btn-size-picker"');
    expect(docsIndex).toContain('id="outline-list"');
    expect(docsIndex).toContain('id="btn-zoom-auto"');
    expect(docsIndex).toContain('id="mermaid-zoom-modal"');
    expect(docsIndex).toContain('id="mobile-pane-switcher"');
    expect(docsIndex).toContain('./markdown-to-google-docs/');
    expect(docsIndex).toContain('./mermaid-to-png/');
    expect(docsIndex).not.toMatch(/webutilitystudio|zoronext/i);

    const llmsTxt = fs.readFileSync(path.join(ROOT, 'docs', 'llms.txt'), 'utf8');
    expect(llmsTxt).toContain('PageRow');
    expect(llmsTxt).toContain('support@markdowntodocs.com');
    expect(llmsTxt).not.toMatch(/webutilitystudio/i);
  });

  it('detects exported HTML payloads so editor Markdown is never overwritten', () => {
    const cleanHtmlDump =
      '<h1 id="md-h-1">Architecture</h1><div class="md-mermaid-block"><svg id="md_mmd_2"></svg></div>';
    expect(isExportedHtmlPayload(cleanHtmlDump)).toBe(true);

    const escapedDump = '&lt;h1 id="md-h-1"&gt;Title&lt;/h1&gt;&lt;svg id="md_mmd_2"&gt;&lt;/svg&gt;';
    expect(isExportedHtmlPayload(escapedDump)).toBe(true);

    const standaloneHtml = '<!DOCTYPE html><html lang="en"><head></head><body><main>hi</main></body></html>';
    expect(isExportedHtmlPayload(standaloneHtml)).toBe(true);

    const validMarkdown = '# Heading\n\n```html\n<div>example</div>\n```\n\n| A | B |\n|---|---|\n| 1 | 2 |\n';
    expect(isExportedHtmlPayload(validMarkdown)).toBe(false);
  });
});
