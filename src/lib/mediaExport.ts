import DOMPurify from 'dompurify';
import { normalizeMermaidSyntax } from '../ai-cleaner';

export function sanitizeMermaidSvg(svgMarkup: string): string {
  if (!svgMarkup) return '';
  return DOMPurify.sanitize(svgMarkup, {
    USE_PROFILES: { svg: true, svgFilters: true },
    HTML_INTEGRATION_POINTS: { foreignobject: true },
    ADD_TAGS: ['style', 'foreignObject', 'div', 'span', 'p', 'br'],
    ADD_ATTR: [
      'xmlns',
      'viewBox',
      'preserveAspectRatio',
      'marker-start',
      'marker-mid',
      'marker-end',
      'markerWidth',
      'markerHeight',
      'markerUnits',
      'refX',
      'refY',
      'orient',
      'dominant-baseline',
      'text-anchor',
      'data-pill-padded',
      'style',
    ],
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form'],
    FORBID_ATTR: ['onload', 'onerror', 'onclick', 'onmouseover', 'onfocus', 'autofocus'],
  });
}

let mermaidLoader: Promise<typeof import('mermaid')['default']> | null = null;
async function getMermaid() {
  if (!mermaidLoader) {
    mermaidLoader = import('mermaid').then((m) => m.default);
  }
  return mermaidLoader;
}

export interface RasterizedMedia {
  dataUrl: string;
  pngBytes: Uint8Array;
  widthPx: number;
  heightPx: number;
  cssWidthPx: number;
  cssHeightPx: number;
  alt: string;
}

export interface PreparedDocumentMedia {
  mermaidPngs: Map<number, RasterizedMedia>;
  imagePngs: Map<string, RasterizedMedia>;
}

const CODE_FENCE_OR_INLINE_REGEX =
  /(^[ \t]*```[\s\S]*?^[ \t]*```|^[ \t]*~~~[\s\S]*?^[ \t]*~~~|``[^`\n]+``|`[^`\n]+`)/gm;

let mermaidInitialized = false;
let mermaidCounter = 0;
let mermaidQueue: Promise<unknown> = Promise.resolve();

export function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  if (typeof atob === 'function') {
    const bin = atob(base64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  }
  const nodeBuffer = (globalThis as { Buffer?: { from(s: string, enc: string): Uint8Array } }).Buffer;
  if (nodeBuffer) {
    return Uint8Array.from(nodeBuffer.from(base64, 'base64'));
  }
  return new Uint8Array(0);
}

export function computeDocxImageDimensions(
  widthPx: number,
  heightPx: number,
  maxWidthMm = 155
): { cxEmu: number; cyEmu: number; widthMm: number; heightMm: number } {
  const safeW = Number.isFinite(widthPx) && widthPx > 0 ? widthPx : 480;
  const safeH = Number.isFinite(heightPx) && heightPx > 0 ? heightPx : 270;

  // Convert CSS pixels (96 DPI) to mm: px * 25.4 / 96
  const naturalWidthMm = (safeW * 25.4) / 96;
  const targetWidthMm = Math.min(maxWidthMm, Math.max(20, naturalWidthMm));
  const targetHeightMm = targetWidthMm * (safeH / safeW);

  const cxEmu = Math.round(targetWidthMm * 36000);
  const cyEmu = Math.round(targetHeightMm * 36000);

  return {
    cxEmu,
    cyEmu,
    widthMm: Math.round(targetWidthMm * 10) / 10,
    heightMm: Math.round(targetHeightMm * 10) / 10,
  };
}

export function extractMermaidBlocks(markdown: string): string[] {
  const normalized = markdown.replace(/\r\n?/g, '\n');
  const blocks: string[] = [];
  const fenceRegex = /^[ \t]*```mermaid[ \t]*\n([\s\S]*?)^[ \t]*```[ \t]*$/gm;
  for (const match of normalized.matchAll(fenceRegex)) {
    const code = (match[1] ?? '').trim();
    blocks.push(code);
  }
  return blocks;
}

export function extractMarkdownImageUrls(markdown: string): string[] {
  const normalized = markdown.replace(/\r\n?/g, '\n');
  const urls: string[] = [];
  const seen = new Set<string>();
  let lastIndex = 0;

  const scanProse = (segment: string) => {
    for (const match of segment.matchAll(/!\[[^\]]*\]\(([^)\n]+)\)/g)) {
      let url = (match[1] ?? '').trim();
      if (url.startsWith('<') && url.endsWith('>')) {
        url = url.slice(1, -1).trim();
      } else {
        const spaceIdx = url.search(/\s/);
        if (spaceIdx !== -1) {
          url = url.slice(0, spaceIdx);
        }
      }
      if (url && !seen.has(url)) {
        seen.add(url);
        urls.push(url);
      }
    }
  };

  for (const match of normalized.matchAll(CODE_FENCE_OR_INLINE_REGEX)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      scanProse(normalized.slice(lastIndex, idx));
    }
    lastIndex = idx + match[0].length;
  }
  if (lastIndex < normalized.length) {
    scanProse(normalized.slice(lastIndex));
  }

  return urls;
}

