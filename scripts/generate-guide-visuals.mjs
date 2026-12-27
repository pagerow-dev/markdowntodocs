// Generates 11 dark + 11 light UNIQUE high-contrast Before -> After guide visuals
// (2400x1500 @ 2x -> 1200x750 24-bit RGB PNG, <= 180 KB each) in docs/assets/img/.
// Dark PNGs preserve the approved cool-gray/charcoal/white palette (#E8EBF0 / #18202C / #FFFFFF).
// Light PNGs use the crisp warm Editorial palette (#F6F2EB / #EAE3D6 / #FFFFFF / #111111 / #C62828).
// NOT included in release/markdown-docs-pdf-studio.zip.
// Usage: node scripts/generate-guide-visuals.mjs
import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import { chromium } from 'playwright-core';
import { PNG } from 'pngjs';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'docs', 'assets', 'img');
const KATEX_DIST_DIR = path.join(ROOT, 'node_modules', 'katex', 'dist');
const ORIGIN = 'https://guide-visuals.local';
const WIDTH = 1200;
const HEIGHT = 750;
const MAX_BYTES = 180 * 1024;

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
  const written = PNG.sync.write(rgbPng, { colorType: 2, inputColorType: 2, bitDepth: 8, deflateLevel: 9 });
  fs.writeFileSync(outPath, written);
  return written.length;
}

const mathTex = (tex) => katex.renderToString(tex, { displayMode: true, throwOnError: false, strict: false });

const LOGO_SVG = `<svg width="46" height="46" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg"><rect width="128" height="128" rx="26" fill="#C62828"/><path d="M14 98V30H33L46 60L59 30H78V98H62V58L46 90L30 58V98H14Z" fill="#FFFFFF"/><path d="M90 28H108V69H120L99 101L78 69H90V28Z" fill="#FFFFFF"/></svg>`;

const ARROW_SVG = `<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="12" x2="20" y2="12"/><polyline points="13 5 20 12 13 19"/></svg>`;

