// Generates docs/assets/og-markdowntodocs-1200x630.png (universal/Dark OG cover)
// and docs/assets/og-markdowntodocs-light-1200x630.png (warm high-contrast Light hero pair).
// Both are 24-bit RGB PNG, <= 180 KB.
import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import { chromium } from 'playwright-core';
import { PNG } from 'pngjs';

const ROOT = process.cwd();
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
  if (src.width !== targetWidth * 2 || src.height !== targetHeight * 2) {
    throw new Error(
      `Expected ${targetWidth * 2}x${targetHeight * 2} 2x screenshot for ${path.basename(outPath)}, got ${src.width}x${src.height}`
    );
  }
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

const VARIANTS = [
  {
    file: 'docs/assets/og-markdowntodocs-1200x630.png',
    canvas: '#E8EBF0',
    headline: '#0F172A',
    beforeBg: '#18202C',
    beforeBorder: '1.5px solid #2D3748',
    beforeText: '#FFFFFF',
    kickerBefore: '#CBD5E1',
    kickerBeforeWeight: 700,
    rawBg: '#1E293B',
    rawBorder: '1.5px solid #334155',
    rawText: '#FFFFFF',
    rawTok: '#FF7A7A',
    rawDim: '#94A3B8',
    afterBg: '#FFFFFF',
    afterBorder: '1.5px solid #CBD5E1',
    afterText: '#0F172A',
    kickerAfter: '#0F172A',
    tableBorder: '1.5px solid #CBD5E1',
    thBg: '#F1F5F9',
    thBorder: '1.5px solid #CBD5E1',
    tdBorder: '1px solid #E2E8F0',
    mathBg: '#F8FAFC',
    mathBorder: '1.5px solid #CBD5E1',
    pillBg: '#F1F5F9',
    pillBorder: '1.5px solid #CBD5E1',
    pillColor: '#0F172A',
    pillDarkBg: '#0F172A',
    pillDarkBorder: '1.5px solid #0F172A',
    bottomColor: '#334155',
    sepColor: '#64748B',
  },
  {
    file: 'docs/assets/og-markdowntodocs-light-1200x630.png',
    canvas: '#F6F2EB',
    headline: '#111111',
    beforeBg: '#EAE3D6',
    beforeBorder: '1px solid #D5CEC2',
    beforeText: '#111111',
    kickerBefore: '#27272A',
    kickerBeforeWeight: 800,
    rawBg: '#FFFFFF',
    rawBorder: '1px solid #DDD7CC',
    rawText: '#111111',
    rawTok: '#C62828',
    rawDim: '#6B655D',
    afterBg: '#FFFFFF',
    afterBorder: '1px solid #D5CEC2',
    afterText: '#0A0A0A',
    kickerAfter: '#111111',
    tableBorder: '1px solid #DCD6CC',
    thBg: '#EDE7DC',
    thBorder: '1px solid #B8B0A3',
    tdBorder: '1px solid #DCD6CC',
    mathBg: '#FAF8F5',
    mathBorder: '1px solid #CFC8BC',
    pillBg: '#FFFFFF',
    pillBorder: '1px solid #CFC8BC',
    pillColor: '#111111',
    pillDarkBg: '#1C1C1B',
    pillDarkBorder: '1px solid #1C1C1B',
    bottomColor: '#27272A',
    sepColor: '#6B655D',
  },
];

