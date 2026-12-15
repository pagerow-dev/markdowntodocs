import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { PNG } from 'pngjs';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const ASSETS_DIR = path.join(ROOT, 'store-assets');

fs.mkdirSync(ASSETS_DIR, { recursive: true });

if (!fs.existsSync(path.join(DIST_DIR, 'studio.html'))) {
  throw new Error('dist/studio.html not found. Run npm run build first.');
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

const LOCAL_MD_VIEWER_SAMPLE = `# Project Architecture

Auto-rendered locally in Chrome with **Rendered | Raw** toggle and zero server uploads.

## Core Modules

- [x] **Parser**: GFM tables, checklists & callouts
- [x] **Math Engine**: KaTeX & editable Word OMML
- [x] **Diagrams**: Mermaid PNG & vector SVG

| Module | Bundle | Guarantee |
|:---|---:|:---|
| \`markdown-engine\` | 16 KB | Strict DOMPurify |
| \`docx-export\` | 35 KB | Offline OOXML |
| \`mediaExport\` | 12 KB | 2x Retina PNG |
`;

const SCREENSHOT_1_MD = `# Q4 Product Launch Brief

Formatted **100% locally** for **Google Docs**, **Word (.docx)** & **PDF**.

| Export Target | Output Fidelity | Uploads |
|:---|:---|---:|
| **Google Docs** | Rich Text + 3x Math | 0 bytes |
| **Word (.docx)** | Editable OMML Math | 0 bytes |
| **Clean PDF** | Multi- & Single-Page | 0 bytes |

$$
E = mc^2 \\qquad \\eta = \\frac{P_{\\text{out}}}{P_{\\text{in}}}
$$

\`\`\`mermaid
flowchart LR
  A["ChatGPT / Claude"] --> B["Clean & Format"]
  B --> C["Docs / Word / PDF"]
\`\`\`
`;

const SCREENSHOT_2_RAW_AI_MD = `Here is the **Q4 Throughput Summary** :contentReference[oaicite:0]{index=0}

### Key Findings 【4:0†source】

- Parsed **4.2M tokens** locally in browser memory
- Stripped broken \`**bold**\` stars & AI citations
- Preserved balanced table widths in Google Docs

| Region | Latency P95 | Throughput |
|:---|---:|---:|
| EU-Central | 11 ms | 14.2k req/s |
| US-East | 13 ms | 18.6k req/s |

$$
R = \\frac{\\sum_{i=1}^{n} w_i x_i}{\\sum_{i=1}^{n} w_i}
$$
`;

const SCREENSHOT_3_DARK_MD = `# Local Architecture & Flow

Crisp **Graphite & Ruby** Dark Mode with continuous Single-Page PDF.

$$
T_{\\text{total}} = \\frac{N_{\\text{tokens}}}{R_{\\text{parse}}} + \\sum_{k=1}^{M} t_k
$$

\`\`\`mermaid
flowchart LR
  A["Markdown / AI"] --> B["KaTeX + Mermaid"]
  B --> C["Single-Page PDF"]
\`\`\`

- Zero dark-background artifacts when pasting into Google Docs
- 10 office fonts, custom margins & running headers/footers
`;

const MERGE_CHAPTER_1 = `# Overview\n\nAll Q4 deliverables run **100% locally** inside Chrome with zero cloud uploads.\n`;
const MERGE_CHAPTER_2 = `# Architecture\n\nOffline OOXML + KaTeX math + strict Mermaid rendering.\n`;
const MERGE_CHAPTER_3 = `# Roadmap\n\n- [x] Verify Google Docs Rich Text\n- [x] Verify Word (.docx) OMML equations\n`;

function escHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function findChromeExecutable() {
  const candidates = [
    process.env.CHROME_EXECUTABLE_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function startDistServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      const pathname = decodeURIComponent(reqUrl.pathname);

      if (pathname === '/project-architecture.md') {
        const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>project-architecture.md</title>
  <script src="/content.js" defer></script>
</head>
<body><pre>${escHtml(LOCAL_MD_VIEWER_SAMPLE)}</pre></body>
</html>`;
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
        return;
      }

      const relPath = pathname === '/' ? 'studio.html' : pathname.replace(/^\/+/, '');
      const fullPath = path.resolve(DIST_DIR, relPath);
      if (!fullPath.startsWith(DIST_DIR + path.sep) && fullPath !== DIST_DIR) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }

      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });

    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${addr.port}`,
      });
    });
  });
}

