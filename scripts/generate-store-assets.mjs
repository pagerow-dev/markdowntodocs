// Generates all 7 Chrome Web Store visual assets in Editorial Paper & Ruby + Dark Graphite style:
// - promo-440x280.png (440x280)
// - screenshot-1-1280x800.png .. screenshot-5-1280x800.png (1280x800)
// - promo-marquee-1400x560.png (1400x560)
// Every PNG is 24-bit RGB (colorType=2, bitDepth=8, no alpha), 2x DPR downsampled with strict asserts.
// NOT included in release/markdown-docs-pdf-studio.zip.
// Usage: node scripts/generate-store-assets.mjs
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

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

const FONT_STACK = `-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, Arial, sans-serif`;
const MONO_STACK = `'SF Mono', Menlo, Monaco, Consolas, monospace`;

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

const LOGO_RED = (size = 36) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg" style="display:block;flex-shrink:0;"><rect width="128" height="128" rx="26" fill="#C62828"/><path d="M14 98V30H33L46 60L59 30H78V98H62V58L46 90L30 58V98H14Z" fill="#FFFFFF"/><path d="M90 28H108V69H120L99 101L78 69H90V28Z" fill="#FFFFFF"/></svg>`;

const LOGO_WHITE = (size = 34) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg" style="display:block;flex-shrink:0;"><rect width="128" height="128" rx="26" fill="#FFFFFF"/><path d="M14 98V30H33L46 60L59 30H78V98H62V58L46 90L30 58V98H14Z" fill="#C62828"/><path d="M90 28H108V69H120L99 101L78 69H90V28Z" fill="#C62828"/></svg>`;

const ARROW_WHITE = (size = 28) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="12" x2="20" y2="12"/><polyline points="13 5 20 12 13 19"/></svg>`;

const MERMAID_FLOW_SVG = (label3 = 'Share') => `<svg viewBox="0 0 430 86" width="100%" height="78" xmlns="http://www.w3.org/2000/svg" style="display:block;">
  <defs><marker id="arr-${label3}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#4A4640"/></marker></defs>
  <line x1="112" y1="43" x2="152" y2="43" stroke="#4A4640" stroke-width="2.2" marker-end="url(#arr-${label3})"/>
  <line x1="274" y1="43" x2="314" y2="43" stroke="#4A4640" stroke-width="2.2" marker-end="url(#arr-${label3})"/>
  <rect x="4" y="15" width="108" height="56" rx="11" fill="#FFFFFF" stroke="#4A4640" stroke-width="1.6"/>
  <text x="58" y="49" text-anchor="middle" font-size="17" font-weight="800" fill="#111111" font-family="sans-serif">Draft</text>
  <rect x="156" y="15" width="118" height="56" rx="11" fill="#F5F1E9" stroke="#4A4640" stroke-width="1.6"/>
  <text x="215" y="49" text-anchor="middle" font-size="17" font-weight="800" fill="#111111" font-family="sans-serif">Review</text>
  <rect x="318" y="15" width="108" height="56" rx="11" fill="#C62828"/>
  <text x="372" y="49" text-anchor="middle" font-size="17" font-weight="800" fill="#FFFFFF" font-family="sans-serif">${label3}</text>
