import { cleanAiArtifacts } from './ai-cleaner';
import { copyRichTextToClipboard } from './clipboard-html';
import { downloadDocxWithMedia } from './docx-export';
import {
  extractMermaidBlocks,
  prepareDocumentMediaForExport,
  renderMermaidToSvg,
} from './lib/mediaExport';
import {
  computeDocStats,
  countMarkdownArtifacts,
  renderMarkdownToHtml,
} from './markdown-engine';
import { buildPrintDocumentHtml, computeSinglePageHeightMm } from './print-document';
import type { DocFont, PageOrientation, PageSizeOption } from './storage';

const STORAGE_DRAFT_KEY = 'markdowntodocs_web_draft_v1';
const STORAGE_THEME_KEY = 'markdowntodocs_web_theme_v1';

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

Every **Mermaid** flowchart, sequence diagram, gantt, or pie chart renders locally and exports as crisp **2x Retina PNG** into Google Docs and Word \`.docx\`.

\`\`\`mermaid
flowchart LR
  A[AI Chat or .md File] --> B[Clean Citations & Parse]
  B --> C[Copy to Google Docs]
  B --> D[Export Word .docx]
  B --> E[Print Clean PDF]
\`\`\`

> [!TIP]
> Zero cloud uploads: diagrams rasterize cleanly in your browser's memory via HTML5 Canvas.`,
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
  const pasteBtn = document.getElementById('web-paste-btn') as HTMLButtonElement | null;
  const statsEl = document.getElementById('web-stats') as HTMLElement | null;
  const toastEl = document.getElementById('web-toast') as HTMLElement | null;
  const docsBar = document.getElementById('web-docs-bar') as HTMLElement | null;
  const printFrame = document.getElementById('web-print-frame') as HTMLIFrameElement | null;
  const themeBtn = document.getElementById('theme-btn') as HTMLButtonElement | null;

  if (!editor || !paper) return;

  let orientation: PageOrientation = 'portrait';
  let currentFont: DocFont = 'arial';
  let currentPageSize: PageSizeOption = 'a4';
  let mermaidGen = 0;
  let toastTimer: number | undefined;

  const showWebToast = (msg: string): void => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 5000);
  };

  const formatSummary = (action: 'paste' | 'copy', raw: string, cleaned: string): string => {
    const s = countMarkdownArtifacts(raw, cleaned);
    const parts: string[] = [];
    if (s.equations > 0) parts.push(`${s.equations} math equation${s.equations === 1 ? '' : 's'}`);
    if (s.diagrams > 0) parts.push(`${s.diagrams} diagram${s.diagrams === 1 ? '' : 's'}`);
    if (s.tables > 0) parts.push(`${s.tables} table${s.tables === 1 ? '' : 's'}`);
    if (s.cleanedAiArtifacts) parts.push('AI citations cleaned');
    const prefix = action === 'copy' ? 'Copied for Google Docs' : 'Pasted AI response';
    if (parts.length === 0) return `${prefix} — ready to paste!`;
    if (parts.length === 1) return `${prefix} — ${parts[0]}`;
    return `${prefix} — ${parts.slice(0, -1).join(', ')} & ${parts[parts.length - 1]}`;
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
      const svg = await renderMermaidToSvg(code);
      if (gen !== mermaidGen) return;
      if (svg) {
        let slot = blockEl.querySelector('.mermaid') as HTMLDivElement | null;
        if (!slot) {
          slot = document.createElement('div');
          slot.className = 'mermaid';
          blockEl.prepend(slot);
        }
        slot.innerHTML = svg;
        blockEl.classList.add('mermaid-ready');
      }
    }
  };

  const renderLive = (): void => {
    const md = editor.value;
    paper.innerHTML = renderMarkdownToHtml(md);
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
  });

  fontSelect?.addEventListener('change', () => {
    currentFont = fontSelect.value as DocFont;
    renderLive();
  });

  pageSelect?.addEventListener('change', () => {
    currentPageSize = pageSelect.value as PageSizeOption;
  });

  pasteBtn?.addEventListener('click', async () => {
    try {
      const raw = await navigator.clipboard.readText();
      if (!raw || !raw.trim()) {
        showWebToast('Clipboard is empty');
        return;
      }
      const cleaned = cleanAiArtifacts(raw);
      editor.value = cleaned;
      renderLive();
      showWebToast(formatSummary('paste', raw, cleaned));
    } catch {
      editor.focus();
      showWebToast('Press Cmd+V / Ctrl+V inside the editor');
    }
  });

  copyBtn?.addEventListener('click', async () => {
    const raw = editor.value;
    const cleaned = cleanAiArtifacts(raw);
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
      showWebToast(formatSummary('copy', raw, cleaned));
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
    showWebToast('Downloaded Word (.docx) with OMML equations & 2x PNG diagrams');
  });

  pdfBtn?.addEventListener('click', async () => {
    const frameDoc = printFrame?.contentDocument || printFrame?.contentWindow?.document;
    const frameWin = printFrame?.contentWindow;
    if (!printFrame || !frameDoc || !frameWin) {
      window.print();
      return;
    }

    const html = renderMarkdownToHtml(editor.value);
    const blocks = extractMermaidBlocks(editor.value);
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

    const printHtml = buildPrintDocumentHtml({
      renderedHtml: holder.innerHTML,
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
    if (savedDraft && savedDraft.trim()) {
      editor.value = savedDraft;
      renderLive();
    } else {
      setPreset('ai', 'preset-ai');
    }
  } catch {
    setPreset('ai', 'preset-ai');
  }

  editor.addEventListener('input', renderLive);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initWebConverter);
} else {
  initWebConverter();
}
