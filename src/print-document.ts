import {
  DOC_ACCENTS,
  getEffectivePageMm,
  getMarginBoxMm,
  OFFICE_FONTS,
  PAGE_SIZES,
  type DocAccent,
  type DocFont,
  type FontSizePt,
  type LineSpacingOption,
  type PageMargin,
  type PageOrientation,
  type PageSizeOption,
  type PaginationMode,
} from './storage';

export interface PrintDocumentOptions {
  renderedHtml: string;
  docFont: DocFont;
  fontSizePt: FontSizePt;
  pageSize: PageSizeOption;
  orientation?: PageOrientation;
  paginationMode?: PaginationMode;
  pageMargin: PageMargin;
  lineSpacing: LineSpacingOption;
  docAccent?: DocAccent;
  title?: string;
  showDocTitleHeader?: boolean;
  showPageNumbers?: boolean;
  singlePageHeightMm?: number;
  compactTables?: boolean;
}

export function getMarginMm(pageMargin: PageMargin): number {
  return getMarginBoxMm(pageMargin).top;
}

export function computeSinglePageHeightMm(
  contentHeightPx: number,
  pageMargin: PageMargin,
  minHeightMm = 120
): number {
  const m = getMarginBoxMm(pageMargin);
  return Math.max(
    minHeightMm,
    Math.ceil((contentHeightPx * 25.4) / 96 + m.top + m.bottom + 12)
  );
}

function escapeCssContent(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/[\r\n]+/g, ' ')
    .trim();
}

