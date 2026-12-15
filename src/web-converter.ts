import { cleanAiArtifacts, isExportedHtmlPayload } from './ai-cleaner';
import { copyRichTextToClipboard } from './clipboard-html';
import { downloadDocxWithMedia } from './docx-export';
import { buildCleanHtmlSnippet, buildStandaloneHtmlDocument } from './lib/htmlExport';
import {
  copyPngBytesToClipboard,
  downloadDataUrl,
  downloadSvgMarkup,
  extractMermaidBlocks,
  prepareDocumentMediaForExport,
  rasterizeSvgToRetinaPng,
  renderMermaidToSvg,
  renderMermaidToSvgWithMeta,
} from './lib/mediaExport';
import {
  downloadTableAsCsv,
  extractTableMatrix,
  matrixToTsv,
} from './lib/tableExport';
import { computeSmartColumnWidths } from './lib/tableLayout';
import {
  computeDocStats,
  extractHeadings,
  renderMarkdownToHtml,
} from './markdown-engine';
import { buildPrintDocumentHtml, computeSinglePageHeightMm } from './print-document';
import { getEffectivePageMm, type DocFont, type PageOrientation, type PageSizeOption } from './storage';

const STORAGE_DRAFT_KEY = 'markdowntodocs_web_draft_v1';
const STORAGE_THEME_KEY = 'markdowntodocs_web_theme_v1';
const WEB_ZOOM_STEPS = [60, 75, 85, 100, 115, 130, 150, 175];

const PRESETS: Record<string, string> = {
  ai: `# Quarterly Product Brief :chatgpt-content-reference{index="1"}

Prepared from ChatGPT, Claude, Gemini & Perplexity workflows. Download [Spec Archive](sandbox:/mnt/data/spec.pdf) cleanly.

- [x] Paste Rich Text into **Google Docs** without raw \`#\` or \`**\`
- [x] Export native \`.docx\` with Word OMML equations & symmetrical PDFs offline

## Format Comparison

| Output | Engine | Diagrams & Math | Network |
|---|---|---|---|
| **Google Docs** | \`ClipboardItem\` HTML | 2x/3x Retina PNG | 0 bytes |
| **Word (.docx)** | Local OOXML + \`fflate\` | Native OMML + PNG | 0 bytes |
| **Sheets / CSV** | Hover Export on Table | UTF-8 BOM CSV | 0 bytes |
| **PDF Print** | Isolated \`@page\` frame | SVG + KaTeX MathML | 0 bytes |`,
  wide: `# Global Telemetry Benchmark (10-Column Table)

Switch orientation to **Landscape** when wide tables exceed Portrait paper width.

| Region | Node | P50 | P95 | P99 | QPS | Cache | Memory | Disk | Status |
|---|---|---|---|---|---|---|---|---|---|
| EU-Central | worker-01 | 4ms | 11ms | 18ms | 14.2k | 99.1% | 412MB | NVMe | Active |
| US-East | worker-02 | 5ms | 13ms | 21ms | 18.6k | 98.7% | 468MB | NVMe | Active |
| AP-Tokyo | worker-03 | 6ms | 14ms | 24ms | 11.9k | 99.4% | 390MB | NVMe | Active |`,
  math: `# DeepSeek / Kimi Reasoning Derivation

Given token complexity \\(O(N)\\) and step latency \\(t_{step}\\), throughput satisfies:

\\[
T = \\frac{N}{t_{parse} + t_{sanitize}} \\approx 1.4 \\times 10^5 \\text{ tokens/s}
\\]

And cumulative error bound:

\\[
E \\le \\sum_{k=1}^{M} \\alpha_k \\cdot \\sqrt{\\Delta_k}
\\]`,
  mermaid: `# System Architecture & Local Export Pipeline

Every **Mermaid** flowchart, sequence diagram, gantt, or pie chart auto-repairs common AI syntax issues and exports as crisp **2x Retina PNG** (White or Transparent) or **vector SVG**.

\`\`\`mermaid
flowchart LR
  A[AI Chat or .md File] --> B[Clean Citations & Parse]
  B --> C[Copy to Google Docs]
  B --> D[Export Word .docx]
  B --> E[Print Clean PDF]
\`\`\`

> [!TIP]
> Hover over the diagram above to Copy PNG, download PNG/SVG, or open Pan & Zoom.`,
};