function saveRgba2xToRgb24Png(rgba2xBuffer, targetWidth, targetHeight, outPath) {
  const src = PNG.sync.read(rgba2xBuffer);
  const scaleX = src.width / targetWidth;
  const scaleY = src.height / targetHeight;

  const rgbPng = new PNG({
    width: targetWidth,
    height: targetHeight,
    colorType: 2,
    inputColorType: 2,
    inputHasAlpha: false,
    bitDepth: 8,
  });

  const out = Buffer.alloc(targetWidth * targetHeight * 3);
  if (Math.round(scaleX) === 2 && Math.round(scaleY) === 2) {
    const sw = src.width;
    for (let y = 0; y < targetHeight; y++) {
      const sy = y * 2;
      for (let x = 0; x < targetWidth; x++) {
        const sx = x * 2;
        const i00 = (sy * sw + sx) * 4;
        const i10 = (sy * sw + sx + 1) * 4;
        const i01 = ((sy + 1) * sw + sx) * 4;
        const i11 = ((sy + 1) * sw + sx + 1) * 4;
        const j = (y * targetWidth + x) * 3;
        out[j] = Math.round((src.data[i00] + src.data[i10] + src.data[i01] + src.data[i11]) / 4);
        out[j + 1] = Math.round((src.data[i00 + 1] + src.data[i10 + 1] + src.data[i01 + 1] + src.data[i11 + 1]) / 4);
        out[j + 2] = Math.round((src.data[i00 + 2] + src.data[i10 + 2] + src.data[i01 + 2] + src.data[i11 + 2]) / 4);
      }
    }
  } else {
    for (let y = 0; y < targetHeight; y++) {
      const sy = Math.min(src.height - 1, Math.floor(y * scaleY));
      for (let x = 0; x < targetWidth; x++) {
        const sx = Math.min(src.width - 1, Math.floor(x * scaleX));
        const i = (sy * src.width + sx) * 4;
        const j = (y * targetWidth + x) * 3;
        out[j] = src.data[i];
        out[j + 1] = src.data[i + 1];
        out[j + 2] = src.data[i + 2];
      }
    }
  }

  rgbPng.data = out;
  const written = PNG.sync.write(rgbPng, { colorType: 2, inputColorType: 2, bitDepth: 8 });
  fs.writeFileSync(outPath, written);
  console.log(`Generated ${path.relative(ROOT, outPath)} (${targetWidth}x${targetHeight}, 24-bit RGB, ${(written.length / 1024).toFixed(1)} KB)`);
}

function frameTemplate({
  headerTheme = 'dark-charcoal', // 'dark-charcoal' (#1C1C1B) | 'dark-obsidian' (#14161B) | 'light' (#FAF9F6)
  badgesHtml = '',
  title,
  subtitle,
  contentHtml,
}) {
  const isLightHeader = headerTheme === 'light';
  const canvasBg = headerTheme === 'dark-obsidian' ? '#14161B' : isLightHeader ? '#FAF9F6' : '#1C1C1B';
  const titleColor = isLightHeader ? '#1C1C1B' : '#FFFFFF';
  const subColor = isLightHeader ? '#4A4945' : '#D1D5DB';
  const stageBorder = isLightHeader ? '#D5D2C8' : '#323846';
  const stageShadow = isLightHeader
    ? '0 14px 36px rgba(28, 28, 27, 0.12)'
    : '0 18px 46px rgba(0, 0, 0, 0.48)';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 1280px;
      height: 800px;
      overflow: hidden;
      background: ${canvasBg};
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .top-stripe {
      width: 1280px;
      height: 4px;
      background: #C62828;
      flex-shrink: 0;
    }
    .canvas {
      width: 1280px;
      height: 796px;
      display: flex;
      flex-direction: column;
      padding: 18px 26px 22px;
      background: ${canvasBg};
    }
    .banner {
      display: flex;
      flex-direction: column;
      gap: 7px;
      margin-bottom: 14px;
      flex-shrink: 0;
    }
    .badges-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .eyebrow-white {
      display: inline-flex;
      align-items: center;
      padding: 4px 12px;
      border-radius: 999px;
      background: #FFFFFF;
      color: #1C1C1B;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.03em;
    }
    .eyebrow-subtle {
      display: inline-flex;
      align-items: center;
      padding: 4px 12px;
      border-radius: 999px;
      background: #2A2E37;
      border: 1px solid #3C4250;
      color: #F3F4F6;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.02em;
    }
    .eyebrow-ruby {
      display: inline-flex;
      align-items: center;
      padding: 4px 12px;
      border-radius: 999px;
      background: #C62828;
      color: #FFFFFF;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.05em;
    }
    .banner-title {
      font-size: 36px;
      font-weight: 800;
      letter-spacing: -0.025em;
      line-height: 1.12;
      color: ${titleColor};
      white-space: nowrap;
    }
    .banner-sub {
      font-size: 17px;
      font-weight: 500;
      line-height: 1.3;
      color: ${subColor};
    }
    .stage {
      flex: 1;
      min-height: 0;
      border-radius: 12px;
      border: 1.5px solid ${stageBorder};
      box-shadow: ${stageShadow};
      overflow: hidden;
      background: ${isLightHeader ? '#FFFFFF' : '#1C1F26'};
      display: flex;
      position: relative;
    }
    .stage > img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      object-position: top center;
      display: block;
    }
  </style>
