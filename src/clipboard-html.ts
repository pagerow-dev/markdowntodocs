import { cleanAiArtifacts } from './ai-cleaner';
import { renderMarkdownToHtml, sanitizeRenderedHtml } from './markdown-engine';
import { isSimpleInlineFormula, isSimpleSingleVariable, latexToRichHtml, parseLatexAst } from './omml';
import { renderFormulaToRetinaPng, type FormulaPngRenderer } from './math-png';
import type { PreparedDocumentMedia } from './lib/mediaExport';
import { computeSmartColumnWidths, computeProportionalColumnWidths } from './lib/tableLayout';
import {
  DOC_ACCENTS,
  OFFICE_FONTS,
  type DocAccent,
  type DocFont,
  type FontSizePt,
  type LineSpacingOption,
} from './storage';

const PALETTE = {
  textColor: '#0F172A',
  mutedColor: '#475569',
  accentColor: '#C62828',
  borderColor: '#CBD5E1',
  codeBg: '#F1F5F9',
  tableHeaderBg: '#F8FAFC',
  quoteBorder: '#C62828',
  quoteBg: '#F8FAFC',
};

function escAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function getAlignment(el: Element): string {
  const alignAttr = el.getAttribute('align');
  if (alignAttr) return alignAttr;
  const styleAttr = el.getAttribute('style') || '';
  const m = styleAttr.match(/text-align:\s*(left|center|right)/i);
  return m ? m[1].toLowerCase() : 'left';
}