const THEMES = {
  dark: {
    canvas: '#E8EBF0',
    titleColor: '#0F172A',
    rubricBg: '#FFFFFF',
    rubricBorder: '1.5px solid #CBD5E1',
    rubricColor: '#334155',
    beforeBg: '#18202C',
    beforeBorder: '1.5px solid #2D3748',
    beforeText: '#FFFFFF',
    kickerBefore: '#CBD5E1',
    kickerBeforeWeight: 700,
    rawBg: '#1E293B',
    rawBorder: '1.5px solid #334155',
    rawText: '#FFFFFF',
    tok: '#FF7A7A',
    dim: '#94A3B8',
    dimWeight: 500,
    arrowLblColor: '#0F172A',
    arrowLblSize: 15,
    afterBg: '#FFFFFF',
    afterBorder: '1.5px solid #CBD5E1',
    afterText: '#0F172A',
    kickerAfter: '#0F172A',
    footDivider: '1.5px solid #E2E8F0',
    tableOuterBorder: '1.5px solid #CBD5E1',
    thBg: '#F1F5F9',
    thColor: '#0F172A',
    thBorderBottom: '1.5px solid #CBD5E1',
    tdBorderBottom: '1px solid #E2E8F0',
    tdColor: '#0F172A',
    mathBg: '#F8FAFC',
    mathBorder: '1.5px solid #CBD5E1',
    mathEditBorder: '2px solid #0F172A',
    innerSheetBg: '#F8FAFC',
    innerSheetBorder: '1.5px solid #CBD5E1',
    printSheetBorder: '1.5px solid #CBD5E1',
    printDash: '3px dashed #C62828',
    pillBg: '#F1F5F9',
    pillBorder: '1.5px solid #CBD5E1',
    pillColor: '#0F172A',
    firstPillBg: '#F1F5F9',
    firstPillBorder: '1.5px solid #CBD5E1',
    firstPillColor: '#0F172A',
    darkPillBg: '#0F172A',
    darkPillBorder: '1.5px solid #0F172A',
    darkPillColor: '#FFFFFF',
    noteTitle: '#FFFFFF',
    noteSub: '#CBD5E1',
    diagStroke: '#0F172A',
    diagMidFill: '#F1F5F9',
    diagMidStroke: '#334155',
    diagMidText: '#0F172A',
    diagNodeStrokeWidth: '2.5',
    diagArrowWidth: '3',
    diagZoomNodeStrokeWidth: '3',
    diagZoomArrowWidth: '5',
    diagLblBg: '#F1F5F9',
    diagLblBorder: '#CBD5E1',
    diagLblStrokeWidth: '1.5',
    diagLblColor: '#0F172A',
    svgZoomBorder: '2px solid #0F172A',
    excelBorder: '2px solid #94A3B8',
    excelCellBorder: '1.5px solid #CBD5E1',
    excelThBg: '#E2E8F0',
    excelThColor: '#0F172A',
    excelRhBg: '#F1F5F9',
    excelRhColor: '#334155',
    excelHdrBg: '#F1F5F9',
    excelHdrColor: '#0F172A',
    htmlCodeColor: '#0F172A',
  },
  light: {
    canvas: '#F6F2EB',
    titleColor: '#111111',
    rubricBg: '#FFFFFF',
    rubricBorder: '1px solid #CFC8BC',
    rubricColor: '#111111',
    beforeBg: '#EAE3D6',
    beforeBorder: '1px solid #D5CEC2',
    beforeText: '#111111',
    kickerBefore: '#27272A',
    kickerBeforeWeight: 800,
    rawBg: '#FFFFFF',
    rawBorder: '1px solid #DDD7CC',
    rawText: '#111111',
    tok: '#C62828',
    dim: '#6B655D',
    dimWeight: 600,
    arrowLblColor: '#111111',
    arrowLblSize: 16,
    afterBg: '#FFFFFF',
    afterBorder: '1px solid #D5CEC2',
    afterText: '#0A0A0A',
    kickerAfter: '#111111',
    footDivider: 'none',
    tableOuterBorder: '1px solid #DCD6CC',
    thBg: '#EDE7DC',
    thColor: '#0A0A0A',
    thBorderBottom: '1px solid #B8B0A3',
    tdBorderBottom: '1px solid #DCD6CC',
    tdColor: '#0A0A0A',
    mathBg: '#FAF8F5',
    mathBorder: '1px solid #CFC8BC',
    mathEditBorder: '1px solid #CFC8BC',
    innerSheetBg: '#FAF8F5',
    innerSheetBorder: '1px solid #DDD7CC',
    printSheetBorder: '1px solid #DDD7CC',
    printDash: '2px dashed #C62828',
    pillBg: '#FFFFFF',
    pillBorder: '1px solid #CFC8BC',
    pillColor: '#111111',
    firstPillBg: '#1C1C1B',
    firstPillBorder: '1px solid #1C1C1B',
    firstPillColor: '#FFFFFF',
    darkPillBg: '#1C1C1B',
    darkPillBorder: '1px solid #1C1C1B',
    darkPillColor: '#FFFFFF',
    noteTitle: '#111111',
    noteSub: '#27272A',
    diagStroke: '#4A4640',
    diagMidFill: '#F5F1E9',
    diagMidStroke: '#4A4640',
    diagMidText: '#111111',
    diagNodeStrokeWidth: '1.5',
    diagArrowWidth: '2',
    diagZoomNodeStrokeWidth: '2',
    diagZoomArrowWidth: '3.5',
    diagLblBg: '#FFFFFF',
    diagLblBorder: '#CFC8BC',
    diagLblStrokeWidth: '1',
    diagLblColor: '#111111',
    svgZoomBorder: '1px solid #CFC8BC',
    excelBorder: '1px solid #C9C1B4',
    excelCellBorder: '1px solid #D5CEC2',
    excelThBg: '#EAE3D6',
    excelThColor: '#111111',
    excelRhBg: '#F5F1E9',
    excelRhColor: '#27272A',
    excelHdrBg: '#EDE7DC',
    excelHdrColor: '#0A0A0A',
    htmlCodeColor: '#111111',
  },
};

