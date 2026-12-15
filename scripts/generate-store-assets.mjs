import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import { chromium } from 'playwright-core';
import { PNG } from 'pngjs';

const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, 'store-assets');
const KATEX_DIST_DIR = path.join(ROOT, 'node_modules', 'katex', 'dist');
const ORIGIN = 'https://store-assets.local';

fs.mkdirSync(ASSETS_DIR, { recursive: true });

const TARGET_FILES = [
  'promo-440x280.png',
  'screenshot-1-1280x800.png',
  'screenshot-2-1280x800.png',
  'screenshot-3-1280x800.png',
  'screenshot-4-1280x800.png',
  'screenshot-5-1280x800.png',
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

const FONT_STACK = `-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`;
const MONO_STACK = `'SF Mono', Menlo, Monaco, Consolas, 'Liberation Mono', monospace`;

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

function logoSvgOnLight(size = 44) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg" style="display:block;flex-shrink:0;">
    <rect width="128" height="128" rx="26" fill="#C62828"/>
    <path d="M14 98V30H33L46 60L59 30H78V98H62V58L46 90L30 58V98H14Z" fill="#FFFFFF"/>
    <path d="M90 28H108V69H120L99 101L78 69H90V28Z" fill="#FFFFFF"/>
  </svg>`;
}

function logoSvgWhite(size = 44, rx = 26) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg" style="display:block;flex-shrink:0;">
    <rect width="128" height="128" rx="${rx}" fill="#FFFFFF"/>
    <path d="M14 98V30H33L46 60L59 30H78V98H62V58L46 90L30 58V98H14Z" fill="#C62828"/>
    <path d="M90 28H108V69H120L99 101L78 69H90V28Z" fill="#C62828"/>
  </svg>`;
}

function renderKatexHtml(tex) {
  return katex.renderToString(tex, {
    displayMode: true,
    throwOnError: false,
    trust: false,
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
      font-family: ${FONT_STACK};
      color: #FFFFFF;
    }
    .tile {
      width: 440px;
      height: 280px;
      padding: 14px 16px 15px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: radial-gradient(ellipse at 50% 15%, #D32F2F 0%, #C62828 55%, #B71C1C 100%);
    }
    .top-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .logo-wrap {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22);
      overflow: hidden;
      flex-shrink: 0;
    }
    .ai-pill {
      padding: 6px 12px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.16);
      border: 1px solid rgba(255, 255, 255, 0.36);
      color: #FFFFFF;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: -0.01em;
      white-space: nowrap;
    }
    .headline {
      text-align: center;
      font-size: 22.5px;
      font-weight: 800;
      color: #FFFFFF;
      letter-spacing: -0.025em;
      line-height: 1.15;
      white-space: nowrap;
    }
    .ba-grid {
      display: grid;
      grid-template-columns: 0.92fr 18px 1.24fr;
      gap: 5px;
      align-items: stretch;
      height: 148px;
    }
    .dark-card {
      background: #16181D;
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 10px;
      padding: 9px 8px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 7px;
      font-family: ${MONO_STACK};
      font-size: 10px;
      line-height: 1.3;
      color: #E5E7EB;
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.25);
      overflow: hidden;
    }
    .dark-line {
      white-space: nowrap;
      overflow: hidden;
    }
    .syn {
      color: #F87171;
      font-weight: 700;
      border-bottom: 1.5px solid #EF4444;
    }
    .arrow-col {
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      font-weight: 800;
      color: #FFFFFF;
      text-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
    }
    .white-card {
      background: #FFFFFF;
      border-radius: 10px;
      padding: 8px 8px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      color: #1C1C1B;
      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.24);
      overflow: hidden;
    }
    .mini-pills {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 3px;
    }
    .mini-pill {
      font-size: 7.8px;
      font-weight: 700;
      letter-spacing: -0.02em;
      padding: 2.5px 5px;
      border-radius: 5px;
      background: #F3F1EC;
      border: 1px solid #D6D3CB;
      color: #1C1C1B;
      white-space: nowrap;
    }
    .mini-pill.is-ruby {
      background: #C62828;
      border-color: #C62828;
      color: #FFFFFF;
    }
    .doc-h {
      font-size: 13.5px;
      font-weight: 800;
      color: #1C1C1B;
      letter-spacing: -0.02em;
      margin-top: 2px;
    }
    .mini-tbl {
      width: 100%;
      border-collapse: collapse;
      font-size: 10.5px;
      border: 1px solid #E5E7EB;
      border-radius: 6px;
      overflow: hidden;
    }
    .mini-tbl th {
      background: #F4F3EE;
      color: #57534E;
      font-weight: 700;
      text-align: left;
      padding: 4px 7px;
      border-bottom: 1px solid #E5E7EB;
    }
    .mini-tbl td {
      padding: 5px 7px;
      font-weight: 600;
      color: #1C1C1B;
    }
    .mini-tbl .growth {
      color: #16A34A;
      font-weight: 800;
      text-align: right;
    }
    .mini-tbl th.num {
      text-align: right;
    }
  </style>