</head>
<body>
  <div class="top-stripe"></div>
  <div class="canvas">
    <div class="banner">
      <div class="badges-row">${badgesHtml}</div>
      <div class="banner-title">${title}</div>
      <div class="banner-sub">${subtitle}</div>
    </div>
    <div class="stage">${contentHtml}</div>
  </div>
</body>
</html>`;
}

async function openStudioPrepared(browser, baseUrl, options) {
  const {
    theme = 'light',
    paginationMode = 'multi-page',
    fontSizePt = 13,
    width = 1280,
    height = 648,
    markdown,
  } = options;

  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  await page.addInitScript(({ th, pm, pt }) => {
    try {
      window.localStorage.setItem('md_studio_theme', JSON.stringify(th));
      window.localStorage.setItem('md_studio_viewMode', JSON.stringify('split'));
      window.localStorage.setItem('md_studio_dismissedFileUrlHint', JSON.stringify(true));
      window.localStorage.setItem('md_studio_quickGuideDismissed', JSON.stringify(true));
      window.localStorage.setItem('md_studio_paginationMode', JSON.stringify(pm));
      window.localStorage.setItem('md_studio_fontSizePt', JSON.stringify(pt));
      window.localStorage.setItem('md_studio_syncScroll', JSON.stringify(false));
      if (navigator.clipboard) {
        navigator.clipboard.write = async () => {};
        navigator.clipboard.writeText = async () => {};
      }
    } catch {
      // ignore
    }
  }, { th: theme, pm: paginationMode, pt: fontSizePt });

  await page.goto(`${baseUrl}/studio.html`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#markdown-input');

  // Zoomed typography & tight preview stage for maximum CWS thumbnail legibility
  await page.addStyleTag({
    content: `
      .studio-header { padding: 8px 16px !important; }
      .brand-title { font-size: 13.5px !important; }
      #markdown-input { font-size: 15px !important; line-height: 1.48 !important; padding: 14px 18px !important; }
      .sheet-stage { padding: 10px 14px !important; }
      #document-sheet { padding: 20px 26px !important; width: 100% !important; max-width: 100% !important; font-size: 13pt !important; }
      #document-sheet h1 { font-size: 1.55em !important; margin-bottom: 0.35em !important; }
      #document-sheet h2, #document-sheet h3 { margin: 0.7em 0 0.3em !important; }
      #document-sheet table { margin: 0.6em 0 !important; font-size: 0.92em !important; }
      #document-sheet .md-math-block { margin: 0.55em 0 !important; }
      #document-sheet .mermaid-block { margin: 0.55em 0 !important; padding: 8px !important; }
      .pane-footer { font-size: 11px !important; gap: 6px !important; }
    `,
  });

  if (markdown !== undefined) {
    await page.fill('#markdown-input', markdown);
    await page.waitForTimeout(260);
  }

  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const ta = document.getElementById('markdown-input');
    const sc = document.getElementById('preview-scroll');
    if (ta) ta.scrollTop = 0;
    if (sc) sc.scrollTop = 0;
  });

  return { context, page };
}

async function generatePromoTile(browser) {
  const context = await browser.newContext({
    viewport: { width: 440, height: 280 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  await page.setContent(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 440px;
      height: 280px;
      overflow: hidden;
      background: #1C1C1B;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .top-bar {
      width: 440px;
      height: 4px;
      background: #C62828;
    }
    .tile {
      width: 440px;
      height: 276px;
      background: #1C1C1B;
      padding: 20px 24px 22px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .top-row {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .logo {
      width: 48px;
      height: 48px;
      border-radius: 11px;
      background: #C62828;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 4px 12px rgba(198, 40, 40, 0.38);
    }
    .pill-local {
      padding: 6px 13px;
      border-radius: 999px;
      background: #2A2E37;
      border: 1px solid #3E4554;
      color: #F9FAFB;
      font-size: 11.5px;
      font-weight: 700;
      letter-spacing: 0.04em;
      white-space: nowrap;
    }
    .titles {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .title-line {
      font-size: 26px;
      font-weight: 800;
      letter-spacing: -0.025em;
      line-height: 1.15;
      color: #FFFFFF;
    }
    .title-accent {
      color: #FF5252;
    }
    .chips {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
    }
    .chip {
      height: 40px;
      border-radius: 9px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 13.5px;
      font-weight: 800;
      white-space: nowrap;
    }
    .chip-ruby {
      background: #C62828;
      color: #FFFFFF;
    }
    .chip-paper {
      background: #FAF9F6;
      color: #1C1C1B;
    }
  </style>
</head>
<body>
  <div class="top-bar"></div>
  <div class="tile">
    <div class="top-row">
      <div class="logo">
        <svg width="48" height="48" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg">
          <rect width="128" height="128" rx="28" fill="#C62828"/>
          <path d="M13 102V26H31L48 56L65 26H83V102H66V57L48 87L30 57V102H13Z" fill="#FFFFFF"/>
          <path d="M107 26V72H118L98 103L78 72H89V26H107Z" fill="#FFFFFF"/>
        </svg>
      </div>
      <span class="pill-local">100% LOCAL · ZERO UPLOADS</span>
    </div>

    <div class="titles">
      <div class="title-line">Turn AI &amp; Markdown</div>
      <div class="title-line">into <span class="title-accent">Docs, Word &amp; PDF</span></div>
    </div>

    <div class="chips">
      <div class="chip chip-ruby">Google Docs</div>
      <div class="chip chip-paper">Word (.docx)</div>
      <div class="chip chip-paper">Clean PDF</div>
    </div>
  </div>
</body>
</html>`);

  const buf2x = await page.screenshot({ type: 'png' });
  saveRgba2xToRgb24Png(buf2x, 440, 280, path.join(ASSETS_DIR, 'promo-440x280.png'));
  await context.close();
}

