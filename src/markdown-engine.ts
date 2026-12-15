import { Marked, type Tokens } from 'marked';
import DOMPurify from 'dompurify';
import katex from 'katex';
import { cleanAiArtifacts } from './ai-cleaner';
import { applyProportionalTableLayoutToHtml } from './lib/tableLayout';

export type MathRenderer = (tex: string, displayMode: boolean) => string;

export interface OutlineHeading {
  id: string;
  level: number;
  text: string;
}

export function katexMathRenderer(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex, {
      output: 'mathml',
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
    });
  } catch {
    const escaped = tex
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return `<code class="math-fallback">${escaped}</code>`;
  }
}

interface ExtractedMath {
  token: string;
  tex: string;
  displayMode: boolean;
}

const markedInstance = new Marked({
  gfm: true,
  breaks: false,
});

function escapeUnsafeAndUnclosedHtml(chunk: string): string {
  // 1. Always escape dangerous raw HTML tags in prose (opening, closing, self-closing, and unclosed)
  let out = chunk.replace(
    /<(\/?)(iframe|script|style|object|embed|form|input|base|meta|link)(?=\s|\/|>|$)([^>]*)>/gi,
    (_m, slash: string, tag: string, attrs: string) => `&lt;${slash}${tag}${attrs}&gt;`
  );
  out = out.replace(
    /<(\/?)(iframe|script|style|object|embed|form|input|base|meta|link)(?=\s|$)/gi,
    (_m, slash: string, tag: string) => `&lt;${slash}${tag}`
  );

  // 2. Escape standalone or unclosed raw HTML table tags while preserving complete valid HTML tables
  const tableTagRegex = /<(\/?)(table|thead|tbody|tfoot|tr|td|th)(?=\s|\/|>|$)([^>]*)>/gi;
  interface TableTagMatch {
    start: number;
    end: number;
    raw: string;
    isClosing: boolean;
    tag: string;
    selfClosing: boolean;
  }
  const matches: TableTagMatch[] = [];
  for (const m of out.matchAll(tableTagRegex)) {
    const start = m.index ?? 0;
    const raw = m[0];
    const isClosing = m[1] === '/';
    const tag = m[2].toLowerCase();
    const attrs = m[3] ?? '';
    const selfClosing = !isClosing && /\/\s*$/.test(attrs);
    matches.push({ start, end: start + raw.length, raw, isClosing, tag, selfClosing });
  }

  if (matches.length > 0) {
    const keep = new Array<boolean>(matches.length).fill(false);
    interface TableFrame {
      matchIndices: number[];
      innerStack: string[];
      hasCompleteRow: boolean;
      balanced: boolean;
    }
    const tableStack: TableFrame[] = [];

    for (let i = 0; i < matches.length; i++) {
      const item = matches[i];
      if (item.tag === 'table') {
        if (!item.isClosing) {
          if (item.selfClosing) {
            // Standalone <table /> has no rows; leave keep[i] = false so it escapes safely
            continue;
          }
          tableStack.push({
            matchIndices: [i],
            innerStack: [],
            hasCompleteRow: false,
            balanced: true,
          });
        } else if (tableStack.length > 0) {
          const frame = tableStack.pop()!;
          frame.matchIndices.push(i);
          if (frame.balanced && frame.innerStack.length === 0 && frame.hasCompleteRow) {
            for (const idx of frame.matchIndices) {
              keep[idx] = true;
            }
          }
        }
        continue;
      }

      if (tableStack.length === 0) {
        continue;
      }

      const top = tableStack[tableStack.length - 1];
      top.matchIndices.push(i);

      if (!item.isClosing) {
        if (!item.selfClosing) {
          top.innerStack.push(item.tag);
        } else if (item.tag === 'tr') {
          top.hasCompleteRow = true;
        }
      } else {
        if (top.innerStack.length > 0 && top.innerStack[top.innerStack.length - 1] === item.tag) {
          top.innerStack.pop();
          if (item.tag === 'tr') {
            top.hasCompleteRow = true;
          }
        } else {
          top.balanced = false;
        }
      }
    }

    let rebuilt = '';
    let cursor = 0;
    for (let i = 0; i < matches.length; i++) {
      const item = matches[i];
      if (item.start > cursor) {
        rebuilt += out.slice(cursor, item.start);
      }
      if (keep[i]) {
        rebuilt += item.raw;
      } else {
        rebuilt += `&lt;${item.raw.slice(1, -1)}&gt;`;
      }
      cursor = item.end;
    }
    if (cursor < out.length) {
      rebuilt += out.slice(cursor);
    }
    out = rebuilt;
  }

  out = out.replace(
    /<(\/?)(table|thead|tbody|tfoot|tr|td|th)(?=\s|$)/gi,
    (_m, slash: string, tag: string) => `&lt;${slash}${tag}`
  );

  return out;
}