</head>
<body>
  <div class="tile">
    <div class="top-row">
      <div class="logo-wrap">${logoSvgWhite(44, 24)}</div>
      <div class="ai-pill">ChatGPT · Claude · Gemini</div>
    </div>

    <div class="headline">Messy AI Text → Clean Docs &amp; Word</div>

    <div class="ba-grid">
      <div class="dark-card">
        <div class="dark-line"><span class="syn">###</span> Q4 Summary</div>
        <div class="dark-line"><span class="syn">**</span>Important:<span class="syn">**</span> Revenue</div>
        <div class="dark-line"><span class="syn">|</span> USA <span class="syn">|</span> +24% <span class="syn">|</span></div>
      </div>

      <div class="arrow-col">→</div>

      <div class="white-card">
        <div class="mini-pills">
          <span class="mini-pill is-ruby">Google Docs</span>
          <span class="mini-pill">Word (.docx)</span>
          <span class="mini-pill">Clean PDF</span>
        </div>
        <div class="doc-h">Q4 Summary</div>
        <table class="mini-tbl">
          <thead>
            <tr><th>Region</th><th class="num">Growth</th></tr>
          </thead>
          <tbody>
            <tr><td>USA</td><td class="growth">+24%</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</body>
</html>`;
}

function buildSlideShell({ tag, title, subtitle, titleSizePx = 56, extraCss = '', bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <link rel="stylesheet" href="/katex.min.css" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 1280px;
      height: 800px;
      overflow: hidden;
      background: #FAF9F6;
      font-family: ${FONT_STACK};
      color: #1C1C1B;
    }
    .slide {
      width: 1280px;
      height: 800px;
      display: flex;
      flex-direction: column;
      background: radial-gradient(ellipse at 50% 0%, #FFFFFF 0%, #FAF9F6 58%, #F3F0E8 100%);
    }
    .header {
      padding: 32px 48px 20px;
      text-align: center;
      flex-shrink: 0;
    }
    .tag-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 18px;
      border-radius: 999px;
      background: #C62828;
      color: #FFFFFF;
      font-size: 15px;
      font-weight: 700;
      letter-spacing: 0.01em;
      box-shadow: 0 4px 12px rgba(198, 40, 40, 0.2);
    }
    .header h1 {
      margin: 14px 0 8px;
      font-size: ${titleSizePx}px;
      font-weight: 800;
      color: #1C1C1B;
      letter-spacing: -0.03em;
      line-height: 1.08;
      white-space: nowrap;
    }
    .header p {
      font-size: 23px;
      font-weight: 500;
      color: #57534E;
      letter-spacing: -0.01em;
      line-height: 1.3;
    }
    .stage {
      flex: 1;
      min-height: 0;
      padding: 8px 48px 40px;
      display: flex;
      align-items: stretch;
    }
    .card-dark {
      background: #16181D;
      border: 1.5px solid #2A2E39;
      border-radius: 18px;
      padding: 26px 28px;
      color: #E5E7EB;
      box-shadow: 0 18px 40px rgba(20, 22, 27, 0.16);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .card-white {
      background: #FFFFFF;
      border: 1.5px solid #DDD8CE;
      border-radius: 18px;
      padding: 26px 30px;
      color: #1C1C1B;
      box-shadow: 0 18px 42px rgba(28, 28, 27, 0.09);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .card-eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .eyebrow-dark { color: #9CA3AF; }
    .eyebrow-good { color: #15803D; }
    .code-lines {
      font-family: ${MONO_STACK};
      font-size: 20px;
      line-height: 1.62;
      color: #F3F4F6;
    }
    .err-u {
      color: #FCA5A5;
      font-weight: 700;
      text-decoration: underline wavy #EF4444;
      text-underline-offset: 4px;
    }
    .ruby-cta {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 15px 22px;
      border-radius: 14px;
      background: #C62828;
      color: #FFFFFF;
      font-size: 20px;
      font-weight: 800;
      letter-spacing: -0.015em;
      box-shadow: 0 12px 26px rgba(198, 40, 40, 0.34);
      white-space: nowrap;
    }
    .arrow-ruby {
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 40px;
      font-weight: 800;
      color: #C62828;
    }
    .doc-h2 {
      font-size: 30px;
      font-weight: 800;
      color: #1C1C1B;
      letter-spacing: -0.025em;
      line-height: 1.15;
    }
    .doc-p {
      font-size: 21px;
      line-height: 1.45;
      color: #292524;
    }
    .doc-tbl {
      width: 100%;
      border-collapse: collapse;
      border: 1.5px solid #E5E2DA;
      border-radius: 10px;
      overflow: hidden;
      font-size: 19px;
    }
    .doc-tbl th {
      background: #F4F2EC;
      color: #44403C;
      font-weight: 700;
      text-align: left;
      padding: 12px 16px;
      border-bottom: 1.5px solid #E5E2DA;
    }
    .doc-tbl td {
      padding: 12px 16px;
      border-bottom: 1px solid #F0EDE5;
      color: #1C1C1B;
      font-weight: 600;
    }
    .doc-tbl tr:last-child td {
      border-bottom: none;
    }
    .doc-tbl th.num, .doc-tbl td.num {
      text-align: right;
    }
    .pos-pill {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 7px;
      background: #ECFDF5;
      color: #15803D;
      font-weight: 800;
    }
    .fmt-pills {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .fmt-pill {
      padding: 8px 16px;
      border-radius: 9px;
      font-size: 16px;
      font-weight: 700;
      background: #F3F1EC;
      border: 1.5px solid #D6D3CB;
      color: #1C1C1B;
      white-space: nowrap;
    }
    .fmt-pill.is-ruby {
      background: #C62828;
      border-color: #C62828;
      color: #FFFFFF;
    }
    ${extraCss}
  </style>
</head>
<body>
  <div class="slide">
    <div class="header">
      <div class="tag-pill">${tag}</div>
      <h1>${title}</h1>
      <p>${subtitle}</p>
    </div>
    <div class="stage">
      ${bodyHtml}
    </div>
  </div>
</body>
</html>`;
}

