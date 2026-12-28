import { renderMarkdownToHtml, type MathRenderer } from '../markdown-engine';

export interface ViewerRenderResult {
  html: string;
  mermaidCount: number;
  relativeLinkCount: number;
  localImageCount: number;
  externalImageCount: number;
}

const CODE_SEGMENT_RE =
  /(^[ \t]*```[\s\S]*?^[ \t]*```|^[ \t]*~~~[\s\S]*?^[ \t]*~~~|``[^`\n]+``|`[^`\n]+`)/gm;

const DANGEROUS_SCHEME_RE = /^(?:javascript|vbscript|data|file|blob):/i;
const SAFE_EXTERNAL_URL_RE = /^https?:\/\//i;
const SAFE_LINK_SCHEME_RE = /^(?:https?|mailto):/i;
const SAFE_DATA_IMG_RE = /^data:image\/(?:png|jpeg|webp);/i;

function escHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseLinkTarget(rawDest: string): string {
  let dest = rawDest.trim();
  if (dest.startsWith('<') && dest.endsWith('>')) {
    dest = dest.slice(1, -1).trim();
  } else {
    const spaceIdx = dest.search(/\s/);
    if (spaceIdx !== -1) {
      dest = dest.slice(0, spaceIdx);
    }
  }
  return dest;
}

function extractDisplayFilename(target: string): string {
  const withoutHash = target.split('#')[0] ?? target;
  const withoutQuery = withoutHash.split('?')[0] ?? withoutHash;
  const trimmed = withoutQuery.trim();
  const base = trimmed.split('/').pop() || trimmed || 'file';
  return base;
}

function isRelativeUrl(target: string): boolean {
  const trimmed = target.trim();
  if (!trimmed || trimmed.startsWith('#')) return false;
  if (SAFE_LINK_SCHEME_RE.test(trimmed)) return false;
  if (DANGEROUS_SCHEME_RE.test(trimmed)) return false;
  // Scheme-relative URLs (//example.com) are treated as external, not relative files.
  if (trimmed.startsWith('//')) return false;
  return true;
}

function isSafeHttpUrl(target: string): string | null {
  try {
    const parsed = new URL(target);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return null;
  }
  return null;
}

interface PlaceholderEntry {
  token: string;
  html: string;
}

function preprocessViewerProse(
  markdown: string,
  placeholders: PlaceholderEntry[],
  counts: {
    relativeLinkCount: number;
    localImageCount: number;
    externalImageCount: number;
  }
): string {
  const makeToken = (html: string): string => {
    const token = `MDVIEWERPH${placeholders.length}TOKEN`;
    placeholders.push({ token, html });
    return token;
  };

  const rewriteSegment = (segment: string): string => {
    // 1. Handle images first so ![alt](url) is never treated as a regular link.
    let out = segment.replace(/!\[([^\]]*)\]\(([^)\n]+)\)/g, (full, rawAlt: string, rawDest: string) => {
      const target = parseLinkTarget(rawDest);
      const alt = rawAlt.trim();
      if (!target) return full;

      if (SAFE_DATA_IMG_RE.test(target)) {
        return full;
      }

      if (SAFE_EXTERNAL_URL_RE.test(target)) {
        const safeHref = isSafeHttpUrl(target);
        if (!safeHref) return full;
        counts.externalImageCount++;
        const altLabel = alt ? `<span>${escHtml(alt)}</span> ` : '';
        return makeToken(
          `<span class="viewer-media-placeholder viewer-ext-img" data-viewer-ui="true">` +
            `<strong>External image blocked (privacy):</strong> ${altLabel}` +
            `<a href="${escHtml(safeHref)}" target="_blank" rel="noopener noreferrer">Open image URL ↗</a>` +
            `</span>`
        );
      }

      if (isRelativeUrl(target)) {
        counts.localImageCount++;
        const filename = extractDisplayFilename(target);
        const altNote = alt ? ` (${escHtml(alt)})` : '';
        return makeToken(
          `<span class="viewer-media-placeholder viewer-local-img" data-viewer-ui="true">` +
            `<strong>Local image unavailable in Viewer:</strong> <code>${escHtml(filename)}</code>${altNote} — ` +
            `<span>relative image files cannot be loaded automatically inside the Viewer sandbox.</span>` +
            `</span>`
        );
      }

      return full;
    });

    // 2. Handle relative links (never preceded by '!').
    out = out.replace(/(?<!!)\[([^\]]+)\]\(([^)\n]+)\)/g, (full, label: string, rawDest: string) => {
      const target = parseLinkTarget(rawDest);
      if (!isRelativeUrl(target)) return full;
      counts.relativeLinkCount++;
      const filename = extractDisplayFilename(target);
      return makeToken(
        `<span class="viewer-rel-link" data-relative-target="${escHtml(target)}">` +
          `${escHtml(label)} ` +
          `<span class="viewer-asset-note" data-viewer-ui="true">(relative link: <code>${escHtml(filename)}</code> — open from folder or Studio)</span>` +
          `</span>`
      );
    });

    return out;
  };

  let rebuilt = '';
  let lastIdx = 0;
  for (const match of markdown.matchAll(CODE_SEGMENT_RE)) {
    const idx = match.index ?? 0;
    if (idx > lastIdx) {
      rebuilt += rewriteSegment(markdown.slice(lastIdx, idx));
    }
    rebuilt += match[0];
    lastIdx = idx + match[0].length;
  }
  if (lastIdx < markdown.length) {
    rebuilt += rewriteSegment(markdown.slice(lastIdx));
  }
  return rebuilt;
}