function renderFrame(guide, mode) {
  const th = THEMES[mode];
  const leftBody = typeof guide.leftBody === 'function' ? guide.leftBody(th) : guide.leftBody;
  const rightBody = typeof guide.rightBody === 'function' ? guide.rightBody(th) : guide.rightBody;
  const titleSize = guide.titleSize || 40;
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
      background: ${th.canvas};
      color: ${th.afterText};
      font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .frame {
      width: ${WIDTH}px;
      height: ${HEIGHT}px;
      padding: 34px 40px 32px;
      display: flex;
      flex-direction: column;
      background: ${th.canvas};
    }
    .head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      margin-bottom: 24px;
    }
    .head-left {
      display: flex;
      align-items: center;
      gap: 16px;
      min-width: 0;
    }
    .title {
      font-size: ${titleSize}px;
      font-weight: 800;
      letter-spacing: -0.028em;
      line-height: 1.08;
      color: ${th.titleColor};
      white-space: nowrap;
    }
    .rubric {
      display: inline-block;
      padding: 7px 14px;
      border-radius: 8px;
      background: ${th.rubricBg};
      border: ${th.rubricBorder};
      color: ${th.rubricColor};
      font-size: 15px;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .compare-grid {
      flex: 1;
      min-height: 0;
      display: grid;
      grid-template-columns: 1fr 92px 1fr;
      column-gap: 18px;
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
    .card-before {
      background: ${th.beforeBg};
      border: ${th.beforeBorder};
      color: ${th.beforeText};
    }
    .card-after {
      background: ${th.afterBg};
      border: ${th.afterBorder};
      color: ${th.afterText};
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
    .kicker-before {
      color: ${th.kickerBefore};
      font-weight: ${th.kickerBeforeWeight};
    }
    .kicker-after {
      color: ${th.kickerAfter};
      font-weight: 700;
    }
    .ruby-dot {
      width: 10px;
      height: 10px;
      border-radius: 999px;
      background: #C62828;
      display: inline-block;
      flex-shrink: 0;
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
      border-top: none;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      flex-wrap: nowrap;
    }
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
    .arrow-label {
      position: absolute;
      top: calc(50% + 44px);
      left: 50%;
      transform: translateX(-50%);
      font-size: ${th.arrowLblSize}px;
      font-weight: 800;
      color: ${th.arrowLblColor};
      text-align: center;
      line-height: 1.2;
      white-space: nowrap;
    }
    .raw-box {
      width: 100%;
      box-sizing: border-box;
      background: ${th.rawBg};
      border: ${th.rawBorder};
      border-radius: 12px;
      padding: 24px 28px;
      font-family: 'SF Mono', Menlo, Monaco, Consolas, monospace;
      font-size: 24px;
      font-weight: 600;
      line-height: 1.58;
      color: ${th.rawText};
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
    .tok { color: ${th.tok}; font-weight: 700; }
    .dim { color: ${th.dim}; font-weight: ${th.dimWeight}; }
    .doc-h {
      font-size: 30px;
      font-weight: 800;
      letter-spacing: -0.025em;
      color: ${th.afterText};
      margin-bottom: 10px;
      line-height: 1.15;
    }
    .doc-p {
      font-size: 22px;
      font-weight: 500;
      line-height: 1.42;
      color: ${th.afterText};
      margin-bottom: 12px;
    }
    .doc-table {
      width: 100%;
      border-collapse: collapse;
      border: ${th.tableOuterBorder};
      border-radius: 10px;
      overflow: hidden;
      font-size: 20px;
    }
    .doc-table th {
      background: ${th.thBg};
      color: ${th.thColor};
      padding: 11px 15px;
      text-align: left;
      font-weight: 700;
      border-bottom: ${th.thBorderBottom};
    }
    .doc-table td {
      padding: 11px 15px;
      border-bottom: ${th.tdBorderBottom};
      color: ${th.tdColor};
      font-weight: 600;
    }
    .doc-table tr:last-child td { border-bottom: none; }
    .doc-table th.num,
    .doc-table td.num {
      text-align: right;
      font-variant-numeric: tabular-nums;
      font-weight: 700;
    }
    .math-box {
      margin-top: 14px;
      padding: 14px 16px;
      border-radius: 12px;
      background: ${th.mathBg};
      border: ${th.mathBorder};
      color: ${th.afterText};
      font-size: 26px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .math-box-edit {
      background: ${th.mathBg};
      border: ${th.mathEditBorder};
      font-size: 29px;
      padding: 18px 16px;
      margin-top: 6px;
    }
    .math-box .katex-display { margin: 0; }
    .pill {
      display: inline-flex;
      align-items: center;
      padding: 7px 14px;
      border-radius: 8px;
      font-size: 16px;
      font-weight: 700;
      background: ${th.pillBg};
      border: ${th.pillBorder};
      color: ${th.pillColor};
      white-space: nowrap;
    }
    .card-footer .pill:first-child {
      background: ${th.firstPillBg};
      border: ${th.firstPillBorder};
      color: ${th.firstPillColor};
    }
    .pill-dark {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 14px;
      border-radius: 8px;
      font-size: 16px;
      font-weight: 700;
      background: ${th.darkPillBg};
      border: ${th.darkPillBorder};
      color: ${th.darkPillColor};
      white-space: nowrap;
    }
    .excel-grid {
      width: 100%;
      border-collapse: collapse;
      font-size: 22px;
      border: ${th.excelBorder};
    }
    .excel-grid th {
      background: ${th.excelThBg};
      color: ${th.excelThColor};
      padding: 10px 14px;
      border: ${th.excelCellBorder};
      font-weight: 800;
      text-align: center;
    }
    .excel-grid td {
      padding: 14px 16px;
      border: ${th.excelCellBorder};
      background: #FFFFFF;
      color: ${th.afterText};
      font-weight: 600;
    }
    .excel-grid .rh {
      background: ${th.excelRhBg};
      color: ${th.excelRhColor};
      width: 44px;
      text-align: center;
      font-weight: 800;
    }
    .excel-grid .hdr {
      background: ${th.excelHdrBg};
      font-weight: 800;
      color: ${th.excelHdrColor};
    }
  </style>
</head>
<body>
  <div class="frame">
    <div class="head">
      <div class="head-left">
        ${LOGO_SVG}
        <h1 class="title">${guide.title}</h1>
      </div>
      <span class="rubric">${guide.rubric}</span>
    </div>
    <div class="compare-grid">
      <div class="card card-before">
        <div class="card-header kicker-before">${guide.leftKicker}</div>
        <div class="card-body">${leftBody}</div>
        <div class="card-footer" aria-hidden="true"></div>
      </div>
      <div class="bridge-col">
        <div class="arrow-box">${ARROW_SVG}</div>
        <div class="arrow-label">${guide.arrowLabel}</div>
      </div>
      <div class="card card-after">
        <div class="card-header kicker-after"><span class="ruby-dot"></span><span>${guide.rightKicker}</span></div>
        <div class="card-body"><div class="after-stack">${rightBody}</div></div>
        <div class="card-footer">${guide.rightFoot}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

const GUIDES = [
  {
    file: 'guide-markdown-to-google-docs.png',
    rubric: 'Google Docs',
    title: 'Markdown to Google Docs',
    arrowLabel: 'Copy',
    leftKicker: 'Before · Raw Markdown',
    leftBody: `<div class="raw-box" style="font-size:19.5px;line-height:1.54;"><pre class="code-inner"><span class="tok">##</span> Q4 Sales
<span class="tok">**</span>Total:<span class="tok">**</span> €120K
<span class="tok">|</span> City    <span class="tok">|</span> Code <span class="tok">|</span>
<span class="dim">|---------|------|</span>
| London  | 007  |
| München | 042  |
<span class="tok">$$</span>G = \\frac{Q4-Q3}{Q3}<span class="tok">$$</span></pre></div>`,
    rightKicker: 'After · Google Docs',
    rightBody: `<div class="doc-h">Q4 Sales</div>
<div class="doc-p"><strong>Total:</strong> €120K</div>
<table class="doc-table">
  <thead><tr><th>City</th><th class="num">Code</th></tr></thead>
  <tbody>
    <tr><td>London</td><td class="num">007</td></tr>
    <tr><td>München</td><td class="num">042</td></tr>
  </tbody>
</table>
<div class="math-box">${mathTex('G = \\frac{Q4 - Q3}{Q3}')}</div>`,
    rightFoot: `<span class="pill">Editable Table</span><span class="pill">Sharp Math</span>`,
  },
  {
    file: 'guide-markdown-to-word.png',
    rubric: 'Word (.docx)',
    title: 'Editable Math in Word',
    arrowLabel: 'Export',
    leftKicker: 'Before · LaTeX Formula',
    leftBody: `<div class="raw-box" style="font-size:17px;letter-spacing:-0.015em;padding:24px 22px;line-height:1.62;"><pre class="code-inner"><span class="tok">##</span> Std Dev

<span class="tok">$$</span>\\sigma = \\sqrt{\\frac{\\Sigma}{N}}<span class="tok">$$</span>

<span class="tok">|</span> Metric <span class="tok">|</span> Value <span class="tok">|</span>
<span class="dim">|--------|-------|</span>
| Mean   | 98.4  |</pre></div>`,
    rightKicker: 'After · Word (.docx)',
    rightBody: `<div class="doc-h">Std Dev</div>
<div class="math-box math-box-edit">${mathTex('\\sigma = \\sqrt{\\frac{\\Sigma}{N}}')}</div>
<div style="display:flex;justify-content:center;align-self:center;margin:10px auto 12px;"><span class="pill-dark">✓ Editable in Word</span></div>
<table class="doc-table">
  <thead><tr><th>Metric</th><th class="num">Value</th></tr></thead>
  <tbody>
    <tr><td>Mean</td><td class="num">98.4</td></tr>
  </tbody>
</table>`,
    rightFoot: `<span class="pill">Word (.docx)</span><span class="pill">Clean Table</span>`,
  },
  {
    file: 'guide-markdown-to-pdf.png',
    rubric: 'Clean PDF',
    title: 'Clean PDF Without URLs',
    arrowLabel: 'Save PDF',
    leftKicker: 'Before · Browser Print',
    leftBody: (th) => `<div style="width:100%;background:#FFFFFF;border-radius:12px;padding:18px 20px;color:${th.afterText};border:${th.printSheetBorder};">
  <div style="font-size:14.5px;font-weight:700;color:#C62828;font-family:'SF Mono',Menlo,monospace;margin-bottom:10px;">https://chatgpt.com/c/9a8b</div>
  <div style="font-size:24px;font-weight:800;margin-bottom:8px;">Q4 Revenue</div>
  <table class="doc-table" style="font-size:18px;">
    <thead><tr><th>Region</th><th class="num">Sales</th></tr></thead>
    <tbody><tr><td>Europe</td><td class="num">€890K</td></tr></tbody>
  </table>
  <div style="margin:16px 0;border-top:${th.printDash};text-align:center;">
    <span style="display:inline-block;margin-top:-13px;background:#C62828;color:#FFFFFF;padding:3px 12px;border-radius:99px;font-size:13px;font-weight:800;">CUT AT PAGE BREAK</span>
  </div>
  <table class="doc-table" style="font-size:18px;">
    <tbody>
      <tr><td>APAC</td><td class="num">€630K</td></tr>
      <tr><td><strong>Total</strong></td><td class="num"><strong>€1,520K</strong></td></tr>
    </tbody>
  </table>
</div>`,
    rightKicker: 'After · Clean PDF',
    rightBody: (th) => `<div style="width:100%;background:${th.innerSheetBg};border:${th.innerSheetBorder};border-radius:12px;padding:22px 24px;">
  <div class="doc-h" style="margin-bottom:14px;">Q4 Revenue</div>
  <table class="doc-table">
    <thead><tr><th>Region</th><th class="num">Sales</th></tr></thead>
    <tbody>
      <tr><td>Europe</td><td class="num">€890K</td></tr>
      <tr><td>APAC</td><td class="num">€630K</td></tr>
      <tr><td><strong>Total</strong></td><td class="num"><strong>€1,520K</strong></td></tr>
    </tbody>
  </table>
</div>`,
    rightFoot: `<span class="pill">No Corner URLs</span><span class="pill">A4 / Letter</span>`,
  },
  {
    file: 'guide-offline-markdown-to-pdf.png',
    rubric: 'Offline PDF',
    title: 'Private Offline PDF',
    arrowLabel: 'Save PDF',
    leftKicker: 'Before · On Your Disk',
    leftBody: (th) =>
      `<div class="raw-box" style="display:flex;align-items:center;gap:22px;padding:30px 26px;white-space:normal;"><div style="width:74px;height:86px;border-radius:12px;background:#C62828;display:flex;align-items:center;justify-content:center;color:#FFFFFF;font-size:24px;font-weight:800;font-family:-apple-system,BlinkMacSystemFont,sans-serif;flex-shrink:0;">.MD</div><div style="font-family:-apple-system,BlinkMacSystemFont,sans-serif;display:flex;flex-direction:column;gap:8px;"><div style="font-size:32px;font-weight:800;color:${th.noteTitle};line-height:1.15;">notes.md</div><div style="font-size:20px;font-weight:600;color:${th.noteSub};line-height:1.25;">No internet · Local</div></div></div>`,
    rightKicker: 'After · Saved Locally',
    rightBody: `<div class="doc-h">notes.pdf</div>
<div class="doc-p" style="font-weight:600;">Saved on disk · No upload</div>
<table class="doc-table">
  <tbody>
    <tr><td>Cloud upload</td><td class="num">None</td></tr>
    <tr><td>Trackers</td><td class="num">0</td></tr>
  </tbody>
</table>`,
    rightFoot: `<span class="pill">Offline</span><span class="pill">Chrome Ext</span>`,
  },
  {
    file: 'guide-mermaid-to-png.png',
    rubric: 'Mermaid PNG',
    title: 'Mermaid Code to Crisp PNG',
    arrowLabel: 'Render',
    leftKicker: 'Before · Mermaid Code',
    leftBody: `<div class="raw-box" style="font-size:22px;"><pre class="code-inner"><span class="tok">flowchart LR</span>
  A[Draft] <span class="tok">--&gt;</span> B[Review]
  B <span class="tok">--&gt;</span> C[Publish]</pre></div>`,
    rightKicker: 'After · Crisp PNG',
    rightBody: (th) => `<div style="width:100%;background:${th.innerSheetBg};border:${th.innerSheetBorder};border-radius:12px;padding:30px 14px;">
  <svg viewBox="0 0 470 124" width="100%" height="124" xmlns="http://www.w3.org/2000/svg">
    <defs><marker id="arrPng" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="${th.diagStroke}"/></marker></defs>
    <line x1="118" y1="74" x2="174" y2="74" stroke="${th.diagStroke}" stroke-width="${th.diagArrowWidth}" marker-end="url(#arrPng)"/>
    <rect x="121" y="26" width="54" height="28" rx="6" fill="${th.diagLblBg}" stroke="${th.diagLblBorder}" stroke-width="${th.diagLblStrokeWidth}"/>
    <text x="148" y="45" text-anchor="middle" font-size="13" font-weight="700" fill="${th.diagLblColor}" font-family="sans-serif">Edit</text>
    <line x1="296" y1="74" x2="352" y2="74" stroke="${th.diagStroke}" stroke-width="${th.diagArrowWidth}" marker-end="url(#arrPng)"/>
    <rect x="299" y="26" width="54" height="28" rx="6" fill="${th.diagLblBg}" stroke="${th.diagLblBorder}" stroke-width="${th.diagLblStrokeWidth}"/>
    <text x="326" y="45" text-anchor="middle" font-size="13" font-weight="700" fill="${th.diagLblColor}" font-family="sans-serif">OK</text>
    <rect x="6" y="44" width="110" height="60" rx="12" fill="#FFFFFF" stroke="${th.diagStroke}" stroke-width="${th.diagNodeStrokeWidth}"/>
    <text x="61" y="81" text-anchor="middle" font-size="20" font-weight="800" fill="${th.afterText}" font-family="sans-serif">Draft</text>
    <rect x="178" y="44" width="116" height="60" rx="12" fill="${th.diagMidFill}" stroke="${th.diagMidStroke}" stroke-width="1.5"/>
    <text x="236" y="81" text-anchor="middle" font-size="20" font-weight="800" fill="${th.diagMidText}" font-family="sans-serif">Review</text>
    <rect x="356" y="44" width="108" height="60" rx="12" fill="#C62828"/>
    <text x="410" y="81" text-anchor="middle" font-size="20" font-weight="800" fill="#FFFFFF" font-family="sans-serif">Publish</text>
  </svg>
</div>`,
    rightFoot: `<span class="pill">2x / 3x PNG</span><span class="pill">Transparent BG</span>`,
  },
  {
    file: 'guide-mermaid-to-svg.png',
    rubric: 'Vector SVG',
    title: 'Sharp SVG at 400% Zoom',
    arrowLabel: 'Export',
    leftKicker: 'Before · Mermaid Code',
    leftBody: `<div class="raw-box" style="font-size:18.5px;padding:24px 22px;"><pre class="code-inner"><span class="tok">flowchart LR</span>
  A[User] <span class="tok">--&gt;|</span>Click<span class="tok">|</span> B[Studio]
  B <span class="tok">--&gt;|</span>Export<span class="tok">|</span> C[SVG]</pre></div>`,
    rightKicker: 'After · 400% Zoom SVG',
    rightBody: (th) => `<div style="width:100%;border:${th.svgZoomBorder};border-radius:14px;background:${th.innerSheetBg};padding:24px 20px;text-align:center;">
  <div style="margin-bottom:14px;"><span class="pill-dark">400% ZOOM</span></div>
  <svg viewBox="0 0 420 108" width="100%" height="108" xmlns="http://www.w3.org/2000/svg">
    <defs><marker id="arrSvg" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="${th.diagStroke}"/></marker></defs>
    <line x1="140" y1="54" x2="270" y2="54" stroke="${th.diagStroke}" stroke-width="${th.diagZoomArrowWidth}" marker-end="url(#arrSvg)"/>
    <rect x="164" y="39" width="74" height="30" rx="7" fill="${th.diagLblBg}" stroke="${th.diagLblBorder}" stroke-width="${th.diagLblStrokeWidth}"/>
    <text x="201" y="59" text-anchor="middle" font-size="14" font-weight="800" fill="${th.diagLblColor}" font-family="sans-serif">Export</text>
    <rect x="6" y="22" width="134" height="64" rx="14" fill="#FFFFFF" stroke="${th.diagStroke}" stroke-width="${th.diagZoomNodeStrokeWidth}"/>
    <text x="73" y="63" text-anchor="middle" font-size="24" font-weight="800" fill="${th.afterText}" font-family="sans-serif">Studio</text>
    <rect x="280" y="22" width="134" height="64" rx="14" fill="#C62828"/>
    <text x="347" y="63" text-anchor="middle" font-size="24" font-weight="800" fill="#FFFFFF" font-family="sans-serif">SVG</text>
  </svg>
  <div style="font-size:20px;font-weight:700;color:${th.afterText};margin-top:12px;">No blur at any zoom</div>
</div>`,
    rightFoot: `<span class="pill">Vector .SVG</span><span class="pill">Pan &amp; Zoom</span>`,
  },
  {
    file: 'guide-markdown-to-rich-text.png',
    rubric: 'Gmail & Notion',
    title: 'Clean Text for Apps',
    arrowLabel: 'Copy',
    leftKicker: 'Before · Raw Markdown',
    leftBody: `<div class="raw-box"><pre class="code-inner"><span class="tok">##</span> Update
<span class="tok">**</span>Ready<span class="tok">**</span> for launch
<span class="tok">- [x]</span> Clean table
<span class="tok">- [x]</span> Sharp math</pre></div>`,
    rightKicker: 'After · Gmail / Notion',
    rightBody: (th) => `<div style="width:100%;background:${th.innerSheetBg};border:${th.innerSheetBorder};border-radius:12px;padding:24px 26px;">
  <div class="doc-h">Update</div>
  <div class="doc-p"><strong>Ready</strong> for launch</div>
  <div style="display:flex;flex-direction:column;gap:12px;font-size:22px;font-weight:700;color:${th.afterText};margin-top:8px;">
    <div><span style="color:#C62828;">☑</span> Clean table</div>
    <div><span style="color:#C62828;">☑</span> Sharp math</div>
  </div>
</div>`,
    rightFoot: `<span class="pill">Gmail · Notion</span><span class="pill">No Dark BG</span>`,
  },
  {
    file: 'guide-markdown-to-html.png',
    rubric: 'Clean HTML',
    title: 'Safe HTML for Any Blog',
    arrowLabel: 'Export',
    leftKicker: 'Before · Markdown',
    leftBody: `<div class="raw-box"><pre class="code-inner"><span class="tok">##</span> Release Notes

Visit [Docs](url)
<span class="tok">**</span>Fast<span class="tok">**</span> &amp; local</pre></div>`,
    rightKicker: 'After · Safe HTML',
    rightBody: (th) => `<div class="raw-box" style="background:${th.innerSheetBg};border:${th.innerSheetBorder};color:${th.htmlCodeColor};font-size:15px;padding:24px 24px;line-height:1.82;"><pre class="code-inner">&lt;<span style="color:#C62828;font-weight:800;">h2</span>&gt;Release Notes&lt;/<span style="color:#C62828;font-weight:800;">h2</span>&gt;
&lt;<span style="color:#C62828;font-weight:800;">p</span>&gt;Visit &lt;<span style="color:#C62828;font-weight:800;">a</span> href="..."&gt;Docs&lt;/<span style="color:#C62828;font-weight:800;">a</span>&gt;&lt;/<span style="color:#C62828;font-weight:800;">p</span>&gt;
&lt;<span style="color:#C62828;font-weight:800;">p</span>&gt;&lt;<span style="color:#C62828;font-weight:800;">strong</span>&gt;Fast&lt;/<span style="color:#C62828;font-weight:800;">strong</span>&gt; &amp;amp; local&lt;/<span style="color:#C62828;font-weight:800;">p</span>&gt;</pre></div>`,
    rightFoot: `<span class="pill">No &lt;script&gt;</span><span class="pill">CMS Ready</span>`,
  },
  {
    file: 'guide-tables-to-excel.png',
    rubric: 'Excel & Sheets',
    title: 'Tables to Real Cells',
    arrowLabel: 'Copy',
    leftKicker: 'Before · Pipe Table',
    leftBody: `<div class="raw-box"><pre class="code-inner"><span class="tok">|</span> City    <span class="tok">|</span> Code <span class="tok">|</span>
<span class="dim">|---------|------|</span>
| London  | 007  |
| München | 042  |</pre></div>`,
    rightKicker: 'After · Excel & Sheets',
    rightBody: `<table class="excel-grid">
  <thead><tr><th class="rh"></th><th>A</th><th>B</th></tr></thead>
  <tbody>
    <tr><td class="rh">1</td><td class="hdr">City</td><td class="hdr">Code</td></tr>
    <tr><td class="rh">2</td><td>London</td><td>007</td></tr>
    <tr><td class="rh">3</td><td>München</td><td>042</td></tr>
  </tbody>
</table>`,
    rightFoot: `<span class="pill">Excel · Sheets</span><span class="pill">CSV Export</span>`,
  },
  {
    file: 'guide-chatgpt-to-google-docs.png',
    rubric: 'ChatGPT Guide',
    title: 'ChatGPT to Google Docs',
    arrowLabel: 'Paste AI',
    leftKicker: 'Before · ChatGPT Reply',
    leftBody: `<div class="raw-box" style="font-size:20px;line-height:1.56;"><pre class="code-inner"><span class="tok">###</span> Summary <span class="tok">[1]</span>
<span class="tok">- **</span>Growth:<span class="tok">**</span> +24% <span class="tok">[2]</span>
<span class="tok">|</span> Region <span class="tok">|</span> Share <span class="tok">|</span>
<span class="dim">|--------|-------|</span>
| EU     | 54%   |
| US     | 46%   |</pre></div>`,
    rightKicker: 'After · Google Docs',
    rightBody: `<div class="doc-h">Summary</div>
<div class="doc-p">• <strong>Growth:</strong> +24%</div>
<table class="doc-table">
  <thead><tr><th>Region</th><th class="num">Share</th></tr></thead>
  <tbody>
    <tr><td>EU</td><td class="num">54%</td></tr>
    <tr><td>US</td><td class="num">46%</td></tr>
  </tbody>
</table>`,
    rightFoot: `<span class="pill">Citations Gone</span><span class="pill">Google Docs</span>`,
  },
  {
    file: 'guide-deepseek-kimi-to-word.png',
    rubric: 'DeepSeek / Kimi',
    title: 'DeepSeek & Kimi to Word',
    titleSize: 36,
    arrowLabel: 'Export',
    leftKicker: 'Before · Bracket Math',
    leftBody: `<div class="raw-box" style="font-size:20px;padding:24px 24px;"><pre class="code-inner"><span class="tok">##</span> Error Bound

<span class="tok">\\[</span>
E = \\sum_{k=1}^{M} \\alpha_k
<span class="tok">\\]</span></pre></div>`,
    rightKicker: 'After · Word (.docx)',
    rightBody: `<div class="doc-h">Error Bound</div>
<div class="math-box math-box-edit">${mathTex('E = \\sum_{k=1}^{M} \\alpha_k')}</div>
<div style="display:flex;justify-content:center;align-self:center;margin:12px auto 0;"><span class="pill-dark">✓ Editable in Word</span></div>`,
    rightFoot: `<span class="pill">Word (.docx)</span><span class="pill">DeepSeek · Kimi</span>`,
  },
];

fs.mkdirSync(OUT_DIR, { recursive: true });
const executablePath = findChromeExecutable();
const browser = await chromium.launch({ executablePath, headless: true });

const onlySet = process.env.ONLY
  ? new Set(process.env.ONLY.split(',').map((s) => s.trim()).filter(Boolean))
  : null;
const targetGuides = onlySet ? GUIDES.filter((g) => onlySet.has(g.file)) : GUIDES;

try {
  for (const mode of ['dark', 'light']) {
    for (const g of targetGuides) {
      const html = renderFrame(g, mode);
      const outFile = mode === 'light' ? g.file.replace(/\.png$/, '-light.png') : g.file;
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
      await page.waitForTimeout(100);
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
        for (const sel of ['.title', '.arrow-label', '.card-body', '.raw-box', '.code-inner']) {
          const el = document.querySelector(sel);
          if (el && el.scrollWidth > el.clientWidth + 1) {
            overflows.push(`${sel}: ${el.scrollWidth}>${el.clientWidth}`);
          }
        }

        let minSidePad = null;
        const rawBox = document.querySelector('.raw-box');
        const codeInner = document.querySelector('.raw-box .code-inner');
        if (rawBox && codeInner) {
          const rb = rawBox.getBoundingClientRect();
          const ci = codeInner.getBoundingClientRect();
          minSidePad = Math.min(ci.left - rb.left, rb.right - ci.right);
        }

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
          `Geometry drift on ${outFile}: L-A=${metrics.dLeftArrow.toFixed(2)}px, R-A=${metrics.dRightArrow.toFixed(2)}px, L-R=${metrics.dLeftRight.toFixed(2)}px (body L-A=${metrics.dBodyLeftArrow.toFixed(2)}, R-A=${metrics.dBodyRightArrow.toFixed(2)})`
        );
      }
      if (metrics.overflows.length > 0) {
        throw new Error(`Overflow on ${outFile}: ${metrics.overflows.join(', ')}`);
      }
      if (metrics.minSidePad !== null && metrics.minSidePad < 18) {
        throw new Error(`Insufficient code side padding on ${outFile}: ${metrics.minSidePad.toFixed(1)}px (< 18px)`);
      }
      const rawBuf = await page.screenshot({ type: 'png', fullPage: false, scale: 'device', timeout: 15000 });
      await page.close();

      const outPath = path.join(OUT_DIR, outFile);
      const bytes = saveRgba2xToRgb24Png(rawBuf, WIDTH, HEIGHT, outPath);
      const kb = (bytes / 1024).toFixed(1);
      const padStr = metrics.minSidePad !== null ? `${metrics.minSidePad.toFixed(1)}px` : 'n/a';
      console.log(
        `Generated ${outFile}: ${kb} KB | Δy L-A=${metrics.dLeftArrow.toFixed(2)}px R-A=${metrics.dRightArrow.toFixed(2)}px L-R=${metrics.dLeftRight.toFixed(2)}px | sidePad=${padStr}`
      );
      if (bytes > MAX_BYTES) {
        throw new Error(`${outFile} exceeds 180 KB (${kb} KB)`);
      }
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