function buildScreenshot1Html() {
  return buildSlideShell({
    tag: '1-Click AI &amp; Markdown Formatter',
    title: 'Stop Pasting Broken AI Formatting',
    subtitle: 'Turn messy ChatGPT &amp; Markdown text into clean Google Docs, Word &amp; PDF in 1 click.',
    extraCss: `
      .s1-grid {
        width: 100%;
        display: grid;
        grid-template-columns: 1fr auto 1.12fr;
        gap: 20px;
        align-items: center;
      }
      .s1-card {
        height: 496px;
      }
    `,
    bodyHtml: `
      <div class="s1-grid">
        <div class="card-dark s1-card">
          <div class="card-eyebrow eyebrow-dark">MESSY AI TEXT</div>
          <div class="code-lines">
            <div><span class="err-u">###</span> Summary</div>
            <div><span class="err-u">**</span>Revenue:<span class="err-u">**</span> $2.9M</div>
            <div style="margin-top: 12px;"><span class="err-u">|</span> Region <span class="err-u">|</span> Growth <span class="err-u">|</span></div>
            <div><span class="err-u">|---|---|</span></div>
            <div>| USA | +24% |</div>
            <div>| Europe | +19% |</div>
          </div>
          <div style="font-size: 15px; color: #9CA3AF; font-weight: 600;">Raw hashes, stars &amp; broken pipes</div>
        </div>

        <div class="ruby-cta" style="padding: 18px 22px; font-size: 20px;">
          ${logoSvgWhite(34, 8)}
          <span>Paste AI → Clean</span>
        </div>

        <div class="card-white s1-card">
          <div class="card-eyebrow eyebrow-good">✓ READY DOCUMENT</div>
          <div style="display: flex; flex-direction: column; gap: 16px;">
            <div class="doc-h2">Summary</div>
            <div class="doc-p"><strong>Revenue:</strong> $2.9M</div>
            <table class="doc-tbl">
              <thead>
                <tr><th>Region</th><th class="num">Growth</th></tr>
              </thead>
              <tbody>
                <tr><td>USA</td><td class="num"><span class="pos-pill">+24%</span></td></tr>
                <tr><td>Europe</td><td class="num"><span class="pos-pill">+19%</span></td></tr>
              </tbody>
            </table>
          </div>
          <div class="fmt-pills">
            <span class="fmt-pill is-ruby">Google Docs</span>
            <span class="fmt-pill">Word (.docx)</span>
            <span class="fmt-pill">PDF</span>
          </div>
        </div>
      </div>
    `,
  });
}