export function repairMermaidCode(rawCode: string): string {
  return normalizeMermaidSyntax(rawCode);
}

export async function renderMermaidToSvgWithMeta(
  code: string
): Promise<{ svg: string | null; repaired: boolean; code: string }> {
  const trimmed = code.trim();
  if (!trimmed || typeof document === 'undefined') {
    return { svg: null, repaired: false, code: trimmed };
  }

  const direct = await renderMermaidToSvg(trimmed);
  if (direct) {
    return { svg: direct, repaired: false, code: trimmed };
  }

  const fixed = repairMermaidCode(trimmed);
  if (fixed && fixed !== trimmed) {
    const retried = await renderMermaidToSvg(fixed);
    if (retried) {
      return { svg: retried, repaired: true, code: fixed };
    }
  }

  return { svg: null, repaired: false, code: trimmed };
}

export async function renderMermaidToSvg(
  code: string
): Promise<string | null> {
  const trimmed = code.trim();
  if (!trimmed || typeof document === 'undefined') return null;

  const task = mermaidQueue.then(async () => {
    try {
      const mermaid = await getMermaid();
      if (!mermaidInitialized) {
        mermaid.initialize({
          startOnLoad: false,
          layout: 'dagre',
          theme: 'base',
          themeVariables: {
            primaryColor: '#F8FAFC',
            primaryBorderColor: '#94A3B8',
            primaryTextColor: '#0F172A',
            lineColor: '#C62828',
            secondaryColor: '#F3F1EC',
            tertiaryColor: '#FFFFFF',
            edgeLabelBackground: '#F4F3EF',
            fontFamily: 'Inter, system-ui, sans-serif',
          },
          securityLevel: 'strict',
          suppressErrorRendering: true,
          flowchart: {
            htmlLabels: false,
            curve: 'basis',
            padding: 16,
            nodeSpacing: 44,
            rankSpacing: 56,
          },
          state: { layout: 'dagre' },
          sequence: { useMaxWidth: true },
        });
        mermaidInitialized = true;
      }
      const id = `md_mmd_${++mermaidCounter}`;
      const res = await mermaid.render(id, trimmed);
      return res?.svg ? sanitizeMermaidSvg(applyOpaqueEdgeLabelPills(res.svg, '#F4F3EF', '#1C1C1B')) : null;
    } catch {
      return null;
    }
  });

  mermaidQueue = task.catch(() => undefined);
  return task;
}