async function composeScreenshot(browser, opts) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await page.setContent(frameTemplate(opts));
  const buf2x = await page.screenshot({ type: 'png' });
  saveRgba2xToRgb24Png(buf2x, 1280, 800, path.join(ASSETS_DIR, opts.outFile));
  await context.close();
}

async function main() {
  const { server, baseUrl } = await startDistServer();
  const executablePath = findChromeExecutable();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : { channel: 'chrome' }),
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    // 0. High-contrast Promo 440x280
    await generatePromoTile(browser);

    // 1. Screenshot 1: Dark #1C1C1B Header + Zoomed Light Split Studio
    const { context: c1, page: p1 } = await openStudioPrepared(browser, baseUrl, {
      theme: 'light',
      width: 1280,
      height: 648,
      fontSizePt: 13,
      markdown: SCREENSHOT_1_MD,
    });
    await p1.waitForSelector('.mermaid-block svg', { timeout: 10000 });
    await p1.waitForTimeout(250);
    const s1Shot = await p1.screenshot({ type: 'png' });
    await c1.close();
    await composeScreenshot(browser, {
      headerTheme: 'dark-charcoal',
      badgesHtml:
        '<span class="eyebrow-white">ChatGPT · Claude · Gemini</span><span class="eyebrow-subtle">100% Local · 1-Click Export</span>',
      title: 'Paste Markdown &amp; AI Chats → Get Clean Google Docs &amp; Word',
      subtitle: 'Instant Rich Text formatting, tables, math equations &amp; diagrams — 100% local in your browser.',
      contentHtml: `<img src="data:image/png;base64,${s1Shot.toString('base64')}" alt="Live Studio split workflow" />`,
      outFile: 'screenshot-1-1280x800.png',
    });

    // 2. Screenshot 2: Light #FAF9F6 Header + Active Paste AI + Before/After + Copied Banner
    const { context: c2, page: p2 } = await openStudioPrepared(browser, baseUrl, {
      theme: 'light',
      width: 1280,
      height: 648,
      fontSizePt: 13,
      markdown: SCREENSHOT_2_RAW_AI_MD,
    });
    await p2.waitForSelector('#preview-body math', { timeout: 10000 });
    await p2.click('#btn-copy-rich');
    await p2.waitForTimeout(350);
    await p2.evaluate(() => {
      const toast = document.getElementById('toast');
      if (toast) toast.classList.add('hidden');
      const notice = document.getElementById('copy-notice-text');
      if (notice) {
        notice.textContent = '✓ Copied for Google Docs — Open docs.new & press Cmd+V';
      }
      const pasteBtn = document.getElementById('btn-paste-ai');
      if (pasteBtn) {
        pasteBtn.style.borderColor = '#C62828';
        pasteBtn.style.boxShadow = '0 0 0 3px rgba(198, 40, 40, 0.28)';
      }
    });
    const s2Shot = await p2.screenshot({ type: 'png' });
    await c2.close();
    await composeScreenshot(browser, {
      headerTheme: 'light',
      badgesHtml:
        '<span class="eyebrow-ruby">1-CLICK AI CLEANER</span><span class="eyebrow-white" style="border:1px solid #D5D2C8;">ChatGPT · Claude · Gemini</span>',
      title: 'Strip Messy AI Citations &amp; Raw Markdown Automatically',
      subtitle: 'One click removes citation tags, broken stars &amp; raw LaTeX — ready to paste into Google Docs.',
      contentHtml: `<img src="data:image/png;base64,${s2Shot.toString('base64')}" alt="Clean messy AI responses in 1 click" />`,
      outFile: 'screenshot-2-1280x800.png',
    });

    // 3. Screenshot 3: Dark #14161B Header + Unobstructed Dark Mode Mermaid & Math + Side Feature Pill
    const { context: c3, page: p3 } = await openStudioPrepared(browser, baseUrl, {
      theme: 'dark',
      paginationMode: 'single-page',
      width: 1280,
      height: 648,
      fontSizePt: 13,
      markdown: SCREENSHOT_3_DARK_MD,
    });
    await p3.waitForSelector('.mermaid-block svg', { timeout: 10000 });
    await p3.waitForTimeout(250);
    const s3Shot = await p3.screenshot({ type: 'png' });
    await c3.close();
    await composeScreenshot(browser, {
      headerTheme: 'dark-obsidian',
      badgesHtml:
        '<span class="eyebrow-ruby">DARK MODE &amp; DIAGRAMS</span><span class="eyebrow-subtle">Zero URL Headers</span>',
      title: 'Crisp Mermaid Flowcharts, Math &amp; Single-Page PDF',
      subtitle: 'Export vector diagrams, editable Word (.docx) equations &amp; continuous PDFs without page cuts.',
      contentHtml: `
        <img src="data:image/png;base64,${s3Shot.toString('base64')}" alt="Dark Mode Studio with Mermaid diagrams and KaTeX equations" />
        <div style="position:absolute;right:22px;bottom:56px;background:#232730;border:1.5px solid #C62828;color:#F3F4F6;padding:8px 14px;border-radius:999px;font-size:12.5px;font-weight:700;box-shadow:0 8px 24px rgba(0,0,0,0.45);letter-spacing:0.01em;">
          Single-Page Continuous PDF · 10 Office Fonts
        </div>`,
      outFile: 'screenshot-3-1280x800.png',
    });

    // 4. Screenshot 4: Dark #1C1C1B Header + Local .md Auto-Viewer (Red [M↓]) + Merge .md Files
    const cViewer = await browser.newContext({
      viewport: { width: 810, height: 740 },
      deviceScaleFactor: 2,
    });
    const pViewer = await cViewer.newPage();
    await pViewer.addInitScript(() => {
      try {
        window.localStorage.setItem('md_studio_theme', JSON.stringify('light'));
        window.localStorage.setItem('md_studio_dismissedFileUrlHint', JSON.stringify(true));
      } catch {
        // ignore
      }
    });
    await pViewer.goto(`${baseUrl}/project-architecture.md`, { waitUntil: 'networkidle' });
    await pViewer.waitForSelector('#md-studio-viewer-host', { timeout: 10000 });
    await pViewer.waitForTimeout(250);
    const viewerShot = await pViewer.screenshot({ type: 'png' });
    await cViewer.close();

    const { context: cMerge, page: pMerge } = await openStudioPrepared(browser, baseUrl, {
      theme: 'light',
      width: 1100,
      height: 820,
      markdown: SCREENSHOT_1_MD,
    });
    await pMerge.click('#btn-merge-files');
    await pMerge.waitForSelector('#merge-file-input', { state: 'attached' });
    await pMerge.setInputFiles('#merge-file-input', [
      { name: '01-overview.md', mimeType: 'text/markdown', buffer: Buffer.from(MERGE_CHAPTER_1, 'utf8') },
      { name: '02-architecture.md', mimeType: 'text/markdown', buffer: Buffer.from(MERGE_CHAPTER_2, 'utf8') },
      { name: '03-roadmap.md', mimeType: 'text/markdown', buffer: Buffer.from(MERGE_CHAPTER_3, 'utf8') },
    ]);
    await pMerge.fill('#merge-doc-title', 'Q4 Architecture & Release Plan');
    await pMerge.fill('#merge-header-text', 'Product Engineering · Confidential');
    await pMerge.fill('#merge-footer-text', 'Generated locally in Chrome');
    const pb = pMerge.locator('#merge-page-break');
    if (!(await pb.isChecked())) await pb.check();
    await pMerge.evaluate(() => {
      const ea = document.getElementById('early-access-toast');
      if (ea) ea.classList.add('hidden');
      const toast = document.getElementById('toast');
      if (toast) toast.classList.add('hidden');
      const proNote = document.querySelector('#merge-modal .modal-pro-note');
      if (proNote) proNote.style.display = 'none';
      const card = document.querySelector('#merge-modal .modal-card');
      if (card) card.style.maxHeight = 'none';
      const list = document.getElementById('merge-file-list');
      if (list) list.style.maxHeight = 'none';
    });
    await pMerge.waitForTimeout(200);
    const mergeCardShot = await pMerge.locator('#merge-modal .modal-card').screenshot({
      type: 'png',
      animations: 'disabled',
    });
    await cMerge.close();

    const dualHtml = `
      <div style="width:100%;height:100%;display:grid;grid-template-columns:1.12fr 0.88fr;gap:14px;padding:12px;background:#F3F1EC;align-items:stretch;">
        <div style="border-radius:10px;border:1.5px solid #D5D2C8;background:#FFFFFF;overflow:hidden;box-shadow:0 4px 16px rgba(28,28,27,0.06);display:flex;align-items:flex-start;justify-content:center;">
          <img src="data:image/png;base64,${viewerShot.toString('base64')}" style="width:100%;height:auto;display:block;" alt="Local .md Auto-Viewer" />
        </div>
        <div style="border-radius:10px;border:1.5px solid #D5D2C8;background:#FAF9F6;overflow:hidden;box-shadow:0 4px 16px rgba(28,28,27,0.06);display:flex;align-items:center;justify-content:center;padding:8px;">
          <img src="data:image/png;base64,${mergeCardShot.toString('base64')}" style="max-width:100%;max-height:100%;object-fit:contain;border-radius:10px;box-shadow:0 8px 24px rgba(28,28,27,0.12);display:block;" alt="Batch Merge .md Files modal" />
        </div>
      </div>`;

    await composeScreenshot(browser, {
      headerTheme: 'dark-charcoal',
      badgesHtml:
        '<span class="eyebrow-ruby">LOCAL .MD VIEWER &amp; MERGE</span><span class="eyebrow-subtle">Offline Batch Export</span>',
      title: 'Open Local .md Files in Chrome &amp; Merge Chapters into One',
      subtitle: 'Double-click any Markdown file to preview instantly, or combine multiple .md files into one Word/PDF.',
      contentHtml: dualHtml,
      outFile: 'screenshot-4-1280x800.png',
    });
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