function buildScreenshot2Html() {
  const roiHtml = renderKatexHtml('\\text{ROI} = \\frac{\\text{Gain}}{\\text{Cost}}');
  return buildSlideShell({
    tag: 'Instant Google Docs Export',
    title: 'From AI Chat to Google Docs in 1 Second',
    subtitle: 'No Drive login, no broken tables, no raw symbols — just copy and paste.',
    extraCss: `
      .s2-grid {
        width: 100%;
        display: grid;
        grid-template-columns: 1fr 48px 1.18fr;
        gap: 16px;
        align-items: center;
      }
      .s2-card {
        height: 496px;
      }
      .copied-banner {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        padding: 12px 16px;
        border-radius: 12px;
        background: #ECFDF5;
        border: 2px solid #86EFAC;
        color: #15803D;
        font-size: 19px;
        font-weight: 800;
        white-space: nowrap;
      }
      .math-box {
        padding: 12px 16px;
        border-radius: 12px;
        background: #FAF9F6;
        border: 1.5px solid #E5E2DA;
        font-size: 22px;
      }
      .math-box .katex-display {
        margin: 0;
      }
    `,
    bodyHtml: `
      <div class="s2-grid">
        <div class="card-dark s2-card">
          <div class="card-eyebrow eyebrow-dark">RAW AI RESPONSE</div>
          <div class="code-lines" style="font-size: 18.5px; line-height: 1.58;">
            <div>## Q4 Metrics</div>
            <div style="margin-top: 8px;">| Metric | Result |</div>
            <div>|---|---|</div>
            <div>| Revenue | $2.93M |</div>
            <div>| Margin | 34.2% |</div>
            <div style="margin-top: 10px; color: #D1D5DB;">$$\\text{ROI} = \\frac{\\text{Gain}}{\\text{Cost}}$$</div>
          </div>
          <div class="ruby-cta" style="width: 100%;">
            ${logoSvgWhite(32, 8)}
            <span>Copy for Google Docs</span>
          </div>
        </div>

        <div class="arrow-ruby">→</div>

        <div class="card-white s2-card">
          <div class="copied-banner">✓ Copied — Press Cmd+V in Google Docs</div>
          <div class="doc-h2" style="margin-top: 4px;">Q4 Metrics</div>
          <table class="doc-tbl">
            <thead>
              <tr><th>Metric</th><th class="num">Result</th></tr>
            </thead>
            <tbody>
              <tr><td>Revenue</td><td class="num">$2.93M</td></tr>
              <tr><td>Margin</td><td class="num"><span class="pos-pill">34.2%</span></td></tr>
            </tbody>
          </table>
          <div class="math-box">${roiHtml}</div>
        </div>
      </div>
    `,
  });
}