/**
 * Renders Markdown specifically for the lightweight MV3 Viewer (no Mermaid bundle):
 * - Replaces stuck "Rendering diagram…" status with a clean source card + "Open diagram in Studio" button
 * - Shows readable filename & limitation notices for relative links and local images (strict URL safety kept)
 * - Blocks automatic loading of external http(s) images and shows a click-to-open safe link instead
 */
export function renderViewerMarkdown(
  rawMarkdown: string,
  mathRenderer?: MathRenderer
): ViewerRenderResult {
  const placeholders: PlaceholderEntry[] = [];
  const counts = {
    relativeLinkCount: 0,
    localImageCount: 0,
    externalImageCount: 0,
  };

  const preprocessed = preprocessViewerProse(rawMarkdown.replace(/\r\n?/g, '\n'), placeholders, counts);
  let html = renderMarkdownToHtml(preprocessed, mathRenderer);

  // Replace Mermaid placeholder blocks (which have "Rendering diagram…" in Studio)
  let mermaidCount = 0;
  html = html.replace(
    /<div class="mermaid-block" data-mermaid-index="(\d+)">[\s\S]*?<pre class="mermaid-source"><code class="language-mermaid">([\s\S]*?)<\/code><\/pre><\/div>/gi,
    (_m, idxStr: string, codeInner: string) => {
      mermaidCount++;
      const idx = Number.parseInt(idxStr, 10) || 0;
      return (
        `<div class="viewer-mermaid-card" data-mermaid-index="${idx}">` +
        `<div class="viewer-mermaid-head" data-viewer-ui="true">` +
        `<span>Mermaid diagram (source)</span>` +
        `<button type="button" class="viewer-mermaid-studio-btn" data-open-mermaid-studio="${idx}">Open diagram in Studio</button>` +
        `</div>` +
        `<pre class="mermaid-source"><code class="language-mermaid">${codeInner}</code></pre>` +
        `</div>`
      );
    }
  );

  for (const ph of placeholders) {
    html = html.replace(`<p>${ph.token}</p>`, `<div class="viewer-placeholder-row">${ph.html}</div>`);
    html = html.replaceAll(ph.token, ph.html);
  }

  return {
    html,
    mermaidCount,
    relativeLinkCount: counts.relativeLinkCount,
    localImageCount: counts.localImageCount,
    externalImageCount: counts.externalImageCount,
  };
}

/**
 * Strips Viewer-only UI chrome (`data-viewer-ui="true"` elements and `.mermaid-status`)
 * so copied rich HTML never includes buttons, privacy placeholders, or stuck statuses.
 */
export function stripViewerHelperUi(html: string): string {
  if (!html) return '';
  if (typeof DOMParser !== 'undefined') {
    try {
      const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
      doc.body.querySelectorAll('[data-viewer-ui="true"], .mermaid-status, .viewer-mermaid-head').forEach((el) => {
        el.remove();
      });
      return doc.body.innerHTML;
    } catch {
      // Fallback below
    }
  }
  return html
    .replace(/<div[^>]*class="[^"]*mermaid-status[^"]*"[^>]*>[\s\S]*?<\/div>/gi, '')
    .replace(/<div[^>]*data-viewer-ui="true"[^>]*>[\s\S]*?<\/div>/gi, '')
    .replace(/<span[^>]*data-viewer-ui="true"[^>]*>[\s\S]*?<\/span>/gi, '');
}
