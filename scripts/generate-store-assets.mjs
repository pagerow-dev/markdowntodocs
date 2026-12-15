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

const LOCAL_MD_VIEWER_SAMPLE = `# Project Architecture & Export Spec

> [!TIP]
> Auto-rendered locally in Chrome from \`file://\` with **Rendered | Raw** switching and zero cloud uploads.

## Core Pipeline Modules

- [x] **Markdown Engine**: GFM tables, checklists, highlights & callouts
- [x] **Math Typesetting**: KaTeX equations + editable Word OMML
- [x] **Diagram Engine**: Auto-repaired Mermaid flowcharts (PNG / SVG)

| Module | Bundle | Runtime Guarantee |
|:---|---:|:---|
| \`markdown-engine.ts\` | 15.9 KB | Strict DOMPurify sanitization |
| \`docx-export.ts\` | 34.9 KB | Offline OOXML ZIP via fflate |
| \`mediaExport.ts\` | 12.1 KB | Local SVG & 2x Retina PNG |
`;

const SCREENSHOT_1_MD = `# Q4 Product Launch Brief

Formatted **100% locally** for **Google Docs**, **Word (.docx)** & **PDF**.

| Export Target | Format Fidelity | Uploads |
|:---|:---|---:|
| **Google Docs** | Rich Text + 3x Math | 0 bytes |
| **Word (.docx)** | Editable Word OMML | 0 bytes |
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

### Key Performance Findings 【4:0†source】

- Parsed **4.2M Markdown tokens** in local memory
- Removed raw \`**bold**\` clutter & citation tokens
- Kept proportional columns cleanly in Google Docs

| Region | Latency P95 | Throughput |
|:---|---:|---:|
| EU-Central | 11 ms | 14.2k req/s |
| US-East | 13 ms | 18.6k req/s |

$$
R = \\frac{\\sum_{i=1}^{n} w_i x_i}{\\sum_{i=1}^{n} w_i}
$$
`;

const SCREENSHOT_3_DARK_MD = `# Local Architecture & Flow

> [!NOTE]
> Crisp **Graphite & Ruby** Dark Mode with continuous Single-Page PDF.

$$
T = \\frac{N_{\\text{tokens}}}{R_{\\text{parse}}} + \\sum_{k=1}^{M} t_k
$$

\`\`\`mermaid
flowchart LR
  A["Input .md"] --> B["KaTeX"]
  B --> C["PDF"]
\`\`\`

- Zero dark paste artifacts
- Running headers & footers
`;

const MERGE_CHAPTER_1 = `# Executive Summary\n\nAll Q4 deliverables run **100% locally** inside Chrome with zero cloud uploads.\n`;
const MERGE_CHAPTER_2 = `# System Architecture\n\nOffline OOXML + KaTeX math + strict Mermaid rendering.\n`;
const MERGE_CHAPTER_3 = `# Release Checklist\n\n- [x] Verify Google Docs Rich Text\n- [x] Verify Word (.docx) OMML equations\n`;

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

/**
 * Downsamples a 2x Retina RGBA PNG capture using crisp 2x2 box averaging
 * and writes a flat 24-bit RGB PNG (colorType=2, bitDepth=8) required by CWS.
 */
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