function renderOg(v) {
  return `<!DOCTYPE html>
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
      background: ${v.canvas};
      color: ${v.afterText};
      font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .canvas {
      width: ${WIDTH}px;
      height: ${HEIGHT}px;
      padding: 32px 46px 24px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: ${v.canvas};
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
      color: ${v.headline};
    }
    .compare-grid {
      flex: 1;
      min-height: 0;
      margin: 20px 0 18px;
      display: grid;
      grid-template-columns: 1fr 92px 1fr;
      column-gap: 20px;
      align-items: stretch;
    }
    .card {
      border-radius: 18px;
      padding: 26px 28px 20px;
      display: flex;
      flex-direction: column;
      min-width: 0;
      min-height: 0;
    }
    .card-header {
      height: 34px;
      flex: 0 0 34px;
      font-size: 16px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      display: flex;
      align-items: center;
      gap: 9px;
    }
    .card-body {
      flex: 1;
      min-height: 0;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    .after-stack {
      width: 100%;
      max-width: 100%;
      display: flex;
      flex-direction: column;
    }
    .card-footer {
      height: 40px;
      flex: 0 0 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      flex-wrap: nowrap;
    }
    .card-before {
      background: ${v.beforeBg};
      border: ${v.beforeBorder};
      color: ${v.beforeText};
    }
    .card-after {
      background: ${v.afterBg};
      border: ${v.afterBorder};
      color: ${v.afterText};
    }
    .kicker-before { color: ${v.kickerBefore}; font-weight: ${v.kickerBeforeWeight}; }
    .kicker-after { color: ${v.kickerAfter}; }
    .ruby-dot {
      width: 10px;
      height: 10px;
      border-radius: 999px;
      background: #C62828;
      display: inline-block;
    }
    .raw-box {
      width: 100%;
      box-sizing: border-box;
      background: ${v.rawBg};
      border: ${v.rawBorder};
      border-radius: 12px;
      padding: 24px 28px;
      font-family: 'SF Mono', Menlo, Monaco, Consolas, monospace;
      font-size: 19px;
      font-weight: 600;
      line-height: 1.54;
      color: ${v.rawText};
      display: flex;
      justify-content: center;
      align-items: center;
      font-variant-ligatures: none;
    }
    .code-inner {
      display: inline-block;
      margin: 0;
      text-align: left;
      white-space: pre;
      font: inherit;
      color: inherit;
      font-variant-ligatures: none;
    }
    .raw-tok { color: ${v.rawTok}; font-weight: 700; }
    .raw-dim { color: ${v.rawDim}; font-weight: 600; }
    .bridge-col {
      position: relative;
      height: 100%;
      width: 92px;
    }
    .arrow-box {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 68px;
      height: 68px;
      border-radius: 18px;
      background: #C62828;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .arrow-lbl {
      position: absolute;
      top: calc(50% + 44px);
      left: 50%;
      transform: translateX(-50%);
      font-size: 15px;
      font-weight: 800;
      color: ${v.headline};
      white-space: nowrap;
    }
    .doc-title {
      font-size: 28px;
      font-weight: 800;
      letter-spacing: -0.024em;
      color: ${v.afterText};
    }
    .doc-sub {
      font-size: 19px;
      font-weight: 500;
      color: ${v.afterText};
      margin-top: 4px;
    }
    .doc-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
      font-size: 19px;
      border: ${v.tableBorder};
      border-radius: 8px;
      overflow: hidden;
    }
    .doc-table th {
      background: ${v.thBg};
      color: ${v.afterText};
      text-align: left;
      padding: 8px 14px;
      font-weight: 800;
      border-bottom: ${v.thBorder};
    }
    .doc-table td {
      padding: 8px 14px;
      border-bottom: ${v.tdBorder};
      color: ${v.afterText};
      font-weight: 600;
    }
    .doc-table tr:last-child td { border-bottom: none; }
    .doc-table th.num,
    .num { text-align: right; font-variant-numeric: tabular-nums; font-weight: 700; }
    .math-box {
      margin-top: 12px;
      padding: 10px 16px;
      background: ${v.mathBg};
      border: ${v.mathBorder};
      border-radius: 10px;
      font-size: 24px;
      color: ${v.afterText};
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .math-box .katex-display { margin: 0; }
    .pill {
      padding: 6px 14px;
      border-radius: 8px;
      font-size: 16px;
      font-weight: 700;
      background: ${v.pillBg};
      border: ${v.pillBorder};
      color: ${v.pillColor};
    }
    .pill-dark {
      background: ${v.pillDarkBg};
      border: ${v.pillDarkBorder};
      color: #FFFFFF;
    }
    .bottom-line {
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 19px;
      font-weight: 700;
      color: ${v.bottomColor};
      letter-spacing: -0.01em;
    }
    .sep {
      margin: 0 12px;
      color: ${v.sepColor};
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

    <div class="compare-grid">
      <div class="card card-before">
        <div class="card-header kicker-before">Before · Raw AI Markdown</div>
        <div class="card-body">
          <div class="raw-box"><pre class="code-inner"><span class="raw-tok">##</span> Q4 Summary
<span class="raw-tok">**</span>Total:<span class="raw-tok">**</span> €1,520K
<span class="raw-tok">|</span> Region <span class="raw-tok">|</span> Sales <span class="raw-tok">|</span>
<span class="raw-dim">|--------|-------|</span>
| Europe | €890K |
| APAC   | €630K |
<span class="raw-tok">$$</span>G = \\frac{Q4-Q3}{Q3}<span class="raw-tok">$$</span></pre></div>
        </div>
        <div class="card-footer" aria-hidden="true"></div>
      </div>

      <div class="bridge-col" aria-hidden="true">
        <div class="arrow-box">${ARROW_SVG}</div>
        <div class="arrow-lbl">Convert</div>
      </div>

      <div class="card card-after">
        <div class="card-header kicker-after"><span class="ruby-dot"></span><span>After · Clean Document</span></div>
        <div class="card-body">
          <div class="after-stack">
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
          </div>
        </div>
        <div class="card-footer">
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
}

const executablePath = findChromeExecutable();
const browser = await chromium.launch({ executablePath, headless: true });

try {
  for (const v of VARIANTS) {
    const html = renderOg(v);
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
    const metrics = await page.evaluate(() => {
      const beforeBody = document.querySelector('.card-before .card-body').getBoundingClientRect();
      const afterBody = document.querySelector('.card-after .card-body').getBoundingClientRect();
      const beforeContent = document.querySelector('.card-before .card-body > :first-child').getBoundingClientRect();
      const afterContent = document.querySelector('.card-after .card-body > :first-child').getBoundingClientRect();
      const arrow = document.querySelector('.arrow-box').getBoundingClientRect();

      const beforeCenterY = (beforeContent.top + beforeContent.bottom) / 2;
      const afterCenterY = (afterContent.top + afterContent.bottom) / 2;
      const beforeBodyCenterY = (beforeBody.top + beforeBody.bottom) / 2;
      const afterBodyCenterY = (afterBody.top + afterBody.bottom) / 2;
      const arrowCenterY = (arrow.top + arrow.bottom) / 2;

      const overflows = [];
      for (const sel of ['.headline', '.arrow-lbl', '.card-body', '.raw-box', '.code-inner']) {
        const el = document.querySelector(sel);
        if (el && el.scrollWidth > el.clientWidth + 1) {
          overflows.push(`${sel}: ${el.scrollWidth}>${el.clientWidth}`);
        }
      }

      const rb = document.querySelector('.raw-box').getBoundingClientRect();
      const ci = document.querySelector('.raw-box .code-inner').getBoundingClientRect();
      const minSidePad = Math.min(ci.left - rb.left, rb.right - ci.right);

      return {
        dLeftArrow: Math.abs(beforeCenterY - arrowCenterY),
        dRightArrow: Math.abs(afterCenterY - arrowCenterY),
        dLeftRight: Math.abs(beforeCenterY - afterCenterY),
        dBodyLeftArrow: Math.abs(beforeBodyCenterY - arrowCenterY),
        dBodyRightArrow: Math.abs(afterBodyCenterY - arrowCenterY),
        overflows,
        minSidePad,
      };
    });
    if (metrics.dLeftArrow > 2 || metrics.dRightArrow > 2 || metrics.dLeftRight > 2) {
      throw new Error(
        `Geometry drift on ${v.file}: L-A=${metrics.dLeftArrow.toFixed(2)}px, R-A=${metrics.dRightArrow.toFixed(2)}px, L-R=${metrics.dLeftRight.toFixed(2)}px (body L-A=${metrics.dBodyLeftArrow.toFixed(2)}, R-A=${metrics.dBodyRightArrow.toFixed(2)})`
      );
    }
    if (metrics.overflows.length > 0) {
      throw new Error(`Overflow on ${v.file}: ${metrics.overflows.join(', ')}`);
    }
    if (metrics.minSidePad < 18) {
      throw new Error(`Insufficient code side padding on ${v.file}: ${metrics.minSidePad.toFixed(1)}px (< 18px)`);
    }
    const rawBuf = await page.screenshot({ type: 'png', fullPage: false, scale: 'device', timeout: 15000 });
    await page.close();

    const outPath = path.join(ROOT, v.file);
    const bytes = saveRgba2xToRgb24Png(rawBuf, WIDTH, HEIGHT, outPath);
    const kb = (bytes / 1024).toFixed(2);
    console.log(
      `Generated ${v.file}: ${kb} KB | Δy L-A=${metrics.dLeftArrow.toFixed(2)}px R-A=${metrics.dRightArrow.toFixed(2)}px L-R=${metrics.dLeftRight.toFixed(2)}px | sidePad=${metrics.minSidePad.toFixed(1)}px`
    );
    if (bytes > 180 * 1024) {
      throw new Error(`${v.file} exceeds 180 KB (${kb} KB)`);
    }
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
