// Generates docs/assets/og-markdowntodocs-1200x630.png (24-bit RGB PNG, <= 180 KB)
// Cool-gray / charcoal / white high-contrast Before -> After cover for Open Graph / Twitter Card previews.
import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import { chromium } from 'playwright-core';
import { PNG } from 'pngjs';

const ROOT = process.cwd();
const OUT_PATH = path.join(ROOT, 'docs', 'assets', 'og-markdowntodocs-1200x630.png');
const KATEX_DIST_DIR = path.join(ROOT, 'node_modules', 'katex', 'dist');
const ORIGIN = 'https://og-assets.local';
const WIDTH = 1200;
const HEIGHT = 630;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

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
  const rgbPng = new PNG({
    width: targetWidth,
    height: targetHeight,
    colorType: 2,
    inputColorType: 2,
    inputHasAlpha: false,
    bitDepth: 8,
  });

  const out = Buffer.alloc(targetWidth * targetHeight * 3);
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
  rgbPng.data = out;
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const written = PNG.sync.write(rgbPng, { colorType: 2, inputColorType: 2, bitDepth: 8, deflateLevel: 9 });
  fs.writeFileSync(outPath, written);
  return written.length;
}

const formulaHtml = katex.renderToString('G = \\frac{Q4 - Q3}{Q3}', {
  displayMode: true,
  throwOnError: false,
  strict: false,
});