function renderSimpleVarHtml(tex: string): string {
  const ast = parseLatexAst(tex);
  const txt = ast.type === 'run' ? ast.text : tex.trim();
  const escaped = txt.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<i>${escaped}</i>`;
}

function styleElements(
  container: HTMLElement,
  fontFamily: string,
  fontSizePt: FontSizePt,
  lineSpacing: LineSpacingOption,
  accentHex: string
): void {
  const s = PALETTE;

  container.setAttribute(
    'style',
    `font-family: ${fontFamily}; color: ${s.textColor}; font-size: ${fontSizePt}pt; line-height: ${lineSpacing};`
  );

  // Unwrap .md-math-inline / .md-math-block wrappers cleanly preserving all child nodes
  container.querySelectorAll('.md-math-block, .md-math-inline').forEach((mathEl) => {
    if (mathEl.childNodes.length > 0) {
      mathEl.replaceWith(...Array.from(mathEl.childNodes));
    }
  });

  container.querySelectorAll('.md-page-break').forEach((el) => el.remove());

  const headingScales: Record<string, number> = {
    H1: 1.8,
    H2: 1.45,
    H3: 1.22,
    H4: 1.08,
    H5: 1.0,
    H6: 0.95,
  };

  container.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((el) => {
    const pt = Math.round(fontSizePt * (headingScales[el.tagName] || 1.1) * 10) / 10;
    const isMajor = el.tagName === 'H1' || el.tagName === 'H2' || el.tagName === 'H3';
    const headingColor = isMajor ? accentHex : s.textColor;
    const borderBottom =
      el.tagName === 'H1' || el.tagName === 'H2'
        ? `border-bottom: 1px solid ${s.borderColor}; padding-bottom: 4px;`
        : '';
    el.setAttribute(
      'style',
      `font-family: ${fontFamily}; font-size: ${pt}pt; font-weight: 700; color: ${headingColor}; margin: 14px 0 6px 0; line-height: 1.3; ${borderBottom}`
    );
  });

  container.querySelectorAll('p').forEach((el) => {
    el.setAttribute(
      'style',
      `margin: 0 0 9px 0; color: ${s.textColor}; line-height: ${lineSpacing};`
    );
  });

  container.querySelectorAll('mark').forEach((el) => {
    el.setAttribute('style', `background-color: #FEF08A; color: #0F172A; padding: 1px 3px; border-radius: 3px;`);
  });

  container.querySelectorAll('a').forEach((el) => {
    el.setAttribute('style', `color: ${accentHex}; text-decoration: underline;`);
  });

  container.querySelectorAll('ul, ol').forEach((el) => {
    el.setAttribute('style', `margin: 6px 0 10px 0; padding-left: 24px; color: ${s.textColor};`);
  });

  container.querySelectorAll('li').forEach((el) => {
    const checkbox = el.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
    if (checkbox) {
      const symbol = document.createTextNode(checkbox.checked ? '☑' : '☐');
      checkbox.replaceWith(symbol);
    }
    el.setAttribute('style', `margin: 3px 0; line-height: ${lineSpacing};`);
  });

  container.querySelectorAll('blockquote').forEach((el) => {
    el.setAttribute(
      'style',
      `margin: 12px 0; padding: 8px 14px; border-left: 4px solid ${accentHex}; background-color: ${s.quoteBg}; color: ${s.mutedColor};`
    );
  });

  container.querySelectorAll('.md-callout').forEach((el) => {
    const isWarn = el.classList.contains('md-callout-warning') || el.classList.contains('md-callout-caution');
    const border = isWarn ? '#B45309' : accentHex;
    const bg = isWarn ? '#FFFBEB' : s.quoteBg;
    el.setAttribute(
      'style',
      `margin: 12px 0; padding: 10px 14px; border-left: 4px solid ${border}; background-color: ${bg}; color: ${s.textColor}; border-radius: 4px;`
    );
    const titleEl = el.querySelector('.md-callout-title');
    if (titleEl) {
      titleEl.setAttribute('style', `font-weight: 700; color: ${border}; margin-bottom: 4px;`);
    }
  });

  container.querySelectorAll('pre').forEach((el) => {
    el.setAttribute(
      'style',
      `margin: 12px 0; padding: 12px 14px; background-color: ${s.codeBg}; border: 1px solid ${s.borderColor}; border-radius: 6px; font-family: 'Courier New', Consolas, monospace; font-size: 9.5pt; line-height: 1.5; white-space: pre-wrap; color: ${s.textColor};`
    );
  });

  container.querySelectorAll('code').forEach((el) => {
    if (el.parentElement?.tagName === 'PRE') {
      el.setAttribute(
        'style',
        `font-family: 'Courier New', Consolas, monospace; font-size: 9.5pt; background-color: transparent;`
      );
    } else {
      el.setAttribute(
        'style',
        `font-family: 'Courier New', Consolas, monospace; font-size: 9.5pt; background-color: ${s.codeBg}; padding: 1px 4px; border-radius: 3px; color: ${s.textColor};`
      );
    }
  });

  container.querySelectorAll('.table-scroll-wrap').forEach((wrap) => {
    const table = wrap.querySelector('table');
    if (table) {
      wrap.replaceWith(table);
    }
  });

  const cellFontPt = Math.max(9.5, fontSizePt - 0.5);
  container.querySelectorAll('table').forEach((table) => {
    const smartPercentages = computeSmartColumnWidths(table as HTMLTableElement);
    const allRows = Array.from(table.querySelectorAll('tr'));
    const firstRowCells = allRows[0] ? Array.from(allRows[0].querySelectorAll('th, td')) : [];
    const hasHeader = firstRowCells.some((c) => c.tagName === 'TH');
    const headers = hasHeader
      ? firstRowCells.map((c) => (c.textContent || '').trim())
      : [];
    const bodyRows = (hasHeader ? allRows.slice(1) : allRows).map((tr) =>
      Array.from(tr.querySelectorAll('th, td')).map((c) => (c.textContent || '').trim())
    );
    const layout = computeProportionalColumnWidths(headers, bodyRows);

    table.querySelectorAll('colgroup').forEach((cg) => cg.remove());
    const colgroup = document.createElement('colgroup');
    for (const pct of smartPercentages) {
      const col = document.createElement('col');
      col.setAttribute('style', `width: ${pct}%;`);
      colgroup.appendChild(col);
    }
    table.prepend(colgroup);

    table.setAttribute(
      'style',
      `border-collapse: collapse; table-layout: fixed; width: 100%; margin: 12px 0; font-size: ${cellFontPt}pt;`
    );

    const indexCols = new Set<number>();
    const headerCells = table.querySelectorAll('thead tr:first-child th, tr:first-child th');
    headerCells.forEach((th, idx) => {
      const label = (th.textContent || '').trim();
      if (/^(№|#|id|no\.?)$/i.test(label)) {
        indexCols.add(idx);
      }
    });

    table.querySelectorAll('tr').forEach((tr) => {
      const cells = tr.querySelectorAll('th, td');
      cells.forEach((cell, colIdx) => {
        const align = getAlignment(cell);
        const colPct = smartPercentages[colIdx];
        const widthCss = colPct ? ` width: ${colPct}%;` : '';
        const wrapCss = ' overflow-wrap: break-word; word-break: normal; hyphens: none; vertical-align: top;';
        const nowrapCss =
          indexCols.has(colIdx) || layout.compactCols[colIdx]
            ? ' white-space: nowrap; min-width: 36px;'
            : '';
        if (cell.tagName === 'TH') {
          cell.setAttribute(
            'style',
            `border: 1px solid ${s.borderColor}; background-color: ${s.tableHeaderBg}; padding: 7px 10px; text-align: ${align}; font-weight: 700; color: ${s.textColor};${widthCss}${wrapCss}${nowrapCss}`
          );
        } else {
          cell.setAttribute(
            'style',
            `border: 1px solid ${s.borderColor}; padding: 7px 10px; text-align: ${align}; color: ${s.textColor};${widthCss}${wrapCss}${nowrapCss}`
          );
        }
      });
    });
  });

  container.querySelectorAll('hr').forEach((el) => {
    el.setAttribute('style', `border: none; border-top: 1px solid ${s.borderColor}; margin: 16px 0;`);
  });
}

