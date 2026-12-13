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
    /<(\/?)(iframe|script|style|object|embed|form|input|meta|link)(?=\s|\/|>|$)([^>]*)>/gi,
    (_m, slash: string, tag: string, attrs: string) => `&lt;${slash}${tag}${attrs}&gt;`
  );
  out = out.replace(
    /<(\/?)(iframe|script|style|object|embed|form|input|meta|link)(?=\s|$)/gi,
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

  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true, mathMl: true },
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
  });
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

export const SAMPLE_AI_DOC = `# Quarterly Product & Architecture Brief

> [!TIP]
> Everything below is rendered ==100% locally== inside your browser—ready for **Google Docs**, **Word (.docx)**, or **PDF**.

## Executive Summary

**Markdown Viewer, Editor & Converter** ([markdowntodocs.com](https://markdowntodocs.com/)) transforms raw AI responses (ChatGPT, Claude, Gemini, DeepSeek, Kimi, Perplexity, Qwen & Copilot) and local \`.md\` files into clean, structured documents without sending a single byte to external servers.

### Key Capabilities Checklist

- [x] Paste into **Google Docs** & **Word** via native \`ClipboardItem\` Rich Text (\`text/html\`)
- [x] Symmetrical **PDF Export** with standard \`@page\` margins and zero browser URL headers
- [x] Local **Word (.docx)** export with native OMML equations, tables, and page sizing
- [ ] Enable *Allow access to file URLs* in Chrome for double-click \`.md\` viewing

## Export Format Comparison

| Export Method | Target Apps | Alignment & Equations | Network Calls |
|:---|:---|:---:|---:|
| **Copy for Google Docs / Word** | Google Docs, Word, Gmail | 3x Retina PNG + Clean HTML | 0 |
| **Download Word (.docx)** | Word, LibreOffice Writer | Native Word OMML | 0 |
| **Download PDF** | Print, Acrobat, Preview | \`break-inside: avoid\` | 0 |
| **Merge .md Files** | Multi-chapter \`.md\` bundles | Custom Headers & Breaks | 0 |

## Latency & Throughput Model

For a document of $N$ tokens, client-side parsing complexity remains linear $O(N)$, while rendered throughput $T$ satisfies:

$$T = \\frac{N}{t_{\\text{parse}} + t_{\\text{sanitize}}} \\approx 1.4 \\times 10^5 \\text{ tokens/s}$$

## Architecture Pipeline

![100% Local Media & SVG Export](data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzNjAiIGhlaWdodD0iOTYiIHZpZXdCb3g9IjAgMCAzNjAgOTYiPjxyZWN0IHdpZHRoPSIzNjAiIGhlaWdodD0iOTYiIHJ4PSIxMCIgZmlsbD0iI0Y4RkFGQyIgc3Ryb2tlPSIjQ0JENUUxIiBzdHJva2Utd2lkdGg9IjIiLz48cmVjdCB4PSIxNCIgeT0iMTYiIHdpZHRoPSI2NCIgaGVpZ2h0PSI2NCIgcng9IjEwIiBmaWxsPSIjQzYyODI4Ii8+PHRleHQgeD0iNDYiIHk9IjU3IiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIyNCIgZm9udC13ZWlnaHQ9IjcwMCIgZmlsbD0iI0ZGRkZGRiIgdGV4dC1hbmNob3I9Im1pZGRsZSI+TTwvdGV4dD48dGV4dCB4PSI5NCIgeT0iNDAiIGZvbnQtZmFtaWx5PSJBcmlhbCxzYW5zLXNlcmlmIiBmb250LXNpemU9IjE1IiBmb250LXdlaWdodD0iNzAwIiBmaWxsPSIjMEYxNzJBIj4xMDAlIExvY2FsIE1lZGlhICZhbXA7IFNWRyBFeHBvcnQ8L3RleHQ+PHRleHQgeD0iOTQiIHk9IjYxIiBmb250LWZhbWlseT0iQXJpYWwsc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMi41IiBmaWxsPSIjNDc1NTY5Ij5SYXN0ZXJpemVkIHRvIDJ4IFBORyBmb3IgR29vZ2xlIERvY3MgJmFtcDsgV29yZDwvdGV4dD48Y2lyY2xlIGN4PSIxMDAiIGN5PSI3NiIgcj0iNC41IiBmaWxsPSIjMjJDNTVFIi8+PHRleHQgeD0iMTExIiB5PSI4MCIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTEuNSIgZm9udC13ZWlnaHQ9IjYwMCIgZmlsbD0iIzE1ODAzRCI+WmVybyBDbG91ZCBVcGxvYWRzPC90ZXh0Pjwvc3ZnPg==)

\`\`\`mermaid
flowchart LR
  A[Markdown / AI Chat] --> B[Local Parser & Sanitizer]
  B --> C[Google Docs 2x PNG]
  B --> D[Word DOCX & OMML]
  B --> E[Clean PDF Export]
\`\`\`

## Sample Implementation

\`\`\`typescript
export async function exportCleanDocument(markdown: string): Promise<void> {
  const html = renderMarkdownToHtml(markdown);
  const item = new ClipboardItem({
    'text/html': new Blob([html], { type: 'text/html' }),
    'text/plain': new Blob([markdown], { type: 'text/plain' }),
  });
  await navigator.clipboard.write([item]);
}
\`\`\`
`;