function buildScreenshot3Html() {
  const stdDevHtml = renderKatexHtml('\\sigma = \\sqrt{\\frac{1}{N}\\sum (x_i - \\mu)^2}');
  return buildSlideShell({
    tag: 'Native Word (.docx) Export',
    title: 'Real Word Files with Editable Math',
    subtitle: 'Turn raw LaTeX formulas into native Microsoft Word equations — never blurry images.',
    extraCss: `
      .s3-grid {
        width: 100%;
        display: grid;
        grid-template-columns: 1fr 48px 1.15fr;
        gap: 16px;
        align-items: center;
      }
      .s3-card {
        height: 496px;
      }
      .word-card {
        height: 496px;
        background: #FFFFFF;
        border: 1.5px solid #DDD8CE;
        border-radius: 18px;
        overflow: hidden;
        box-shadow: 0 18px 42px rgba(28, 28, 27, 0.09);
        display: flex;
        flex-direction: column;
      }
      .word-topbar {
        background: #185ABD;
        color: #FFFFFF;
        padding: 15px 24px;
        display: flex;
        align-items: center;
        gap: 12px;
        font-size: 18px;
        font-weight: 700;
      }
      .word-w-badge {
        width: 30px;
        height: 30px;
        border-radius: 6px;
        background: #FFFFFF;
        color: #185ABD;
        font-size: 18px;
        font-weight: 900;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .word-body {
        flex: 1;
        padding: 28px 32px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }
      .eq-select-box {
        position: relative;
        padding: 24px 20px;
        border: 2.5px solid #2563EB;
        background: #EFF6FF;
        border-radius: 8px;
        font-size: 28px;
        color: #111827;
      }
      .eq-select-box .katex-display {
        margin: 0;
      }
      .handle-dot {
        position: absolute;
        width: 10px;
        height: 10px;
        background: #FFFFFF;
        border: 2.5px solid #2563EB;
        border-radius: 2px;
      }
      .h-tl { top: -6px; left: -6px; }
      .h-tr { top: -6px; right: -6px; }
      .h-bl { bottom: -6px; left: -6px; }
      .h-br { bottom: -6px; right: -6px; }
      .editable-pill {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 8px 16px;
        border-radius: 999px;
        background: #DBEAFE;
        color: #1D4ED8;
        font-size: 17px;
        font-weight: 800;
        align-self: flex-start;
      }
    `,
    bodyHtml: `
      <div class="s3-grid">
        <div class="card-dark s3-card">
          <div class="card-eyebrow eyebrow-dark">LATEX MARKDOWN</div>
          <div style="display: flex; flex-direction: column; gap: 18px;">
            <div style="font-size: 22px; font-weight: 700; color: #F9FAFB;">## Standard Deviation</div>
            <div style="background: #0F1115; border: 1px solid #2E3440; border-radius: 12px; padding: 20px 18px; font-family: ${MONO_STACK}; font-size: 19px; line-height: 1.55; color: #E5E7EB; word-break: break-word;">
              $$\\sigma = \\sqrt{\\frac{1}{N}\\sum (x_i - \\mu)^2}$$
            </div>
          </div>
          <div class="ruby-cta" style="width: 100%;">
            ${logoSvgWhite(32, 8)}
            <span>Download Word (.docx)</span>
          </div>
        </div>

        <div class="arrow-ruby">→</div>

        <div class="word-card">
          <div class="word-topbar">
            <span class="word-w-badge">W</span>
            <span>Statistics_Report.docx</span>
          </div>
          <div class="word-body">
            <div class="doc-h2">Standard Deviation</div>
            <div class="eq-select-box">
              <span class="handle-dot h-tl"></span>
              <span class="handle-dot h-tr"></span>
              <span class="handle-dot h-bl"></span>
              <span class="handle-dot h-br"></span>
              ${stdDevHtml}
            </div>
            <div class="editable-pill">✓ Editable Native Equation (OMML)</div>
          </div>
        </div>
      </div>
    `,
  });
}

