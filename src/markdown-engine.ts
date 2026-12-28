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
    const raw = katex.renderToString(tex, {
      output: 'mathml',
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
    });
    // Strip KaTeX <annotation> TeX source and unwrap <semantics> so DOMPurify (mathMl profile)
    // does not leave raw LaTeX text nodes visible inside <math> in Gecko/Firefox.
    return raw
      .replace(/<annotation-xml\b[^>]*>[\s\S]*?<\/annotation-xml>/gi, '')
      .replace(/<annotation\b[^>]*>[\s\S]*?<\/annotation>/gi, '')
      .replace(/<\/?semantics\b[^>]*>/gi, '');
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
      /(^|[^\\$\d])\$([^\s$][^$\n]*?[^\s$]|[^\s$])\$(?![\dA-Za-z])/g,
      (full, prefix: string, expr: string) => {
        const trimmed = expr.trim();
        if (
          /^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(trimmed) ||
          /^\d[\d,.\s]*[,\s]$/.test(expr) ||
          /^\d+\s+and\s+/i.test(trimmed) ||
          /^\d+\s*[–-]\s*\$/.test(trimmed)
        ) {
          return full;
        }
        const token = `@@MATH_INLINE_${counter++}@@`;
        items.push({ token, tex: trimmed, displayMode: false });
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
      'tabindex',
      'align',
      'style',
      'data-mermaid-index',
    ],
    FORBID_TAGS: STRICT_FORBID_TAGS,
    FORBID_ATTR: STRICT_FORBID_ATTR,
    ALLOWED_URI_REGEXP: STRICT_ALLOWED_URI_REGEXP,
  });
}