export function applyOpaqueEdgeLabelPills(
  svgMarkup: string,
  pillBg = '#F4F3EF',
  textColor = '#1C1C1B'
): string {
  if (!svgMarkup || typeof DOMParser === 'undefined') return svgMarkup;
  try {
    const doc = new DOMParser().parseFromString(svgMarkup, 'image/svg+xml');
    const svgEl = doc.documentElement;
    if (!svgEl || svgEl.tagName.toLowerCase() !== 'svg') {
      return svgMarkup;
    }

    svgEl.querySelectorAll('style').forEach((styleEl) => {
      let cssText = styleEl.textContent || '';
      cssText = cssText.replace(
        /(\.edgeLabel\s+rect\s*\{[^}]*?)opacity\s*:\s*0\.5/gi,
        `$1opacity:1;fill:${pillBg};background-color:${pillBg}`
      );
      cssText = cssText.replace(
        /(\.edgeLabel(?:\s+p)?\s*\{[^}]*?)background-color\s*:\s*[^;}]+/gi,
        `$1background-color:${pillBg}`
      );
      cssText = cssText.replace(
        /(\.labelBkg\s*\{[^}]*?)background-color\s*:\s*(?:rgba\([^)]+\)|transparent)/gi,
        `$1background-color:${pillBg};opacity:1`
      );
      styleEl.textContent = cssText;
    });

    svgEl.querySelectorAll('.edgeLabel rect, .edgeLabel rect.background, rect.labelBkg').forEach((rect) => {
      if (rect.getAttribute('data-pill-padded') !== '1') {
        const x = parseFloat(rect.getAttribute('x') || '');
        const y = parseFloat(rect.getAttribute('y') || '');
        const width = parseFloat(rect.getAttribute('width') || '');
        const height = parseFloat(rect.getAttribute('height') || '');
        if (Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0) {
          if (Number.isFinite(x)) rect.setAttribute('x', String(x - 8));
          if (Number.isFinite(y)) rect.setAttribute('y', String(y - 3));
          rect.setAttribute('width', String(width + 16));
          rect.setAttribute('height', String(height + 6));
        }
        rect.setAttribute('data-pill-padded', '1');
      }
      rect.setAttribute('rx', '6');
      rect.setAttribute('ry', '6');
      rect.setAttribute('fill', pillBg);
      rect.setAttribute('fill-opacity', '1');
      rect.setAttribute('opacity', '1');
      rect.setAttribute('style', `fill: ${pillBg}; fill-opacity: 1; opacity: 1;`);
    });

    svgEl.querySelectorAll('.edgeLabel span, .labelBkg').forEach((node) => {
      if (node.tagName.toLowerCase() === 'rect') return;
      node.setAttribute(
        'style',
        `background-color: ${pillBg}; color: ${textColor}; padding: 2px 8px; border-radius: 6px; opacity: 1;`
      );
    });

    return new XMLSerializer().serializeToString(svgEl);
  } catch {
    return svgMarkup;
  }
}

