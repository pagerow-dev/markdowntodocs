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

function logoSvgOnLight(size = 34) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg" style="display:block;flex-shrink:0;">
    <rect width="128" height="128" rx="26" fill="#C62828"/>
    <path d="M14 98V30H33L46 60L59 30H78V98H62V58L46 90L30 58V98H14Z" fill="#FFFFFF"/>
    <path d="M90 28H108V69H120L99 101L78 69H90V28Z" fill="#FFFFFF"/>
  </svg>`;
}

function logoSvgWhite(size = 46, rx = 26) {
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
      padding: 12px 16px 14px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: radial-gradient(ellipse at 50% 15%, #D32F2F 0%, #C62828 55%, #B71C1C 100%);
    }
    .top-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .logo-wrap {
      width: 46px;
      height: 46px;
      border-radius: 10px;
      overflow: hidden;
      flex-shrink: 0;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.24);
    }
    .ai-pill {
      padding: 7px 12px;
      border-radius: 999px;
      background: #181A20;
      border: 1px solid rgba(255, 255, 255, 0.16);
      color: #FFFFFF;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: -0.01em;
      white-space: nowrap;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.22);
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
      grid-template-columns: 184px 1fr 184px;
      gap: 6px;
      align-items: center;
      height: 148px;
    }
    .dark-card {
      width: 184px;
      height: 148px;
      background: #181A20;
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 11px;
      padding: 11px 10px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      font-family: ${MONO_STACK};
      font-size: 10.5px;
      line-height: 1.35;
      color: #E5E7EB;
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.26);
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
      font-size: 22px;
      font-weight: 800;
      color: #FFFFFF;
      text-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
    }
    .white-card {
      width: 184px;
      height: 148px;
      background: #FFFFFF;
      border-radius: 11px;
      padding: 8px 9px;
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
      gap: 4px;
    }
    .mini-pill {
      font-size: 8.5px;
      font-weight: 700;
      padding: 2.5px 6px;
      border-radius: 5px;
      background: #F5F4F0;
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
      font-size: 13px;
      font-weight: 800;
      color: #1C1C1B;
      letter-spacing: -0.02em;
      line-height: 1.15;
    }
    .doc-total {
      font-size: 10.5px;
      color: #374151;
      line-height: 1.2;
    }
    .doc-total strong {
      color: #1C1C1B;
      font-weight: 800;
    }
    .mini-tbl {
      width: 100%;
      border-collapse: collapse;
      font-size: 10px;
      border: 1px solid #E5E7EB;
      border-radius: 6px;
      overflow: hidden;
    }
    .mini-tbl td {
      padding: 4px 7px;
      font-weight: 600;
      color: #1C1C1B;
      border-bottom: 1px solid #F0EDE5;
    }
    .mini-tbl tr:last-child td {
      border-bottom: none;
    }
    .mini-tbl .growth-cell {
      text-align: right;
    }
    .mini-badge {
      display: inline-block;
      padding: 1px 6px;
      border-radius: 4px;
      background: #ECFDF5;
      color: #15803D;
      font-weight: 800;
      font-size: 9.5px;
    }
  </style>
</head>
<body>
  <div class="tile">
    <div class="top-bar">
      <div class="logo-wrap">${logoSvgWhite(46, 22)}</div>
      <div class="ai-pill">ChatGPT · Claude · Gemini</div>
    </div>

    <div class="headline">Messy AI Text → Clean Docs &amp; Word</div>

    <div class="ba-grid">
      <div class="dark-card">
        <div class="dark-line"><span class="syn">###</span> Q4 Revenue</div>
        <div class="dark-line"><span class="syn">**</span>Total:<span class="syn">**</span> $48,200</div>
        <div class="dark-line"><span class="syn">|</span> USA <span class="syn">|</span> +24% <span class="syn">|</span></div>
        <div class="dark-line"><span class="syn">|</span> Europe <span class="syn">|</span> +19% <span class="syn">|</span></div>
      </div>

      <div class="arrow-col">→</div>

      <div class="white-card">
        <div class="mini-pills">
          <span class="mini-pill is-ruby">Google Docs</span>
          <span class="mini-pill">Word</span>
          <span class="mini-pill">PDF</span>
        </div>
        <div class="doc-h">Q4 Revenue</div>
        <div class="doc-total"><strong>Total:</strong> $48,200</div>
        <table class="mini-tbl">
          <tbody>
            <tr><td>USA</td><td class="growth-cell"><span class="mini-badge">+24%</span></td></tr>
            <tr><td>Europe</td><td class="growth-cell"><span class="mini-badge">+19%</span></td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</body>
</html>`;
}

