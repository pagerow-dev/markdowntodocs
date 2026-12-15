import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { PNG } from 'pngjs';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const ASSETS_DIR = path.join(ROOT, 'store-assets');
const ORIGIN = 'https://extension-preview.local';

fs.mkdirSync(ASSETS_DIR, { recursive: true });

if (!fs.existsSync(path.join(DIST_DIR, 'studio.html')) || !fs.existsSync(path.join(DIST_DIR, 'content.js'))) {
  throw new Error('dist/studio.html or dist/content.js not found. Run npm run build first.');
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

const TARGET_FILES = [
  'promo-440x280.png',
  'screenshot-1-1280x800.png',
  'screenshot-2-1280x800.png',
  'screenshot-3-1280x800.png',
  'screenshot-4-1280x800.png',
  'screenshot-5-1280x800.png',
];

function cleanStaleAssets() {
  for (const entry of fs.readdirSync(ASSETS_DIR)) {
    if (entry.endsWith('.png') && !TARGET_FILES.includes(entry)) {
      fs.unlinkSync(path.join(ASSETS_DIR, entry));
      console.log(`Removed stale asset store-assets/${entry}`);
    }
  }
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
  console.log(
    `Generated ${path.relative(ROOT, outPath)} (${targetWidth}x${targetHeight}, 24-bit RGB, ${(written.length / 1024).toFixed(1)} KB)`
  );
}

function logoSvg(size = 52) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg" style="display:block;flex-shrink:0;">
    <rect width="128" height="128" rx="26" fill="#C62828"/>
    <path d="M14 98V30H33L46 60L59 30H78V98H62V58L46 90L30 58V98H14Z" fill="#FFFFFF"/>
    <path d="M90 28H108V69H120L99 101L78 69H90V28Z" fill="#FFFFFF"/>
  </svg>`;
}

const FONT_STACK = `-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`;

const LOCAL_MD_VIEWER_SAMPLE = `# Project Architecture Notes

Double-click any local \`.md\` file to view formatted headings, tables, checklists & math directly in Chrome — with a **Rendered | Raw** toggle and zero server uploads.

## Core Export Targets

- [x] **Google Docs**: Clean Rich Text + 3x equations
- [x] **Word (.docx)**: Offline document with editable equations
- [x] **Clean PDF**: Multi-page or Continuous PDF without URL headers

| Module | Processing | Uploads |
|:---|:---|---:|
| Markdown Parser | In-browser local memory | 0 bytes |
| Math & Diagrams | Sharp equations & vector SVG | 0 bytes |
| Batch Merge | Multi-chapter .md combiner | 0 bytes |
`;

const SCREENSHOT_2_RAW_AI_MD = `# Q4 Launch Briefing :contentReference[oaicite:0]{index=0}

Prepared from ChatGPT & Claude workflows. Review [Spec Sheet](sandbox:/mnt/data/q4-spec.pdf) 【4:0†source】 cleanly.

## Regional Growth Summary

| Region | Q4 Revenue | Growth |
|:---|---:|---:|
| North America | $1,420,000 | +26.4% |
| Europe | $890,000 | +19.2% |
| Asia-Pacific | $620,000 | +28.9% |

## Net Margin Formula

$$
\\text{Margin} = \\frac{R_{Q4} - C_{Q4}}{R_{Q4}} \\times 100\\% = 38.4\\%
$$

- [x] Clean citations & copy straight into **Google Docs**
`;

function escHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function attachDistRoutes(context) {
  await context.route(`${ORIGIN}/**`, (route) => {
    const u = new URL(route.request().url());
    const pathname = decodeURIComponent(u.pathname);

    if (pathname === '/project-notes.md') {
      const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>project-notes.md</title>
  <script src="/content.js" defer></script>
</head>
<body><pre>${escHtml(LOCAL_MD_VIEWER_SAMPLE)}</pre></body>
</html>`;
      return route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: html,
      });
    }

    const relPath = pathname === '/' ? 'studio.html' : pathname.replace(/^\/+/, '');
    const fullPath = path.resolve(DIST_DIR, relPath);
    if (!fullPath.startsWith(DIST_DIR + path.sep) && fullPath !== DIST_DIR) {
      return route.fulfill({ status: 403, body: 'Forbidden' });
    }
    if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
      return route.fulfill({ status: 404, body: 'Not Found' });
    }

    const ext = path.extname(fullPath).toLowerCase();
    return route.fulfill({
      status: 200,
      contentType: MIME_TYPES[ext] || 'application/octet-stream',
      body: fs.readFileSync(fullPath),
    });
  });
}

function buildPromoTileHtml() {
  return `<!DOCTYPE html>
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
      font-family: ${FONT_STACK};
      color: #1C1C1B;
      -webkit-font-smoothing: antialiased;
    }
    .tile {
      width: 440px;
      height: 280px;
      background: #FAF9F6;
      border: 1px solid #DCD8CE;
      padding: 24px 22px 18px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .top-row {
      display: flex;
      align-items: center;
      gap: 15px;
    }
    .brand-copy {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }
    .brand-title {
      font-size: 24px;
      font-weight: 800;
      line-height: 1.1;
      letter-spacing: -0.025em;
      color: #1C1C1B;
    }
    .brand-sub {
      font-size: 13.5px;
      font-weight: 500;
      line-height: 1.3;
      color: #57534E;
    }
    .cards-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
    }
    .fmt-card {
      background: #FFFFFF;
      border: 1.5px solid #D5D2C8;
      border-radius: 10px;
      padding: 13px 10px;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 5px;
    }
    .fmt-card.is-ruby {
      border-color: #C62828;
      background: #FFFFFF;
    }
    .fmt-title {
      font-size: 14px;
      font-weight: 800;
      color: #1C1C1B;
      letter-spacing: -0.015em;
      white-space: nowrap;
    }
    .fmt-card.is-ruby .fmt-title {
      color: #C62828;
    }
    .fmt-sub {
      font-size: 11.5px;
      font-weight: 600;
      color: #57534E;
      white-space: nowrap;
    }
    .bottom-note {
      text-align: center;
      font-size: 12px;
      font-weight: 600;
      color: #78716C;
      letter-spacing: -0.005em;
      padding-top: 8px;
      border-top: 1px solid #E7E4DC;
    }
  </style>
</head>
<body>
  <div class="tile">
    <div class="top-row">
      ${logoSvg(52)}
      <div class="brand-copy">
        <div class="brand-title">Markdown to Docs</div>
        <div class="brand-sub">AI Chats &amp; .md → Docs, Word &amp; PDF</div>
      </div>
    </div>

    <div class="cards-grid">
      <div class="fmt-card is-ruby">
        <div class="fmt-title">Google Docs</div>
        <div class="fmt-sub">1-Click Rich Text</div>
      </div>
      <div class="fmt-card">
        <div class="fmt-title">Word (.docx)</div>
        <div class="fmt-sub">Editable Math</div>
      </div>
      <div class="fmt-card">
        <div class="fmt-title">Clean PDF</div>
        <div class="fmt-sub">No Page Cuts</div>
      </div>
    </div>

    <div class="bottom-note">100% Local in Chrome · Zero Cloud Uploads</div>
  </div>
</body>
</html>`;
}

function buildSingleFrameSlideHtml({
  theme = 'light',
  title,
  subtitle,
  appScreenshotBase64,
}) {
  const isDark = theme === 'dark';
  const bg = isDark ? '#14161B' : '#FAF9F6';
  const titleColor = isDark ? '#F3F4F6' : '#1C1C1B';
  const subColor = isDark ? '#9CA3AF' : '#57534E';
  const frameBorder = isDark ? '#323846' : '#D5D2C8';
  const shadow = isDark
    ? '0 14px 34px rgba(0, 0, 0, 0.48)'
    : '0 10px 28px rgba(28, 28, 27, 0.08)';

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
      font-family: ${FONT_STACK};
      color: ${titleColor};
      -webkit-font-smoothing: antialiased;
    }
    .slide {
      width: 1280px;
      height: 800px;
      padding: 20px 24px 20px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 14px;
    }
    .header-band {
      height: 90px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .header-band h1 {
      font-size: 38px;
      font-weight: 800;
      line-height: 1.1;
      letter-spacing: -0.028em;
      color: ${titleColor};
    }
    .header-band p {
      font-size: 17px;
      font-weight: 500;
      line-height: 1.3;
      color: ${subColor};
    }
    .app-frame {
      width: 1232px;
      height: 656px;
      border-radius: 12px;
      border: 1.5px solid ${frameBorder};
      overflow: hidden;
      box-shadow: ${shadow};
      background: ${isDark ? '#1C1F26' : '#FFFFFF'};
      flex-shrink: 0;
    }
    .app-frame img {
      display: block;
      width: 1232px;
      height: 656px;
    }
  </style>
</head>
<body>
  <div class="slide">
    <div class="header-band">
      <h1>${title}</h1>
      <p>${subtitle}</p>
    </div>
    <div class="app-frame">
      <img src="data:image/png;base64,${appScreenshotBase64}" alt="" />
    </div>
  </div>
</body>
</html>`;
}

function buildSplitFrameSlideHtml({
  title,
  subtitle,
  leftScreenshotBase64,
  rightScreenshotBase64,
}) {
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
      background: #FAF9F6;
      font-family: ${FONT_STACK};
      color: #1C1C1B;
      -webkit-font-smoothing: antialiased;
    }
    .slide {
      width: 1280px;
      height: 800px;
      padding: 20px 24px 20px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 14px;
    }
    .header-band {
      height: 90px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .header-band h1 {
      font-size: 38px;
      font-weight: 800;
      line-height: 1.1;
      letter-spacing: -0.028em;
      color: #1C1C1B;
    }
    .header-band p {
      font-size: 17px;
      font-weight: 500;
      line-height: 1.3;
      color: #57534E;
    }
    .split-grid {
      width: 1232px;
      height: 656px;
      display: grid;
      grid-template-columns: 608px 608px;
      gap: 16px;
      flex-shrink: 0;
    }
    .panel-frame {
      width: 608px;
      height: 656px;
      border-radius: 12px;
      border: 1.5px solid #D5D2C8;
      overflow: hidden;
      background: #FFFFFF;
      box-shadow: 0 10px 26px rgba(28, 28, 27, 0.08);
    }
    .panel-frame img {
      display: block;
      width: 608px;
      height: 656px;
    }
  </style>
</head>
<body>
  <div class="slide">
    <div class="header-band">
      <h1>${title}</h1>
      <p>${subtitle}</p>
    </div>
    <div class="split-grid">
      <div class="panel-frame">
        <img src="data:image/png;base64,${leftScreenshotBase64}" alt="" />
      </div>
      <div class="panel-frame">
        <img src="data:image/png;base64,${rightScreenshotBase64}" alt="" />
      </div>
    </div>
  </div>
</body>
</html>`;
}

async function createStudioPage(browser, {
  width = 1460,
  height = 777,
  theme = 'light',
  paginationMode = 'multi-page',
  fontSizePt = 14,
  mockClipboard = false,
} = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
  });
  await attachDistRoutes(context);
  await context.addInitScript(
    ({ themeVal, paginationVal, fontPt, enableMockClipboard }) => {
      try {
        window.localStorage.setItem('md_studio_theme', JSON.stringify(themeVal));
        window.localStorage.setItem('md_studio_paginationMode', JSON.stringify(paginationVal));
        window.localStorage.setItem('md_studio_fontSizePt', JSON.stringify(fontPt));
        window.localStorage.setItem('md_studio_previewZoom', JSON.stringify('auto'));
        window.localStorage.setItem('md_studio_quickGuideDismissed', JSON.stringify(true));
        window.localStorage.setItem('md_studio_dismissedFileUrlHint', JSON.stringify(true));
      } catch {
        /* ignore */
      }

      if (enableMockClipboard) {
        if (typeof window.ClipboardItem === 'undefined') {
          class FakeClipboardItem {
            constructor(items) {
              this.items = items;
            }
          }
          window.ClipboardItem = FakeClipboardItem;
        }
        try {
          Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: {
              write: async () => {},
              writeText: async () => {},
              readText: async () => '',
            },
          });
        } catch {
          /* ignore */
        }
      }
    },
    {
      themeVal: theme,
      paginationVal: paginationMode,
      fontPt: fontSizePt,
      enableMockClipboard: mockClipboard,
    }
  );

  const page = await context.newPage();
  await page.goto(`${ORIGIN}/studio.html`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(450);
  return { context, page };
}

async function waitForPreviewSettled(page) {
  await page.waitForFunction(() => {
    const blocks = document.querySelectorAll('#preview-body .mermaid-block');
    for (const b of blocks) {
      if (!b.classList.contains('mermaid-ready') && !b.classList.contains('mermaid-error')) {
        return false;
      }
    }
    return true;
  }, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(250);
}

async function assertNoPreviewClipping(page, label) {
  const check = await page.evaluate(() => {
    const ps = document.getElementById('preview-scroll');
    const ds = document.getElementById('doc-sheet');
    if (!ps || !ds) return { ok: true };
    const psr = ps.getBoundingClientRect();
    const dsr = ds.getBoundingClientRect();
    return {
      ok: dsr.left >= psr.left - 1 && dsr.right <= psr.right + 1,
      psLeft: Math.round(psr.left),
      psRight: Math.round(psr.right),
      dsLeft: Math.round(dsr.left),
      dsRight: Math.round(dsr.right),
    };
  });
  if (!check.ok) {
    throw new Error(`Preview edge clipping detected in ${label}: ${JSON.stringify(check)}`);
  }
}

async function renderHtmlToRgb24Png(browser, html, width, height, outPath) {
  const context = await browser.newContext({
    viewport: { width: Math.max(width, 1280), height: Math.max(height, 800) },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  await page.waitForTimeout(120);
  const rgba2x = await page.screenshot({
    type: 'png',
    clip: { x: 0, y: 0, width, height },
  });
  await context.close();
  saveRgba2xToRgb24Png(rgba2x, width, height, outPath);
}

async function main() {
  cleanStaleAssets();

  const executablePath = findChromeExecutable();
  const browser = await chromium.launch({
    headless: true,
    executablePath,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    // 0. Promo Tile 440x280
    await renderHtmlToRgb24Png(
      browser,
      buildPromoTileHtml(),
      440,
      280,
      path.join(ASSETS_DIR, 'promo-440x280.png')
    );

    // 1. Screenshot 1: Real Studio (Light Mode) with Business Report
    {
      const { context, page } = await createStudioPage(browser, {
        theme: 'light',
        fontSizePt: 14,
      });
      await waitForPreviewSettled(page);
      await page.evaluate(() => {
        document.getElementById('toast')?.classList.add('hidden');
        document.getElementById('early-access-toast')?.classList.add('hidden');
      });
      await assertNoPreviewClipping(page, 'screenshot-1');
      const appBuf = await page.screenshot({ type: 'png' });
      await context.close();

      await renderHtmlToRgb24Png(
        browser,
        buildSingleFrameSlideHtml({
          theme: 'light',
          title: 'Paste AI Chats &amp; Markdown → Clean Docs, Word &amp; PDF',
          subtitle: 'Turn ChatGPT, Claude &amp; Gemini responses into formatted documents locally in Chrome.',
          appScreenshotBase64: appBuf.toString('base64'),
        }),
        1280,
        800,
        path.join(ASSETS_DIR, 'screenshot-1-1280x800.png')
      );
    }

    // 2. Screenshot 2: Real Studio (Light Mode) + AI Citation Cleanup + Real Copy Notice Bar
    {
      const { context, page } = await createStudioPage(browser, {
        theme: 'light',
        fontSizePt: 14,
        mockClipboard: true,
      });
      await page.evaluate((rawAiMd) => {
        const ta = document.getElementById('markdown-input');
        const fn = document.getElementById('filename-indicator');
        if (ta) {
          ta.value = rawAiMd;
          ta.dispatchEvent(new Event('input', { bubbles: true }));
        }
        if (fn) {
          fn.textContent = 'ai-response.md';
        }
      }, SCREENSHOT_2_RAW_AI_MD);
      await page.waitForTimeout(350);
      await waitForPreviewSettled(page);
      await page.click('#btn-copy-rich');
      await page.waitForTimeout(350);
      await page.evaluate(() => {
        document.getElementById('toast')?.classList.add('hidden');
        document.getElementById('early-access-toast')?.classList.add('hidden');
        const copyText = document.getElementById('copy-notice-text');
        if (copyText) {
          copyText.textContent = '✓ Document copied with formatting & equations! Open Google Docs and press Cmd+V / Ctrl+V';
        }
        const statusSummary = document.getElementById('cleanup-status-summary');
        if (statusSummary) {
          statusSummary.textContent = '✓ Formatted: 1 table · 1 equation · 3 AI markers cleaned';
          statusSummary.classList.remove('hidden');
        }
      });
      await page.waitForTimeout(150);
      await assertNoPreviewClipping(page, 'screenshot-2');
      const appBuf = await page.screenshot({ type: 'png' });
      await context.close();

      await renderHtmlToRgb24Png(
        browser,
        buildSingleFrameSlideHtml({
          theme: 'light',
          title: 'Clean AI Citations &amp; Formatting in One Click',
          subtitle: 'Paste AI removes stray markers &amp; broken syntax — ready to paste into Google Docs.',
          appScreenshotBase64: appBuf.toString('base64'),
        }),
        1280,
        800,
        path.join(ASSETS_DIR, 'screenshot-2-1280x800.png')
      );
    }

    // 3. Screenshot 3: Real Studio (Light Mode) + Math Homework preset
    {
      const { context, page } = await createStudioPage(browser, {
        theme: 'light',
        fontSizePt: 14,
      });
      await page.click('#btn-sample');
      await page.click('[data-sample-preset="math-homework"]');
      await page.waitForTimeout(350);
      await waitForPreviewSettled(page);
      await page.evaluate(() => {
        document.getElementById('toast')?.classList.add('hidden');
        document.getElementById('early-access-toast')?.classList.add('hidden');
      });
      await assertNoPreviewClipping(page, 'screenshot-3');
      const appBuf = await page.screenshot({ type: 'png' });
      await context.close();

      await renderHtmlToRgb24Png(
        browser,
        buildSingleFrameSlideHtml({
          theme: 'light',
          title: 'Export Editable Math Equations &amp; Tables to Word (.docx)',
          subtitle: 'Convert LaTeX equations and wide tables into native Word documents offline.',
          appScreenshotBase64: appBuf.toString('base64'),
        }),
        1280,
        800,
        path.join(ASSETS_DIR, 'screenshot-3-1280x800.png')
      );
    }

    // 4. Screenshot 4: Real Studio (Dark Mode) + Mermaid Diagram + Equation + Single-Page PDF
    {
      const { context, page } = await createStudioPage(browser, {
        theme: 'dark',
        paginationMode: 'single-page',
        fontSizePt: 14,
      });
      await waitForPreviewSettled(page);
      await page.evaluate(() => {
        document.getElementById('toast')?.classList.add('hidden');
        document.getElementById('early-access-toast')?.classList.add('hidden');
        // Ensure diagram + equation are clearly framed in Document Preview
        const ps = document.getElementById('preview-scroll');
        if (ps && ps.scrollHeight > ps.clientHeight) {
          ps.scrollTop = Math.round((ps.scrollHeight - ps.clientHeight) * 0.65);
        }
      });
      await page.waitForTimeout(150);
      await assertNoPreviewClipping(page, 'screenshot-4');
      const appBuf = await page.screenshot({ type: 'png' });
      await context.close();

      await renderHtmlToRgb24Png(
        browser,
        buildSingleFrameSlideHtml({
          theme: 'dark',
          title: 'Dark Mode Studio, Mermaid Diagrams &amp; Single-Page PDF',
          subtitle: 'Auto-repaired flowcharts, 10 office fonts and continuous PDFs without awkward page cuts.',
          appScreenshotBase64: appBuf.toString('base64'),
        }),
        1280,
        800,
        path.join(ASSETS_DIR, 'screenshot-4-1280x800.png')
      );
    }

    // 5. Screenshot 5: Real Auto-Viewer (left) + Real Merge .md Files Modal (right) side-by-side
    {
      // Left panel: real content.js viewer captured at proportional 760x820 (exact 608:656 ratio)
      const viewerCtx = await browser.newContext({
        viewport: { width: 760, height: 820 },
        deviceScaleFactor: 2,
      });
      await attachDistRoutes(viewerCtx);
      await viewerCtx.addInitScript(() => {
        try {
          window.localStorage.setItem('md_studio_theme', JSON.stringify('light'));
        } catch {
          /* ignore */
        }
      });
      const viewerPage = await viewerCtx.newPage();
      await viewerPage.goto(`${ORIGIN}/project-notes.md`, { waitUntil: 'networkidle' });
      await viewerPage.waitForTimeout(450);
      const viewerBuf = await viewerPage.screenshot({ type: 'png' });
      await viewerCtx.close();

      // Right panel: real studio.html Merge .md Files modal captured at 790x852 (exact 608:656 ratio)
      const { context: mergeCtx, page: mergePage } = await createStudioPage(browser, {
        width: 790,
        height: 852,
        theme: 'light',
        fontSizePt: 12,
      });
      await waitForPreviewSettled(mergePage);
      await mergePage.click('#btn-merge-files');
      await mergePage.setInputFiles('#merge-file-input', [
        {
          name: '01-Introduction.md',
          mimeType: 'text/markdown',
          buffer: Buffer.from('# Introduction\n\nAnnual strategy & Q1 goals.\n'),
        },
        {
          name: '02-Market-Research.md',
          mimeType: 'text/markdown',
          buffer: Buffer.from('# Market Research\n\n| Region | Growth |\n|---|---|\n| NA | +26% |\n'),
        },
        {
          name: '03-Conclusion.md',
          mimeType: 'text/markdown',
          buffer: Buffer.from('# Conclusion\n\n- [x] Finalize Q1 plan\n'),
        },
      ]);
      await mergePage.fill('#merge-doc-title', 'Annual Strategy Report');
      await mergePage.fill('#merge-header-text', 'PageRow Strategy Brief');
      await mergePage.evaluate(() => {
        document.getElementById('toast')?.classList.add('hidden');
        document.getElementById('early-access-toast')?.classList.add('hidden');
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        const mergeList = document.getElementById('merge-file-list');
        if (mergeList) {
          mergeList.style.maxHeight = '240px';
        }
      });
      await mergePage.waitForTimeout(250);
      const mergeBuf = await mergePage.screenshot({ type: 'png' });
      await mergeCtx.close();

      await renderHtmlToRgb24Png(
        browser,
        buildSplitFrameSlideHtml({
          title: 'Open Local .md Files in Chrome &amp; Merge Chapters',
          subtitle: 'Double-click any local Markdown file to view cleanly, or combine multiple .md files into one.',
          leftScreenshotBase64: viewerBuf.toString('base64'),
          rightScreenshotBase64: mergeBuf.toString('base64'),
        }),
        1280,
        800,
        path.join(ASSETS_DIR, 'screenshot-5-1280x800.png')
      );
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
