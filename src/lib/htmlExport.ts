import { sanitizeRenderedHtml } from '../markdown-engine';
import {
  DOC_ACCENTS,
  getEffectivePageMm,
  OFFICE_FONTS,
  type DocAccent,
  type DocFont,
  type FontSizePt,
  type LineSpacingOption,
  type PageOrientation,
  type PageSizeOption,
} from '../storage';

export interface StandaloneHtmlOptions {
  renderedHtml: string;
  title?: string;
  docFont?: DocFont;
  fontSizePt?: FontSizePt;
  lineSpacing?: LineSpacingOption;
  docAccent?: DocAccent;
  pageSize?: PageSizeOption;
  orientation?: PageOrientation;
}

function escHtmlText(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function stripUiHoverControls(html: string): string {
  return html
    .replace(/<div class="mermaid-hover-toolbar"[\s\S]*?<\/div>/gi, '')
    .replace(/<div class="table-hover-toolbar"[\s\S]*?<\/div>/gi, '')
    .replace(/<span class="mermaid-repaired-badge"[\s\S]*?<\/span>/gi, '');
}

/**
 * Returns clean semantic HTML fragment (without preview hover toolbars or scroll wrappers)
 * ready for Copy Clean HTML.
 */
export function buildCleanHtmlSnippet(renderedHtml: string): string {
  let out = stripUiHoverControls(renderedHtml);
  out = out.replace(/<div class="mermaid-status">[\s\S]*?<\/div>/gi, '');
  out = out.replace(/<pre class="mermaid-source">[\s\S]*?<\/pre>/gi, '');
  out = out.replace(/<div class="table-scroll-wrap">\s*(<table>[\s\S]*?<\/table>)\s*<\/div>/gi, '$1');
  return sanitizeRenderedHtml(out, { allowSvg: true }).trim();
}

/**
 * Builds a clean, self-contained HTML document with zero external dependencies,
 * styled with the calm PageRow editorial palette (#FAF9F6 / #1C1C1B) and
 * proportional non-breaking table rules.
 */
export function buildStandaloneHtmlDocument(options: StandaloneHtmlOptions): string {
  const title = (options.title || 'PageRow Document').trim();
  const fontMeta = OFFICE_FONTS[options.docFont ?? 'arial'] ?? OFFICE_FONTS.arial;
  const fontSizePt = options.fontSizePt ?? 11;
  const lineSpacing = options.lineSpacing ?? '1.15';
  const accentHex = DOC_ACCENTS[options.docAccent ?? 'slate']?.hex ?? '#1C1C1B';
  const eff = getEffectivePageMm(options.pageSize ?? 'a4', options.orientation ?? 'portrait');
  const maxWidthPx = Math.round((eff.widthMm * 96) / 25.4);
  const bodyHtml = sanitizeRenderedHtml(stripUiHoverControls(options.renderedHtml), { allowSvg: true });

  const css = `
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  background-color: #FAF9F6;
  color: #1C1C1B;
  font-family: ${fontMeta.cssStack};
  font-size: ${fontSizePt}pt;
  line-height: ${lineSpacing};
  -webkit-font-smoothing: antialiased;
}
.pagerow-shell {
  padding: 32px 20px 56px;
}
.pagerow-sheet {
  max-width: ${maxWidthPx}px;
  margin: 0 auto;
  padding: 46px 56px;
  background-color: #FFFFFF;
  border: 1px solid #E7E4DC;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(28, 28, 27, 0.04);
  overflow-wrap: break-word;
}
.pagerow-sheet h1, .pagerow-sheet h2, .pagerow-sheet h3 {
  color: ${accentHex};
  margin: 1.2em 0 0.45em;
  line-height: 1.28;
  font-weight: 700;
}
.pagerow-sheet h1 {
  font-size: 1.8em;
  padding-bottom: 0.28em;
  border-bottom: 1px solid #E7E4DC;
  margin-top: 0;
}
.pagerow-sheet h2 {
  font-size: 1.45em;
  padding-bottom: 0.22em;
  border-bottom: 1px solid #E7E4DC;
}
.pagerow-sheet h3 { font-size: 1.2em; }
.pagerow-sheet p { margin: 0 0 0.85em; }
.pagerow-sheet a { color: ${accentHex}; text-decoration: underline; }
.pagerow-sheet mark {
  background-color: #FEF08A;
  color: #1C1C1B;
  padding: 1px 4px;
  border-radius: 3px;
}
.pagerow-sheet ul, .pagerow-sheet ol {
  margin: 0.5em 0 0.9em;
  padding-left: 1.6em;
}
.pagerow-sheet li { margin: 0.25em 0; }
.pagerow-sheet blockquote, .pagerow-sheet .md-callout {
  margin: 1em 0;
  padding: 10px 16px;
  border-left: 3px solid ${accentHex};
  background-color: #FAF9F6;
  color: #575550;
  border-radius: 0 6px 6px 0;
}
.pagerow-sheet .md-callout-title {
  font-size: 0.82em;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  margin-bottom: 4px;
  color: ${accentHex};
}
.pagerow-sheet pre {
  margin: 1em 0;
  padding: 12px 14px;
  background-color: #F3F1EC;
  border: 1px solid #E7E4DC;
  border-radius: 6px;
  overflow-x: auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.88em;
  line-height: 1.5;
}
.pagerow-sheet code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.88em;
  background-color: #F3F1EC;
  padding: 2px 5px;
  border-radius: 4px;
}
.pagerow-sheet pre code { background: transparent; padding: 0; }
.pagerow-sheet .table-scroll-wrap {
  width: 100%;
  overflow-x: auto;
  margin: 1em 0;
}
.pagerow-sheet table {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: 0.94em;
}
.pagerow-sheet th, .pagerow-sheet td {
  border: 1px solid #D6D2C7;
  padding: 8px 12px;
  overflow-wrap: break-word;
  word-break: normal;
  hyphens: none;
  vertical-align: top;
}
.pagerow-sheet th {
  background-color: #F3F1EC;
  font-weight: 700;
}
.pagerow-sheet img, .pagerow-sheet svg { max-width: 100%; height: auto; }
.pagerow-sheet .mermaid-block {
  margin: 1.1em 0;
  padding: 12px;
  border: 1px solid #E7E4DC;
  border-radius: 8px;
  background-color: #FAF9F6;
  text-align: center;
}
.pagerow-sheet .mermaid-status, .pagerow-sheet .mermaid-source { display: none; }
.pagerow-sheet .md-math-block { margin: 1em 0; text-align: center; }
.pagerow-sheet .md-page-break {
  border: none;
  border-top: 1px dashed #D6D2C7;
  margin: 1.5em 0;
  text-align: center;
}
.pagerow-sheet .md-page-break span { display: none; }
@media (max-width: 720px) {
  .pagerow-shell { padding: 14px 10px 32px; }
  .pagerow-sheet { padding: 24px 20px; }
}
@media print {
  body, .pagerow-shell, .pagerow-sheet {
    background: #FFFFFF;
    padding: 0;
    border: none;
    box-shadow: none;
    max-width: none;
  }
  .pagerow-sheet .md-page-break {
    border: none;
    margin: 0;
    height: 0;
    break-after: page;
    page-break-after: always;
  }
}
`.trim();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="generator" content="PageRow (markdowntodocs.com)" />
  <title>${escHtmlText(title)}</title>
  <style>${css}</style>
</head>
<body>
  <div class="pagerow-shell">
    <article class="pagerow-sheet">${bodyHtml}</article>
  </div>
</body>
</html>`;
}