const ARROW_SVG = `<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="12" x2="20" y2="12"/><polyline points="13 5 20 12 13 19"/></svg>`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <link rel="stylesheet" href="${ORIGIN}/katex/katex.min.css" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: ${WIDTH}px;
      height: ${HEIGHT}px;
      overflow: hidden;
      background: #E8EBF0;
      color: #0F172A;
      font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .canvas {
      width: ${WIDTH}px;
      height: ${HEIGHT}px;
      padding: 36px 46px 28px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: #E8EBF0;
    }
    .top-brand {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .logo-mark svg {
      display: block;
      width: 48px;
      height: 48px;
    }
    .headline {
      font-size: 40px;
      font-weight: 800;
      letter-spacing: -0.028em;
      line-height: 1.08;
      color: #0F172A;
    }
    .stage {
      display: flex;
      align-items: stretch;
      justify-content: space-between;
      gap: 20px;
      margin: 24px 0 20px;
      flex: 1;
      min-height: 0;
    }
    .card {
      flex: 1;
      border-radius: 18px;
      padding: 24px 26px;
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .card-before {
      background: #18202C;
      border: 1.5px solid #2D3748;
      color: #FFFFFF;
    }
    .card-after {
      background: #FFFFFF;
      border: 1.5px solid #CBD5E1;
      color: #0F172A;
    }
    .kicker {
      font-size: 16px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      display: flex;
      align-items: center;
      gap: 9px;
      margin-bottom: 16px;
    }
    .kicker-before { color: #CBD5E1; }
    .kicker-after { color: #0F172A; }
    .ruby-dot {
      width: 10px;
      height: 10px;
      border-radius: 999px;
      background: #C62828;
      display: inline-block;
    }
    .raw-box {
      background: #1E293B;
      border: 1.5px solid #334155;
      border-radius: 12px;
      padding: 20px 22px;
      font-family: 'SF Mono', Menlo, Monaco, Consolas, monospace;
      font-size: 19px;
      font-weight: 600;
      line-height: 1.52;
      color: #FFFFFF;
      margin-top: auto;
      margin-bottom: auto;
    }
    .raw-tok { color: #FF7A7A; font-weight: 700; }
    .raw-dim { color: #94A3B8; font-weight: 500; }
    .arrow-col {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .arrow-badge {
      width: 68px;
      height: 68px;
      border-radius: 18px;
      background: #C62828;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .arrow-lbl {
      font-size: 14px;
      font-weight: 800;
      color: #0F172A;
    }
    .doc-title {
      font-size: 28px;
      font-weight: 800;
      letter-spacing: -0.024em;
      color: #0F172A;
    }
    .doc-sub {
      font-size: 19px;
      font-weight: 500;
      color: #0F172A;
      margin-top: 4px;
    }
    .doc-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
      font-size: 19px;
      border: 1.5px solid #CBD5E1;
      border-radius: 8px;
      overflow: hidden;
    }
    .doc-table th {
      background: #F1F5F9;
      color: #0F172A;
      text-align: left;
      padding: 8px 14px;
      font-weight: 800;
      border-bottom: 1.5px solid #CBD5E1;
    }
    .doc-table td {
      padding: 8px 14px;
      border-bottom: 1px solid #E2E8F0;
      color: #0F172A;
      font-weight: 600;
    }
    .doc-table tr:last-child td { border-bottom: none; }
    .doc-table th.num,
    .num { text-align: right; font-variant-numeric: tabular-nums; font-weight: 700; }
    .math-box {
      margin-top: 14px;
      padding: 12px 16px;
      background: #F8FAFC;
      border: 1.5px solid #CBD5E1;
      border-radius: 10px;
      font-size: 24px;
      color: #0F172A;
    }
    .math-box .katex-display { margin: 0; }
    .doc-pills {
      display: flex;
      gap: 10px;
      margin-top: auto;
      padding-top: 14px;
    }
    .pill {
      padding: 6px 14px;
      border-radius: 8px;
      font-size: 16px;
      font-weight: 700;
      background: #F1F5F9;
      border: 1.5px solid #CBD5E1;
      color: #0F172A;
    }
    .pill-dark {
      background: #0F172A;
      border-color: #0F172A;
      color: #FFFFFF;
    }
    .bottom-line {
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 19px;
      font-weight: 700;
      color: #334155;
      letter-spacing: -0.01em;
    }
    .sep {
      margin: 0 12px;
      color: #64748B;
    }
  </style>
</head>
<body>
  <div class="canvas">
    <div class="top-brand">
      <div class="logo-mark">
        <svg viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg">
          <rect width="128" height="128" rx="26" fill="#C62828"/>
          <path d="M14 98V30H33L46 60L59 30H78V98H62V58L46 90L30 58V98H14Z" fill="#FFFFFF"/>
          <path d="M90 28H108V69H120L99 101L78 69H90V28Z" fill="#FFFFFF"/>
        </svg>
      </div>
      <div class="headline">Markdown to Google Docs, Word &amp; PDF</div>
    </div>

    <div class="stage">
      <div class="card card-before">
        <div class="kicker kicker-before">Before · Raw AI Markdown</div>
        <div class="raw-box">
          <div><span class="raw-tok">##</span> Q4 Summary</div>
          <div><span class="raw-tok">**</span>Total:<span class="raw-tok">**</span> €1,520K</div>
          <div><span class="raw-tok">|</span> Region <span class="raw-tok">|</span> Sales <span class="raw-tok">|</span></div>
          <div><span class="raw-dim">|--------|-------|</span></div>
          <div>| Europe | €890K |</div>
          <div>| APAC   | €630K |</div>
          <div><span class="raw-tok">$$</span>G = \\frac{Q4-Q3}{Q3}<span class="raw-tok">$$</span></div>
        </div>
      </div>

      <div class="arrow-col" aria-hidden="true">
        <div class="arrow-badge">${ARROW_SVG}</div>
        <div class="arrow-lbl">Convert</div>
      </div>

      <div class="card card-after">
        <div class="kicker kicker-after"><span class="ruby-dot"></span><span>After · Clean Document</span></div>
        <div class="doc-title">Q4 Summary</div>
        <div class="doc-sub"><strong>Total:</strong> €1,520K</div>
        <table class="doc-table">
          <thead>
            <tr><th>Region</th><th class="num">Sales</th></tr>
          </thead>
          <tbody>
            <tr><td>Europe</td><td class="num">€890K</td></tr>
            <tr><td>APAC</td><td class="num">€630K</td></tr>
          </tbody>
        </table>
        <div class="math-box">${formulaHtml}</div>
        <div class="doc-pills">
          <span class="pill pill-dark">Google Docs</span>
          <span class="pill">Word (.docx)</span>
          <span class="pill">PDF</span>
        </div>
      </div>
    </div>

    <div class="bottom-line">
      markdowntodocs.com <span class="sep">·</span> Processed locally in your browser <span class="sep">·</span> No sign-up
    </div>
  </div>
</body>
</html>`;

const executablePath = findChromeExecutable();
const browser = await chromium.launch({ executablePath, headless: true });

try {
  const page = await browser.newPage({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 2,
  });
  page.setDefaultTimeout(15000);
  await page.route(`${ORIGIN}/**`, (route) => {
    const reqPath = new URL(route.request().url()).pathname;
    if (reqPath === '/index.html') {
      return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html });
    }
    if (reqPath.startsWith('/katex/')) {
      const localPath = path.join(KATEX_DIST_DIR, reqPath.slice('/katex/'.length));
      if (fs.existsSync(localPath)) {
        const ext = path.extname(localPath).toLowerCase();
        return route.fulfill({
          status: 200,
          contentType: MIME_TYPES[ext] || 'application/octet-stream',
          body: fs.readFileSync(localPath),
        });
      }
    }
    return route.fulfill({ status: 404, body: 'Not found' });
  });

  await page.goto(`${ORIGIN}/index.html`, { waitUntil: 'load', timeout: 15000 });
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await page.waitForTimeout(120);
  const rawBuf = await page.screenshot({ type: 'png', fullPage: false, timeout: 15000 });
  await page.close();

  const bytes = saveRgba2xToRgb24Png(rawBuf, WIDTH, HEIGHT, OUT_PATH);
  const kb = (bytes / 1024).toFixed(2);
  console.log(`Generated docs/assets/og-markdowntodocs-1200x630.png: ${WIDTH}x${HEIGHT}, 24-bit RGB PNG, ${kb} KB (${bytes} bytes)`);
  if (bytes > 180 * 1024) {
    throw new Error(`OG image exceeds 180 KB (${kb} KB)`);
  }
} finally {
  const proc = browser.process?.();
  try {
    await browser.close();
  } catch {}
  if (proc && !proc.killed) {
    try { proc.kill('SIGKILL'); } catch {}
  }
}