function normalizeSvgForRasterization(
  svgMarkup: string,
  bg: 'white' | 'transparent' = 'white'
): {
  svg: string;
  widthPx: number;
  heightPx: number;
} {
  const preparedSvg = applyOpaqueEdgeLabelPills(
    svgMarkup,
    bg === 'white' ? '#FFFFFF' : '#F4F3EF',
    '#1C1C1B'
  );
  if (typeof DOMParser !== 'undefined') {
    try {
      const doc = new DOMParser().parseFromString(preparedSvg, 'image/svg+xml');
      const svgEl = doc.documentElement;
      if (svgEl && svgEl.tagName.toLowerCase() === 'svg') {
        const vb = (svgEl.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
        let w = parseFloat(svgEl.getAttribute('width') || '');
        let h = parseFloat(svgEl.getAttribute('height') || '');

        if ((!Number.isFinite(w) || svgEl.getAttribute('width')?.includes('%')) && vb.length === 4 && vb[2] > 0) {
          w = vb[2];
        }
        if ((!Number.isFinite(h) || svgEl.getAttribute('height')?.includes('%')) && vb.length === 4 && vb[3] > 0) {
          h = vb[3];
        }
        if (!Number.isFinite(w) || w <= 0) w = 640;
        if (!Number.isFinite(h) || h <= 0) h = 360;

        svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        svgEl.setAttribute('width', String(Math.round(w)));
        svgEl.setAttribute('height', String(Math.round(h)));
        svgEl.removeAttribute('style');

        const serialized = new XMLSerializer().serializeToString(svgEl);
        return { svg: serialized, widthPx: Math.round(w), heightPx: Math.round(h) };
      }
    } catch {
      // Fallback below
    }
  }
  return { svg: preparedSvg, widthPx: 640, heightPx: 360 };
}

function loadHtmlImage(src: string, crossOrigin?: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    let settled = false;
    const finish = (value: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    const timer = setTimeout(() => finish(null), 5000);
    if (crossOrigin) {
      img.crossOrigin = crossOrigin;
    }
    img.onload = () => {
      clearTimeout(timer);
      finish(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      finish(null);
    };
    img.src = src;
  });
}

export async function rasterizeSvgToRetinaPng(
  svgMarkup: string,
  alt = 'Mermaid Diagram',
  scale = 2,
  bg: 'white' | 'transparent' = 'white'
): Promise<RasterizedMedia | null> {
  if (!svgMarkup || typeof document === 'undefined') return null;

  const { svg, widthPx, heightPx } = normalizeSvgForRasterization(svgMarkup, bg);
  const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const img = await loadHtmlImage(svgDataUrl);
  if (!img) return null;

  const targetCssWidth = Math.min(720, Math.max(120, widthPx));
  const aspect = heightPx / Math.max(1, widthPx);
  const targetCssHeight = Math.max(40, Math.round(targetCssWidth * aspect));

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(targetCssWidth * scale));
  canvas.height = Math.max(1, Math.round(targetCssHeight * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  try {
    if (bg === 'white') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/png');
    return {
      dataUrl,
      pngBytes: dataUrlToUint8Array(dataUrl),
      widthPx: targetCssWidth,
      heightPx: targetCssHeight,
      cssWidthPx: targetCssWidth,
      cssHeightPx: targetCssHeight,
      alt,
    };
  } catch {
    return null;
  }
}

export async function rasterizeImageSrcToRetinaPng(
  src: string,
  alt = 'Image',
  scale = 2
): Promise<RasterizedMedia | null> {
  const trimmed = src.trim();
  if (!trimmed || typeof document === 'undefined') return null;

  const isRemote = /^https?:\/\//i.test(trimmed);
  const img = await loadHtmlImage(trimmed, isRemote ? 'anonymous' : undefined);
  if (!img) return null;

  const natW = img.naturalWidth || img.width || 480;
  const natH = img.naturalHeight || img.height || 320;
  const cssWidthPx = Math.min(680, Math.max(24, natW));
  const cssHeightPx = Math.max(24, Math.round(cssWidthPx * (natH / Math.max(1, natW))));

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(cssWidthPx * scale));
  canvas.height = Math.max(1, Math.round(cssHeightPx * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  try {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/png');
    return {
      dataUrl,
      pngBytes: dataUrlToUint8Array(dataUrl),
      widthPx: cssWidthPx,
      heightPx: cssHeightPx,
      cssWidthPx,
      cssHeightPx,
      alt,
    };
  } catch {
    // Tainted cross-origin image without CORS headers: safe fallback to null
    return null;
  }
}

export async function prepareDocumentMediaForExport(
  markdown: string,
  preRenderedLightSvgs?: Map<number, string>
): Promise<PreparedDocumentMedia> {
  const mermaidPngs = new Map<number, RasterizedMedia>();
  const imagePngs = new Map<string, RasterizedMedia>();

  const blocks = extractMermaidBlocks(markdown);
  for (let i = 0; i < blocks.length; i++) {
    const svg =
      preRenderedLightSvgs?.get(i) ?? (await renderMermaidToSvg(blocks[i]));
    if (!svg) continue;
    const png = await rasterizeSvgToRetinaPng(svg, `Mermaid Diagram ${i + 1}`, 2);
    if (png) {
      mermaidPngs.set(i, png);
    }
  }

  const urls = extractMarkdownImageUrls(markdown);
  for (const url of urls) {
    const png = await rasterizeImageSrcToRetinaPng(url, 'Embedded Image', 2);
    if (png) {
      imagePngs.set(url, png);
    }
  }

  return { mermaidPngs, imagePngs };
}

export async function copyPngBytesToClipboard(pngBytes: Uint8Array): Promise<void> {
  if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
    throw new Error('Clipboard image API unavailable');
  }
  const copy = new Uint8Array(pngBytes.byteLength);
  copy.set(pngBytes);
  const blob = new Blob([copy.buffer], { type: 'image/png' });
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function downloadSvgMarkup(svgMarkup: string, filename: string): void {
  const cleanSvg = applyOpaqueEdgeLabelPills(svgMarkup, '#F4F3EF', '#1C1C1B');
  const blob = new Blob([cleanSvg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  downloadDataUrl(url, filename);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