function buildScreenshot4Html() {
  return buildSlideShell({
    tag: 'Clean PDF Export',
    title: 'Clean PDFs Without Cut Tables or URLs',
    subtitle: 'Export seamless Single-Page PDFs or paginated reports locally in Chrome.',
    extraCss: `
      .s4-grid {
        width: 100%;
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 28px;
        align-items: stretch;
      }
      .pdf-bad {
        background: #F0EFEA;
        border: 2px solid #D6D3CB;
        border-radius: 18px;
        padding: 22px 26px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        color: #44403C;
      }
      .pdf-good {
        background: #FFFFFF;
        border: 3px solid #16A34A;
        border-radius: 18px;
        padding: 22px 26px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        box-shadow: 0 18px 42px rgba(22, 163, 74, 0.12);
      }
      .badge-bad {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 7px 14px;
        border-radius: 9px;
        background: #E7E5E4;
        color: #57534E;
        font-size: 16px;
        font-weight: 800;
        align-self: flex-start;
      }
      .badge-good {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 7px 16px;
        border-radius: 9px;
        background: #ECFDF5;
        border: 1.5px solid #86EFAC;
        color: #15803D;
        font-size: 16px;
        font-weight: 800;
        align-self: flex-start;
      }
      .chrome-url-line {
        display: flex;
        justify-content: space-between;
        font-family: ${MONO_STACK};
        font-size: 12.5px;
        color: #9CA3AF;
        padding-bottom: 8px;
        border-bottom: 1px solid #DCD9D0;
      }
      .cut-zone {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: -6px 0;
        z-index: 2;
      }
      .cut-line {
        width: 100%;
        border-top: 3px dashed #DC2626;
      }
      .cut-pill {
        position: absolute;
        padding: 5px 14px;
        border-radius: 999px;
        background: #DC2626;
        color: #FFFFFF;
        font-size: 12.5px;
        font-weight: 800;
        letter-spacing: 0.04em;
        white-space: nowrap;
      }
      .flow-card {
        background: #FAF9F6;
        border: 1.5px solid #E5E2DA;
        border-radius: 12px;
        padding: 12px 16px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
    `,
    bodyHtml: `
      <div class="s4-grid">
        <div class="pdf-bad">
          <div class="badge-bad">✕ Standard Print</div>
          <div class="chrome-url-line">
            <span>12/15/2026</span>
            <span>https://chatgpt.com/c/8f2a9c41</span>
          </div>
          <table class="doc-tbl" style="opacity: 0.85; font-size: 17px; background: #FAF9F6;">
            <thead>
              <tr><th>Region</th><th class="num">Revenue</th><th class="num">Growth</th></tr>
            </thead>
            <tbody>
              <tr><td>North America</td><td class="num">$1.42M</td><td class="num">+26%</td></tr>
            </tbody>
          </table>
          <div class="cut-zone">
            <div class="cut-line"></div>
            <div class="cut-pill">TABLE CUT ACROSS PAGE BREAK</div>
          </div>
          <table class="doc-tbl" style="opacity: 0.85; font-size: 17px; background: #FAF9F6;">
            <tbody>
              <tr><td>Europe</td><td class="num">$890K</td><td class="num">+19%</td></tr>
              <tr><td>APAC</td><td class="num">$620K</td><td class="num">+29%</td></tr>
            </tbody>
          </table>
          <div style="display: flex; justify-content: flex-end; font-family: ${MONO_STACK}; font-size: 12.5px; color: #9CA3AF;">
            Page 1 of 2
          </div>
        </div>

        <div class="pdf-good">
          <div class="badge-good">✓ Single-Page Continuous PDF</div>
          <div class="doc-h2" style="font-size: 26px;">Q4 Revenue Overview</div>
          <table class="doc-tbl" style="font-size: 17px;">
            <thead>
              <tr><th>Region</th><th class="num">Revenue</th><th class="num">Growth</th></tr>
            </thead>
            <tbody>
              <tr><td>North America</td><td class="num">$1.42M</td><td class="num"><span class="pos-pill">+26%</span></td></tr>
              <tr><td>Europe</td><td class="num">$890K</td><td class="num"><span class="pos-pill">+19%</span></td></tr>
              <tr><td>APAC</td><td class="num">$620K</td><td class="num"><span class="pos-pill">+29%</span></td></tr>
            </tbody>
          </table>
          <div class="flow-card">
            <svg width="450" height="58" viewBox="0 0 450 58" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="9" width="118" height="40" rx="9" fill="#FFFFFF" stroke="#D6D3CB" stroke-width="2"/>
              <text x="61" y="34" text-anchor="middle" font-family="${FONT_STACK}" font-size="14" font-weight="700" fill="#1C1C1B">Markdown</text>
              <path d="M126 29 H158" stroke="#9CA3AF" stroke-width="2.5" stroke-linecap="round"/>
              <path d="M153 23 L161 29 L153 35" fill="none" stroke="#9CA3AF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
              <rect x="166" y="9" width="118" height="40" rx="9" fill="#FFFFFF" stroke="#D6D3CB" stroke-width="2"/>
              <text x="225" y="34" text-anchor="middle" font-family="${FONT_STACK}" font-size="14" font-weight="700" fill="#1C1C1B">Format</text>
              <path d="M290 29 H322" stroke="#16A34A" stroke-width="2.5" stroke-linecap="round"/>
              <path d="M317 23 L325 29 L317 35" fill="none" stroke="#16A34A" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
              <rect x="330" y="9" width="118" height="40" rx="9" fill="#ECFDF5" stroke="#16A34A" stroke-width="2"/>
              <text x="389" y="34" text-anchor="middle" font-family="${FONT_STACK}" font-size="14" font-weight="800" fill="#15803D">Clean PDF</text>
            </svg>
          </div>
        </div>
      </div>
    `,
  });
}