function preprocessMarkdownOutsideCode(markdown: string): {
  text: string;
  items: ExtractedMath[];
} {
  const items: ExtractedMath[] = [];
  let counter = 0;

  // Split by fenced code blocks (``` or ~~~) and inline code spans (``...`` or `...`)
  // so math, raw HTML tags, and ==highlight== inside code are NEVER interpreted.
  const codePattern = /(^[ \t]*```[\s\S]*?^[ \t]*```|^[ \t]*~~~[\s\S]*?^[ \t]*~~~|``[^`\n]+``|`[^`\n]+`)/gm;
  const segments: string[] = [];
  let lastIndex = 0;

  for (const match of markdown.matchAll(codePattern)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      segments.push(transformProse(markdown.slice(lastIndex, idx)));
    }
    segments.push(match[0]);
    lastIndex = idx + match[0].length;
  }
  if (lastIndex < markdown.length) {
    segments.push(transformProse(markdown.slice(lastIndex)));
  }

  return { text: segments.join(''), items };

  function transformProse(chunk: string): string {
    // 1) Block math $$...$$ and \[...\] (ChatGPT, DeepSeek, Kimi, Qwen)
    let out = chunk.replace(/\$\$([\s\S]+?)\$\$/g, (_m, expr: string) => {
      const token = `@@MATH_BLOCK_${counter++}@@`;
      items.push({ token, tex: expr.trim(), displayMode: true });
      return `\n\n${token}\n\n`;
    });

    out = out.replace(/\\\[([\s\S]+?)\\\]/g, (_m, expr: string) => {
      const token = `@@MATH_BLOCK_${counter++}@@`;
      items.push({ token, tex: expr.trim(), displayMode: true });
      return `\n\n${token}\n\n`;
    });

    // 2) Inline math $...$ and \(...\) (avoid escaped \$, currency like $100, and empty $$)
    out = out.replace(/\\\(([^\n]+?)\\\)/g, (_m, expr: string) => {
      const token = `@@MATH_INLINE_${counter++}@@`;
      items.push({ token, tex: expr.trim(), displayMode: false });
      return token;
    });

    out = out.replace(
      /(^|[^\\$])\$([^\s$][^$\n]*?[^\s$]|[^\s$\d])\$(?!\d)/g,
      (full, prefix: string, expr: string) => {
        if (/^\d[\d,.\s]*$/.test(expr.trim())) {
          return full;
        }
        const token = `@@MATH_INLINE_${counter++}@@`;
        items.push({ token, tex: expr.trim(), displayMode: false });
        return `${prefix}${token}`;
      }
    );

    // 3) Escape unsafe or unclosed HTML tags in prose before Markdown/highlight parsing
    out = escapeUnsafeAndUnclosedHtml(out);

    // 4) Highlight ==text== -> <mark>text</mark>
    out = out.replace(/==([^=\n]+?)==/g, (_m, inner: string) => {
      return `<mark>${inner}</mark>`;
    });

    return out;
  }
}

function transformCallouts(html: string): string {
  return html.replace(
    /<blockquote>\s*<p>\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION)\](?:<br\s*\/?>|\s)*([\s\S]*?)<\/p>([\s\S]*?)<\/blockquote>/gi,
    (_m, rawType: string, firstPara: string, rest: string) => {
      const type = rawType.toLowerCase();
      const label = type.charAt(0).toUpperCase() + type.slice(1);
      const bodyFirst = firstPara.trim() ? `<p>${firstPara.trim()}</p>` : '';
      return `<div class="md-callout md-callout-${type}"><div class="md-callout-title">${label}</div><div class="md-callout-body">${bodyFirst}${rest}</div></div>`;
    }
  );
}