export function buildPrintDocumentHtml(options: PrintDocumentOptions): string {
  const fontMeta = OFFICE_FONTS[options.docFont] ?? OFFICE_FONTS.arial;
  const pageMeta = PAGE_SIZES[options.pageSize] ?? PAGE_SIZES.a4;
  const orientation: PageOrientation = options.orientation ?? 'portrait';
  const paginationMode: PaginationMode = options.paginationMode ?? 'multi-page';
  const m = getMarginBoxMm(options.pageMargin);
  const accentHex = DOC_ACCENTS[options.docAccent ?? 'slate']?.hex ?? '#111827';
  const { widthMm, heightMm } = getEffectivePageMm(options.pageSize, orientation);

  const pageHeightMm =
    paginationMode === 'single-page'
      ? (options.singlePageHeightMm ?? Math.max(heightMm, 420))
      : heightMm;

  const pageSizeRule =
    paginationMode === 'single-page'
      ? `size: ${widthMm}mm ${pageHeightMm}mm;`
      : `size: ${pageMeta.cssPageKeyword} ${orientation};`;

  const multiPageMarginCss =
    options.pageMargin === 'none'
      ? 'margin: 0mm;'
      : options.pageMargin === 'narrow'
        ? 'margin: 12.7mm;'
        : options.pageMargin === 'wide'
          ? 'margin: 25.4mm 50.8mm;'
          : 'margin: 25.4mm;';

  const pageMarginRule =
    paginationMode === 'single-page'
      ? `margin: ${m.top}mm ${m.right}mm ${m.bottom}mm ${m.left}mm;`
      : multiPageMarginCss;

  const topCenterRule =
    options.showDocTitleHeader && options.title && options.title.trim()
      ? `@top-center { content: "${escapeCssContent(options.title)}"; font-size: 9pt; color: #6B7280; }`
      : '@top-center { content: none; }';

  const bottomCenterRule =
    options.showPageNumbers && paginationMode === 'multi-page'
      ? '@bottom-center { content: counter(page) " / " counter(pages); font-size: 9pt; color: #6B7280; }'
      : '@bottom-center { content: none; }';

  const pageBreakRule =
    paginationMode === 'single-page'
      ? 'break-after: auto; page-break-after: auto;'
      : 'break-after: page; page-break-after: always;';

  const css = `
@page {
  ${pageSizeRule}
  ${pageMarginRule}
  @top-left { content: none; }
  ${topCenterRule}
  @top-right { content: none; }
  @bottom-left { content: none; }
  ${bottomCenterRule}
  @bottom-right { content: none; }
}
*, *::before, *::after {
  box-sizing: border-box;
}
html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  background: #FFFFFF !important;
  color: #111827 !important;
  font-family: ${fontMeta.cssStack};
  font-size: ${options.fontSizePt}pt;
  line-height: ${options.lineSpacing};
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.print-sheet,
.document-sheet {
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  border: none;
  background: #FFFFFF;
  color: #111827;
  overflow-wrap: break-word;
  word-wrap: break-word;
}
.print-sheet .table-scroll-wrap,
.document-sheet .table-scroll-wrap {
  overflow: visible !important;
  width: 100% !important;
  max-width: 100% !important;
  margin: 1em 0;
}
.print-sheet .table-scroll-wrap table,
.document-sheet .table-scroll-wrap table {
  margin: 0;
}
.document-sheet h1,
.document-sheet h2,
.document-sheet h3 {
  color: ${accentHex};
  margin: 1.15em 0 0.45em;
  line-height: 1.28;
  font-weight: 700;
  break-after: avoid;
  page-break-after: avoid;
}
.document-sheet h4,
.document-sheet h5,
.document-sheet h6 {
  color: #111827;
  margin: 1.15em 0 0.45em;
  line-height: 1.28;
  font-weight: 700;
  break-after: avoid;
  page-break-after: avoid;
}
.document-sheet h1 {
  font-size: 1.8em;
  padding-bottom: 0.28em;
  border-bottom: 1px solid #CBD5E1;
  margin-top: 0;
}
.document-sheet h2 {
  font-size: 1.45em;
}
.document-sheet h3 {
  font-size: 1.2em;
}
.document-sheet p {
  margin: 0 0 0.85em;
}
.document-sheet a {
  color: ${accentHex};
  text-decoration: underline;
}
.document-sheet mark {
  background-color: #FEF08A;
  color: #111827;
  padding: 1px 4px;
  border-radius: 3px;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.document-sheet ul,
.document-sheet ol {
  margin: 0.5em 0 0.9em;
  padding-left: 1.6em;
}
.document-sheet li {
  margin: 0.25em 0;
}
.document-sheet li input[type='checkbox'] {
  margin-right: 6px;
}
.document-sheet blockquote {
  margin: 1em 0;
  padding: 10px 16px;
  border-left: 4px solid ${accentHex};
  background-color: #F8FAFC;
  color: #334155;
  border-radius: 0 6px 6px 0;
  break-inside: avoid;
  page-break-inside: avoid;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.document-sheet blockquote p:last-child {
  margin-bottom: 0;
}
.document-sheet .md-callout {
  margin: 1em 0;
  padding: 10px 14px;
  border-left: 4px solid ${accentHex};
  background-color: #F8FAFC;
  border-radius: 0 6px 6px 0;
  color: #111827;
  break-inside: avoid;
  page-break-inside: avoid;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.document-sheet .md-callout-note {
  border-left-color: #64748B;
}
.document-sheet .md-callout-warning,
.document-sheet .md-callout-caution {
  border-left-color: #B45309;
}
.document-sheet .md-callout-title {
  font-size: 0.82em;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  margin-bottom: 4px;
  color: ${accentHex};
}
.document-sheet .md-callout-note .md-callout-title {
  color: #475569;
}
.document-sheet .md-callout-warning .md-callout-title,
.document-sheet .md-callout-caution .md-callout-title {
  color: #B45309;
}
.document-sheet .md-callout-body p:last-child {
  margin-bottom: 0;
}
.document-sheet pre {
  margin: 1em 0;
  padding: 12px 14px;
  background-color: #F8FAFC;
  border: 1px solid #CBD5E1;
  border-radius: 6px;
  white-space: pre-wrap;
  word-break: break-word;
  overflow: visible;
  font-family: 'SFMono-Regular', ui-monospace, Menlo, Monaco, Consolas, monospace;
  font-size: 0.88em;
  line-height: 1.5;
  color: #111827;
  break-inside: avoid;
  page-break-inside: avoid;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.document-sheet code {
  font-family: 'SFMono-Regular', ui-monospace, Menlo, Monaco, Consolas, monospace;
  font-size: 0.88em;
  background-color: #F1F5F9;
  color: #111827;
  padding: 2px 5px;
  border-radius: 4px;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.document-sheet pre code {
  background-color: transparent;
  padding: 0;
}
.document-sheet table {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  margin: 1em 0;
  font-size: 0.94em;
  break-inside: auto;
  page-break-inside: auto;
}
.document-sheet thead {
  display: table-header-group;
}
.document-sheet tr,
.document-sheet .katex-display {
  break-inside: avoid;
  page-break-inside: avoid;
}
.document-sheet th,
.document-sheet td {
  overflow-wrap: break-word;
  word-break: normal;
  hyphens: none;
  vertical-align: top;
  border: 1px solid #CBD5E1;
  padding: 8px 12px;
  color: #111827;
}
.document-sheet th {
  background-color: #F1F5F9;
  font-weight: 700;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.document-sheet.compact-tables table {
  table-layout: fixed;
  width: 100%;
  font-size: 0.85em;
}
.document-sheet.compact-tables th,
.document-sheet.compact-tables td {
  padding: 4px 6px;
}
.document-sheet hr {
  border: none;
  border-top: 1px solid #CBD5E1;
  margin: 1.4em 0;
}
.document-sheet img,
.document-sheet svg,
.document-sheet .mermaid,
.document-sheet .mermaid-block {
  max-width: 100%;
  height: auto;
  break-inside: avoid;
  page-break-inside: avoid;
}
.document-sheet .mermaid-block {
  margin: 1em 0;
  text-align: center;
}
.document-sheet .mermaid-status {
  display: none;
}
.document-sheet .md-math-block,
.document-sheet .katex-display {
  margin: 1em 0;
  padding: 8px 10px;
  text-align: center;
  break-inside: avoid;
  page-break-inside: avoid;
}
.document-sheet .md-math-inline {
  display: inline-block;
  vertical-align: middle;
}
.document-sheet .katex-mathml,
.document-sheet math {
  display: inline-math;
  color: #111827;
  font-size: 1.05em;
}
.document-sheet .md-page-break {
  border: none;
  margin: 0;
  height: 0;
  ${pageBreakRule}
}
.document-sheet .md-page-break span {
  display: none;
}
`.trim();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title></title>
  <style>${css}</style>
</head>
<body>
  <article class="print-sheet document-sheet${options.compactTables ? ' compact-tables' : ''}">${options.renderedHtml}</article>
</body>
</html>`;
}