export interface BuildRichTextOptions {
  docFont?: DocFont;
  fontSizePt?: FontSizePt;
  lineSpacing?: LineSpacingOption;
  docAccent?: DocAccent;
  stripSourceLinks?: boolean;
  formulaPngRenderer?: FormulaPngRenderer;
  preRenderedMedia?: PreparedDocumentMedia;
}

export function prepareMarkdownForRichCopy(
  markdown: string,
  stripSourceLinks = false
): string {
  return cleanAiArtifacts(markdown, { stripSourceLinks });
}

export function buildRichTextHtml(
  markdown: string,
  options: BuildRichTextOptions = {}
): { html: string; plainText: string } {
  const cleanedMarkdown = prepareMarkdownForRichCopy(
    markdown,
    Boolean(options.stripSourceLinks)
  );
  const docFont = options.docFont || 'arial';
  const fontSizePt = options.fontSizePt || 11;
  const lineSpacing = options.lineSpacing || '1.15';
  const accentHex = DOC_ACCENTS[options.docAccent ?? 'slate']?.hex ?? '#111827';
  const pngRenderer = options.formulaPngRenderer ?? renderFormulaToRetinaPng;

  const plainMap = new Map<string, string>();
  let eqCounter = 0;

  const clipboardMathRenderer = (tex: string, displayMode: boolean): string => {
    if (!displayMode && /^-?\d+(?:\.\d+)?$/.test(tex.trim())) {
      return tex.trim();
    }
    if (!displayMode && isSimpleSingleVariable(tex)) {
      return renderSimpleVarHtml(tex);
    }
    const rich = latexToRichHtml(tex, displayMode);
    if (!displayMode && isSimpleInlineFormula(tex)) {
      return rich.html;
    }
    const png = pngRenderer(tex, displayMode, fontSizePt);
    if (png) {
      const marker = `eq-${eqCounter++}`;
      plainMap.set(marker, rich.plain);
      const valignCss = displayMode
        ? 'vertical-align: middle;'
        : `vertical-align: -${png.baselineOffsetPx ?? 0}px;`;
      const imgTag = `<img src="${escAttr(png.dataUrl)}" alt="${escAttr(png.alt)}" data-eq-id="${marker}" style="${valignCss} height: ${png.cssHeight}px; width: ${png.cssWidth}px;" />`;
      if (displayMode) {
        return `<div style="margin: 10px 0; text-align: center;">${imgTag}</div>`;
      }
      return imgTag;
    }
    return rich.html;
  };

  const rawHtml = renderMarkdownToHtml(cleanedMarkdown, clipboardMathRenderer);
  const wrapper = document.createElement('div');
  wrapper.innerHTML = rawHtml;

  // Replace Mermaid placeholders & rasterized Markdown images BEFORE inline styling
  if (options.preRenderedMedia) {
    const { mermaidPngs, imagePngs } = options.preRenderedMedia;
    wrapper.querySelectorAll('.mermaid-block').forEach((blockEl) => {
      const idxAttr = blockEl.getAttribute('data-mermaid-index');
      const idx = idxAttr !== null ? Number(idxAttr) : -1;
      const media = mermaidPngs.get(idx);
      if (media) {
        const div = document.createElement('div');
        div.setAttribute('style', 'margin: 12px 0; text-align: center;');
        const img = document.createElement('img');
        img.setAttribute('src', media.dataUrl);
        img.setAttribute('alt', media.alt);
        img.setAttribute(
          'style',
          `max-width: 100%; width: ${media.cssWidthPx}px; height: ${media.cssHeightPx}px; display: inline-block;`
        );
        div.appendChild(img);
        blockEl.replaceWith(div);
      } else {
        const codeEl = blockEl.querySelector('pre');
        if (codeEl) {
          blockEl.replaceWith(codeEl);
        }
      }
    });

    wrapper.querySelectorAll('img:not([data-eq-id])').forEach((imgEl) => {
      const src = imgEl.getAttribute('src') || '';
      const media = imagePngs.get(src);
      if (media) {
        imgEl.setAttribute('src', media.dataUrl);
        imgEl.setAttribute(
          'style',
          `max-width: 100%; width: ${media.cssWidthPx}px; height: ${media.cssHeightPx}px;`
        );
      } else {
        imgEl.setAttribute('style', 'max-width: 100%; height: auto;');
      }
    });
  }

  // Always strip transient .mermaid-status ("Rendering diagram…") even when preRenderedMedia is omitted (e.g. Viewer copy).
  wrapper.querySelectorAll('.mermaid-block').forEach((blockEl) => {
    const codeEl = blockEl.querySelector('pre');
    if (codeEl) {
      blockEl.replaceWith(codeEl);
    } else {
      blockEl.querySelectorAll('.mermaid-status').forEach((s) => s.remove());
    }
  });
  wrapper.querySelectorAll('.mermaid-status, [data-viewer-ui="true"]').forEach((el) => el.remove());

  const fontFamily = OFFICE_FONTS[docFont]?.cssStack || OFFICE_FONTS.arial.cssStack;
  styleElements(wrapper, fontFamily, fontSizePt, lineSpacing, accentHex);

  // Build clean plainText with readable equation representations for <img> nodes
  const cloneForPlain = wrapper.cloneNode(true) as HTMLElement;
  cloneForPlain.querySelectorAll('img[data-eq-id]').forEach((img) => {
    const id = img.getAttribute('data-eq-id') || '';
    const txt = plainMap.get(id) || img.getAttribute('alt') || '';
    img.replaceWith(document.createTextNode(txt));
  });
  wrapper.querySelectorAll('img[data-eq-id]').forEach((img) => {
    img.removeAttribute('data-eq-id');
  });

  const plainText = (cloneForPlain.textContent || markdown).replace(/\n{3,}/g, '\n\n').trim();
  const safeWrapperHtml = sanitizeRenderedHtml(wrapper.outerHTML);
  const fullHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>${safeWrapperHtml}</body></html>`;
  return { html: fullHtml, plainText };
}

export type ClipboardCopyMode = 'rich' | 'plain' | 'failed';

export interface ClipboardCopyResult {
  ok: boolean;
  mode: ClipboardCopyMode;
  error?: string;
}

export { getCopyShortcutCaption } from './lib/uiLabels';

export async function copyRichTextToClipboard(
  markdown: string,
  options: BuildRichTextOptions = {}
): Promise<ClipboardCopyResult> {
  const { html, plainText } = buildRichTextHtml(markdown, options);
  let lastError: string | undefined;

  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.write === 'function' &&
    typeof ClipboardItem !== 'undefined'
  ) {
    try {
      const htmlBlob = new Blob([html], { type: 'text/html' });
      const textBlob = new Blob([plainText], { type: 'text/plain' });
      const item = new ClipboardItem({
        'text/html': htmlBlob,
        'text/plain': textBlob,
      });
      await navigator.clipboard.write([item]);
      return { ok: true, mode: 'rich' };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(plainText);
      return { ok: true, mode: 'plain', error: lastError };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  return {
    ok: false,
    mode: 'failed',
    error: lastError || 'Clipboard API unavailable in this context.',
  };
}