function assignHeadingIds(html: string): string {
  let headingIndex = 0;
  return html.replace(/<h([1-6])>/g, (_m, level: string) => {
    return `<h${level} id="md-h-${headingIndex++}">`;
  });
}

export const STRICT_FORBID_TAGS = [
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'form',
  'base',
  'meta',
  'link',
];

export const STRICT_FORBID_ATTR = [
  'onerror',
  'onload',
  'onclick',
  'onmouseover',
  'onfocus',
  'autofocus',
];

export const STRICT_ALLOWED_URI_REGEXP =
  /^(?:(?:https?|mailto):|data:image\/(?:png|jpeg|webp);|#|[^:]*$)/i;

const URI_BEARING_ATTRS = new Set([
  'href',
  'src',
  'xlink:href',
  'action',
  'formaction',
  'poster',
  'cite',
]);

let sanitizeHookRegistered = false;
function ensureUriAttributeHook(): void {
  if (sanitizeHookRegistered) return;
  DOMPurify.addHook('uponSanitizeAttribute', (_node, data) => {
    const attr = data.attrName.toLowerCase();
    if (!URI_BEARING_ATTRS.has(attr)) return;
    const normalized = (data.attrValue || '').replace(/[\u0000-\u0020]+/g, '');
    if (normalized && !/^(?:(?:https?|mailto):|data:image\/(?:png|jpeg|webp);|#)/i.test(normalized)) {
      data.keepAttr = false;
    }
  });
  sanitizeHookRegistered = true;
}

export function sanitizeRenderedHtml(
  html: string,
  options: { allowSvg?: boolean } = {}
): string {
  ensureUriAttributeHook();
  return DOMPurify.sanitize(html, {
    USE_PROFILES: options.allowSvg
      ? { html: true, mathMl: true, svg: true, svgFilters: true }
      : { html: true, mathMl: true },
    ADD_TAGS: ['input', 'mark'],
    ADD_ATTR: [
      'type',
      'checked',
      'disabled',
      'class',
      'id',
      'xmlns',
      'display',
      'aria-label',
      'align',
      'style',
      'data-mermaid-index',
    ],
    FORBID_TAGS: STRICT_FORBID_TAGS,
    FORBID_ATTR: STRICT_FORBID_ATTR,
    ALLOWED_URI_REGEXP: STRICT_ALLOWED_URI_REGEXP,
  });
}

export function renderMarkdownToHtml(
  markdown: string,
  mathRenderer: MathRenderer = katexMathRenderer
): string {
  const normalized = cleanAiArtifacts(markdown.replace(/\r\n?/g, '\n'));
  const { text, items } = preprocessMarkdownOutsideCode(normalized);
  let html = markedInstance.parse(text) as string;

  html = html.replace(
    /<!--\s*pagebreak\s*-->/gi,
    '<div class="md-page-break" aria-label="Page break"><span>Page Break</span></div>'
  );

  html = transformCallouts(html);
  html = assignHeadingIds(html);

  for (const item of items) {
    const rendered = mathRenderer(item.tex, item.displayMode);
    if (item.displayMode) {
      const blockWrapped = `<div class="md-math-block">${rendered}</div>`;
      html = html.replace(`<p>${item.token}</p>`, blockWrapped);
      html = html.replace(item.token, blockWrapped);
    } else {
      html = html.replace(item.token, `<span class="md-math-inline">${rendered}</span>`);
    }
  }

  html = applyProportionalTableLayoutToHtml(html);
  html = html.replace(/<table>([\s\S]*?)<\/table>/g, '<div class="table-scroll-wrap"><table>$1</table></div>');

  let mermaidIdx = 0;
  html = html.replace(
    /<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/gi,
    (_m, inner: string) =>
      `<div class="mermaid-block" data-mermaid-index="${mermaidIdx++}"><div class="mermaid-status">Rendering diagram…</div><pre class="mermaid-source"><code class="language-mermaid">${inner}</code></pre></div>`
  );

  return sanitizeRenderedHtml(html);
}

export function extractHeadings(markdown: string): OutlineHeading[] {
  const normalized = markdown.replace(/\r\n?/g, '\n');
  const { text } = preprocessMarkdownOutsideCode(normalized);
  const tokens = markedInstance.lexer(text);
  const headings: OutlineHeading[] = [];
  let idx = 0;

  for (const token of tokens) {
    if (token.type === 'heading') {
      const h = token as Tokens.Heading;
      const cleanText = h.text
        .replace(/<[^>]+>/g, '')
        .replace(/[*_`~]/g, '')
        .trim();
      headings.push({
        id: `md-h-${idx++}`,
        level: h.depth,
        text: cleanText || `Heading ${idx}`,
      });
    }
  }
  return headings;
}

export function formatMarkdown(raw: string): string {
  let text = raw.replace(/\r\n?/g, '\n');
  text = text.replace(/[\u200B-\u200D\uFEFF]/g, '');

  const lines = text.split('\n');
  const out: string[] = [];
  let inFence = false;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    const trimmed = line.trim();

    if (/^(```|~~~)/.test(trimmed)) {
      inFence = !inFence;
      out.push(line.replace(/\s+$/, ''));
      continue;
    }

    if (inFence) {
      out.push(line);
      continue;
    }

    line = line.replace(/[ \t]+$/g, '');

    const headingMatch = line.match(/^(#{1,6})([^\s#].*)$/);
    if (headingMatch) {
      line = `${headingMatch[1]} ${headingMatch[2].trimStart()}`;
    }

    if (/^#{1,6}\s+/.test(line) && out.length > 0 && out[out.length - 1] !== '') {
      out.push('');
    }

    line = line.replace(/^(\s*[-*+])\s{2,}/, '$1 ');

    out.push(line);
  }

  const collapsed = out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return collapsed ? `${collapsed}\n` : '';
}

export interface DocStats {
  words: number;
  chars: number;
  readingMinutes: number;
}

export interface DocStructureStats {
  headings: number;
  tables: number;
  equations: number;
  diagrams: number;
}

export interface ActionArtifactSummary {
  equations: number;
  diagrams: number;
  tables: number;
  images: number;
  cleanedAiArtifacts: boolean;
}

export function computeDocStats(markdown: string): DocStats {
  const trimmed = markdown.trim();
  const chars = markdown.length;
  if (!trimmed) {
    return { words: 0, chars, readingMinutes: 0 };
  }
  const words = trimmed
    .replace(/[#*_`~>|[\]()]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.ceil(words / 200));
  return { words, chars, readingMinutes };
}

export function computeDocStructure(markdown: string): DocStructureStats {
  const normalized = cleanAiArtifacts(markdown.replace(/\r\n?/g, '\n'));
  const { text, items } = preprocessMarkdownOutsideCode(normalized);
  const tokens = markedInstance.lexer(text);

  let headings = 0;
  let tables = 0;
  let diagrams = 0;
  for (const token of tokens) {
    if (token.type === 'heading') headings++;
    if (token.type === 'table') tables++;
    if (token.type === 'code' && (token as Tokens.Code).lang?.trim().toLowerCase() === 'mermaid') {
      diagrams++;
    }
  }

  return {
    headings,
    tables,
    equations: items.length,
    diagrams,
  };
}

export function countMarkdownArtifacts(rawMarkdown: string, cleanedMarkdown: string): ActionArtifactSummary {
  const structure = computeDocStructure(cleanedMarkdown);
  const stripped = cleanedMarkdown.replace(/(^[ \t]*```[\s\S]*?^[ \t]*```|^[ \t]*~~~[\s\S]*?^[ \t]*~~~|`[^`\n]+`)/gm, '');
  const images = (stripped.match(/!\[[^\]]*\]\([^)\n]+\)/g) || []).length;
  return {
    equations: structure.equations,
    diagrams: structure.diagrams,
    tables: structure.tables,
    images,
    cleanedAiArtifacts: rawMarkdown !== cleanedMarkdown,
  };
}

export interface BlockSpan {
  top: number;
  bottom: number;
}

/**
 * Computes visual page-break Y offsets while avoiding slicing through indivisible blocks
 * (Mermaid diagrams, tables, callouts/blockquotes, code blocks, and display equations).
 */
export function computeSmartPageBreakPositions(
  contentHeight: number,
  pageHeightPx: number,
  blocks: BlockSpan[] = []
): number[] {
  if (contentHeight <= pageHeightPx + 40) return [];

  const sortedBlocks = [...blocks]
    .filter((b) => Number.isFinite(b.top) && Number.isFinite(b.bottom) && b.bottom > b.top)
    .sort((a, b) => a.top - b.top);

  const breaks: number[] = [];
  let cursorY = 0;

  while (cursorY + pageHeightPx < contentHeight - 30 && breaks.length < 29) {
    let breakY = cursorY + pageHeightPx;
    const minProgress = cursorY + Math.min(48, pageHeightPx * 0.15);

    const crossing = sortedBlocks.find(
      (b) =>
        b.top < breakY &&
        b.bottom > breakY &&
        b.top > minProgress &&
        b.bottom - b.top <= pageHeightPx * 0.9
    );

    if (crossing) {
      breakY = Math.max(minProgress, crossing.top - 8);
    }

    const rounded = Math.round(breakY);
    if (breaks.length > 0 && rounded <= breaks[breaks.length - 1] + 24) {
      break;
    }
    breaks.push(rounded);
    cursorY = breakY;
  }

  return breaks;
}

export const SAMPLE_AI_DOC = `# Quarterly Product Brief

> [!TIP]
> Formatted ==100% locally== in your browser for **Google Docs**, **Word (.docx)**, and **PDF** with zero uploads.

## Executive Summary & Export Fidelity

Convert AI chats, wide tables, Mermaid diagrams, and formulas like $\\text{Margin} = \\frac{\\text{Rev} - \\text{Cost}}{\\text{Rev}}$ directly in local memory.

| Format | Output Fidelity | Privacy |
|:---|:---|---:|
| **Google Docs / Word** | Rich Text + 3x PNG Math | 0 bytes sent |
| **Word (.docx)** | Native OOXML + Editable OMML | 0 bytes sent |
| **PDF & Excel / Sheets** | Continuous PDF & UTF-8 BOM CSV | 0 bytes sent |

## Throughput & Latency Formula

$$
T_{\\text{total}} = \\frac{N_{\\text{tokens}}}{R_{\\text{parse}}} + \\sum_{k=1}^{M} t_{\\text{render},k}
$$

## Local Processing Pipeline

\`\`\`mermaid
flowchart LR
  A["AI Chat / .md"] --> B["Clean & Repair"]
  B --> C["Google Docs / Word"]
  B --> D["Clean PDF / Excel"]
\`\`\`

## Ready-to-Ship Checklist

- [x] Paste cleanly from ChatGPT, Claude, Mistral, DeepSeek, or Gemini
- [x] Export editable Word (.docx) equations or continuous Single-Page PDF
`;