function buildSymmetricSlide({
  tag,
  title,
  subtitle,
  bridgeLabel,
  leftHtml,
  rightHtml,
  extraCss = '',
}) {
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
      background: #FAF9F6;
    }
    .header-band {
      height: 140px;
      padding: 20px 44px 10px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      flex-shrink: 0;
    }
    .tag-pill {
      display: inline-flex;
      align-items: center;
      padding: 5px 16px;
      border-radius: 999px;
      background: #C62828;
      color: #FFFFFF;
      font-size: 13.5px;
      font-weight: 700;
      letter-spacing: 0.01em;
    }
    .header-band h1 {
      margin: 10px 0 6px;
      font-size: 38px;
      font-weight: 800;
      color: #1C1C1B;
      letter-spacing: -0.025em;
      line-height: 1.1;
      white-space: nowrap;
    }
    .header-band p {
      font-size: 18px;
      font-weight: 500;
      color: #4A4945;
      line-height: 1.3;
      white-space: nowrap;
    }
    .stage {
      flex: 1;
      min-height: 0;
      padding: 10px 44px 42px;
      display: grid;
      grid-template-columns: 510px 150px 510px;
      gap: 11px;
      justify-content: center;
      align-items: center;
    }
    .card-dark {
      width: 510px;
      height: 580px;
      background: #181A20;
      border: 1px solid #2A2E39;
      border-radius: 18px;
      padding: 24px 26px;
      color: #E5E7EB;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      box-shadow: 0 18px 40px rgba(20, 22, 27, 0.16);
      overflow: hidden;
    }
    .card-white {
      width: 510px;
      height: 580px;
      background: #FFFFFF;
      border: 1px solid #E4E1DA;
      border-radius: 18px;
      padding: 24px 26px;
      color: #1C1C1B;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      box-shadow: 0 16px 38px rgba(28, 28, 27, 0.08);
      overflow: hidden;
    }
    .card-white.is-word {
      padding: 0;
    }
    .bridge-wrap {
      width: 150px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .bridge-btn {
      width: 150px;
      padding: 14px 10px;
      border-radius: 14px;
      background: #C62828;
      color: #FFFFFF;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      text-align: center;
      box-shadow: 0 12px 26px rgba(198, 40, 40, 0.32);
    }
    .bridge-text {
      font-size: 14.5px;
      font-weight: 800;
      letter-spacing: -0.015em;
      line-height: 1.2;
      white-space: nowrap;
    }
    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-size: 12.5px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .eyebrow-dark { color: #9CA3AF; }
    .eyebrow-good { color: #15803D; }
    .eyebrow-bad-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 8px;
      background: #DC2626;
      color: #FFFFFF;
      font-size: 13px;
      font-weight: 800;
      align-self: flex-start;
    }
    .eyebrow-good-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 8px;
      background: #ECFDF5;
      border: 1.5px solid #86EFAC;
      color: #15803D;
      font-size: 13px;
      font-weight: 800;
      align-self: flex-start;
    }
    .raw-box {
      background: #101217;
      border: 1px solid #2A2F3A;
      border-radius: 12px;
      padding: 18px 18px;
      font-family: ${MONO_STACK};
      font-size: 15.5px;
      line-height: 1.68;
      color: #F3F4F6;
    }
    .raw-line {
      white-space: nowrap;
      overflow: hidden;
    }
    .err-u {
      color: #FCA5A5;
      font-weight: 700;
      text-decoration: underline wavy #EF4444;
      text-underline-offset: 3px;
    }
    .dark-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 13.5px;
      font-weight: 600;
      color: #9CA3AF;
      padding-top: 12px;
      border-top: 1px solid #2A2E39;
    }
    .doc-body {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .doc-h2 {
      font-size: 23px;
      font-weight: 800;
      color: #1C1C1B;
      letter-spacing: -0.02em;
      line-height: 1.2;
    }
    .doc-p {
      font-size: 16.5px;
      line-height: 1.45;
      color: #292524;
    }
    .doc-bullet {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      font-size: 16px;
      line-height: 1.45;
      color: #292524;
    }
    .doc-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #C62828;
      margin-top: 8px;
      flex-shrink: 0;
    }
    .doc-tbl {
      width: 100%;
      border-collapse: collapse;
      border: 1.5px solid #E4E1DA;
      border-radius: 10px;
      overflow: hidden;
      font-size: 15.5px;
    }
    .doc-tbl th {
      background: #F4F2EC;
      color: #4A4945;
      font-weight: 700;
      text-align: left;
      padding: 10px 14px;
      border-bottom: 1.5px solid #E4E1DA;
    }
    .doc-tbl td {
      padding: 10px 14px;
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
      padding: 2px 9px;
      border-radius: 6px;
      background: #ECFDF5;
      color: #15803D;
      font-weight: 800;
      font-size: 14.5px;
    }
    .export-pills {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding-top: 12px;
      border-top: 1px solid #EDEAE2;
    }
    .export-pill-group {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .export-pill {
      padding: 6px 12px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 700;
      background: #F5F3EE;
      border: 1px solid #D6D3CB;
      color: #1C1C1B;
      white-space: nowrap;
    }
    .export-pill.is-ruby {
      background: #C62828;
      border-color: #C62828;
      color: #FFFFFF;
    }
    .white-foot-note {
      font-size: 13px;
      font-weight: 600;
      color: #6B6760;
      white-space: nowrap;
    }
    ${extraCss}
  </style>
</head>
<body>
  <div class="slide">
    <div class="header-band">
      <div class="tag-pill">${tag}</div>
      <h1>${title}</h1>
      <p>${subtitle}</p>
    </div>
    <div class="stage">
      ${leftHtml}
      <div class="bridge-wrap">
        <div class="bridge-btn">
          ${logoSvgWhite(34, 8)}
          <div class="bridge-text">${bridgeLabel}</div>
        </div>
      </div>
      ${rightHtml}
    </div>
  </div>
</body>
</html>`;
}

function buildScreenshot1Html() {
  return buildSymmetricSlide({
    tag: '1-Click AI &amp; Markdown Formatter',
    title: 'Stop Pasting Broken AI Formatting',
    subtitle: 'Turn messy ChatGPT &amp; Markdown text into clean Google Docs, Word &amp; PDF in 1 click.',
    bridgeLabel: 'Paste AI → Clean',
    leftHtml: `
      <div class="card-dark">
        <div class="eyebrow eyebrow-dark">MESSY AI TEXT</div>
        <div class="raw-box">
          <div class="raw-line"><span class="err-u">###</span> Q4 Executive Summary</div>
          <div class="raw-line" style="margin-top: 10px;"><span class="err-u">**</span>Net Revenue:<span class="err-u">**</span> $2.94M (+22% YoY)</div>
          <div class="raw-line" style="margin-top: 10px;"><span class="err-u">-</span> <span class="err-u">**</span>Key Driver:<span class="err-u">**</span> Enterprise AI adoption</div>
          <div class="raw-line" style="margin-top: 16px;"><span class="err-u">|</span> Region <span class="err-u">|</span> Revenue <span class="err-u">|</span> Growth <span class="err-u">|</span></div>
          <div class="raw-line"><span class="err-u">|---|---|---|</span></div>
          <div class="raw-line">| USA | $1.42M | +24% |</div>
          <div class="raw-line">| Europe | $890K | +19% |</div>
          <div class="raw-line">| APAC | $630K | +31% |</div>
        </div>
        <div class="dark-foot">
          <span>Raw hashes, stars &amp; broken pipes</span>
          <span>Zero cleanup needed</span>
        </div>
      </div>
    `,
    rightHtml: `
      <div class="card-white">
        <div class="eyebrow eyebrow-good">✓ READY DOCUMENT</div>
        <div class="doc-body">
          <div class="doc-h2">Q4 Executive Summary</div>
          <div class="doc-p"><strong>Net Revenue:</strong> $2.94M (+22% YoY)</div>
          <div class="doc-bullet">
            <span class="doc-dot"></span>
            <span><strong>Key Driver:</strong> Enterprise AI adoption</span>
          </div>
          <table class="doc-tbl">
            <thead>
              <tr><th>Region</th><th class="num">Revenue</th><th class="num">Growth</th></tr>
            </thead>
            <tbody>
              <tr><td>USA</td><td class="num">$1.42M</td><td class="num"><span class="pos-pill">+24%</span></td></tr>
              <tr><td>Europe</td><td class="num">$890K</td><td class="num"><span class="pos-pill">+19%</span></td></tr>
              <tr><td>APAC</td><td class="num">$630K</td><td class="num"><span class="pos-pill">+31%</span></td></tr>
            </tbody>
          </table>
        </div>
        <div class="export-pills">
          <div class="export-pill-group">
            <span class="export-pill is-ruby">Google Docs</span>
            <span class="export-pill">Word (.docx)</span>
            <span class="export-pill">Clean PDF</span>
          </div>
          <span class="white-foot-note">100% Local</span>
        </div>
      </div>
    `,
  });
}

function buildScreenshot2Html() {
  const roiHtml = renderKatexHtml('\\text{ROI} = \\frac{\\text{Net Gain}}{\\text{Total Cost}}');
  return buildSymmetricSlide({
    tag: 'Instant Google Docs Export',
    title: 'From AI Chat to Google Docs in 1 Second',
    subtitle: 'No Drive login, no broken tables, no raw symbols — just copy and paste.',
    bridgeLabel: 'Copy to Docs →',
    extraCss: `
      .copied-banner {
        padding: 10px 14px;
        border-radius: 10px;
        background: #ECFDF5;
        border: 1.5px solid #86EFAC;
        color: #15803D;
        font-size: 15px;
        font-weight: 800;
        text-align: center;
      }
      .math-card {
        padding: 14px 16px;
        border-radius: 10px;
        background: #FAF9F6;
        border: 1.5px solid #E4E1DA;
        font-size: 20px;
      }
      .math-card .katex-display {
        margin: 0;
      }
    `,
    leftHtml: `
      <div class="card-dark">
        <div class="eyebrow eyebrow-dark">RAW AI RESPONSE</div>
        <div class="raw-box" style="font-size: 15px; line-height: 1.68;">
          <div class="raw-line"><span class="err-u">##</span> Q4 Unit Economics</div>
          <div class="raw-line" style="margin-top: 12px;"><span class="err-u">|</span> Metric <span class="err-u">|</span> Performance <span class="err-u">|</span></div>
          <div class="raw-line"><span class="err-u">|---|---|</span></div>
          <div class="raw-line">| Revenue | $2.93M |</div>
          <div class="raw-line">| Gross Margin | 74.2% |</div>
          <div class="raw-line">| Net ROI | 3.4x |</div>
          <div style="margin-top: 16px; color: #D1D5DB; word-break: break-word;">$$\\text{ROI} = \\frac{\\text{Net Gain}}{\\text{Total Cost}}$$</div>
        </div>
        <div class="dark-foot">
          <span>Tables + LaTeX math preserved</span>
          <span>Zero OAuth required</span>
        </div>
      </div>
    `,
    rightHtml: `
      <div class="card-white">
        <div class="copied-banner">✓ Copied — Press Cmd+V in Google Docs</div>
        <div class="doc-body">
          <div class="doc-h2">Q4 Unit Economics</div>
          <table class="doc-tbl">
            <thead>
              <tr><th>Metric</th><th class="num">Performance</th></tr>
            </thead>
            <tbody>
              <tr><td>Revenue</td><td class="num">$2.93M</td></tr>
              <tr><td>Gross Margin</td><td class="num"><span class="pos-pill">74.2%</span></td></tr>
              <tr><td>Net ROI</td><td class="num"><span class="pos-pill">3.4x</span></td></tr>
            </tbody>
          </table>
          <div class="math-card">${roiHtml}</div>
        </div>
        <div class="export-pills">
          <div class="export-pill-group">
            <span class="export-pill is-ruby">Google Docs Ready</span>
            <span class="export-pill">3x Retina Math</span>
          </div>
          <span class="white-foot-note">Direct Clipboard</span>
        </div>
      </div>
    `,
  });
}

function buildScreenshot3Html() {
  const stdDevHtml = renderKatexHtml('\\sigma = \\sqrt{\\frac{1}{N}\\sum_{i=1}^{N}(x_i - \\mu)^2}');
  return buildSymmetricSlide({
    tag: 'Native Word (.docx) Export',
    title: 'Real Word Files with Editable Math',
    subtitle: 'Turn raw LaTeX formulas into native Microsoft Word equations — never blurry images.',
    bridgeLabel: 'Export .docx →',
    extraCss: `
      .word-topbar {
        background: #185ABD;
        color: #FFFFFF;
        padding: 13px 22px;
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 16px;
        font-weight: 700;
        flex-shrink: 0;
      }
      .word-w {
        width: 26px;
        height: 26px;
        border-radius: 5px;
        background: #FFFFFF;
        color: #185ABD;
        font-size: 16px;
        font-weight: 900;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .word-inner {
        flex: 1;
        padding: 18px 24px 20px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }
      .eq-select-box {
        position: relative;
        padding: 12px 14px;
        border: 2px solid #2563EB;
        background: #EFF6FF;
        border-radius: 8px;
        font-size: 19px;
      }
      .eq-select-box .katex-display {
        margin: 0;
      }
      .dot {
        position: absolute;
        width: 8px;
        height: 8px;
        background: #FFFFFF;
        border: 2px solid #2563EB;
        border-radius: 2px;
      }
      .d-tl { top: -5px; left: -5px; }
      .d-tr { top: -5px; right: -5px; }
      .d-bl { bottom: -5px; left: -5px; }
      .d-br { bottom: -5px; right: -5px; }
      .omml-tag {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        margin-top: 8px;
        padding: 4px 10px;
        border-radius: 999px;
        background: #DBEAFE;
        color: #1D4ED8;
        font-size: 12.5px;
        font-weight: 800;
      }
    `,
    leftHtml: `
      <div class="card-dark">
        <div class="eyebrow eyebrow-dark">LATEX MARKDOWN</div>
        <div class="raw-box" style="font-size: 14.5px; line-height: 1.6;">
          <div class="raw-line"><span class="err-u">##</span> Statistical Variance Model</div>
          <div style="margin-top: 10px; padding: 10px 12px; border-radius: 8px; background: #181B22; border: 1px solid #303644; color: #E5E7EB; word-break: break-word;">
            $$\\sigma = \\sqrt{\\frac{1}{N}\\sum_{i=1}^{N}(x_i - \\mu)^2}$$
          </div>
          <div class="raw-line" style="margin-top: 12px;"><span class="err-u">|</span> Parameter <span class="err-u">|</span> Value <span class="err-u">|</span></div>
          <div class="raw-line"><span class="err-u">|---|---|</span></div>
          <div class="raw-line">| Sample Size (N) | 1,240 |</div>
          <div class="raw-line">| Mean (μ) | 98.4 ms |</div>
          <div class="raw-line">| Std Dev (σ) | 4.18 ms |</div>
        </div>
        <div class="dark-foot">
          <span>LaTeX → Native Word OMML</span>
          <span>Offline builder</span>
        </div>
      </div>
    `,
    rightHtml: `
      <div class="card-white is-word">
        <div class="word-topbar">
          <span class="word-w">W</span>
          <span>Statistics_Report.docx</span>
        </div>
        <div class="word-inner">
          <div class="doc-body" style="gap: 11px;">
            <div class="doc-h2" style="font-size: 21px;">Statistical Variance Model</div>
            <div>
              <div class="eq-select-box">
                <span class="dot d-tl"></span>
                <span class="dot d-tr"></span>
                <span class="dot d-bl"></span>
                <span class="dot d-br"></span>
                ${stdDevHtml}
              </div>
              <div class="omml-tag">✓ Editable Native Equation (OMML)</div>
            </div>
            <table class="doc-tbl" style="font-size: 14.5px;">
              <thead>
                <tr><th>Parameter</th><th class="num">Value</th></tr>
              </thead>
              <tbody>
                <tr><td>Sample Size (N)</td><td class="num">1,240</td></tr>
                <tr><td>Mean (μ)</td><td class="num">98.4 ms</td></tr>
                <tr><td>Std Dev (σ)</td><td class="num">4.18 ms</td></tr>
              </tbody>
            </table>
          </div>
          <div class="export-pills" style="padding-top: 10px;">
            <div class="export-pill-group">
              <span class="export-pill is-ruby">Word (.docx)</span>
              <span class="export-pill">Cambria Math</span>
            </div>
            <span class="white-foot-note">100% Editable</span>
          </div>
        </div>
      </div>
    `,
  });
}

function buildScreenshot4Html() {
  return buildSymmetricSlide({
    tag: 'Clean PDF Export',
    title: 'Clean PDFs Without Cut Tables or URLs',
    subtitle: 'Export seamless Single-Page PDFs or paginated reports locally in Chrome.',
    bridgeLabel: 'Clean PDF →',
    extraCss: `
      .bad-sheet {
        background: #F4F3EF;
        border: 1px solid #303542;
        border-radius: 12px;
        padding: 16px 18px;
        color: #1C1C1B;
        display: flex;
        flex-direction: column;
        gap: 11px;
      }
      .bad-url-bar {
        display: flex;
        justify-content: space-between;
        font-family: ${MONO_STACK};
        font-size: 11.5px;
        color: #9CA3AF;
        border-bottom: 1px solid #DCD9D0;
        padding-bottom: 6px;
      }
      .bad-tbl {
        width: 100%;
        border-collapse: collapse;
        font-size: 14px;
        background: #FFFFFF;
        border: 1px solid #DDD8CE;
      }
      .bad-tbl th {
        background: #ECEAE3;
        color: #57534E;
        text-align: left;
        padding: 8px 10px;
        font-weight: 700;
        border-bottom: 1px solid #DDD8CE;
      }
      .bad-tbl td {
        padding: 8px 10px;
        border-bottom: 1px solid #F0EDE5;
      }
      .bad-tbl th.num, .bad-tbl td.num {
        text-align: right;
      }
      .cut-divider {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 4px 0;
      }
      .cut-dash {
        width: 100%;
        border-top: 2.5px dashed #DC2626;
      }
      .cut-badge {
        position: absolute;
        padding: 4px 10px;
        border-radius: 999px;
        background: #DC2626;
        color: #FFFFFF;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.04em;
        white-space: nowrap;
      }
      .total-box {
        padding: 11px 14px;
        border-radius: 10px;
        background: #F7F6F2;
        border: 1px solid #E4E1DA;
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 16px;
        font-weight: 800;
        color: #1C1C1B;
      }
    `,
    leftHtml: `
      <div class="card-dark">
        <div class="eyebrow-bad-pill">✕ Standard Browser Print</div>
        <div class="bad-sheet">
          <div class="bad-url-bar">
            <span>12/15/2026</span>
            <span>https://chatgpt.com/c/8f2a9c41</span>
          </div>
          <div style="font-size: 18px; font-weight: 800; color: #374151;">Q4 Regional Revenue</div>
          <table class="bad-tbl">
            <thead>
              <tr><th>Region</th><th class="num">Revenue</th><th class="num">Growth</th></tr>
            </thead>
            <tbody>
              <tr><td>North America</td><td class="num">$1.42M</td><td class="num">+26%</td></tr>
            </tbody>
          </table>
          <div class="cut-divider">
            <div class="cut-dash"></div>
            <div class="cut-badge">TABLE CUT ACROSS PAGE BREAK</div>
          </div>
          <table class="bad-tbl">
            <tbody>
              <tr><td>Europe</td><td class="num">$890K</td><td class="num">+19%</td></tr>
              <tr><td>APAC</td><td class="num">$620K</td><td class="num">+29%</td></tr>
            </tbody>
          </table>
          <div style="text-align: right; font-family: ${MONO_STACK}; font-size: 11px; color: #9CA3AF;">
            Page 1 of 2
          </div>
        </div>
        <div class="dark-foot">
          <span>Browser URL headers &amp; split rows</span>
          <span>Hard to read</span>
        </div>
      </div>
    `,
    rightHtml: `
      <div class="card-white">
        <div class="eyebrow-good-pill">✓ Single-Page Continuous PDF</div>
        <div class="doc-body">
          <div class="doc-h2">Q4 Regional Revenue</div>
          <table class="doc-tbl">
            <thead>
              <tr><th>Region</th><th class="num">Revenue</th><th class="num">Growth</th></tr>
            </thead>
            <tbody>
              <tr><td>North America</td><td class="num">$1.42M</td><td class="num"><span class="pos-pill">+26%</span></td></tr>
              <tr><td>Europe</td><td class="num">$890K</td><td class="num"><span class="pos-pill">+19%</span></td></tr>
              <tr><td>APAC</td><td class="num">$620K</td><td class="num"><span class="pos-pill">+29%</span></td></tr>
              <tr><td>LATAM</td><td class="num">$480K</td><td class="num"><span class="pos-pill">+21%</span></td></tr>
            </tbody>
          </table>
          <div class="total-box">
            <span>Total Q4 Revenue</span>
            <span style="color: #15803D;">$3.41M</span>
          </div>
        </div>
        <div class="export-pills">
          <span class="white-foot-note">Zero Browser URLs · Symmetrical Word Margins</span>
          <span class="export-pill is-ruby">Clean PDF</span>
        </div>
      </div>
    `,
  });
}

function buildScreenshot5Html() {
  return buildSymmetricSlide({
    tag: 'Local .md Viewer &amp; Merge',
    title: 'Open Local .md Files &amp; Merge Into One Report',
    subtitle: 'Double-click any Markdown file in Chrome or combine chapters into one Word or PDF.',
    bridgeLabel: 'Merge Files →',
    extraCss: `
      .file-item {
        background: #232630;
        border: 1px solid #323746;
        border-radius: 12px;
        padding: 14px 16px;
        display: flex;
        align-items: center;
        gap: 14px;
      }
      .file-name {
        font-size: 16.5px;
        font-weight: 800;
        color: #F9FAFB;
      }
      .file-sub {
        font-size: 13.5px;
        color: #9CA3AF;
        margin-top: 2px;
      }
      .sep-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 11px 14px;
        border-radius: 10px;
        background: #101217;
        border: 1px solid #2A2F3A;
        font-size: 13.5px;
        font-weight: 700;
        color: #E5E7EB;
      }
      .sep-pill {
        padding: 4px 10px;
        border-radius: 6px;
        background: #252A36;
        border: 1px solid #3B4254;
        color: #F9FAFB;
        font-size: 12.5px;
      }
      .sec-card {
        padding: 11px 14px;
        border-radius: 10px;
        background: #FAF9F6;
        border: 1px solid #E4E1DA;
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .sec-title {
        font-size: 15.5px;
        font-weight: 800;
        color: #1C1C1B;
      }
      .sec-copy {
        font-size: 13.5px;
        color: #4A4945;
        line-height: 1.35;
      }
      .chk-row {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 13.5px;
        font-weight: 600;
        color: #1C1C1B;
      }
      .chk-box {
        width: 16px;
        height: 16px;
        border-radius: 4px;
        background: #16A34A;
        color: #FFFFFF;
        font-size: 11px;
        font-weight: 800;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
    `,
    leftHtml: `
      <div class="card-dark">
        <div class="eyebrow eyebrow-dark">LOCAL .MD FILES · 3 SELECTED</div>
        <div style="display: flex; flex-direction: column; gap: 14px;">
          <div class="file-item">
            ${logoSvgOnLight(38)}
            <div>
              <div class="file-name">01-Intro.md</div>
              <div class="file-sub">Executive goals &amp; scope</div>
            </div>
          </div>
          <div class="file-item">
            ${logoSvgOnLight(38)}
            <div>
              <div class="file-name">02-Research.md</div>
              <div class="file-sub">Market tables &amp; ROI</div>
            </div>
          </div>
          <div class="file-item">
            ${logoSvgOnLight(38)}
            <div>
              <div class="file-name">03-Summary.md</div>
              <div class="file-sub">Action items &amp; timeline</div>
            </div>
          </div>
          <div class="sep-bar">
            <span>Chapter Separator</span>
            <span class="sep-pill">Separator: Page Break</span>
          </div>
        </div>
        <div class="dark-foot">
          <span>Combine unlimited .md chapters</span>
          <span>100% Local</span>
        </div>
      </div>
    `,
    rightHtml: `
      <div class="card-white">
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-bottom: 12px; border-bottom: 1px solid #EDEAE2;">
          <div style="font-size: 18px; font-weight: 800; color: #1C1C1B;">Combined_Report.docx / .pdf</div>
          <div class="export-pill-group">
            <span class="export-pill is-ruby" style="padding: 4px 9px; font-size: 11.5px;">Word (.docx)</span>
            <span class="export-pill" style="padding: 4px 9px; font-size: 11.5px;">Clean PDF</span>
          </div>
        </div>

        <div style="display: flex; flex-direction: column; gap: 11px;">
          <div class="sec-card">
            <div class="sec-title">1. Executive Summary</div>
            <div class="sec-copy">Q4 goals aligned across enterprise AI onboarding and client reporting workflows.</div>
          </div>

          <div class="sec-card">
            <div class="sec-title">2. Market Benchmarks</div>
            <table class="doc-tbl" style="font-size: 13px; background: #FFFFFF;">
              <tbody>
                <tr><td>USA</td><td class="num"><span class="pos-pill" style="font-size: 12.5px;">+24%</span></td><td>EU</td><td class="num"><span class="pos-pill" style="font-size: 12.5px;">+19%</span></td></tr>
              </tbody>
            </table>
          </div>

          <div class="sec-card">
            <div class="sec-title">3. Launch Checklist</div>
            <div class="chk-row"><span class="chk-box">✓</span><span>Verify regional ROI projections</span></div>
            <div class="chk-row"><span class="chk-box">✓</span><span>Export combined Word &amp; PDF brief</span></div>
          </div>
        </div>

        <div class="export-pills">
          <span style="font-size: 13.5px; font-weight: 800; color: #15803D;">✓ 3 Chapters Merged Locally</span>
          <span class="white-foot-note">Zero Cloud Uploads</span>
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