function buildScreenshot5Html() {
  return buildSlideShell({
    tag: 'Local .md Viewer &amp; Merge',
    title: 'Open Local .md Files &amp; Merge Into One Report',
    subtitle: 'Double-click any Markdown file in Chrome or combine chapters into one Word or PDF.',
    titleSizePx: 50,
    extraCss: `
      .s5-grid {
        width: 100%;
        display: grid;
        grid-template-columns: 0.9fr auto 1.18fr;
        gap: 24px;
        align-items: center;
      }
      .file-stack {
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      .md-file-card {
        background: #FFFFFF;
        border: 1.5px solid #DDD8CE;
        border-radius: 16px;
        padding: 20px 22px;
        display: flex;
        align-items: center;
        gap: 16px;
        box-shadow: 0 10px 26px rgba(28, 28, 27, 0.07);
      }
      .md-file-name {
        font-size: 20px;
        font-weight: 800;
        color: #1C1C1B;
        letter-spacing: -0.015em;
      }
      .md-file-sub {
        font-size: 15px;
        font-weight: 500;
        color: #57534E;
        margin-top: 3px;
      }
      .report-card {
        height: 496px;
      }
      .chapter-box {
        background: #FAF9F6;
        border: 1.5px solid #E5E2DA;
        border-radius: 12px;
        padding: 15px 18px;
      }
      .chapter-title {
        font-size: 19px;
        font-weight: 800;
        color: #1C1C1B;
      }
      .chapter-sub {
        font-size: 15px;
        color: #57534E;
        margin-top: 4px;
      }
    `,
    bodyHtml: `
      <div class="s5-grid">
        <div class="file-stack">
          <div class="md-file-card">
            ${logoSvgOnLight(48)}
            <div>
              <div class="md-file-name">01-Intro.md</div>
              <div class="md-file-sub">Executive overview</div>
            </div>
          </div>
          <div class="md-file-card">
            ${logoSvgOnLight(48)}
            <div>
              <div class="md-file-name">02-Research.md</div>
              <div class="md-file-sub">Market tables &amp; insights</div>
            </div>
          </div>
          <div class="md-file-card">
            ${logoSvgOnLight(48)}
            <div>
              <div class="md-file-name">03-Summary.md</div>
              <div class="md-file-sub">Final recommendations</div>
            </div>
          </div>
        </div>

        <div class="ruby-cta" style="padding: 18px 24px; font-size: 20px;">
          <span>Merge Files →</span>
        </div>

        <div class="card-white report-card">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-bottom: 14px; border-bottom: 1.5px solid #ECE9E0;">
            <div class="doc-h2" style="font-size: 26px;">Combined Report</div>
            <div class="fmt-pills">
              <span class="fmt-pill is-ruby" style="padding: 6px 12px; font-size: 14px;">Word (.docx)</span>
              <span class="fmt-pill" style="padding: 6px 12px; font-size: 14px;">Clean PDF</span>
            </div>
          </div>

          <div style="display: flex; flex-direction: column; gap: 14px;">
            <div class="chapter-box">
              <div class="chapter-title">1. Intro</div>
              <div class="chapter-sub">Annual goals, scope &amp; key takeaways</div>
            </div>
            <div class="chapter-box">
              <div class="chapter-title">2. Research</div>
              <div class="chapter-sub">Regional benchmarks, tables &amp; growth charts</div>
            </div>
            <div class="chapter-box">
              <div class="chapter-title">3. Summary</div>
              <div class="chapter-sub">Approved action items &amp; launch checklist</div>
            </div>
          </div>

          <div style="display: flex; align-items: center; justify-content: space-between; font-size: 15px; font-weight: 700; color: #15803D;">
            <span>✓ 3 Chapters Merged Locally</span>
            <span style="color: #57534E;">Zero Uploads</span>
          </div>
        </div>
      </div>
    `,
  });
}

