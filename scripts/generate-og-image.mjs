// Generates docs/assets/og-markdowntodocs-1200x630.png (24-bit RGB PNG, <= 300 KB)
// Flat Apple-clean Before -> After cover for Open Graph / Twitter Card previews.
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
  fs.writeFileSync(outPath, PNG.sync.write(rgbPng, { colorType: 2, inputColorType: 2, bitDepth: 8, deflateLevel: 9 }));
}

const formulaHtml = katex.renderToString('G = \\frac{Q4 - Q3}{Q3}', {
  displayMode: true,
  throwOnError: false,
  strict: false,
});

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <link rel="stylesheet" href="${ORIGIN}/katex/katex.min.css" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 1200px;
      height: 630px;
      overflow: hidden;
      background: #FAF9F6;
      color: #1C1C1B;
      font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .canvas {
      width: 1200px;
      height: 630px;
      padding: 40px 52px 32px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: #FAF9F6;
    }
    .top-brand {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .logo-mark {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #C62828;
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
      color: #1C1C1B;
    }
    .stage {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      margin: 26px 0 22px;
      flex: 1;
      min-height: 0;
    }
    .card {
      flex: 1;
      height: 100%;
      border-radius: 18px;
      padding: 24px 28px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      min-width: 0;
    }
    .card-before {
      background: #E6E0D5;
      border: 1.5px solid #C9C1B2;
      color: #1C1C1B;
    }
    .card-after {
      background: #FFFFFF;
      border: 1.5px solid #DED9CF;
      color: #1C1C1B;
    }
    .kicker {
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .kicker-before { color: #4A4640; }
    .kicker-after { color: #4A4640; }
    .raw-box {
      background: #EFEBE2;
      border: 1px solid #D2CBBF;
      border-radius: 12px;
      padding: 20px 22px;
      font-family: 'SF Mono', Menlo, Monaco, Consolas, monospace;
      font-size: 19px;
      line-height: 1.62;
      color: #1C1C1B;
      font-weight: 500;
      margin: 14px 0 auto;
    }
    .raw-tok { color: #991B1B; font-weight: 700; }
    .raw-dim { color: #6B655D; }
    .card-note {
      font-size: 15px;
      font-weight: 600;
      color: #3F3B35;
    }
    .arrow-badge {
      width: 68px;
      height: 68px;
      border-radius: 18px;
      background: #C62828;
      color: #FFFFFF;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      font-size: 36px;
      font-weight: 800;
      line-height: 1;
    }
    .doc-title {
      font-size: 27px;
      font-weight: 800;
      letter-spacing: -0.02em;
      margin-top: 10px;
      color: #1C1C1B;
    }
    .doc-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 14px;
      font-size: 18px;
      border: 1px solid #E4E1D8;
      border-radius: 8px;
      overflow: hidden;
    }
    .doc-table th {
      background: #F3F1EC;
      color: #1C1C1B;
      text-align: left;
      padding: 10px 14px;
      font-weight: 700;
      border-bottom: 1px solid #DEDBD3;
    }
    .doc-table td {
      padding: 10px 14px;
      border-bottom: 1px solid #ECE9E2;
      color: #2B2A27;
    }
    .doc-table tr:last-child td { border-bottom: none; }
    .doc-table th.num,
    .num { text-align: right; font-variant-numeric: tabular-nums; font-weight: 700; }
    .gain { color: #1C1C1B; }
    .math-box {
      margin-top: 14px;
      padding: 12px 16px;
      background: #FAF9F6;
      border: 1px solid #E4E1D8;
      border-radius: 10px;
      font-size: 21px;
      color: #1C1C1B;
    }
    .math-box .katex-display { margin: 0; }
    .doc-pills {
      display: flex;
      gap: 8px;
      margin-top: auto;
      padding-top: 12px;
    }
    .pill {
      padding: 6px 13px;
      border-radius: 7px;
      font-size: 14px;
      font-weight: 700;
      background: #F1EFEA;
      border: 1px solid #D9D6CE;
      color: #1C1C1B;
    }
    .pill-primary {
      background: #C62828;
      border-color: #C62828;
      color: #FFFFFF;
    }
    .bottom-line {
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 19px;
      font-weight: 600;
      color: #4A4945;
      letter-spacing: -0.01em;
    }
    .sep {
      margin: 0 12px;
      color: #9C9A94;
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
          <div><span class="raw-tok">###</span> Q4 Summary</div>
          <div><span class="raw-tok">**</span>Revenue:<span class="raw-tok">**</span> $2.94M</div>
          <div>&nbsp;</div>
          <div><span class="raw-tok">|</span> Region <span class="raw-tok">|</span> Sales <span class="raw-tok">|</span> Growth <span class="raw-tok">|</span></div>
          <div><span class="raw-dim">|--------|-------|--------|</span></div>
          <div>| Europe | €890K | +19% |</div>
          <div>| APAC   | $630K | +31% |</div>
          <div>&nbsp;</div>
          <div><span class="raw-tok">$$</span>G = \\frac{Q4 - Q3}{Q3}<span class="raw-tok">$$</span></div>
        </div>
        <div class="card-note">Hashes, pipes &amp; raw math</div>
      </div>

      <div class="arrow-badge" aria-hidden="true">→</div>

      <div class="card card-after">
        <div>
          <div class="kicker kicker-after">After · Clean Document</div>
          <div class="doc-title">Q4 Summary</div>
          <table class="doc-table">
            <thead>
              <tr><th>Region</th><th class="num">Sales</th><th class="num">Growth</th></tr>
            </thead>
            <tbody>
              <tr><td>Europe</td><td class="num">€890K</td><td class="num gain">+19%</td></tr>
              <tr><td>APAC</td><td class="num">$630K</td><td class="num gain">+31%</td></tr>
            </tbody>
          </table>
          <div class="math-box">${formulaHtml}</div>
        </div>
        <div class="doc-pills">
          <span class="pill pill-primary">Google Docs</span>
          <span class="pill">Word (.docx)</span>
          <span class="pill">PDF</span>
        </div>
      </div>
    </div>

    <div class="bottom-line">
      <span>markdowntodocs.com</span><span class="sep">·</span><span>Local in your browser</span><span class="sep">·</span><span>No sign-up</span>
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

  await page.goto(`${ORIGIN}/index.html`, { waitUntil: 'load' });
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await page.waitForTimeout(200);
  const rawBuf = await page.screenshot({ type: 'png', fullPage: false });
  saveRgba2xToRgb24Png(rawBuf, WIDTH, HEIGHT, OUT_PATH);

  const stat = fs.statSync(OUT_PATH);
  const kb = (stat.size / 1024).toFixed(2);
  console.log(`Generated ${path.relative(ROOT, OUT_PATH)}: ${WIDTH}x${HEIGHT}, 24-bit RGB PNG, ${kb} KB (${stat.size} bytes)`);
  if (stat.size > 300 * 1024) {
    throw new Error(`OG image too large: ${kb} KB > 300 KB`);
  }
} finally {
  await browser.close();
}
