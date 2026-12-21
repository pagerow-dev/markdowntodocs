// Generates 11 UNIQUE flat 24-bit RGB Before -> After guide visuals (1200x750, <= 180 KB each)
// in docs/assets/img/ — NOT included in release/markdown-docs-pdf-studio.zip.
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

const LOGO_SVG = `<svg width="42" height="42" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg"><rect width="128" height="128" rx="26" fill="#C62828"/><path d="M14 98V30H33L46 60L59 30H78V98H62V58L46 90L30 58V98H14Z" fill="#FFFFFF"/><path d="M90 28H108V69H120L99 101L78 69H90V28Z" fill="#FFFFFF"/></svg>`;

function renderFrame({ rubric, title, arrowLabel, leftKicker, leftBody, leftFoot, rightKicker, rightBody, rightFoot }) {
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
      background: #FAF9F6;
      color: #1C1C1B;
      font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .frame {
      width: ${WIDTH}px;
      height: ${HEIGHT}px;
      padding: 40px 48px 36px;
      display: flex;
      flex-direction: column;
      background: #FAF9F6;
    }
    .head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      margin-bottom: 26px;
    }
    .head-left {
      display: flex;
      align-items: center;
      gap: 16px;
      min-width: 0;
    }
    .rubric {
      display: inline-block;
      padding: 5px 12px;
      border-radius: 7px;
      background: #F1EFEA;
      border: 1px solid #D9D6CE;
      color: #4A4945;
      font-size: 14px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .title {
      font-size: 38px;
      font-weight: 800;
      letter-spacing: -0.026em;
      line-height: 1.08;
      color: #1C1C1B;
      white-space: nowrap;
    }
    .stage {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 20px;
      min-height: 0;
    }
    .card {
      flex: 1;
      height: 100%;
      border-radius: 18px;
      padding: 26px 28px;
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .card-dark {
      background: #E6E0D5;
      border: 1px solid #C9C1B2;
      color: #1C1C1B;
    }
    .card-light {
      background: #FFFFFF;
      border: 1px solid #DED9CF;
      color: #1C1C1B;
    }
    .kicker {
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      margin-bottom: 14px;
    }
    .kicker-dark { color: #4A4640; }
    .kicker-light { color: #4A4640; }
    .body {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      min-height: 0;
    }
    .foot {
      margin-top: 14px;
      padding-top: 12px;
      border-top: 1px solid #CFC8BA;
      font-size: 15px;
      font-weight: 600;
      color: #3F3B35;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .foot-light {
      border-top-color: #ECEAE3;
      color: #4A4640;
    }
    .arrow-col {
      width: 96px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
    }
    .arrow-btn {
      width: 66px;
      height: 66px;
      border-radius: 18px;
      background: #C62828;
      color: #FFFFFF;
      font-size: 36px;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      line-height: 1;
    }
    .arrow-label {
      font-size: 13px;
      font-weight: 700;
      color: #4A4945;
      text-align: center;
      line-height: 1.25;
    }
    .raw-box {
      background: #EFEBE2;
      border: 1px solid #D2CBBF;
      border-radius: 12px;
      padding: 20px 22px;
      font-family: 'SF Mono', Menlo, Monaco, Consolas, monospace;
      font-size: 18px;
      line-height: 1.62;
      color: #1C1C1B;
      font-weight: 500;
      white-space: pre-wrap;
    }
    .tok { color: #991B1B; font-weight: 700; }
    .dim { color: #6B655D; }
    .ok-tag {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 6px;
      background: #F1EFEA;
      border: 1px solid #CFC8BA;
      color: #1C1C1B;
      font-size: 13px;
      font-weight: 600;
    }
    .warn-tag {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 6px;
      background: #D9D2C5;
      border: 1px solid #B8B0A0;
      color: #1C1C1B;
      font-size: 13px;
      font-weight: 600;
    }
    .doc-h {
      font-size: 28px;
      font-weight: 800;
      letter-spacing: -0.02em;
      margin-bottom: 10px;
      color: #1C1C1B;
    }
    .doc-p {
      font-size: 18px;
      line-height: 1.48;
      color: #3A3936;
      margin-bottom: 12px;
    }
    .doc-table {
      width: 100%;
      border-collapse: collapse;
      border: 1px solid #DEDBD3;
      border-radius: 8px;
      overflow: hidden;
      font-size: 17px;
      margin-top: 8px;
    }
    .doc-table th {
      background: #F3F1EC;
      color: #1C1C1B;
      padding: 10px 14px;
      text-align: left;
      font-weight: 700;
      border-bottom: 1px solid #DEDBD3;
    }
    .doc-table th.num,
    .doc-table td.num {
      text-align: right;
      font-variant-numeric: tabular-nums;
      font-weight: 700;
    }
    .doc-table td {
      padding: 10px 14px;
      border-bottom: 1px solid #ECEAE3;
      color: #292825;
    }
    .doc-table tr:last-child td { border-bottom: none; }
    .math-card {
      margin-top: 14px;
      padding: 12px 16px;
      border-radius: 10px;
      background: #FAF9F6;
      border: 1px solid #E4E1DA;
      font-size: 21px;
      color: #1C1C1B;
    }
    .math-card-edit {
      background: #FAF9F6;
      border: 1.5px solid #3F3D39;
      position: relative;
    }
    .edit-pill {
      display: inline-block;
      margin-top: 10px;
      padding: 4px 10px;
      border-radius: 6px;
      background: #1C1C1B;
      color: #FFFFFF;
      font-size: 13px;
      font-weight: 600;
    }
    .math-card .katex-display { margin: 0; }
    .pill-row { display: flex; gap: 8px; }
    .pill {
      padding: 5px 12px;
      border-radius: 7px;
      font-size: 13.5px;
      font-weight: 600;
      background: #F1EFEA;
      border: 1px solid #CFC8BA;
      color: #1C1C1B;
    }
    .pill-red { background: #C62828; border-color: #C62828; color: #FFFFFF; }
    .excel-grid {
      width: 100%;
      border-collapse: collapse;
      font-size: 18px;
      border: 2px solid #CBD5E1;
    }
    .excel-grid th {
      background: #E2E8F0;
      color: #334155;
      padding: 8px 12px;
      border: 1px solid #CBD5E1;
      font-weight: 700;
      text-align: center;
    }
    .excel-grid td {
      padding: 12px 14px;
      border: 1px solid #CBD5E1;
      background: #FFFFFF;
      color: #1C1C1B;
    }
    .excel-grid .rh {
      background: #F1F5F9;
      color: #64748B;
      width: 40px;
      text-align: center;
      font-weight: 700;
    }
    .excel-grid .hdr { background: #F1EFEA; font-weight: 700; color: #1C1C1B; }
    .excel-grid .hl { background: #F5F1E8; font-weight: 700; }
  </style>
</head>
<body>
  <div class="frame">
    <div class="head">
      <div class="head-left">
        ${LOGO_SVG}
        <h1 class="title">${title}</h1>
      </div>
      <span class="rubric">${rubric}</span>
    </div>
    <div class="stage">
      <div class="card card-dark">
        <div class="kicker kicker-dark">${leftKicker}</div>
        <div class="body">${leftBody}</div>
        <div class="foot">${leftFoot}</div>
      </div>
      <div class="arrow-col">
        <div class="arrow-btn">→</div>
        <div class="arrow-label">${arrowLabel}</div>
      </div>
      <div class="card card-light">
        <div class="kicker kicker-light">${rightKicker}</div>
        <div class="body">${rightBody}</div>
        <div class="foot foot-light">${rightFoot}</div>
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
    title: 'Markdown to Clean Google Docs',
    arrowLabel: 'Copy to<br>Docs',
    leftKicker: 'Before · Raw Markdown',
    leftBody: `<div class="raw-box"><span class="tok">##</span> Q4 Regional Sales
<span class="tok">**</span>Total:<span class="tok">**</span> €1,240K

<span class="tok">|</span> Region <span class="tok">|</span> Code <span class="tok">|</span> EUR <span class="tok">|</span>
<span class="dim">|--------|------|-----|</span>
| München | 007 | €890K |
| Celje   | 042 | €350K |

<span class="tok">$$</span>G = \\frac{Q4 - Q3}{Q3}<span class="tok">$$</span></div>`,
    leftFoot: `<span>Raw #, **, pipes &amp; math</span><span class="warn-tag">Unformatted</span>`,
    rightKicker: 'After · Pasted in Google Docs',
    rightBody: `<div class="doc-h">Q4 Regional Sales</div>
<div class="doc-p"><strong>Total:</strong> €1,240K</div>
<table class="doc-table">
  <thead><tr><th>Region</th><th>Code</th><th class="num">EUR</th></tr></thead>
  <tbody>
    <tr><td>München</td><td>007</td><td class="num">€890K</td></tr>
    <tr><td>Celje</td><td>042</td><td class="num">€350K</td></tr>
  </tbody>
</table>
<div class="math-card">${mathTex('G = \\frac{Q4 - Q3}{Q3}')}</div>`,
    rightFoot: `<div class="pill-row"><span class="pill pill-red">Editable Table</span><span class="pill">Sharp Formula</span></div><span class="ok-tag">No Login</span>`,
  },
  {
    file: 'guide-markdown-to-word.png',
    rubric: 'Word (.docx)',
    title: 'Editable Equations in Word',
    arrowLabel: 'Export<br>.docx',
    leftKicker: 'Before · LaTeX & Table',
    leftBody: `<div class="raw-box"><span class="tok">##</span> Variance Model

<span class="tok">$$</span>\\sigma = \\sqrt{\\frac{1}{N}\\sum_{i=1}^{N}(x_i - \\mu)^2}<span class="tok">$$</span>

<span class="tok">|</span> Metric <span class="tok">|</span> Value <span class="tok">|</span>
<span class="dim">|--------|-------|</span>
| Sample (N) | 1,240 |
| Mean (μ)   | 98.4  |
| Std Dev    | 4.18  |</div>`,
    leftFoot: `<span>Flat math syntax</span><span class="warn-tag">Hard to Edit</span>`,
    rightKicker: 'After · Microsoft Word (.docx)',
    rightBody: `<div class="doc-h">Variance Model</div>
<div class="math-card math-card-edit">${mathTex('\\sigma = \\sqrt{\\frac{1}{N}\\sum_{i=1}^{N}(x_i - \\mu)^2}')}</div>
<div><span class="edit-pill">✓ Click to Edit Formula in Word</span></div>
<table class="doc-table" style="margin-top:16px;">
  <thead><tr><th>Metric</th><th class="num">Value</th></tr></thead>
  <tbody>
    <tr><td>Sample (N)</td><td class="num">1,240</td></tr>
    <tr><td>Mean (μ)</td><td class="num">98.4</td></tr>
    <tr><td>Std Dev</td><td class="num">4.18</td></tr>
  </tbody>
</table>`,
    rightFoot: `<div class="pill-row"><span class="pill pill-red">Word (.docx)</span><span class="pill">Fit Columns</span></div><span class="ok-tag">Editable</span>`,
  },
  {
    file: 'guide-markdown-to-pdf.png',
    rubric: 'Clean PDF',
    title: 'PDF Without Corner URLs or Cuts',
    arrowLabel: 'Clean<br>Print',
    leftKicker: 'Before · Default Browser Print',
    leftBody: `<div style="background:#FFFFFF;border-radius:10px;padding:14px 16px;color:#1C1C1B;border:1px solid #CBD5E1;">
  <div style="display:flex;justify-content:space-between;font-size:12px;color:#64748B;margin-bottom:10px;font-family:monospace;">
    <span>12/21/2026</span><span style="color:#DC2626;font-weight:700;">https://chatgpt.com/c/9a8b</span>
  </div>
  <div style="font-size:20px;font-weight:800;margin-bottom:8px;">Q4 Regional Revenue</div>
  <table class="doc-table" style="font-size:15px;">
    <thead><tr><th>Region</th><th class="num">Sales</th></tr></thead>
    <tbody><tr><td>Europe</td><td class="num">€890K</td></tr></tbody>
  </table>
  <div style="margin:12px 0;border-top:2px dashed #991B1B;text-align:center;">
    <span style="display:inline-block;margin-top:-12px;background:#991B1B;color:#FFF;padding:3px 10px;border-radius:99px;font-size:12px;font-weight:700;">TABLE CUT AT PAGE BREAK</span>
  </div>
  <table class="doc-table" style="font-size:15px;">
    <tbody><tr><td>APAC</td><td class="num">€630K</td></tr></tbody>
  </table>
  <div style="text-align:right;font-size:12px;color:#64748B;margin-top:8px;">Page 1 of 2</div>
</div>`,
    leftFoot: `<span>Website URLs &amp; split rows</span><span class="warn-tag">Messy Print</span>`,
    rightKicker: 'After · Clean PDF Report',
    rightBody: `<div style="background:#FAF9F6;border:1px solid #DEDBD3;border-radius:12px;padding:22px 24px;">
  <div class="doc-h" style="margin-bottom:12px;">Q4 Regional Revenue</div>
  <table class="doc-table">
    <thead><tr><th>Region</th><th class="num">Sales</th><th class="num">Growth</th></tr></thead>
    <tbody>
      <tr><td>Europe</td><td class="num">€890K</td><td class="num" style="color:#1C1C1B;">+19%</td></tr>
      <tr><td>APAC</td><td class="num">€630K</td><td class="num" style="color:#1C1C1B;">+31%</td></tr>
      <tr><td>Americas</td><td class="num">€1,420K</td><td class="num" style="color:#1C1C1B;">+24%</td></tr>
    </tbody>
  </table>
  <div style="margin-top:16px;display:flex;justify-content:space-between;align-items:center;padding:12px 14px;background:#FFFFFF;border:1px solid #E4E1DA;border-radius:8px;">
    <span style="font-weight:700;font-size:17px;">Total Revenue</span>
    <span style="font-weight:800;font-size:19px;color:#1C1C1B;">€2,940K</span>
  </div>
</div>`,
    rightFoot: `<div class="pill-row"><span class="pill pill-red">A4 / Letter</span><span class="pill">Single-Page</span></div><span class="ok-tag">No Corner URLs</span>`,
  },
  {
    file: 'guide-offline-markdown-to-pdf.png',
    rubric: 'Offline PDF',
    title: 'Private Local Files, No Internet',
    arrowLabel: 'Save<br>Locally',
    leftKicker: 'Before · Local File on Disk',
    leftBody: `<div style="display:flex;flex-direction:column;gap:14px;">
  <div style="display:flex;align-items:center;gap:16px;padding:20px;border-radius:12px;background:#EFEBE2;border:1px solid #D2CBBF;">
    <div style="width:58px;height:68px;border-radius:10px;background:#C62828;display:flex;align-items:center;justify-content:center;color:#FFF;font-size:20px;font-weight:800;flex-shrink:0;">.MD</div>
    <div>
      <div style="font-size:22px;font-weight:800;color:#1C1C1B;">confidential-notes.md</div>
      <div style="font-size:15px;color:#4A4640;margin-top:4px;font-family:monospace;">file:///Users/me/notes.md</div>
    </div>
  </div>
  <div style="display:flex;gap:10px;flex-wrap:wrap;">
    <span style="padding:8px 14px;border-radius:8px;background:#D9D2C5;border:1px solid #B8B0A0;color:#1C1C1B;font-size:15px;font-weight:600;">No Wi-Fi needed</span>
    <span style="padding:8px 14px;border-radius:8px;background:#D9D2C5;border:1px solid #B8B0A0;color:#1C1C1B;font-size:15px;font-weight:600;">No cloud upload</span>
  </div>
</div>`,
    leftFoot: `<span>Private file stays on disk</span><span class="warn-tag">Local file only</span>`,
    rightKicker: 'After · Saved Locally as PDF',
    rightBody: `<div style="padding:22px 24px;border-radius:12px;background:#FAF9F6;border:1px solid #DEDBD3;">
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
    <strong style="font-size:22px;">confidential-notes.pdf</strong>
    <span class="ok-tag">Offline</span>
  </div>
  <div class="doc-p" style="font-size:17px;">Internal audit draft formatted directly inside Chrome — nothing is uploaded.</div>
  <table class="doc-table" style="font-size:16px;">
    <thead><tr><th>Check</th><th class="num">Status</th></tr></thead>
    <tbody>
      <tr><td>Cloud upload</td><td class="num" style="color:#1C1C1B;font-weight:700;">None</td></tr>
      <tr><td>Account required</td><td class="num" style="color:#1C1C1B;font-weight:700;">None</td></tr>
      <tr><td>Trackers</td><td class="num" style="color:#1C1C1B;font-weight:700;">0</td></tr>
    </tbody>
  </table>
</div>`,
    rightFoot: `<span style="font-weight:700;color:#1C1C1B;">Saved locally · No upload</span><span class="pill">Chrome Ext</span>`,
  },
  {
    file: 'guide-mermaid-to-png.png',
    rubric: 'Mermaid PNG',
    title: 'Mermaid Code to Crisp PNG',
    arrowLabel: 'Render<br>PNG',
    leftKicker: 'Before · Raw Mermaid Text',
    leftBody: `<div class="raw-box" style="font-size:15.5px;"><span class="tok">flowchart LR</span>
  A[Draft (v2)] <span class="tok">→</span>|Review| B[Approve]
  B <span class="tok">→</span>|Done| C[Publish]

<span class="dim"># Common AI syntax fixes:</span>
<span class="dim"># • Quotes parentheses in labels</span>
<span class="dim"># • Normalizes Unicode arrows</span>
<span class="dim"># • Opaque label pills</span></div>`,
    leftFoot: `<span>Broken syntax in AI chats</span><span class="warn-tag">Raw Code</span>`,
    rightKicker: 'After · Crisp Diagram Image',
    rightBody: `<div style="padding:26px 14px;border-radius:12px;background:#FAF9F6;border:1px solid #DEDBD3;display:flex;align-items:center;justify-content:center;">
  <svg viewBox="0 0 470 130" width="100%" height="130" xmlns="http://www.w3.org/2000/svg">
    <defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#475569"/></marker></defs>
    <line x1="112" y1="65" x2="180" y2="65" stroke="#475569" stroke-width="2.5" marker-end="url(#arr)"/>
    <rect x="119" y="51" width="52" height="26" rx="6" fill="#F1EFEA" stroke="#D9D6CE" stroke-width="1"/>
    <text x="145" y="68" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1C1C1B" font-family="sans-serif">Review</text>
    <line x1="286" y1="65" x2="356" y2="65" stroke="#475569" stroke-width="2.5" marker-end="url(#arr)"/>
    <rect x="297" y="51" width="48" height="26" rx="6" fill="#F1EFEA" stroke="#D9D6CE" stroke-width="1"/>
    <text x="321" y="68" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1C1C1B" font-family="sans-serif">Done</text>
    <rect x="6" y="38" width="106" height="54" rx="12" fill="#FFFFFF" stroke="#C62828" stroke-width="2.5"/>
    <text x="59" y="70" text-anchor="middle" font-size="14.5" font-weight="700" fill="#1C1C1B" font-family="sans-serif">Draft (v2)</text>
    <rect x="184" y="38" width="102" height="54" rx="12" fill="#F1F5F9" stroke="#64748B" stroke-width="2"/>
    <text x="235" y="70" text-anchor="middle" font-size="14.5" font-weight="700" fill="#1C1C1B" font-family="sans-serif">Approve</text>
    <rect x="360" y="38" width="104" height="54" rx="12" fill="#C62828"/>
    <text x="412" y="70" text-anchor="middle" font-size="14.5" font-weight="700" fill="#FFFFFF" font-family="sans-serif">Publish</text>
  </svg>
</div>
<div style="display:flex;gap:10px;margin-top:18px;justify-content:center;">
  <span class="pill">White BG</span><span class="pill">Transparent BG</span><span class="pill pill-red">PNG</span>
</div>`,
    rightFoot: `<span>Standard (2x) &amp; High-res (3x)</span><span class="ok-tag">Ready for Slides</span>`,
  },
  {
    file: 'guide-mermaid-to-svg.png',
    rubric: 'Vector SVG',
    title: 'Sharp Vector SVG at 400% Zoom',
    arrowLabel: 'Export<br>SVG',
    leftKicker: 'Before · Mermaid Source',
    leftBody: `<div class="raw-box"><span class="tok">flowchart LR</span>
  A[User] --&gt;|Click| B[Studio]
  B --&gt;|Export| C[SVG]

<span class="dim"># Compare at 400% zoom:</span>
<span class="dim"># Raster image blurs edges.</span>
<span class="dim"># Vector SVG stays razor</span>
<span class="dim"># sharp on any screen.</span></div>`,
    leftFoot: `<span>Plain diagram text</span><span class="warn-tag">Not Zoomable</span>`,
    rightKicker: 'After · 400% Zoom — Crisp Vector SVG',
    rightBody: `<div style="padding:22px;border-radius:12px;background:#FAF9F6;border:2px solid #C62828;text-align:center;">
  <div style="display:inline-block;padding:4px 12px;border-radius:99px;background:#C62828;color:#FFF;font-size:13px;font-weight:700;margin-bottom:14px;">400% ZOOM · VECTOR SVG</div>
  <svg viewBox="0 0 360 110" width="100%" height="110" xmlns="http://www.w3.org/2000/svg">
    <defs><marker id="arr2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#475569"/></marker></defs>
    <line x1="128" y1="55" x2="218" y2="55" stroke="#475569" stroke-width="5" marker-end="url(#arr2)"/>
    <rect x="144" y="38" width="58" height="32" rx="8" fill="#FFFFFF" stroke="#D9D6CE" stroke-width="2"/>
    <text x="173" y="59" text-anchor="middle" font-size="14" font-weight="800" fill="#1C1C1B" font-family="sans-serif">Export</text>
    <rect x="8" y="20" width="120" height="70" rx="16" fill="#FFFFFF" stroke="#C62828" stroke-width="4"/>
    <text x="68" y="63" text-anchor="middle" font-size="22" font-weight="800" fill="#1C1C1B" font-family="sans-serif">Studio</text>
    <rect x="224" y="20" width="124" height="70" rx="16" fill="#C62828"/>
    <text x="286" y="63" text-anchor="middle" font-size="22" font-weight="800" fill="#FFFFFF" font-family="sans-serif">SVG</text>
  </svg>
  <div style="font-size:15px;font-weight:700;color:#3F3B35;margin-top:8px;">No blur at any zoom</div>
</div>`,
    rightFoot: `<div class="pill-row"><span class="pill">Figma</span><span class="pill">Web Docs</span><span class="pill pill-red">.SVG</span></div><span class="ok-tag">Pan &amp; Zoom</span>`,
  },
  {
    file: 'guide-markdown-to-rich-text.png',
    rubric: 'Gmail & Notion',
    title: 'Clean Formatted Text for Apps',
    arrowLabel: 'Copy<br>Clean',
    leftKicker: 'Before · Raw Markdown Note',
    leftBody: `<div class="raw-box"><span class="tok">##</span> Weekly Update

<span class="tok">**</span>Status:<span class="tok">**</span> On track for launch

<span class="tok">- [x]</span> Tables fixed
<span class="tok">- [x]</span> Equations sharp
<span class="tok">- [ ]</span> Share with team

Read [Guide](https://markdowntodocs.com)</div>`,
    leftFoot: `<span>Stray ##, ** and brackets</span><span class="warn-tag">Dark Chat BG</span>`,
    rightKicker: 'After · Gmail / Notion / Slack',
    rightBody: `<div style="padding:22px 24px;border-radius:12px;background:#FAF9F6;border:1px solid #DEDBD3;">
  <div class="doc-h" style="margin-bottom:10px;">Weekly Update</div>
  <div class="doc-p"><strong>Status:</strong> On track for launch</div>
  <div style="display:flex;flex-direction:column;gap:8px;font-size:18px;margin:14px 0;">
    <div><span style="color:#991B1B;font-weight:800;">☑</span> Tables fixed</div>
    <div><span style="color:#991B1B;font-weight:800;">☑</span> Equations sharp</div>
    <div><span style="color:#64748B;font-weight:800;">☐</span> Share with team</div>
  </div>
  <div style="font-size:17px;">Read <span style="color:#C62828;font-weight:700;text-decoration:underline;">Guide</span></div>
</div>`,
    rightFoot: `<div class="pill-row"><span class="pill">Gmail</span><span class="pill">Notion</span><span class="pill">Slack</span></div><span class="ok-tag">Light BG</span>`,
  },
  {
    file: 'guide-markdown-to-html.png',
    rubric: 'Clean HTML',
    title: 'Safe HTML Ready for Any Blog',
    arrowLabel: 'Convert<br>HTML',
    leftKicker: 'Before · Markdown Snippet',
    leftBody: `<div class="raw-box"><span class="tok">##</span> Release Notes

Visit [Docs](https://markdowntodocs.com)

<span class="tok">|</span> Feature <span class="tok">|</span> Ready <span class="tok">|</span>
<span class="dim">|---------|-------|</span>
| Tables  | Yes   |
| Math    | Yes   |</div>`,
    leftFoot: `<span>Needs safe markup</span><span class="warn-tag">Unparsed</span>`,
    rightKicker: 'After · Clean Safe HTML',
    rightBody: `<div class="raw-box" style="background:#FAF9F6;border-color:#DEDBD3;color:#1C1C1B;font-size:16.5px;line-height:1.65;">&lt;<span style="color:#991B1B;font-weight:700;">h2</span>&gt;Release Notes&lt;/<span style="color:#991B1B;font-weight:700;">h2</span>&gt;
&lt;<span style="color:#991B1B;font-weight:700;">p</span>&gt;Visit &lt;<span style="color:#991B1B;font-weight:700;">a</span> href="https://..."&gt;Docs&lt;/<span style="color:#991B1B;font-weight:700;">a</span>&gt;&lt;/<span style="color:#991B1B;font-weight:700;">p</span>&gt;
&lt;<span style="color:#991B1B;font-weight:700;">table</span>&gt;
  &lt;<span style="color:#991B1B;font-weight:700;">tr</span>&gt;&lt;<span style="color:#991B1B;font-weight:700;">th</span>&gt;Feature&lt;/<span style="color:#991B1B;font-weight:700;">th</span>&gt;&lt;<span style="color:#991B1B;font-weight:700;">th</span>&gt;Ready&lt;/<span style="color:#991B1B;font-weight:700;">th</span>&gt;&lt;/<span style="color:#991B1B;font-weight:700;">tr</span>&gt;
  &lt;<span style="color:#991B1B;font-weight:700;">tr</span>&gt;&lt;<span style="color:#991B1B;font-weight:700;">td</span>&gt;Tables&lt;/<span style="color:#991B1B;font-weight:700;">td</span>&gt;&lt;<span style="color:#991B1B;font-weight:700;">td</span>&gt;Yes&lt;/<span style="color:#991B1B;font-weight:700;">td</span>&gt;&lt;/<span style="color:#991B1B;font-weight:700;">tr</span>&gt;
  &lt;<span style="color:#991B1B;font-weight:700;">tr</span>&gt;&lt;<span style="color:#991B1B;font-weight:700;">td</span>&gt;Math&lt;/<span style="color:#991B1B;font-weight:700;">td</span>&gt;&lt;<span style="color:#991B1B;font-weight:700;">td</span>&gt;Yes&lt;/<span style="color:#991B1B;font-weight:700;">td</span>&gt;&lt;/<span style="color:#991B1B;font-weight:700;">tr</span>&gt;
&lt;/<span style="color:#991B1B;font-weight:700;">table</span>&gt;</div>`,
    rightFoot: `<div class="pill-row"><span class="pill">No &lt;script&gt;</span><span class="pill">CMS Ready</span></div><span class="ok-tag">Safe</span>`,
  },
  {
    file: 'guide-tables-to-excel.png',
    rubric: 'Excel & Sheets',
    title: 'Markdown Tables to Real Cells',
    arrowLabel: 'Copy to<br>Sheets',
    leftKicker: 'Before · Raw Pipe Table',
    leftBody: `<div class="raw-box"><span class="tok">|</span> City <span class="tok">|</span> Code <span class="tok">|</span> EUR <span class="tok">|</span>
<span class="dim">|------|------|-----|</span>
| Celje   | 007 | 85  |
| München | 042 | 120 |
| Kraków  | 099 | 210 |</div>`,
    leftFoot: `<span>Stuck in one text column</span><span class="warn-tag">Pipe Text</span>`,
    rightKicker: 'After · Excel & Google Sheets Grid',
    rightBody: `<table class="excel-grid">
  <thead><tr><th class="rh"></th><th>A</th><th>B</th><th>C</th></tr></thead>
  <tbody>
    <tr><td class="rh">1</td><td class="hdr">City</td><td class="hdr">Code</td><td class="hdr">EUR</td></tr>
    <tr><td class="rh">2</td><td>Celje</td><td class="hl">007</td><td>85</td></tr>
    <tr><td class="rh">3</td><td class="hl">München</td><td class="hl">042</td><td>120</td></tr>
    <tr><td class="rh">4</td><td class="hl">Kraków</td><td class="hl">099</td><td>210</td></tr>
  </tbody>
</table>
<div style="margin-top:16px;font-size:16px;color:#4A4945;font-weight:600;text-align:center;">Keeps leading zeros (007) &amp; accents (München, Kraków)</div>`,
    rightFoot: `<div class="pill-row"><span class="pill pill-red">Excel</span><span class="pill">Sheets</span><span class="pill">CSV</span></div><span class="ok-tag">Real Cells</span>`,
  },
  {
    file: 'guide-chatgpt-to-google-docs.png',
    rubric: 'ChatGPT Guide',
    title: 'ChatGPT Answers to Google Docs',
    arrowLabel: 'Paste<br>AI',
    leftKicker: 'Before · Raw ChatGPT Reply',
    leftBody: `<div class="raw-box"><span class="tok">###</span> Market Summary <span class="tok">[1]</span>

<span class="tok">- **</span>Demand:<span class="tok">**</span> Up 24% YoY <span class="tok">[2]</span>
<span class="tok">- **</span>Churn:<span class="tok">**</span> Down to 1.8%

<span class="tok">|</span> Region <span class="tok">|</span> Share <span class="tok">|</span>
<span class="dim">|--------|-------|</span>
| EU     | 54%   |
| US     | 46%   |</div>`,
    leftFoot: `<span>Citations [1], ## and **</span><span class="warn-tag">AI Clutter</span>`,
    rightKicker: 'After · Clean Google Doc',
    rightBody: `<div class="doc-h">Market Summary</div>
<ul style="margin:8px 0 18px 22px;font-size:19px;line-height:1.65;color:#292825;">
  <li><strong>Demand:</strong> Up 24% YoY</li>
  <li><strong>Churn:</strong> Down to 1.8%</li>
</ul>
<table class="doc-table">
  <thead><tr><th>Region</th><th class="num">Share</th></tr></thead>
  <tbody>
    <tr><td>EU</td><td class="num">54%</td></tr>
    <tr><td>US</td><td class="num">46%</td></tr>
  </tbody>
</table>`,
    rightFoot: `<div class="pill-row"><span class="pill pill-red">Google Docs</span><span class="pill">Citations Gone</span></div><span class="ok-tag">1 Click</span>`,
  },
  {
    file: 'guide-deepseek-kimi-to-word.png',
    rubric: 'DeepSeek / Kimi',
    title: 'DeepSeek & Kimi Math to Word',
    arrowLabel: 'Word<br>.docx',
    leftKicker: 'Before · DeepSeek / Kimi Output',
    leftBody: `<div class="raw-box"><span class="tok">\\[</span>
E \\le \\sum_{k=1}^{M} \\alpha_k \\cdot \\sqrt{\\Delta_k}
<span class="tok">\\]</span>

<span class="tok">|</span> Case <span class="tok">|</span> Bound <span class="tok">|</span>
<span class="dim">|------|-------|</span>
| Base | 0.94  |
| Peak | 1.18  |</div>`,
    leftFoot: `<span>Bracket LaTeX formulas</span><span class="warn-tag">Raw Math</span>`,
    rightKicker: 'After · Word (.docx) Report',
    rightBody: `<div class="doc-h">Error Bound Summary</div>
<div class="math-card math-card-edit">${mathTex('E \\le \\sum_{k=1}^{M} \\alpha_k \\cdot \\sqrt{\\Delta_k}')}</div>
<div><span class="edit-pill">✓ Editable Equation in Word</span></div>
<table class="doc-table" style="margin-top:16px;">
  <thead><tr><th>Case</th><th class="num">Bound</th></tr></thead>
  <tbody>
    <tr><td>Base</td><td class="num">0.94</td></tr>
    <tr><td>Peak</td><td class="num">1.18</td></tr>
  </tbody>
</table>`,
    rightFoot: `<div class="pill-row"><span class="pill pill-red">Word (.docx)</span><span class="pill">DeepSeek · Kimi</span></div><span class="ok-tag">Editable</span>`,
  },
];

fs.mkdirSync(OUT_DIR, { recursive: true });
const executablePath = findChromeExecutable();
const browser = await chromium.launch({ executablePath, headless: true });

try {
  for (const g of GUIDES) {
    const html = renderFrame(g);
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

    const outPath = path.join(OUT_DIR, g.file);
    const bytes = saveRgba2xToRgb24Png(rawBuf, WIDTH, HEIGHT, outPath);
    const kb = (bytes / 1024).toFixed(1);
    console.log(`Generated ${g.file}: ${WIDTH}x${HEIGHT} 24-bit RGB PNG, ${kb} KB`);
    if (bytes > MAX_BYTES) {
      throw new Error(`${g.file} exceeds 180 KB (${kb} KB)`);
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