</svg>`;

function buildPromo440Html() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <link rel="stylesheet" href="${ORIGIN}/katex/katex.min.css" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 440px; height: 280px; overflow: hidden;
      background: #C62828; color: #FFFFFF;
      font-family: ${FONT_STACK}; -webkit-font-smoothing: antialiased;
    }
    .tile {
      width: 440px; height: 280px; padding: 14px 16px 12px;
      display: flex; flex-direction: column; justify-content: space-between;
      background: #C62828;
    }
    .top {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
    }
    .ai-pill {
      background: #18202C; color: #FFFFFF; font-size: 10.5px; font-weight: 700;
      padding: 5px 10px; border-radius: 999px; letter-spacing: 0.01em; white-space: nowrap;
      border: 1px solid #2D3748;
    }
    .hook {
      font-size: 19px; font-weight: 800; letter-spacing: -0.025em;
      text-align: center; line-height: 1.15; color: #FFFFFF; white-space: nowrap;
      margin: 8px 0 8px;
    }
    .compare-grid {
      flex: 1; min-height: 0; display: grid;
      grid-template-columns: 1fr 24px 1fr; column-gap: 4px; align-items: stretch;
    }
    .card {
      border-radius: 11px; padding: 12px 11px 8px;
      display: flex; flex-direction: column; min-width: 0; min-height: 0;
    }
    .card-before {
      background: #18202C; border: 1px solid #2D3748; color: #FFFFFF;
    }
    .card-after {
      background: #FFFFFF; border: 1px solid #DDD7CC; color: #111111;
    }
    .card-header {
      height: 14px; flex: 0 0 14px; font-size: 8.5px; font-weight: 800;
      letter-spacing: 0.07em; text-transform: uppercase; display: flex; align-items: center; gap: 4px;
    }
    .hdr-b { color: #CBD5E1; }
    .hdr-a { color: #111111; }
    .dot { width: 5px; height: 5px; border-radius: 999px; background: #C62828; display: inline-block; }
    .card-body {
      flex: 1; min-height: 0; width: 100%;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
    }
    .card-footer {
      height: 18px; flex: 0 0 18px; display: flex; align-items: center; justify-content: center; gap: 4px;
    }
    .code-inner {
      font-family: ${MONO_STACK}; font-size: 10px; line-height: 1.55;
      color: #FFFFFF; white-space: pre; text-align: left; font-variant-ligatures: none;
      width: 100%; background: #1E293B; border: 1px solid #334155;
      border-radius: 7px; padding: 9px 9px;
    }
    .tok { color: #FF7A7A; font-weight: 700; }
    .dim { color: #94A3B8; font-weight: 500; }
    .bridge-col { position: relative; height: 100%; width: 24px; }
    .arrow-box {
      position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
      width: 20px; height: 20px; display: flex; align-items: center; justify-content: center;
    }
    .after-stack { width: 100%; display: flex; flex-direction: column; }
    .doc-h { font-size: 13px; font-weight: 800; color: #111111; line-height: 1.15; }
    .doc-s { font-size: 10px; font-weight: 600; color: #1C1C1B; margin: 2px 0 6px; }
    .m-box {
      background: #FAF8F5; border: 1px solid #CFC8BC; border-radius: 6px;
      padding: 6px 6px; font-size: 12px; color: #111111;
      display: flex; align-items: center; justify-content: center;
    }
    .m-box .katex-display { margin: 0; }
    .chip {
      font-size: 8.5px; font-weight: 700; padding: 2px 6px; border-radius: 4px; white-space: nowrap;
      background: #F1EFEA; border: 1px solid #D5CEC2; color: #111111;
    }
    .chip-r { background: #C62828; border-color: #C62828; color: #FFFFFF; }
    .trust {
      margin-top: 8px; text-align: center; font-size: 10.5px; font-weight: 700;
      color: #FFFFFF; letter-spacing: 0.01em;
    }
  </style>
</head>
<body>
  <div class="tile">
    <div class="top">
      ${LOGO_WHITE(34)}
      <span class="ai-pill">ChatGPT · Claude · Gemini</span>
    </div>
    <div class="hook">AI &amp; Markdown → Docs, Word &amp; PDF</div>
    <div class="compare-grid">
      <div class="card card-before">
        <div class="card-header hdr-b">Before</div>
        <div class="card-body">
          <pre class="code-inner"><span class="tok">###</span> Q4 Sales
<span class="tok">**</span>Total:<span class="tok">**</span> €1,520K
<span class="tok">$$</span>G = \\frac{Q4-Q3}{Q3}<span class="tok">$$</span></pre>
        </div>
        <div class="card-footer" aria-hidden="true"></div>
      </div>
      <div class="bridge-col" aria-hidden="true">
        <div class="arrow-box">${ARROW_WHITE(18)}</div>
      </div>
      <div class="card card-after">
        <div class="card-header hdr-a"><span class="dot"></span>After</div>
        <div class="card-body">
          <div class="after-stack">
            <div class="doc-h">Q4 Sales</div>
            <div class="doc-s"><strong>Total:</strong> €1,520K</div>
            <div class="m-box">${mathTex('G = \\frac{Q4 - Q3}{Q3}')}</div>
          </div>
        </div>
        <div class="card-footer">
          <span class="chip chip-r">Google Docs</span>
          <span class="chip">Word</span>
          <span class="chip">PDF</span>
        </div>
      </div>
    </div>
    <div class="trust">Local in your browser · No sign-up</div>
  </div>
</body>
</html>`;
}