function initWebConverter(): void {
  const editor = document.getElementById('demo-input') as HTMLTextAreaElement | null;
  const paper = document.getElementById('demo-paper') as HTMLDivElement | null;
  const orientBtn = document.getElementById('demo-orient-btn') as HTMLButtonElement | null;
  const fontSelect = document.getElementById('web-font-select') as HTMLSelectElement | null;
  const pageSelect = document.getElementById('web-page-select') as HTMLSelectElement | null;
  const copyBtn = document.getElementById('web-copy-btn') as HTMLButtonElement | null;
  const docxBtn = document.getElementById('web-docx-btn') as HTMLButtonElement | null;
  const pdfBtn = document.getElementById('web-pdf-btn') as HTMLButtonElement | null;
  const copyHtmlBtn = document.getElementById('web-copy-html-btn') as HTMLButtonElement | null;
  const htmlBtn = document.getElementById('web-html-btn') as HTMLButtonElement | null;
  const pasteBtn = document.getElementById('web-paste-btn') as HTMLButtonElement | null;
  const outlineBtn = document.getElementById('web-outline-btn') as HTMLButtonElement | null;
  const outlinePopover = document.getElementById('web-outline-popover') as HTMLElement | null;
  const outlineList = document.getElementById('web-outline-list') as HTMLElement | null;
  const zoomOutBtn = document.getElementById('web-zoom-out') as HTMLButtonElement | null;
  const zoomAutoBtn = document.getElementById('web-zoom-auto') as HTMLButtonElement | null;
  const zoomInBtn = document.getElementById('web-zoom-in') as HTMLButtonElement | null;
  const statsEl = document.getElementById('web-stats') as HTMLElement | null;
  const toastEl = document.getElementById('web-toast') as HTMLElement | null;
  const docsBar = document.getElementById('web-docs-bar') as HTMLElement | null;
  const landscapeHint = document.getElementById('web-landscape-hint') as HTMLElement | null;
  const printFrame = document.getElementById('web-print-frame') as HTMLIFrameElement | null;
  const themeBtn = document.getElementById('theme-btn') as HTMLButtonElement | null;

  const zoomModal = document.getElementById('web-mermaid-zoom-modal') as HTMLElement | null;
  const zoomViewport = document.getElementById('web-mmd-viewport') as HTMLElement | null;
  const zoomCanvas = document.getElementById('web-mmd-canvas') as HTMLElement | null;
  const zoomPctEl = document.getElementById('web-mmd-pct') as HTMLElement | null;
  const zoomBgBtn = document.getElementById('web-mmd-bg') as HTMLButtonElement | null;

  if (!editor || !paper) return;

  let orientation: PageOrientation = 'portrait';
  let currentFont: DocFont = 'arial';
  let currentPageSize: PageSizeOption = 'a4';
  let webZoom: 'auto' | number = 'auto';
  let mermaidGen = 0;
  let toastTimer: number | undefined;
  let lastCopiedCleanHtml = '';

  let mmdScale = 1;
  let mmdPanX = 0;
  let mmdPanY = 0;
  let mmdSvg = '';
  let mmdBg: 'white' | 'transparent' = 'white';

  const showWebToast = (msg: string): void => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 5000);
  };

  const applyMmdTransform = (): void => {
    if (!zoomCanvas || !zoomPctEl) return;
    zoomCanvas.style.transform = `translate(${mmdPanX}px, ${mmdPanY}px) scale(${mmdScale})`;
    zoomPctEl.textContent = `${Math.round(mmdScale * 100)}%`;
  };

  const openWebZoomModal = (svgMarkup: string): void => {
    if (!zoomModal || !zoomCanvas) return;
    mmdSvg = svgMarkup;
    mmdScale = 1;
    mmdPanX = 0;
    mmdPanY = 0;
    zoomCanvas.innerHTML = svgMarkup;
    applyMmdTransform();
    zoomModal.classList.remove('hidden');
  };

  const applyWebZoom = (): void => {
    const zoomStyle = paper.style as CSSStyleDeclaration & { zoom: string };
    const wrap = paper.parentElement;
    if (webZoom === 'auto') {
      const eff = getEffectivePageMm(currentPageSize, orientation);
      const targetWidth = Math.round((eff.widthMm * 96) / 25.4);
      const cs = wrap ? getComputedStyle(wrap) : null;
      const padX = cs ? (parseFloat(cs.paddingLeft) || 16) + (parseFloat(cs.paddingRight) || 16) : 32;
      const avail = wrap && wrap.clientWidth > 0 ? Math.max(0, wrap.clientWidth - padX - 2) : 0;
      if (avail > 0 && targetWidth > avail) {
        zoomStyle.zoom = String(Math.min(1, Math.max(0.2, avail / targetWidth)));
      } else {
        zoomStyle.zoom = '';
      }
      if (wrap && wrap.scrollLeft !== 0) wrap.scrollLeft = 0;
      if (zoomAutoBtn) zoomAutoBtn.textContent = 'Auto';
    } else {
      zoomStyle.zoom = String(webZoom / 100);
      if (wrap && wrap.scrollLeft !== 0) wrap.scrollLeft = 0;
      if (zoomAutoBtn) zoomAutoBtn.textContent = `${webZoom}%`;
    }
  };

  const scrollEditorToHeading = (occurrenceIndex: number): void => {
    const lines = editor.value.split('\n');
    let seen = 0;
    let charOffset = 0;
    let inFence = false;
    for (const line of lines) {
      if (/^[ \t]*(```|~~~)/.test(line.trim())) {
        inFence = !inFence;
      } else if (!inFence && /^\s{0,3}#{1,6}\s+/.test(line)) {
        if (seen === occurrenceIndex) {
          editor.focus();
          editor.setSelectionRange(charOffset, charOffset + line.length);
          const ratio = charOffset / Math.max(1, editor.value.length);
          editor.scrollTop = Math.max(0, ratio * (editor.scrollHeight - editor.clientHeight));
          return;
        }
        seen++;
      }
      charOffset += line.length + 1;
    }
  };

  const renderWebOutline = (md: string): void => {
    if (!outlineList) return;
    const headings = extractHeadings(md);
    outlineList.innerHTML = '';
    if (headings.length === 0) {
      const empty = document.createElement('div');
      empty.style.cssText = 'padding: 10px; font-size: 12px; color: var(--subtle-text);';
      empty.textContent = 'No headings yet';
      outlineList.appendChild(empty);
      return;
    }
    headings.forEach((h, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `web-outline-item lvl-${Math.min(3, Math.max(1, h.level))}`;
      btn.textContent = h.text;
      btn.title = h.text;
      btn.addEventListener('click', () => {
        const target = paper.querySelector(`#${CSS.escape(h.id)}`);
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        scrollEditorToHeading(idx);
        outlinePopover?.classList.add('hidden');
        outlineBtn?.setAttribute('aria-expanded', 'false');
      });
      outlineList.appendChild(btn);
    });
  };

  const applySmartTableWidths = (): void => {
    paper.querySelectorAll('table').forEach((tbl) => {
      const pcts = computeSmartColumnWidths(tbl as HTMLTableElement);
      tbl.querySelectorAll('colgroup').forEach((cg) => cg.remove());
      const cg = document.createElement('colgroup');
      for (const pct of pcts) {
        const col = document.createElement('col');
        col.style.width = `${pct}%`;
        cg.appendChild(col);
      }
      tbl.prepend(cg);
    });
  };

  const attachWebTableToolbars = (): void => {
    paper.querySelectorAll<HTMLElement>('.table-scroll-wrap').forEach((wrap, idx) => {
      const table = wrap.querySelector('table');
      if (!table) return;
      wrap.querySelector('.table-hover-toolbar')?.remove();

      const bar = document.createElement('div');
      bar.className = 'preview-float-toolbar table-hover-toolbar';
      bar.setAttribute('aria-label', 'Table export');

      const cpBtn = document.createElement('button');
      cpBtn.type = 'button';
      cpBtn.className = 'preview-float-btn hover-export-btn';
      cpBtn.textContent = 'Copy for Sheets / Excel';
      cpBtn.addEventListener('click', async () => {
        const tsv = matrixToTsv(extractTableMatrix(table));
        try {
          if (typeof navigator.clipboard.write === 'function' && typeof ClipboardItem !== 'undefined') {
            await navigator.clipboard.write([
              new ClipboardItem({
                'text/html': new Blob([table.outerHTML], { type: 'text/html' }),
                'text/plain': new Blob([tsv], { type: 'text/plain' }),
              }),
            ]);
          } else {
            await navigator.clipboard.writeText(tsv);
          }
          showWebToast('Copied table for Google Sheets / Excel');
        } catch {
          try {
            await navigator.clipboard.writeText(tsv);
            showWebToast('Copied table for Google Sheets / Excel');
          } catch {
            showWebToast('Clipboard blocked');
          }
        }
      });

      const csvBtn = document.createElement('button');
      csvBtn.type = 'button';
      csvBtn.className = 'preview-float-btn hover-export-btn';
      csvBtn.textContent = 'CSV';
      csvBtn.addEventListener('click', () => {
        downloadTableAsCsv(table, `markdowntodocs-table-${idx + 1}.csv`);
        showWebToast('Downloaded CSV table');
      });

      bar.append(cpBtn, csvBtn);
      wrap.prepend(bar);
    });
  };

  const hydrateMermaid = async (md: string): Promise<void> => {
    const blocks = extractMermaidBlocks(md);
    if (blocks.length === 0) return;
    const gen = ++mermaidGen;
    const nodes = paper.querySelectorAll('.mermaid-block');
    for (let i = 0; i < nodes.length; i++) {
      if (gen !== mermaidGen) return;
      const blockEl = nodes[i] as HTMLElement;
      const code = blocks[i] ?? '';
      if (!code) continue;
      const result = await renderMermaidToSvgWithMeta(code);
      if (gen !== mermaidGen) return;
      if (result.svg) {
        let slot = blockEl.querySelector('.mermaid') as HTMLDivElement | null;
        if (!slot) {
          slot = document.createElement('div');
          slot.className = 'mermaid';
          blockEl.prepend(slot);
        }
        slot.innerHTML = result.svg;
        blockEl.classList.add('mermaid-ready');

        blockEl.querySelector('.mermaid-hover-toolbar')?.remove();
        const bar = document.createElement('div');
        bar.className = 'preview-float-toolbar mermaid-hover-toolbar';
        if (result.repaired) {
          const badge = document.createElement('span');
          badge.className = 'mermaid-repaired-badge';
          badge.textContent = 'Auto-repaired';
          bar.appendChild(badge);
        }
        const svgMarkup = result.svg;
        let bgMode: 'white' | 'transparent' = 'white';

        const copyPngBtn = document.createElement('button');
        copyPngBtn.type = 'button';
        copyPngBtn.className = 'preview-float-btn hover-export-btn';
        copyPngBtn.textContent = 'Copy PNG';
        copyPngBtn.addEventListener('click', async () => {
          try {
            const png = await rasterizeSvgToRetinaPng(svgMarkup, `Mermaid Diagram ${i + 1}`, 2, bgMode);
            if (!png) return;
            await copyPngBytesToClipboard(png.pngBytes);
            showWebToast(`Copied 2x PNG diagram (${bgMode})`);
          } catch {
            showWebToast('Image clipboard unavailable');
          }
        });

        const pngBtn = document.createElement('button');
        pngBtn.type = 'button';
        pngBtn.className = 'preview-float-btn hover-export-btn';
        pngBtn.textContent = 'PNG';
        pngBtn.addEventListener('click', async () => {
          const png = await rasterizeSvgToRetinaPng(svgMarkup, `Mermaid Diagram ${i + 1}`, 2, bgMode);
          if (png) {
            downloadDataUrl(png.dataUrl, `markdowntodocs-diagram-${i + 1}.png`);
            showWebToast(`Downloaded 2x PNG diagram (${bgMode})`);
          }
        });

        const svgBtn = document.createElement('button');
        svgBtn.type = 'button';
        svgBtn.className = 'preview-float-btn hover-export-btn';
        svgBtn.textContent = 'SVG';
        svgBtn.addEventListener('click', () => {
          downloadSvgMarkup(svgMarkup, `markdowntodocs-diagram-${i + 1}.svg`);
          showWebToast('Downloaded SVG diagram');
        });

        const zoomBtn = document.createElement('button');
        zoomBtn.type = 'button';
        zoomBtn.className = 'preview-float-btn hover-export-btn';
        zoomBtn.textContent = 'Zoom';
        zoomBtn.addEventListener('click', () => openWebZoomModal(svgMarkup));

        const bgBtn = document.createElement('button');
        bgBtn.type = 'button';
        bgBtn.className = 'preview-float-btn hover-export-btn mermaid-bg-toggle';
        bgBtn.textContent = 'White';
        bgBtn.addEventListener('click', () => {
          bgMode = bgMode === 'white' ? 'transparent' : 'white';
          bgBtn.textContent = bgMode === 'white' ? 'White' : 'Transparent';
        });

        bar.append(copyPngBtn, pngBtn, svgBtn, zoomBtn, bgBtn);
        blockEl.appendChild(bar);
      }
    }
  };

  const renderLive = (): void => {
    const md = editor.value;
    paper.innerHTML = renderMarkdownToHtml(md);
    applySmartTableWidths();
    attachWebTableToolbars();
    renderWebOutline(md);
    paper.style.fontFamily =
      currentFont === 'times'
        ? "'Times New Roman', Times, serif"
        : currentFont === 'georgia'
          ? 'Georgia, serif'
          : currentFont === 'calibri'
            ? 'Calibri, Segoe UI, sans-serif'
            : 'Arial, Helvetica, sans-serif';
    if (statsEl) {
      const st = computeDocStats(md);
      statsEl.textContent = `${st.words} words · ${st.readingMinutes} min read · Saved in localStorage`;
    }
    void hydrateMermaid(md);
    try {
      window.localStorage.setItem(STORAGE_DRAFT_KEY, md);
    } catch {
      // ignore storage quota errors
    }
  };

  const setPreset = (key: string, btnId: string): void => {
    const presetMd = PRESETS[key];
    if (!presetMd) return;
    editor.value = presetMd;
    document.querySelectorAll('.demo-toolbar .btn[data-preset]').forEach((b) => {
      b.classList.toggle('btn-active', b.id === btnId);
    });
    if (key === 'wide' && orientation !== 'landscape') {
      orientation = 'landscape';
      paper.classList.add('landscape');
      if (orientBtn) orientBtn.textContent = 'Orientation: Landscape';
    }
    webZoom = 'auto';
    renderLive();
  };

  document.querySelectorAll<HTMLButtonElement>('.demo-toolbar .btn[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-preset') || 'ai';
      setPreset(key, btn.id);
    });
  });

  orientBtn?.addEventListener('click', () => {
    orientation = orientation === 'portrait' ? 'landscape' : 'portrait';
    paper.classList.toggle('landscape', orientation === 'landscape');
    orientBtn.textContent =
      orientation === 'landscape' ? 'Orientation: Landscape' : 'Orientation: Portrait';
    landscapeHint?.classList.toggle('hidden', orientation !== 'landscape');
    webZoom = 'auto';
    applyWebZoom();
  });

  fontSelect?.addEventListener('change', () => {
    currentFont = fontSelect.value as DocFont;
    renderLive();
  });

  pageSelect?.addEventListener('change', () => {
    currentPageSize = pageSelect.value as PageSizeOption;
    webZoom = 'auto';
    applyWebZoom();
  });

  window.addEventListener('resize', () => {
    if (webZoom === 'auto') applyWebZoom();
  });

  outlineBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = outlinePopover?.classList.contains('hidden');
    if (willOpen) renderWebOutline(editor.value);
    outlinePopover?.classList.toggle('hidden', !willOpen);
    outlineBtn.setAttribute('aria-expanded', String(Boolean(willOpen)));
  });
  outlinePopover?.addEventListener('click', (e) => e.stopPropagation());
  document.addEventListener('click', () => {
    outlinePopover?.classList.add('hidden');
    outlineBtn?.setAttribute('aria-expanded', 'false');
  });

  zoomOutBtn?.addEventListener('click', () => {
    const cur = typeof webZoom === 'number' ? webZoom : 100;
    const rev = [...WEB_ZOOM_STEPS].reverse();
    webZoom = rev.find((s) => s < cur - 2) ?? WEB_ZOOM_STEPS[0];
    applyWebZoom();
  });

  zoomInBtn?.addEventListener('click', () => {
    const cur = typeof webZoom === 'number' ? webZoom : 100;
    webZoom = WEB_ZOOM_STEPS.find((s) => s > cur + 2) ?? WEB_ZOOM_STEPS[WEB_ZOOM_STEPS.length - 1];
    applyWebZoom();
  });

  zoomAutoBtn?.addEventListener('click', () => {
    webZoom = 'auto';
    applyWebZoom();
  });

  pasteBtn?.addEventListener('click', async () => {
    try {
      const raw = await navigator.clipboard.readText();
      if (!raw || !raw.trim()) {
        showWebToast('Clipboard is empty');
        return;
      }
      if ((lastCopiedCleanHtml && raw === lastCopiedCleanHtml) || isExportedHtmlPayload(raw)) {
        showWebToast('Clipboard has exported HTML — Markdown editor left unchanged');
        return;
      }
      const cleaned = cleanAiArtifacts(raw);
      editor.value = cleaned;
      renderLive();
      showWebToast('Pasted & cleaned AI response');
    } catch {
      editor.focus();
      showWebToast('Press Cmd+V / Ctrl+V inside the editor');
    }
  });

  copyBtn?.addEventListener('click', async () => {
    const raw = editor.value;
    try {
      const preRenderedMedia = await prepareDocumentMediaForExport(raw);
      await copyRichTextToClipboard(raw, {
        docFont: currentFont,
        fontSizePt: 11,
        lineSpacing: '1.15',
        docAccent: 'slate',
        preRenderedMedia,
      });
      if (docsBar) docsBar.classList.remove('hidden');
      landscapeHint?.classList.toggle('hidden', orientation !== 'landscape');
      showWebToast('Copied Rich Text — paste into Google Docs, Word, or Notion');
    } catch (err) {
      showWebToast(`Copy failed: ${err instanceof Error ? err.message : 'Clipboard blocked'}`);
    }
  });

  docxBtn?.addEventListener('click', async () => {
    await downloadDocxWithMedia(editor.value, {
      filename: 'markdowntodocs-document.md',
      docFont: currentFont,
      fontSizePt: 11,
      pageSize: currentPageSize,
      orientation,
      pageMargin: 'normal',
      lineSpacing: '1.15',
      docAccent: 'slate',
    });
    showWebToast('Downloaded Word (.docx) with OMML equations & 3x PNG diagrams');
  });

  const buildRenderedWithMermaid = async (md: string): Promise<string> => {
    const html = renderMarkdownToHtml(md);
    const blocks = extractMermaidBlocks(md);
    const holder = document.createElement('div');
    holder.innerHTML = html;
    const nodes = holder.querySelectorAll('.mermaid-block');
    for (let i = 0; i < nodes.length; i++) {
      const code = blocks[i] ?? '';
      if (!code) continue;
      const svg = await renderMermaidToSvg(code);
      if (svg) {
        const div = document.createElement('div');
        div.className = 'mermaid-block mermaid-ready';
        div.innerHTML = `<div class="mermaid">${svg}</div>`;
        nodes[i].replaceWith(div);
      }
    }
    return holder.innerHTML;
  };

  pdfBtn?.addEventListener('click', async () => {
    const frameDoc = printFrame?.contentDocument || printFrame?.contentWindow?.document;
    const frameWin = printFrame?.contentWindow;
    if (!printFrame || !frameDoc || !frameWin) {
      window.print();
      return;
    }

    const renderedHtml = await buildRenderedWithMermaid(editor.value);
    const printHtml = buildPrintDocumentHtml({
      renderedHtml,
      docFont: currentFont,
      fontSizePt: 11,
      pageSize: currentPageSize,
      orientation,
      paginationMode: 'multi-page',
      pageMargin: 'normal',
      lineSpacing: '1.15',
      docAccent: 'slate',
      singlePageHeightMm: computeSinglePageHeightMm(1000, 'normal', 297),
    });

    frameDoc.open();
    frameDoc.write(printHtml);
    frameDoc.close();
    window.setTimeout(() => {
      frameWin.focus();
      frameWin.print();
    }, 100);
  });

  copyHtmlBtn?.addEventListener('click', async () => {
    try {
      const renderedHtml = await buildRenderedWithMermaid(editor.value);
      const cleanHtml = buildCleanHtmlSnippet(renderedHtml);
      lastCopiedCleanHtml = cleanHtml;
      await navigator.clipboard.writeText(cleanHtml);
      showWebToast('Copied Clean HTML to clipboard');
    } catch {
      showWebToast('Clipboard unavailable');
    }
  });

  htmlBtn?.addEventListener('click', async () => {
    const renderedHtml = await buildRenderedWithMermaid(editor.value);
    const htmlDoc = buildStandaloneHtmlDocument({
      renderedHtml,
      title: 'Markdown Document',
      docFont: currentFont,
      fontSizePt: 11,
      lineSpacing: '1.15',
      docAccent: 'slate',
      pageSize: currentPageSize,
      orientation,
    });
    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    downloadDataUrl(url, 'markdowntodocs-document.html');
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showWebToast('Downloaded standalone .html');
  });

  // Web Zoom Modal Controls
  document.getElementById('web-mmd-close')?.addEventListener('click', () => zoomModal?.classList.add('hidden'));
  zoomModal?.addEventListener('click', (e) => {
    if (e.target === zoomModal) zoomModal.classList.add('hidden');
  });
  document.getElementById('web-mmd-in')?.addEventListener('click', () => {
    mmdScale = Math.min(4, Math.round((mmdScale + 0.25) * 100) / 100);
    applyMmdTransform();
  });
  document.getElementById('web-mmd-out')?.addEventListener('click', () => {
    mmdScale = Math.max(0.3, Math.round((mmdScale - 0.25) * 100) / 100);
    applyMmdTransform();
  });
  document.getElementById('web-mmd-reset')?.addEventListener('click', () => {
    mmdScale = 1;
    mmdPanX = 0;
    mmdPanY = 0;
    applyMmdTransform();
  });
  zoomBgBtn?.addEventListener('click', () => {
    mmdBg = mmdBg === 'white' ? 'transparent' : 'white';
    zoomBgBtn.textContent = mmdBg === 'white' ? 'BG: White' : 'BG: Transparent';
  });
  document.getElementById('web-mmd-copy')?.addEventListener('click', async () => {
    if (!mmdSvg) return;
    try {
      const png = await rasterizeSvgToRetinaPng(mmdSvg, 'Mermaid Diagram', 2, mmdBg);
      if (!png) return;
      await copyPngBytesToClipboard(png.pngBytes);
      showWebToast(`Copied 2x PNG diagram (${mmdBg})`);
    } catch {
      showWebToast('Image clipboard unavailable');
    }
  });
  document.getElementById('web-mmd-png')?.addEventListener('click', async () => {
    if (!mmdSvg) return;
    const png = await rasterizeSvgToRetinaPng(mmdSvg, 'Mermaid Diagram', 2, mmdBg);
    if (png) downloadDataUrl(png.dataUrl, 'markdowntodocs-diagram.png');
  });
  document.getElementById('web-mmd-svg')?.addEventListener('click', () => {
    if (mmdSvg) downloadSvgMarkup(mmdSvg, 'markdowntodocs-diagram.svg');
  });

  let webDrag = false;
  let webStartX = 0;
  let webStartY = 0;
  let webOriginX = 0;
  let webOriginY = 0;
  zoomViewport?.addEventListener('wheel', (e) => {
    e.preventDefault();
    const d = e.deltaY < 0 ? 0.12 : -0.12;
    mmdScale = Math.min(4, Math.max(0.3, Math.round((mmdScale + d) * 100) / 100));
    applyMmdTransform();
  }, { passive: false });
  zoomViewport?.addEventListener('pointerdown', (e) => {
    webDrag = true;
    webStartX = e.clientX;
    webStartY = e.clientY;
    webOriginX = mmdPanX;
    webOriginY = mmdPanY;
    zoomViewport.classList.add('is-panning');
  });
  window.addEventListener('pointermove', (e) => {
    if (!webDrag) return;
    mmdPanX = webOriginX + (e.clientX - webStartX);
    mmdPanY = webOriginY + (e.clientY - webStartY);
    applyMmdTransform();
  });
  window.addEventListener('pointerup', () => {
    if (!webDrag) return;
    webDrag = false;
    zoomViewport?.classList.remove('is-panning');
  });

  themeBtn?.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, next);
    } catch {
      // ignore
    }
  });

  try {
    const savedTheme = window.localStorage.getItem(STORAGE_THEME_KEY);
    if (savedTheme === 'dark' || savedTheme === 'light') {
      document.documentElement.setAttribute('data-theme', savedTheme);
    }
    const savedDraft = window.localStorage.getItem(STORAGE_DRAFT_KEY);
    if (savedDraft && savedDraft.trim() && !isExportedHtmlPayload(savedDraft)) {
      editor.value = savedDraft;
      renderLive();
    } else {
      setPreset('ai', 'preset-ai');
    }
  } catch {
    setPreset('ai', 'preset-ai');
  }

  let liveRenderTimer: number | null = null;
  editor.addEventListener('input', () => {
    if (liveRenderTimer !== null) {
      window.clearTimeout(liveRenderTimer);
    }
    liveRenderTimer = window.setTimeout(() => {
      liveRenderTimer = null;
      renderLive();
    }, 150);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initWebConverter);
} else {
  initWebConverter();
}