function frameTemplate({ dark = false, title, subtitle, contentHtml }) {
  const bg = dark ? '#14161B' : '#FAF9F6';
  const topBorder = dark ? '#2A2F3A' : '#E6E4DF';
  const titleColor = dark ? '#F3F4F6' : '#1C1C1B';
  const subColor = dark ? '#9CA3AF' : '#4A4945';
  const frameBorder = dark ? '#323846' : '#DCD9D0';
  const frameShadow = dark
    ? '0 14px 40px rgba(0, 0, 0, 0.45)'
    : '0 12px 34px rgba(28, 28, 27, 0.09)';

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
      background: ${bg};
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .canvas {
      width: 1280px;
      height: 800px;
      display: flex;
      flex-direction: column;
      padding: 20px 26px 22px;
      background: ${bg};
    }
    .banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      padding-bottom: 14px;
      margin-bottom: 14px;
      border-bottom: 1px solid ${topBorder};
      flex-shrink: 0;
    }
    .banner-copy {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .banner-title {
      font-size: 28px;
      font-weight: 800;
      letter-spacing: -0.025em;
      line-height: 1.16;
      color: ${titleColor};
    }
    .banner-sub {
      font-size: 15.5px;
      font-weight: 500;
      line-height: 1.32;
      color: ${subColor};
    }
    .stage {
      flex: 1;
      min-height: 0;
      border-radius: 12px;
      border: 1.5px solid ${frameBorder};
      box-shadow: ${frameShadow};
      overflow: hidden;
      background: ${dark ? '#1C1F26' : '#FFFFFF'};
      display: flex;
    }
    .stage > img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: top center;
      display: block;
    }
  </style>