function addTaskCheckboxAccessibility(html: string): string {
  return html.replace(/<input\b([^>]*\btype=["']checkbox["'][^>]*)>/gi, (_full, attrs: string) => {
    let nextAttrs = attrs;
    if (!/\baria-label=/i.test(nextAttrs)) {
      const isChecked = /\bchecked\b/i.test(nextAttrs);
      nextAttrs += ` aria-label="${isChecked ? 'Completed task' : 'Incomplete task'}"`;
    }
    if (!/\btabindex=/i.test(nextAttrs)) {
      nextAttrs += ' tabindex="-1"';
    }
    return `<input${nextAttrs}>`;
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

  html = addTaskCheckboxAccessibility(html);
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
      breakY = Math.max(minProgress, crossing.top - 16);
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

export type SamplePresetId =
  | 'business-report'
  | 'university-paper'
  | 'math-homework'
  | 'meeting-notes'
  | 'technical-spec';

export interface SamplePreset {
  id: SamplePresetId;
  title: string;
  subtitle: string;
  filename: string;
  markdown: string;
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'business-report',
    title: 'Business Report',
    subtitle: 'Q4 revenue table, margin formula & flowchart',
    filename: 'q4-business-report.md',
    markdown: `# Q4 Business & Revenue Report

> [!TIP]
> Formatted ==100% locally== in your browser for **Google Docs**, **Word (.docx)**, and **PDF** with zero uploads.

## Executive Revenue Summary

Strong enterprise renewals pushed Q4 recurring revenue to **$2.93M**, up **24.6%** year-over-year while keeping net retention at **118%**.

| Region | Q4 Revenue | Q4 Target | YoY Growth |
|:---|---:|---:|---:|
| **North America** | $1,420,000 | $1,300,000 | +26.4% |
| **Europe** | $890,000 | $840,000 | +19.2% |
| **Asia-Pacific** | $620,000 | $560,000 | +28.9% |

## Margin & Growth Model

Operating margin expanded across all three cohorts based on $\\text{Margin} = \\frac{\\text{Rev} - \\text{Cost}}{\\text{Rev}}$:

$$
\\text{Net Growth} = \\frac{R_{Q4} - R_{Q3}}{R_{Q3}} \\times 100\\% = +14.8\\%
$$

## Reporting Workflow

\`\`\`mermaid
flowchart LR
  A["Q4 Sales Data"] --> B["Regional Forecast"]
  B --> C["Google Docs Deck"]
  B --> D["Executive PDF"]
\`\`\`

## Q1 Action Checklist

- [x] Finalize Q1 enterprise expansion budget across North America & Europe
- [x] Share formatted **Q4 Revenue Report** with Finance leadership
`,
  },
  {
    id: 'university-paper',
    title: 'University Paper',
    subtitle: 'Academic paper with blockquotes & citations',
    filename: 'university-paper.md',
    markdown: `# Grid-Scale Battery Storage in Renewable Power Systems

**Author:** Maya Patel · **Course:** Energy Systems Policy (ENV-412)

## Abstract

Expanding utility-scale lithium-iron-phosphate (LFP) and sodium-ion storage lowers renewable curtailment during evening peak demand. Recent grid filings reported by the [IEA Electricity Market Report](https://www.iea.org/) and peer-reviewed modeling in [Nature Energy](https://www.nature.com/nenergy/) show steep declines in 4-hour storage costs.

> "Deploying four-hour battery storage alongside utility solar shifts peak thermal dispatch by up to 38% during summer evening ramps." — *Annual Grid Flexibility Review*

## Regional Cost & Duration Comparison

| Chemistry | Cycle Life | Round-Trip Efficiency | Target Role |
|:---|---:|---:|:---|
| **LFP Utility Pack** | 6,000+ cycles | 88% | Daily 4-hour peak shifting |
| **Sodium-Ion** | 4,500+ cycles | 85% | Cold-climate substations |
| **Vanadium Flow** | 15,000+ cycles | 74% | Multi-day industrial backup |

## Dispatch Optimization Objective

$$
\\min \\sum_{t=1}^{24} \\left( c_t \\cdot P_{\\text{grid}}(t) + \\lambda \\cdot P_{\\text{curtail}}(t) \\right)
$$

## Key Findings

1. Co-located solar and 4-hour storage reduces transmission congestion bottlenecks.
2. Standardized interconnection queues cut project commissioning timelines by 7 months.
`,
  },
  {
    id: 'math-homework',
    title: 'Math Homework',
    subtitle: 'Calculus integrals, statistics & LaTeX matrices',
    filename: 'math-homework.md',
    markdown: `# Applied Calculus & Linear Algebra — Problem Set 4

**Name:** Alex Chen · **Course:** MATH-204

## Problem 1: Definite Gaussian Integral

Evaluate the improper integral over $[0, \\infty)$:

$$
I = \\int_{0}^{\\infty} e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2} \\approx 0.8862
$$

## Problem 2: Sample Standard Deviation

Given measurements $x_1, x_2, \\dots, x_N$ with mean $\\mu = \\frac{1}{N}\\sum_{i=1}^{N} x_i$, compute $\\sigma$:

$$
\\sigma = \\sqrt{\\frac{1}{N}\\sum_{i=1}^{N}(x_i - \\mu)^2}
$$

## Problem 3: Matrix Transformation & Eigenvalues

Compute the product $A\\vec{v}$ for the linear transformation matrix $A$:

$$
A = \\begin{pmatrix} 3 & 1 \\\\ 0 & 2 \\end{pmatrix}, \\qquad
A \\begin{pmatrix} 1 \\\\ 0 \\end{pmatrix} = \\begin{pmatrix} 3 \\\\ 0 \\end{pmatrix}
$$

| Step | Expression | Verified Result |
|:---|:---|---:|
| Determinant | $\\det(A) = (3)(2) - (1)(0)$ | $6$ |
| Trace | $\\operatorname{tr}(A) = 3 + 2$ | $5$ |
`,
  },
  {
    id: 'meeting-notes',
    title: 'Meeting Notes',
    subtitle: 'Weekly sync decisions & owner action items',
    filename: 'meeting-notes.md',
    markdown: `# Product & Operations Weekly Sync

**Date:** December 15, 2026 · **Attendees:** Jordan, Priya, Sam, Elena

## Key Decisions

| Topic | Decision Approved | Owner | Target Date |
|:---|:---|:---|:---|
| Onboarding Flow | Launch guided workspace presets | Priya | Dec 20 |
| Q1 Roadmap | Prioritize customer self-serve templates | Jordan | Jan 08 |
| Security Review | Complete quarterly audit sign-off | Sam | Jan 12 |

## Discussion Notes

- Mobile navigation and dark-mode contrast checks passed across all key viewports.
- Support team requested cleaner copy-paste formatting for tables exported from spreadsheets.

> [!NOTE]
> Next check-in is scheduled for **Monday at 10:00 AM** — bring updated Q1 milestone estimates.

## Action Checklist

- [x] Publish updated support FAQ and onboarding instructions
- [ ] Share **Q1 Roadmap Brief** in Google Docs with department leads
- [ ] Review customer feedback tags before Friday's release cut
`,
  },
  {
    id: 'technical-spec',
    title: 'Technical Spec',
    subtitle: 'API rate limiter design, code & Mermaid flow',
    filename: 'technical-spec.md',
    markdown: `# Edge API Rate Limiter — Technical Specification

**Status:** Approved · **Service:** \`api-gateway-v2\`

## Overview

Enforce sliding-window request quotas per tenant at the edge without blocking healthy burst traffic.

\`\`\`typescript
export interface RateQuota {
  tenantId: string;
  limitPerMinute: number;
  remaining: number;
  resetEpochSec: number;
}
\`\`\`

## Request Enforcement Flow

\`\`\`mermaid
flowchart LR
  Req["Incoming Request"] --> Edge["Edge Limiter"]
  Edge -->|Within Quota| Core["Upstream API"]
  Edge -->|Exceeded| Reject["429 Retry-After"]
\`\`\`

## Latency & Quota Targets

| Tier | Limit / min | Max P99 Overhead | Burst Allowance |
|:---|---:|---:|---:|
| **Starter** | 600 req/min | 1.8 ms | 1.5x |
| **Growth** | 3,000 req/min | 1.5 ms | 2.0x |
| **Enterprise** | 25,000 req/min | 1.2 ms | Custom |
`,
  },
];

export const SAMPLE_AI_DOC = SAMPLE_PRESETS[0].markdown;