function renderScreenshotShell({ pill, headline, subtitle, leftHeader, leftBody, leftFooter, arrowLabel, rightHeader, rightBody, rightFooter, extraCss = '' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <link rel="stylesheet" href="${ORIGIN}/katex/katex.min.css" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 1280px; height: 800px; overflow: hidden;
      background: #F6F2EB; color: #111111;
      font-family: ${FONT_STACK}; -webkit-font-smoothing: antialiased;
    }
    .canvas {
      width: 1280px; height: 800px; padding: 28px 44px 32px;
      display: flex; flex-direction: column; background: #F6F2EB;
    }
    .hero { text-align: center; margin-bottom: 22px; }
    .hero-pill {
      display: inline-block; padding: 5px 14px; border-radius: 999px;
      background: #C62828; color: #FFFFFF; font-size: 13px; font-weight: 800;
      letter-spacing: 0.03em; margin-bottom: 10px;
    }
    .hero h1 {
      font-size: 40px; font-weight: 800; letter-spacing: -0.028em;
      line-height: 1.08; color: #111111; margin-bottom: 8px; white-space: nowrap;
    }
    .hero p {
      font-size: 19px; font-weight: 500; color: #4A4945; line-height: 1.3;
    }
    .compare-grid {
      flex: 1; min-height: 0; display: grid;
      grid-template-columns: 1fr 108px 1fr; column-gap: 16px; align-items: stretch;
    }
    .card {
      border-radius: 18px; padding: 26px 28px 20px;
      display: flex; flex-direction: column; min-width: 0; min-height: 0;
    }
    .card-before {
      background: #18202C; border: 1px solid #2D3748; color: #FFFFFF;
    }
    .card-after {
      background: #FFFFFF; border: 1px solid #D5CEC2; color: #111111;
    }
    .card-header {
      height: 34px; flex: 0 0 34px; display: flex; align-items: center;
      justify-content: space-between; gap: 8px;
      font-size: 14px; font-weight: 800; letter-spacing: 0.07em; text-transform: uppercase;
    }
    .hdr-left { color: #CBD5E1; display: flex; align-items: center; gap: 8px; }
    .hdr-right { color: #111111; display: flex; align-items: center; gap: 8px; }
    .ruby-dot { width: 9px; height: 9px; border-radius: 999px; background: #C62828; display: inline-block; flex-shrink: 0; }
    .card-body {
      flex: 1; min-height: 0; width: 100%;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
    }
    .after-stack { width: 100%; max-width: 100%; display: flex; flex-direction: column; }
    .card-footer {
      height: 40px; flex: 0 0 40px; display: flex; align-items: center;
      justify-content: center; gap: 10px; flex-wrap: nowrap;
    }
    .foot-muted {
      font-size: 13.5px; font-weight: 600; color: #CBD5E1; white-space: nowrap;
    }
    .bridge-col { position: relative; height: 100%; width: 108px; }
    .arrow-box {
      position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
      width: 68px; height: 68px; border-radius: 18px; background: #C62828;
      display: flex; align-items: center; justify-content: center;
    }
    .arrow-label {
      position: absolute; top: calc(50% + 44px); left: 50%; transform: translateX(-50%);
      font-size: 14px; font-weight: 800; color: #111111; white-space: nowrap; text-align: center;
    }
    .raw-box {
      width: 100%; background: #1E293B; border: 1px solid #334155; border-radius: 12px;
      padding: 20px 22px; font-family: ${MONO_STACK}; font-size: 16px; font-weight: 600;
      line-height: 1.56; color: #FFFFFF; display: flex; align-items: center; justify-content: center;
      font-variant-ligatures: none;
    }
    .code-inner {
      display: inline-block; margin: 0; text-align: left; white-space: pre;
      font: inherit; color: inherit; font-variant-ligatures: none;
    }
    .tok { color: #FF7A7A; font-weight: 700; }
    .dim { color: #94A3B8; font-weight: 500; }
    .dim { color: #94A3B8; font-weight: 500; }
    .pill {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 6px 12px; border-radius: 7px; font-size: 13.5px; font-weight: 700;
      background: #F1EFEA; border: 1px solid #D5CEC2; color: #111111; white-space: nowrap;
    }
    .pill-dark {
      background: #1C1C1B; border: 1px solid #1C1C1B; color: #FFFFFF;
    }
    .pill-ruby {
      background: #C62828; border: 1px solid #C62828; color: #FFFFFF;
    }
    .doc-h { font-size: 25px; font-weight: 800; color: #111111; letter-spacing: -0.02em; margin-bottom: 6px; }
    .doc-p { font-size: 16.5px; font-weight: 500; color: #1C1C1B; margin-bottom: 10px; }
    .doc-table {
      width: 100%; border-collapse: collapse; border: 1px solid #DCD6CC;
      border-radius: 8px; overflow: hidden; font-size: 15.5px;
    }
    .doc-table th {
      background: #EDE7DC; color: #111111; padding: 9px 13px; text-align: left;
      font-weight: 800; border-bottom: 1px solid #B8B0A3;
    }
    .doc-table td {
      padding: 9px 13px; border-bottom: 1px solid #DCD6CC; color: #111111; font-weight: 600;
    }
    .doc-table tr:last-child td { border-bottom: none; }
    .doc-table th.num, .doc-table td.num { text-align: right; font-variant-numeric: tabular-nums; font-weight: 700; }
    .math-box {
      margin-top: 12px; padding: 11px 14px; border-radius: 10px;
      background: #FAF8F5; border: 1px solid #CFC8BC; color: #111111;
      font-size: 21px; display: flex; align-items: center; justify-content: center;
    }
    .math-box .katex-display { margin: 0; }
    .mini-btn {
      font-size: 11.5px; font-weight: 700; padding: 5px 11px; border-radius: 7px;
      background: #C62828; color: #FFFFFF; letter-spacing: 0.01em; text-transform: none; white-space: nowrap;
    }
    .doc-bar {
      font-size: 12px; font-weight: 600; color: #4A4945; background: #F5F1E9;
      border: 1px solid #DDD7CC; border-radius: 7px; padding: 5px 11px;
      text-transform: none; letter-spacing: 0; white-space: nowrap;
    }
    ${extraCss}
  </style>
</head>
<body>
  <div class="canvas">
    <div class="hero">
      <div class="hero-pill">${pill}</div>
      <h1>${headline}</h1>
      <p>${subtitle}</p>
    </div>
    <div class="compare-grid">
      <div class="card card-before">
        <div class="card-header"><span class="hdr-left">${leftHeader}</span></div>
        <div class="card-body">${leftBody}</div>
        <div class="card-footer">${leftFooter}</div>
      </div>
      <div class="bridge-col" aria-hidden="true">
        <div class="arrow-box">${LOGO_WHITE(36)}</div>
        <div class="arrow-label">${arrowLabel}</div>
      </div>
      <div class="card card-after">
        <div class="card-header">${rightHeader}</div>
        <div class="card-body"><div class="after-stack">${rightBody}</div></div>
        <div class="card-footer">${rightFooter}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

function buildScreenshot1() {
  return renderScreenshotShell({
    pill: '1-Click AI & Markdown Studio',
    headline: 'Stop Fixing Broken AI Text & Formulas',
    subtitle: 'Clean ChatGPT, Claude & Gemini clutter into Google Docs, Word & PDF in 1 click.',
    leftHeader: 'Raw AI Reply',
    leftBody: `<div class="raw-box" style="font-size:14.5px;line-height:1.58;"><pre class="code-inner"><span class="tok">:contentReference[oaicite:0]</span>
<span class="tok">###</span> Q4 Summary
<span class="tok">**</span>Total:<span class="tok">**</span> €1,520K
<span class="tok">|</span> City    <span class="tok">|</span> Code <span class="tok">|</span> Sales <span class="tok">|</span>
<span class="dim">|---------|------|-------|</span>
| Celje   | 007  | €630K |
| München | 042  | €890K |
<span class="tok">$$</span>G = \\frac{Q4-Q3}{Q3}<span class="tok">$$</span>
<span class="tok">flowchart LR</span>
  Draft <span class="tok">--&gt;</span> Review <span class="tok">--&gt;</span> Share</pre></div>`,
    leftFooter: `<span class="foot-muted">Raw AI clutter &amp; syntax</span>`,
    arrowLabel: 'Paste AI →',
    rightHeader: `<span class="hdr-right"><span class="ruby-dot"></span><span>Live Studio Paper</span></span><span class="mini-btn">Copy for Google Docs</span>`,
    rightBody: `<div class="doc-h">Q4 Summary</div>
<div class="doc-p"><strong>Total:</strong> €1,520K</div>
<table class="doc-table">
  <thead><tr><th>City</th><th class="num">Code</th><th class="num">Sales</th></tr></thead>
  <tbody>
    <tr><td>Celje</td><td class="num">007</td><td class="num">€630K</td></tr>
    <tr><td>München</td><td class="num">042</td><td class="num">€890K</td></tr>
  </tbody>
</table>
<div class="math-box" style="font-size:19px;padding:9px 12px;">${mathTex('G = \\frac{Q4 - Q3}{Q3}')}</div>
<div style="margin-top:12px;background:#FAF8F5;border:1px solid #DDD7CC;border-radius:10px;padding:12px 14px;">${MERMAID_FLOW_SVG('Share')}</div>`,
    rightFooter: `<span class="pill pill-dark">Google Docs</span><span class="pill">Word (.docx)</span><span class="pill">Clean PDF</span>`,
  });
}

function buildScreenshot2() {
  return renderScreenshotShell({
    pill: 'Instant Google Docs Paste',
    headline: 'Paste Into Google Docs — Real Editable Cells',
    subtitle: 'Tables stay editable with 007 & München intact. No Google login required.',
    leftHeader: 'Raw Markdown & Pipe Table',
    leftBody: `<div class="raw-box" style="font-size:16px;line-height:1.65;"><pre class="code-inner"><span class="tok">##</span> Q4 Summary
<span class="tok">**</span>Total:<span class="tok">**</span> €1,520K

<span class="tok">|</span> City    <span class="tok">|</span> Code <span class="tok">|</span> Sales <span class="tok">|</span>
<span class="dim">|---------|------|-------|</span>
| Celje   | 007  | €630K |
| München | 042  | €890K |

<span class="tok">$$</span>G = \\frac{Q4-Q3}{Q3}<span class="tok">$$</span></pre></div>`,
    leftFooter: `<span class="foot-muted">Raw Markdown &amp; pipe table</span>`,
    arrowLabel: 'Copy Docs →',
    rightHeader: `<span class="hdr-right"><span class="ruby-dot"></span><span>Document Editor</span></span><span class="doc-bar">B &nbsp; I &nbsp; U &nbsp; | &nbsp; Arial 11 pt</span>`,
    rightBody: `<div style="border:1px solid #DDD7CC;border-radius:12px;padding:20px 22px;background:#FFFFFF;">
  <div class="doc-h">Q4 Summary</div>
  <div class="doc-p"><strong>Total:</strong> €1,520K</div>
  <table class="doc-table">
    <thead><tr><th>City</th><th class="num">Code</th><th class="num">Sales</th></tr></thead>
    <tbody>
      <tr>
        <td>Celje</td>
        <td class="num" style="outline:2px solid #C62828;outline-offset:-2px;background:#FAF8F5;position:relative;">007<span style="display:inline-block;width:2px;height:16px;background:#C62828;vertical-align:-3px;margin-left:1px;"></span></td>
        <td class="num">€630K</td>
      </tr>
      <tr><td>München</td><td class="num">042</td><td class="num">€890K</td></tr>
    </tbody>
  </table>
  <div style="display:flex;justify-content:center;margin:10px auto 2px;">
    <span style="background:#1C1C1B;color:#FFFFFF;font-size:12.5px;font-weight:700;padding:5px 12px;border-radius:6px;">Editable cell — not a screenshot</span>
  </div>
  <div class="math-box" style="margin-top:12px;">${mathTex('G = \\frac{Q4 - Q3}{Q3}')}</div>
</div>`,
    rightFooter: `<span class="pill pill-dark">Editable Table</span><span class="pill">Sharp Math (2x)</span>`,
  });
}

function buildScreenshot3() {
  return renderScreenshotShell({
    pill: 'Editable Word (.docx) Export',
    headline: 'Word (.docx) Files With Editable Equations',
    subtitle: 'Click and edit fractions & symbols directly — no blurry equation images.',
    leftHeader: 'Raw LaTeX & Pipe Table',
    leftBody: `<div class="raw-box" style="font-size:12.8px;line-height:1.68;padding:22px 14px;"><pre class="code-inner"><span class="tok">##</span> Standard Deviation Model

<span class="tok">$$</span>\\sigma = \\sqrt{\\frac{1}{N}\\sum_{i=1}^{N}(x_i-\\mu)^2}<span class="tok">$$</span>

<span class="tok">|</span> Parameter       <span class="tok">|</span> Value   <span class="tok">|</span>
<span class="dim">|-----------------|---------|</span>
| Sample Size (N) | 1,240   |
| Mean (μ)        | 98.4 ms |
| Std Dev (σ)     | 4.18 ms |</pre></div>`,
    leftFooter: `<span class="foot-muted">Raw LaTeX &amp; pipe table</span>`,
    arrowLabel: 'Export .docx',
    rightHeader: `<span class="hdr-right"><span class="ruby-dot"></span><span>Document_Report.docx</span></span><span class="doc-bar">Cambria Math · 11 pt</span>`,
    rightBody: `<div style="border:1px solid #DDD7CC;border-radius:12px;padding:18px 20px;background:#FFFFFF;">
  <div class="doc-h" style="margin-bottom:12px;">Standard Deviation Model</div>
  <div style="position:relative;border:1.5px solid #1C1C1B;border-radius:8px;padding:16px 14px;background:#FAF8F5;display:flex;align-items:center;justify-content:center;font-size:21px;color:#111111;">
    <span style="position:absolute;top:-4px;left:-4px;width:8px;height:8px;background:#FFFFFF;border:1.5px solid #1C1C1B;"></span>
    <span style="position:absolute;top:-4px;right:-4px;width:8px;height:8px;background:#FFFFFF;border:1.5px solid #1C1C1B;"></span>
    <span style="position:absolute;bottom:-4px;left:-4px;width:8px;height:8px;background:#FFFFFF;border:1.5px solid #1C1C1B;"></span>
    <span style="position:absolute;bottom:-4px;right:-4px;width:8px;height:8px;background:#FFFFFF;border:1.5px solid #1C1C1B;"></span>
    <div style="margin:0;">${mathTex('\\sigma = \\sqrt{\\frac{1}{N}\\sum_{i=1}^{N}(x_i - \\mu)^2}')}</div>
  </div>
  <div style="display:flex;justify-content:center;margin:10px auto 12px;">
    <span class="pill pill-dark" style="font-size:12.5px;padding:5px 12px;">✓ Editable Equation in Word</span>
  </div>
  <table class="doc-table">
    <thead><tr><th>Parameter</th><th class="num">Value</th></tr></thead>
    <tbody>
      <tr><td>Sample Size (N)</td><td class="num">1,240</td></tr>
      <tr><td>Mean (μ)</td><td class="num">98.4 ms</td></tr>
      <tr><td>Std Dev (σ)</td><td class="num">4.18 ms</td></tr>
    </tbody>
  </table>
</div>`,
    rightFooter: `<span class="pill pill-dark">Word (.docx)</span><span class="pill">Editable Math</span><span class="pill">Clean Table</span>`,
  });
}

function buildScreenshot4() {
  return renderScreenshotShell({
    pill: 'Clean PDF & Mermaid Diagrams',
    headline: 'Clean PDFs Without Cut Tables or Corner URLs',
    subtitle: 'Paginated A4/Letter or Single-Page PDFs plus crisp Mermaid diagrams (PNG & SVG).',
    leftHeader: 'Standard Browser Print',
    leftBody: `<div style="width:100%;background:#FFFFFF;border:1px solid #DDD7CC;border-radius:12px;padding:16px 18px;color:#111111;overflow:hidden;">
  <div style="font-family:${MONO_STACK};font-size:12px;font-weight:700;color:#C62828;margin-bottom:8px;">https://chatgpt.com/c/9a8b</div>
  <div style="font-size:20px;font-weight:800;margin-bottom:8px;">Q4 Regional Revenue</div>
  <table class="doc-table" style="font-size:14.5px;">
    <thead><tr><th>Region</th><th class="num">Revenue</th></tr></thead>
    <tbody><tr><td>North America</td><td class="num">€1.42M</td></tr></tbody>
  </table>
  <div style="margin:14px 0;border-top:2px dashed #C62828;text-align:center;">
    <span style="display:inline-block;margin-top:-11px;background:#C62828;color:#FFFFFF;padding:2px 10px;border-radius:99px;font-size:11.5px;font-weight:800;">CUT AT PAGE BREAK</span>
  </div>
  <table class="doc-table" style="font-size:14.5px;">
    <tbody>
      <tr><td>Europe</td><td class="num">€890K</td></tr>
      <tr><td>APAC</td><td class="num">€620K</td></tr>
      <tr><td><strong>Total</strong></td><td class="num"><strong>€2.93M</strong></td></tr>
    </tbody>
  </table>
  <div style="margin-top:10px;height:40px;overflow:hidden;border:1px dashed #B8B0A3;border-radius:6px;padding:6px 8px;background:#FAF8F5;">
    ${MERMAID_FLOW_SVG('Publish')}
  </div>
</div>`,
    leftFooter: `<span class="foot-muted">Corner URLs &amp; split tables</span>`,
    arrowLabel: 'Save PDF',
    rightHeader: `<span class="hdr-right"><span class="ruby-dot"></span><span>Clean PDF Output</span></span><span class="doc-bar">A4 Portrait · No URLs</span>`,
    rightBody: `<div style="border:1px solid #DDD7CC;border-radius:12px;padding:16px 18px;background:#FAF8F5;">
  <div class="doc-h" style="font-size:22px;margin-bottom:8px;">Q4 Regional Revenue</div>
  <table class="doc-table" style="font-size:14.5px;background:#FFFFFF;">
    <thead><tr><th>Region</th><th class="num">Revenue</th></tr></thead>
    <tbody>
      <tr><td>North America</td><td class="num">€1.42M</td></tr>
      <tr><td>Europe</td><td class="num">€890K</td></tr>
      <tr><td>APAC</td><td class="num">€620K</td></tr>
      <tr><td><strong>Total</strong></td><td class="num"><strong>€2.93M</strong></td></tr>
    </tbody>
  </table>
  <div style="margin-top:12px;background:#FFFFFF;border:1px solid #DDD7CC;border-radius:8px;padding:10px 12px;">
    ${MERMAID_FLOW_SVG('Publish')}
  </div>
</div>
<div style="margin-top:10px;background:#18202C;color:#FFFFFF;border:1px solid #2D3748;border-radius:8px;padding:7px 12px;display:flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:700;">
  Dark Mode · 10 Office Fonts (10–24 pt)
</div>`,
    rightFooter: `<span class="pill pill-dark">Single-Page / A4</span><span class="pill">No Corner URLs</span><span class="pill">PNG &amp; SVG</span>`,
  });
}

function buildScreenshot5() {
  return renderScreenshotShell({
    pill: 'Local .md Viewer & Merge',
    headline: 'Open Local .md Files & Merge Into One Report',
    subtitle: 'View local files (after browser opt-in) & GitHub Raw, merge chapters, or copy tables to Sheets.',
    leftHeader: 'Chapter Queue',
    leftBody: `<div style="width:100%;display:flex;flex-direction:column;gap:12px;">
  ${[
    ['01-Summary.md', 'Executive goals & key metrics'],
    ['02-Data.md', 'Regional table · €630K & €890K'],
    ['03-Checklist.md', 'Launch steps & export checklist'],
  ]
    .map(
      ([name, sub]) => `<div style="background:#1E293B;border:1px solid #334155;border-radius:12px;padding:14px 16px;display:flex;align-items:center;gap:14px;">
    ${LOGO_RED(38)}
    <div>
      <div style="font-size:16.5px;font-weight:800;color:#FFFFFF;">${name}</div>
      <div style="font-size:13.5px;font-weight:500;color:#CBD5E1;margin-top:2px;">${sub}</div>
    </div>
  </div>`
    )
    .join('')}
  <div style="margin-top:4px;background:#1E293B;border:1px solid #334155;border-radius:10px;padding:11px 14px;display:flex;align-items:center;justify-content:space-between;">
    <span style="font-size:13.5px;font-weight:700;color:#FFFFFF;">Chapter Separator: Page Break</span>
    <span style="font-size:12px;font-weight:700;color:#FFFFFF;background:#2A3342;border:1px solid #4B5565;padding:4px 9px;border-radius:6px;">Local opt-in · GitHub Raw</span>
  </div>
</div>`,
    leftFooter: `<span class="foot-muted">Local drafts &amp; chapter queue</span>`,
    arrowLabel: 'Merge Files',
    rightHeader: `<span class="hdr-right"><span class="ruby-dot"></span><span>Combined_Report.docx / .pdf</span></span>`,
    rightBody: `<div style="display:flex;flex-direction:column;gap:11px;">
  <div style="background:#FAF8F5;border:1px solid #DDD7CC;border-radius:10px;padding:13px 16px;">
    <div style="font-size:16px;font-weight:800;color:#111111;margin-bottom:4px;">1. Executive Summary</div>
    <div style="font-size:14px;color:#4A4945;font-weight:500;">Consolidated report with shared headers, footers &amp; page numbers.</div>
  </div>
  <div style="background:#FAF8F5;border:1px solid #DDD7CC;border-radius:10px;padding:13px 16px;">
    <div style="font-size:16px;font-weight:800;color:#111111;margin-bottom:8px;">2. Regional Data</div>
    <table class="doc-table" style="font-size:14px;background:#FFFFFF;">
      <tbody>
        <tr><td>Celje</td><td class="num">007</td><td class="num">€630K</td></tr>
        <tr><td>München</td><td class="num">042</td><td class="num">€890K</td></tr>
      </tbody>
    </table>
  </div>
  <div style="background:#FAF8F5;border:1px solid #DDD7CC;border-radius:10px;padding:13px 16px;">
    <div style="font-size:16px;font-weight:800;color:#111111;margin-bottom:6px;">3. Launch Checklist</div>
    <div style="font-size:14px;color:#111111;font-weight:600;line-height:1.6;">
      <div><span style="color:#C62828;">☑</span> Copy table rows to Excel or Sheets CSV</div>
      <div><span style="color:#C62828;">☑</span> Export combined Word (.docx) or clean PDF</div>
    </div>
  </div>
</div>`,
    rightFooter: `<span class="pill pill-dark" style="font-size:12.5px;padding:5px 10px;">Excel &amp; Sheets CSV</span><span class="pill" style="font-size:12.5px;padding:5px 10px;">Headers &amp; Footers</span><span class="pill" style="font-size:12.5px;padding:5px 10px;">Local · No Uploads</span>`,
  });
}

function buildMarquee1400Html() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <link rel="stylesheet" href="${ORIGIN}/katex/katex.min.css" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 1400px; height: 560px; overflow: hidden;
      background: #18202C; color: #FFFFFF;
      font-family: ${FONT_STACK}; -webkit-font-smoothing: antialiased;
    }
    .marquee {
      width: 1400px; height: 560px; display: flex;
      background: #18202C; border-left: 10px solid #C62828;
      padding: 48px 54px 48px 52px; align-items: center; gap: 46px;
    }
    .left {
      flex: 0 0 560px; display: flex; flex-direction: column; justify-content: center;
    }
    .brand { display: flex; align-items: center; gap: 14px; margin-bottom: 22px; }
    .brand-name { font-size: 20px; font-weight: 800; color: #FFFFFF; letter-spacing: -0.01em; }
    h1 {
      font-size: 44px; font-weight: 800; line-height: 1.1; letter-spacing: -0.03em;
      color: #FFFFFF; margin-bottom: 18px;
    }
    .platforms {
      font-size: 16.5px; font-weight: 600; color: #CBD5E1; margin-bottom: 24px; line-height: 1.4;
    }
    .trust {
      display: inline-flex; align-items: center; gap: 8px;
      background: #1E293B; border: 1px solid #334155; color: #F1F5F9;
      padding: 10px 16px; border-radius: 10px; font-size: 15px; font-weight: 700;
      align-self: flex-start;
    }
    .right {
      flex: 1; min-width: 0; height: 100%; background: #F6F2EB;
      border-radius: 18px; border: 1px solid #2D3748;
      padding: 24px 26px; display: flex; flex-direction: column; justify-content: center;
    }
    .compare-grid {
      display: grid; grid-template-columns: 244px 36px 1fr; column-gap: 10px; align-items: stretch;
      flex: 1; min-height: 0;
    }
    .card {
      border-radius: 14px; padding: 20px 18px 12px; display: flex; flex-direction: column; min-height: 0;
    }
    .card-before { background: #18202C; border: 1px solid #2D3748; color: #FFFFFF; }
    .card-after { background: #FFFFFF; border: 1px solid #D5CEC2; color: #111111; }
    .card-header {
      height: 22px; flex: 0 0 22px; font-size: 11px; font-weight: 800; letter-spacing: 0.08em;
      text-transform: uppercase; display: flex; align-items: center; gap: 6px;
    }
    .hdr-b { color: #CBD5E1; }
    .hdr-a { color: #111111; }
    .ruby-dot { width: 7px; height: 7px; border-radius: 999px; background: #C62828; display: inline-block; }
    .card-body {
      flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
    }
    .card-footer {
      height: 30px; flex: 0 0 30px; display: flex; align-items: center; justify-content: center; gap: 6px;
    }
    .code-inner {
      font-family: ${MONO_STACK}; font-size: 9.8px; line-height: 1.65;
      color: #FFFFFF; white-space: pre; text-align: left; font-variant-ligatures: none;
      width: 100%; background: #1E293B; border: 1px solid #334155; border-radius: 8px; padding: 12px 10px;
    }
    .tok { color: #FF7A7A; font-weight: 700; }
    .dim { color: #94A3B8; font-weight: 500; }
    .bridge-col { position: relative; height: 100%; width: 36px; }
    .arrow-box {
      position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
      width: 34px; height: 34px; border-radius: 10px; background: #C62828;
      display: flex; align-items: center; justify-content: center;
    }
    .after-stack { width: 100%; display: flex; flex-direction: column; }
    .doc-h { font-size: 20px; font-weight: 800; color: #111111; margin-bottom: 8px; }
    .doc-table {
      width: 100%; border-collapse: collapse; border: 1px solid #DCD6CC; font-size: 13px; margin-bottom: 10px;
    }
    .doc-table th {
      background: #EDE7DC; color: #111111; padding: 6px 10px; text-align: left;
      font-weight: 800; border-bottom: 1px solid #B8B0A3;
    }
    .doc-table td { padding: 6px 10px; border-bottom: 1px solid #DCD6CC; color: #111111; font-weight: 600; }
    .doc-table tr:last-child td { border-bottom: none; }
    .num { text-align: right !important; font-variant-numeric: tabular-nums; font-weight: 700; }
    .m-box {
      background: #FAF8F5; border: 1px solid #CFC8BC; border-radius: 8px;
      padding: 8px 10px; font-size: 17px; color: #111111;
      display: flex; align-items: center; justify-content: center; margin-bottom: 10px;
    }
    .m-box .katex-display { margin: 0; }
    .mmd-wrap {
      background: #FAF8F5; border: 1px solid #DDD7CC; border-radius: 8px; padding: 8px 10px;
    }
    .chip {
      font-size: 11px; font-weight: 700; padding: 4px 8px; border-radius: 5px;
      background: #F1EFEA; border: 1px solid #D5CEC2; color: #111111; white-space: nowrap;
    }
    .chip-r { background: #C62828; border-color: #C62828; color: #FFFFFF; }
  </style>
</head>
<body>
  <div class="marquee">
    <div class="left">
      <div class="brand">
        ${LOGO_RED(54)}
        <span class="brand-name">markdowntodocs.com</span>
      </div>
      <h1>Turn AI Chats &amp; Markdown into Clean Google Docs, Word &amp; PDF</h1>
      <div class="platforms">ChatGPT · Claude · Gemini · DeepSeek · Mistral · Local .md</div>
      <div class="trust">Processed locally in your browser · No sign-up</div>
    </div>
    <div class="right">
      <div class="compare-grid">
        <div class="card card-before">
          <div class="card-header hdr-b">Before</div>
          <div class="card-body">
            <pre class="code-inner"><span class="tok">###</span> Q4 Summary
<span class="tok">|</span> City    <span class="tok">|</span> Code <span class="tok">|</span> Sales <span class="tok">|</span>
<span class="dim">|---------|------|-------|</span>
<span class="tok">|</span> Celje   <span class="tok">|</span> 007  <span class="tok">|</span> €630K <span class="tok">|</span>
<span class="tok">|</span> München <span class="tok">|</span> 042  <span class="tok">|</span> €890K <span class="tok">|</span>
<span class="tok">$$</span>G = \\frac{Q4-Q3}{Q3}<span class="tok">$$</span>
<span class="tok">flowchart LR</span>
  Draft <span class="tok">--&gt;</span> Review <span class="tok">--&gt;</span> Share</pre>
          </div>
          <div class="card-footer" aria-hidden="true"></div>
        </div>
        <div class="bridge-col" aria-hidden="true">
          <div class="arrow-box">${ARROW_WHITE(22)}</div>
        </div>
        <div class="card card-after">
          <div class="card-header hdr-a"><span class="ruby-dot"></span>After · Clean Document</div>
          <div class="card-body">
            <div class="after-stack">
              <div class="doc-h">Q4 Summary</div>
              <table class="doc-table">
                <thead><tr><th>City</th><th class="num">Code</th><th class="num">Sales</th></tr></thead>
                <tbody>
                  <tr><td>Celje</td><td class="num">007</td><td class="num">€630K</td></tr>
                  <tr><td>München</td><td class="num">042</td><td class="num">€890K</td></tr>
                </tbody>
              </table>
              <div class="m-box">${mathTex('G = \\frac{Q4 - Q3}{Q3}')}</div>
              <div class="mmd-wrap">${MERMAID_FLOW_SVG('Share')}</div>
            </div>
          </div>
          <div class="card-footer">
            <span class="chip chip-r">Google Docs</span>
            <span class="chip">Word</span>
            <span class="chip">PDF</span>
            <span class="chip">Mermaid</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

const JOBS = [
  { file: 'promo-440x280.png', w: 440, h: 280, html: buildPromo440Html() },
  { file: 'screenshot-1-1280x800.png', w: 1280, h: 800, html: buildScreenshot1() },
  { file: 'screenshot-2-1280x800.png', w: 1280, h: 800, html: buildScreenshot2() },
  { file: 'screenshot-3-1280x800.png', w: 1280, h: 800, html: buildScreenshot3() },
  { file: 'screenshot-4-1280x800.png', w: 1280, h: 800, html: buildScreenshot4() },
  { file: 'screenshot-5-1280x800.png', w: 1280, h: 800, html: buildScreenshot5() },
  { file: 'promo-marquee-1400x560.png', w: 1400, h: 560, html: buildMarquee1400Html() },
];

const onlyFilter = process.argv.slice(2);
const SELECTED_JOBS = onlyFilter.length > 0 ? JOBS.filter((j) => onlyFilter.includes(j.file)) : JOBS;
const executablePath = findChromeExecutable();
const browser = await chromium.launch({ executablePath, headless: true });

try {
  for (const job of SELECTED_JOBS) {
    const page = await browser.newPage({
      viewport: { width: job.w, height: job.h },
      deviceScaleFactor: 2,
    });
    page.setDefaultTimeout(15000);
    await page.route(`${ORIGIN}/**`, (route) => {
      const reqPath = new URL(route.request().url()).pathname;
      if (reqPath === '/index.html') {
        return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: job.html });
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
    await page.waitForTimeout(180);

    const metrics = await page.evaluate(() => {
      const bb = document.querySelector('.card-before .card-body')?.getBoundingClientRect();
      const ab = document.querySelector('.card-after .card-body')?.getBoundingClientRect();
      const ar = document.querySelector('.arrow-box')?.getBoundingClientRect();
      const bc = bb ? (bb.top + bb.bottom) / 2 : 0;
      const ac = ab ? (ab.top + ab.bottom) / 2 : 0;
      const arc = ar ? (ar.top + ar.bottom) / 2 : 0;

      const overflows = [];
      for (const el of document.querySelectorAll('.raw-box, .code-inner, .card-body, .card-footer, .hero h1, .arrow-label')) {
        if (el.scrollWidth > el.clientWidth + 1) {
          overflows.push(`${el.className}: ${el.scrollWidth}>${el.clientWidth}`);
        }
      }
      return {
        dLA: Math.abs(bc - arc),
        dRA: Math.abs(ac - arc),
        dLR: Math.abs(bc - ac),
        overflows,
      };
    });

    if (metrics.dLA > 2 || metrics.dRA > 2 || metrics.dLR > 2) {
      throw new Error(
        `Geometry drift on ${job.file}: L-A=${metrics.dLA.toFixed(2)}px R-A=${metrics.dRA.toFixed(2)}px L-R=${metrics.dLR.toFixed(2)}px`
      );
    }
    if (metrics.overflows.length > 0) {
      throw new Error(`Overflow on ${job.file}: ${metrics.overflows.join(', ')}`);
    }

    const rawBuf = await page.screenshot({ type: 'png', fullPage: false, scale: 'device', timeout: 15000 });
    await page.close();

    const outPath = path.join(ASSETS_DIR, job.file);
    const bytes = saveRgba2xToRgb24Png(rawBuf, job.w, job.h, outPath);
    console.log(
      `Generated store-assets/${job.file}: ${job.w}x${job.h} 24-bit RGB, ${(bytes / 1024).toFixed(1)} KB | Δy L-A=${metrics.dLA.toFixed(2)}px R-A=${metrics.dRA.toFixed(2)}px L-R=${metrics.dLR.toFixed(2)}px`
    );
  }
} finally {
  const proc = browser.process?.();
  try {
    await browser.close();
  } catch {}
  if (proc && !proc.killed) {
    try {
      proc.kill('SIGKILL');
    } catch {}
  }
}