</head>
<body>
  <div class="canvas">
    <div class="banner">
      <div class="banner-copy">
        <div class="banner-title">${title}</div>
        <div class="banner-sub">${subtitle}</div>
      </div>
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
    fontSizePt = 10,
    width = 1360,
    height = 742,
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
      background: #FAF9F6;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .tile {
      width: 440px;
      height: 280px;
      background: #FAF9F6;
      padding: 16px;
      display: flex;
    }
    .card {
      flex: 1;
      background: #FFFFFF;
      border: 1.5px solid #E2DFD7;
      border-radius: 14px;
      padding: 18px 20px 16px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      box-shadow: 0 4px 16px rgba(28, 28, 27, 0.04);
    }
    .top-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .logo {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      background: #C62828;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .badges {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: nowrap;
    }
    .pill-local {
      padding: 5px 11px;
      border-radius: 999px;
      background: #F3F1EC;
      border: 1px solid #DCD9D0;
      color: #1C1C1B;
      font-size: 11.5px;
      font-weight: 700;
      white-space: nowrap;
    }
    .pill-pro {
      padding: 5px 11px;
      border-radius: 999px;
      background: #FFFFFF;
      border: 1px solid #C62828;
      color: #C62828;
      font-size: 11.5px;
      font-weight: 700;
      white-space: nowrap;
    }
    .titles {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .title-1 {
      font-size: 19px;
      font-weight: 800;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: #1C1C1B;
    }
    .title-2 {
      font-size: 16.5px;
      font-weight: 800;
      letter-spacing: -0.015em;
      line-height: 1.2;
      color: #C62828;
    }
    .chips {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 9px;
    }
    .chip {
      height: 36px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12.5px;
      font-weight: 700;
      white-space: nowrap;
    }
    .chip-ruby {
      background: #C62828;
      border: 1px solid #C62828;
      color: #FFFFFF;
    }
    .chip-paper {
      background: #FFFFFF;
      border: 1.5px solid #1C1C1B;
      color: #1C1C1B;
    }
    .bottom-line {
      font-size: 11.5px;
      font-weight: 600;
      color: #5C5B57;
      letter-spacing: -0.005em;
    }
  </style>
</head>
<body>
  <div class="tile">
    <div class="card">
      <div class="top-row">
        <div class="logo">
          <svg width="44" height="44" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg">
            <rect width="128" height="128" rx="28" fill="#C62828"/>
            <path d="M13 102V26H31L48 56L65 26H83V102H66V57L48 87L30 57V102H13Z" fill="#FFFFFF"/>
            <path d="M107 26V72H118L98 103L78 72H89V26H107Z" fill="#FFFFFF"/>
          </svg>
        </div>
        <div class="badges">
          <span class="pill-local">100% Local</span>
          <span class="pill-pro">PRO · Early Access</span>
        </div>
      </div>

      <div class="titles">
        <div class="title-1">Markdown Viewer, Editor &amp; Converter</div>
        <div class="title-2">to Google Docs, Word &amp; PDF</div>
      </div>

      <div class="chips">
        <div class="chip chip-ruby">Google Docs</div>
        <div class="chip chip-paper">Word (.docx)</div>
        <div class="chip chip-paper">Clean PDF</div>
      </div>

      <div class="bottom-line">ChatGPT, Claude &amp; Gemini · Sharp Math · Local .md Files</div>
    </div>
  </div>
</body>
</html>`);

  const buf2x = await page.screenshot({ type: 'png' });
  saveRgba2xToRgb24Png(buf2x, 440, 280, path.join(ASSETS_DIR, 'promo-440x280.png'));
  await context.close();
}

async function composeScreenshot(browser, { dark, title, subtitle, contentHtml, outFile }) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await page.setContent(frameTemplate({ dark, title, subtitle, contentHtml }));
  const buf2x = await page.screenshot({ type: 'png' });
  saveRgba2xToRgb24Png(buf2x, 1280, 800, path.join(ASSETS_DIR, outFile));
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
    // 0. Promo 440x280
    await generatePromoTile(browser);

    // 1. Screenshot 1: Light Mode Split Workflow (Markdown + Math + Mermaid)
    const { context: c1, page: p1 } = await openStudioPrepared(browser, baseUrl, {
      theme: 'light',
      width: 1360,
      height: 742,
      fontSizePt: 10,
      markdown: SCREENSHOT_1_MD,
    });
    await p1.waitForSelector('.mermaid-block svg', { timeout: 10000 });
    await p1.waitForTimeout(250);
    await p1.evaluate(() => {
      const sheet = document.getElementById('document-sheet');
      if (sheet) sheet.style.padding = '28px 34px';
    });
    await p1.waitForTimeout(100);
    const s1Shot = await p1.screenshot({ type: 'png' });
    await c1.close();
    await composeScreenshot(browser, {
      dark: false,
      title: 'Paste AI Chats &amp; Markdown → Clean Google Docs, Word &amp; PDF',
      subtitle: 'Type or paste Markdown on the left — get formatted headings, tables, math &amp; diagrams ready in 1 click.',
      contentHtml: `<img src="data:image/png;base64,${s1Shot.toString('base64')}" alt="Live Studio split view" />`,
      outFile: 'screenshot-1-1280x800.png',
    });

    // 2. Screenshot 2: Before -> After AI Cleanup + Rich Text Copy Banner
    const { context: c2, page: p2 } = await openStudioPrepared(browser, baseUrl, {
      theme: 'light',
      width: 1360,
      height: 742,
      fontSizePt: 10,
      markdown: SCREENSHOT_2_RAW_AI_MD,
    });
    await p2.waitForSelector('#preview-body math', { timeout: 10000 });
    await p2.click('#btn-copy-rich');
    await p2.waitForTimeout(350);
    await p2.evaluate(() => {
      const toast = document.getElementById('toast');
      if (toast) toast.classList.add('hidden');
      const sheet = document.getElementById('document-sheet');
      if (sheet) sheet.style.padding = '26px 34px';
      const btn = document.getElementById('btn-copy-rich');
      if (btn) btn.style.boxShadow = '0 0 0 3px rgba(198, 40, 40, 0.25)';
    });
    const s2Shot = await p2.screenshot({ type: 'png' });
    await c2.close();
    await composeScreenshot(browser, {
      dark: false,
      title: 'Clean Messy AI Responses for Google Docs &amp; Word (.docx)',
      subtitle: 'Paste AI removes citation tags, raw LaTeX &amp; broken Markdown — exporting Rich Text or editable Word files.',
      contentHtml: `<img src="data:image/png;base64,${s2Shot.toString('base64')}" alt="Clean AI response before and after" />`,
      outFile: 'screenshot-2-1280x800.png',
    });

    // 3. Screenshot 3: Graphite + Ruby Dark Mode + Mermaid + Open Page & PDF Popover
    const { context: c3, page: p3 } = await openStudioPrepared(browser, baseUrl, {
      theme: 'dark',
      paginationMode: 'single-page',
      width: 1360,
      height: 742,
      fontSizePt: 10,
      markdown: SCREENSHOT_3_DARK_MD,
    });
    await p3.waitForSelector('.mermaid-block svg', { timeout: 10000 });
    await p3.evaluate(() => {
      const sheet = document.getElementById('document-sheet');
      if (sheet) sheet.style.padding = '28px 34px';
    });
    await p3.waitForTimeout(200);
    await p3.click('#btn-page-setup');
    await p3.waitForTimeout(200);
    await p3.evaluate(() => {
      const sel = document.getElementById('select-pagination');
      if (sel) sel.value = 'single-page';
      const pop = document.getElementById('page-setup-popover');
      if (pop) {
        pop.style.padding = '12px 14px';
        pop.style.gap = '7px';
        pop.style.width = '290px';
      }
      const mmd = document.querySelector('.mermaid-block svg');
      if (mmd) {
        mmd.style.marginLeft = '0';
        mmd.style.marginRight = 'auto';
        mmd.style.maxWidth = '58%';
      }
    });
    const s3Shot = await p3.screenshot({ type: 'png' });
    await c3.close();
    await composeScreenshot(browser, {
      dark: true,
      title: 'Dark Mode Studio · Diagrams, Equations &amp; Continuous PDF',
      subtitle: 'Auto-repaired Mermaid flowcharts, crisp math, 10 office fonts &amp; Single-Page PDF with zero browser URLs.',
      contentHtml: `<img src="data:image/png;base64,${s3Shot.toString('base64')}" alt="Dark Mode Studio with Mermaid and Page & PDF settings" />`,
      outFile: 'screenshot-3-1280x800.png',
    });

    // 4. Screenshot 4: Local .md Auto-Viewer (dist/content.js) + Merge .md Files Modal (dist/studio.html)
    const cViewer = await browser.newContext({
      viewport: { width: 820, height: 780 },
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
      width: 1120,
      height: 860,
      markdown: SCREENSHOT_1_MD,
    });
    await pMerge.click('#btn-merge-files');
    await pMerge.waitForSelector('#merge-file-input', { state: 'attached' });
    await pMerge.setInputFiles('#merge-file-input', [
      { name: '01-executive-summary.md', mimeType: 'text/markdown', buffer: Buffer.from(MERGE_CHAPTER_1, 'utf8') },
      { name: '02-architecture.md', mimeType: 'text/markdown', buffer: Buffer.from(MERGE_CHAPTER_2, 'utf8') },
      { name: '03-release-checklist.md', mimeType: 'text/markdown', buffer: Buffer.from(MERGE_CHAPTER_3, 'utf8') },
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
      <div style="width:100%;height:100%;display:grid;grid-template-columns:1.15fr 0.85fr;gap:14px;padding:12px;background:#F3F1EC;align-items:stretch;">
        <div style="border-radius:10px;border:1.5px solid #D5D2C8;background:#FFFFFF;overflow:hidden;box-shadow:0 4px 16px rgba(28,28,27,0.06);display:flex;align-items:flex-start;justify-content:center;">
          <img src="data:image/png;base64,${viewerShot.toString('base64')}" style="width:100%;height:auto;display:block;" alt="Local .md Auto-Viewer" />
        </div>
        <div style="border-radius:10px;border:1.5px solid #D5D2C8;background:#FAF9F6;overflow:hidden;box-shadow:0 4px 16px rgba(28,28,27,0.06);display:flex;align-items:center;justify-content:center;padding:8px;">
          <img src="data:image/png;base64,${mergeCardShot.toString('base64')}" style="max-width:100%;max-height:100%;object-fit:contain;border-radius:10px;box-shadow:0 8px 24px rgba(28,28,27,0.12);display:block;" alt="Batch Merge .md Files modal" />
        </div>
      </div>`;

    await composeScreenshot(browser, {
      dark: false,
      title: 'Open Local .md Files Automatically &amp; Merge Multiple Chapters',
      subtitle: 'Double-click any local Markdown file in Chrome or combine multiple .md files into one .docx / .pdf.',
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