async function renderPageToRgb24Png(browser, htmlMap, slug, width, height, outPath) {
  const context = await browser.newContext({
    viewport: { width: Math.max(width, 1280), height: Math.max(height, 800) },
    deviceScaleFactor: 2,
  });

  await context.route(`${ORIGIN}/**`, (route) => {
    const u = new URL(route.request().url());
    const pathname = decodeURIComponent(u.pathname);

    if (htmlMap[pathname]) {
      return route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: htmlMap[pathname],
      });
    }

    const relPath = pathname.replace(/^\/+/, '');
    const fullPath = path.resolve(KATEX_DIST_DIR, relPath);
    if (fullPath.startsWith(KATEX_DIST_DIR + path.sep) && fs.existsSync(fullPath) && !fs.statSync(fullPath).isDirectory()) {
      const ext = path.extname(fullPath).toLowerCase();
      return route.fulfill({
        status: 200,
        contentType: MIME_TYPES[ext] || 'application/octet-stream',
        body: fs.readFileSync(fullPath),
      });
    }

    return route.fulfill({ status: 404, body: 'Not Found' });
  });

  const page = await context.newPage();
  await page.goto(`${ORIGIN}${slug}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(100);
  const rgba2x = await page.screenshot({
    type: 'png',
    clip: { x: 0, y: 0, width, height },
  });
  await context.close();
  saveRgba2xToRgb24Png(rgba2x, width, height, outPath);
}

async function main() {
  cleanStaleAssets();

  const htmlMap = {
    '/promo.html': buildPromoTileHtml(),
    '/s1.html': buildScreenshot1Html(),
    '/s2.html': buildScreenshot2Html(),
    '/s3.html': buildScreenshot3Html(),
    '/s4.html': buildScreenshot4Html(),
    '/s5.html': buildScreenshot5Html(),
  };

  const executablePath = findChromeExecutable();
  const browser = await chromium.launch({
    headless: true,
    executablePath,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    await renderPageToRgb24Png(browser, htmlMap, '/promo.html', 440, 280, path.join(ASSETS_DIR, 'promo-440x280.png'));
    await renderPageToRgb24Png(browser, htmlMap, '/s1.html', 1280, 800, path.join(ASSETS_DIR, 'screenshot-1-1280x800.png'));
    await renderPageToRgb24Png(browser, htmlMap, '/s2.html', 1280, 800, path.join(ASSETS_DIR, 'screenshot-2-1280x800.png'));
    await renderPageToRgb24Png(browser, htmlMap, '/s3.html', 1280, 800, path.join(ASSETS_DIR, 'screenshot-3-1280x800.png'));
    await renderPageToRgb24Png(browser, htmlMap, '/s4.html', 1280, 800, path.join(ASSETS_DIR, 'screenshot-4-1280x800.png'));
    await renderPageToRgb24Png(browser, htmlMap, '/s5.html', 1280, 800, path.join(ASSETS_DIR, 'screenshot-5-1280x800.png'));
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
