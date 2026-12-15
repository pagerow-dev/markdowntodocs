import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import { chromium } from 'playwright-core';
import { PNG } from 'pngjs';

const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, 'store-assets');

fs.mkdirSync(ASSETS_DIR, { recursive: true });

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

function renderMath(tex, displayMode = true) {
  return katex.renderToString(tex, {
    output: 'mathml',
    displayMode,
    throwOnError: false,
  });
}

function logoSvg(size = 28) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:block;flex-shrink:0;">
    <rect width="24" height="24" rx="5.5" fill="#C62828"/>
    <path d="M5 16.8V7.2h2.2l2.6 4.4 2.6-4.4h2.2v9.6h-2v-6.1l-2.8 4.4h-.1l-2.8-4.4v6.1H5z" fill="#FFFFFF"/>
    <path d="M18.3 7.4v6.7l-1.9-1.9-1.2 1.2 4 4 4-4-1.2-1.2-1.9 1.9V7.4h-1.8z" fill="#FFFFFF"/>
  </svg>`;
}

const COMMON_FONT_STACK = `Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`;
const MONO_FONT_STACK = `'SF Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;

function slideShell({
  theme = 'warm', // 'warm' | 'dark'
  tagText = '',
  headline,
  subtitle,
  headlineSize = 60,
  subtitleSize = 28,
  bodyHtml,
}) {
  const isDark = theme === 'dark';
  const bg = isDark ? '#111318' : '#FAF9F6';
  const headlineColor = isDark ? '#FFFFFF' : '#111318';
  const subtitleColor = isDark ? '#CBD5E1' : '#4B5563';
  const tagBg = isDark ? '#1E222B' : '#FFFFFF';
  const tagBorder = isDark ? '#333A48' : '#E2DFD7';
  const tagTextColor = isDark ? '#F3F4F6' : '#111318';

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
      font-family: ${COMMON_FONT_STACK};
      color: ${headlineColor};
      -webkit-font-smoothing: antialiased;
    }
    .canvas {
      position: relative;
      width: 1280px;
      height: 800px;
      padding: 28px 44px 32px;
      display: flex;
      flex-direction: column;
      gap: 20px;
      background: ${
        isDark
          ? 'radial-gradient(circle at 14% 10%, rgba(198, 40, 40, 0.14), transparent 38%), radial-gradient(circle at 86% 18%, rgba(37, 99, 235, 0.12), transparent 42%), #111318'
          : 'radial-gradient(circle at 90% 8%, rgba(37, 99, 235, 0.05), transparent 36%), radial-gradient(circle at 12% 14%, rgba(198, 40, 40, 0.05), transparent 36%), #FAF9F6'
      };
    }
    .hero-top {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .top-pill {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      padding: 5px 14px 5px 7px;
      border-radius: 999px;
      background: ${tagBg};
      border: 1.5px solid ${tagBorder};
      font-size: 15px;
      font-weight: 700;
      color: ${tagTextColor};
      letter-spacing: -0.01em;
      box-shadow: 0 2px 10px rgba(0, 0, 0, ${isDark ? '0.28' : '0.05'});
    }
    .headline {
      font-size: ${headlineSize}px;
      font-weight: 850;
      line-height: 1.07;
      letter-spacing: -0.032em;
      color: ${headlineColor};
    }
    .subtitle {
      font-size: ${subtitleSize}px;
      font-weight: 500;
      line-height: 1.24;
      color: ${subtitleColor};
      letter-spacing: -0.012em;
    }
    .stage {
      flex: 1;
      min-height: 0;
      display: flex;
      align-items: stretch;
    }
    math {
      font-family: "Cambria Math", "STIX Two Math", "Latin Modern Math", "Times New Roman", serif;
      font-size: 22px;
      color: #111318;
    }
  </style>
</head>
<body>
  <div class="canvas">
    <div class="hero-top">
      ${tagText ? `<div class="top-pill">${logoSvg(22)}<span>${tagText}</span></div>` : ''}
      <h1 class="headline">${headline}</h1>
      <p class="subtitle">${subtitle}</p>
    </div>
    <div class="stage">
      ${bodyHtml}
    </div>
  </div>
</body>
</html>`;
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
      background: #111318;
      font-family: ${COMMON_FONT_STACK};
      -webkit-font-smoothing: antialiased;
    }
    .tile {
      position: relative;
      width: 440px;
      height: 280px;
      background:
        radial-gradient(circle at 22% 38%, rgba(229, 57, 53, 0.16), transparent 46%),
        radial-gradient(circle at 80% 45%, rgba(37, 99, 235, 0.16), transparent 48%),
        #111318;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 18px 18px 14px;
    }
    .cards-stage {
      position: relative;
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .raw-card {
      position: absolute;
      left: 6px;
      top: 14px;
      width: 192px;
      background: #1B1F29;
      border: 1px solid #303748;
      border-radius: 11px;
      padding: 13px 12px 14px;
      transform: rotate(-3deg);
      box-shadow: 0 12px 26px rgba(0, 0, 0, 0.45);
      z-index: 1;
    }
    .card-kicker {
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #9CA3AF;
      margin-bottom: 8px;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .dot-red {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #FF514B;
    }
    .raw-code {
      font-family: ${MONO_FONT_STACK};
      font-size: 10.3px;
      line-height: 1.55;
      color: #E5E7EB;
      white-space: pre;
    }
    .tok-sym {
      color: #FF6B66;
      font-weight: 700;
    }
    .tok-dim {
      color: #94A3B8;
    }
    .arrow-bridge {
      position: absolute;
      left: 144px;
      top: 126px;
      z-index: 3;
      display: flex;
      align-items: center;
      gap: 0;
      filter: drop-shadow(0 6px 14px rgba(198, 40, 40, 0.55));
    }
    .arrow-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 8px 4px 4px;
      border-radius: 999px;
      background: linear-gradient(135deg, #C62828, #FF514B);
      border: 1.5px solid rgba(255, 255, 255, 0.3);
    }
    .doc-card {
      position: absolute;
      right: 6px;
      top: 12px;
      width: 204px;
      background: #FFFFFF;
      border: 1px solid #E5E7EB;
      border-radius: 12px;
      padding: 13px 14px 14px;
      box-shadow: 0 18px 36px rgba(0, 0, 0, 0.55);
      z-index: 2;
      color: #111318;
    }
    .doc-title {
      font-size: 17px;
      font-weight: 850;
      letter-spacing: -0.025em;
      color: #111318;
      margin-bottom: 7px;
    }
    .doc-rev {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: #ECFDF3;
      border: 1px solid #BBF7D0;
      color: #15803D;
      font-size: 11.5px;
      font-weight: 750;
      padding: 4px 8px;
      border-radius: 6px;
      margin-bottom: 10px;
    }
    .doc-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11.5px;
      border-radius: 6px;
      overflow: hidden;
      border: 1px solid #DCE3EE;
    }
    .doc-table th {
      background: #2563EB;
      color: #FFFFFF;
      font-weight: 700;
      text-align: left;
      padding: 6px 9px;
    }
    .doc-table th:last-child,
    .doc-table td:last-child {
      text-align: right;
    }
    .doc-table td {
      padding: 7px 9px;
      color: #111318;
      font-weight: 650;
      background: #FFFFFF;
    }
    .growth-pos {
      color: #16A36A;
      font-weight: 800;
    }
    .bottom-caption {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding-top: 6px;
      border-top: 1px solid rgba(255, 255, 255, 0.09);
      color: #F8FAFC;
      font-size: 13.5px;
      font-weight: 750;
      letter-spacing: -0.01em;
    }
    .caption-accent {
      color: #FF6B66;
    }
  </style>
</head>
<body>
  <div class="tile">
    <div class="cards-stage">
      <div class="raw-card">
        <div class="card-kicker"><span class="dot-red"></span>RAW MARKDOWN</div>
        <div class="raw-code"><span class="tok-sym">##</span> Sales Report
<span class="tok-sym">**</span>Revenue:<span class="tok-sym">**</span> $24,500
<span class="tok-dim">|</span> Region <span class="tok-dim">|</span> Growth <span class="tok-dim">|</span>
<span class="tok-dim">|--------|--------|</span>
<span class="tok-dim">|</span> USA    <span class="tok-dim">|</span> +24%   <span class="tok-dim">|</span></div>
      </div>

      <div class="arrow-bridge">
        <div class="arrow-badge">
          ${logoSvg(24)}
          <svg width="26" height="18" viewBox="0 0 26 18" fill="none">
            <path d="M2 9h19M15 3l6 6-6 6" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
      </div>

      <div class="doc-card">
        <div class="doc-title">Sales Report</div>
        <div class="doc-rev">Revenue: $24,500</div>
        <table class="doc-table">
          <thead>
            <tr><th>Region</th><th>Growth</th></tr>
          </thead>
          <tbody>
            <tr><td>USA</td><td class="growth-pos">+24%</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="bottom-caption">
      <span>AI &amp; Markdown</span>
      <span class="caption-accent">→</span>
      <span>Docs, Word &amp; PDF</span>
    </div>
  </div>
</body>
</html>`;
}

function buildScreenshot1Html() {
  const renderedEq = renderMath('R = \\frac{\\sum_{i=1}^{n} w_i x_i}{\\sum_{i=1}^{n} w_i}');

  const bodyHtml = `
    <div style="width:100%;display:flex;align-items:stretch;gap:20px;">
      <!-- LEFT: Raw AI Response (38%) -->
      <div style="width:39%;background:#181B22;border:1.5px solid #2C3240;border-radius:16px;padding:20px 22px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 12px 32px rgba(17,19,24,0.14);">
        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #2A303D;">
            <span style="font-size:13px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#9CA3AF;">Raw AI Response</span>
            <span style="font-size:12px;font-weight:700;padding:3px 9px;border-radius:6px;background:rgba(255,81,75,0.16);color:#FF7B77;border:1px solid rgba(255,81,75,0.35);">4 formatting issues</span>
          </div>

          <div style="font-family:${MONO_FONT_STACK};font-size:15.5px;line-height:1.72;color:#E5E7EB;">
            <div><span style="color:#FF6B66;border-bottom:2px solid #FF514B;font-weight:700;">###</span> Q4 Executive Summary</div>
            <div style="margin-top:8px;"><span style="color:#FF6B66;border-bottom:2px solid #FF514B;">**</span>Important:<span style="color:#FF6B66;border-bottom:2px solid #FF514B;">**</span> Revenue grew by 24% across enterprise accounts.</div>
            <div style="margin-top:6px;"><span style="background:rgba(255,81,75,0.18);color:#FF8B87;border-bottom:2px solid #FF514B;padding:1px 4px;border-radius:4px;">:contentReference[oaicite:0]{index=0}</span></div>
            <div style="margin-top:12px;color:#CBD5E1;">| Region | Q4 | Growth |</div>
            <div><span style="color:#FF6B66;border-bottom:2px solid #FF514B;">|---|---|---|</span></div>
            <div style="color:#CBD5E1;">| North America | $1.4M | +24% |</div>
            <div style="color:#CBD5E1;">| Europe | $890K | +19% |</div>
            <div style="margin-top:14px;color:#93C5FD;border-bottom:2px solid #FF514B;display:inline-block;padding-bottom:2px;">$$R = \\frac{\\sum w_i x_i}{\\sum w_i}$$</div>
          </div>
        </div>

        <div style="margin-top:14px;padding-top:10px;border-top:1px solid #2A303D;font-size:13px;color:#94A3B8;display:flex;align-items:center;gap:8px;">
          <span style="color:#FF514B;font-weight:800;">✕</span>
          <span>Raw stars, pipe tables &amp; citation tokens</span>
        </div>
      </div>

      <!-- CENTER: Paste AI -> Clean Pill (10%) -->
      <div style="width:10%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;">
        <div style="background:linear-gradient(145deg,#C62828,#FF514B);color:#FFFFFF;border-radius:16px;padding:16px 10px;width:100%;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;box-shadow:0 12px 26px rgba(198,40,40,0.34);border:1.5px solid rgba(255,255,255,0.2);">
          ${logoSvg(30)}
          <div style="font-size:15px;font-weight:800;line-height:1.15;">Paste AI</div>
          <svg width="32" height="22" viewBox="0 0 32 22" fill="none">
            <path d="M3 11h24M20 4l7 7-7 7" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <div style="font-size:15px;font-weight:800;line-height:1.15;">Clean</div>
        </div>
      </div>

      <!-- RIGHT: Ready Document (51%) -->
      <div style="width:51%;background:#FFFFFF;border:1.5px solid #DCD9D0;border-radius:16px;padding:24px 28px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 16px 40px rgba(17,19,24,0.1);">
        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #ECEAE3;">
            <span style="font-size:13px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#6B7280;">Ready Document</span>
            <span style="font-size:13px;font-weight:750;padding:4px 11px;border-radius:999px;background:#ECFDF3;color:#15803D;border:1px solid #BBF7D0;">✓ Clean Rich Text</span>
          </div>

          <h2 style="font-size:26px;font-weight:850;color:#111318;letter-spacing:-0.025em;margin-bottom:10px;">Q4 Executive Summary</h2>
          <p style="font-size:16.5px;line-height:1.5;color:#1F2937;margin-bottom:16px;">
            <strong style="color:#111318;">Important:</strong> Revenue grew by 24% across enterprise accounts.
          </p>

          <table style="width:100%;border-collapse:collapse;font-size:15.5px;border:1px solid #DBE4F0;border-radius:10px;overflow:hidden;margin-bottom:16px;">
            <thead>
              <tr style="background:#2563EB;color:#FFFFFF;">
                <th style="text-align:left;padding:10px 14px;font-weight:700;">Region</th>
                <th style="text-align:right;padding:10px 14px;font-weight:700;">Q4 Revenue</th>
                <th style="text-align:right;padding:10px 14px;font-weight:700;">Growth</th>
              </tr>
            </thead>
            <tbody>
              <tr style="border-bottom:1px solid #E5E7EB;">
                <td style="padding:10px 14px;font-weight:600;color:#111318;">North America</td>
                <td style="padding:10px 14px;text-align:right;color:#111318;font-weight:600;">$1.4M</td>
                <td style="padding:10px 14px;text-align:right;color:#16A36A;font-weight:800;">+24%</td>
              </tr>
              <tr>
                <td style="padding:10px 14px;font-weight:600;color:#111318;">Europe</td>
                <td style="padding:10px 14px;text-align:right;color:#111318;font-weight:600;">$890K</td>
                <td style="padding:10px 14px;text-align:right;color:#16A36A;font-weight:800;">+19%</td>
              </tr>
            </tbody>
          </table>

          <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:12px 16px;display:flex;align-items:center;justify-content:center;">
            ${renderedEq}
          </div>
        </div>

        <div style="margin-top:14px;background:#ECFDF3;border:1.5px solid #86EFAC;border-radius:10px;padding:10px 16px;display:flex;align-items:center;justify-content:center;gap:8px;font-size:15.5px;font-weight:800;color:#15803D;">
          <span>✓</span>
          <span>0 formatting errors · Ready for Docs &amp; Word</span>
        </div>
      </div>
    </div>`;

  return slideShell({
    theme: 'warm',
    tagText: '1-Click AI & Markdown Cleaner',
    headline: 'No More Broken Formatting',
    subtitle: 'Remove stray symbols, AI markup and formatting errors in one click.',
    headlineSize: 62,
    subtitleSize: 28,
    bodyHtml,
  });
}

function buildScreenshot2Html() {
  const eqHtml = renderMath('\\text{ROI} = \\frac{\\text{Net Return} \\;-\\; \\text{Ad Spend}}{\\text{Ad Spend}} \\times 100\\%');

  const bodyHtml = `
    <div style="width:100%;display:flex;align-items:stretch;gap:22px;">
      <!-- LEFT: AI Chat Answer (34%) -->
      <div style="width:34%;background:#181B22;border:1.5px solid #2C3240;border-radius:16px;padding:20px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 14px 32px rgba(17,19,24,0.16);color:#E5E7EB;">
        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #2A303D;">
            <span style="font-size:13px;font-weight:800;color:#FFFFFF;background:#262B36;padding:4px 10px;border-radius:7px;border:1px solid #3A4252;">ChatGPT / Claude</span>
            <span style="font-size:12.5px;color:#9CA3AF;font-weight:600;">AI Chat Output</span>
          </div>

          <div style="font-size:16px;font-weight:800;color:#FFFFFF;margin-bottom:8px;">Q4 Sales &amp; Marketing Report</div>
          <div style="font-size:13.5px;line-height:1.5;color:#CBD5E1;margin-bottom:12px;">
            Quarterly demand accelerated across enterprise and mid-market cohorts.
          </div>

          <div style="font-family:${MONO_FONT_STACK};font-size:12.5px;line-height:1.55;background:#111318;border:1px solid #2A303D;border-radius:10px;padding:11px 12px;color:#CBD5E1;margin-bottom:14px;">
            <div style="color:#93C5FD;font-weight:700;">| Region | Revenue | Growth |</div>
            <div style="color:#64748B;">|---|---|---|</div>
            <div>| N. America | $1.40M | +24% |</div>
            <div>| Europe | $890K | +19% |</div>
            <div>| APAC | $640K | +31% |</div>
          </div>

          <div style="font-size:13.5px;font-weight:750;color:#F3F4F6;margin-bottom:6px;">Key Recommendations</div>
          <ul style="padding-left:18px;font-size:13px;line-height:1.55;color:#CBD5E1;">
            <li>Expand enterprise outreach in Q1</li>
            <li>Reallocate 15% budget to APAC</li>
            <li>Standardize weekly KPI reviews</li>
          </ul>
        </div>

        <div style="margin-top:12px;padding:9px 12px;background:#222631;border-radius:10px;font-size:13px;font-weight:700;color:#E5E7EB;text-align:center;border:1px solid #343B4B;">
          Paste into Studio → Export Clean Docs
        </div>
      </div>

      <!-- RIGHT: Large Google Docs Ready Sheet (66%) -->
      <div style="width:66%;background:#FFFFFF;border:1.5px solid #D5D2C8;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 18px 42px rgba(17,19,24,0.12);">
        <!-- Studio + Google Docs action bar -->
        <div style="background:#F8FAFC;border-bottom:1.5px solid #E2E8F0;padding:12px 18px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div style="display:flex;align-items:center;gap:9px;white-space:nowrap;">
            ${logoSvg(24)}
            <span style="font-size:15px;font-weight:800;color:#111318;">Google Docs</span>
          </div>

          <div style="display:flex;align-items:center;gap:9px;">
            <div style="background:#ECFDF3;border:1px solid #86EFAC;color:#15803D;padding:7px 12px;border-radius:8px;font-size:13px;font-weight:800;white-space:nowrap;">
              ✓ Copied — Cmd+V in Docs
            </div>
            <div style="background:#C62828;color:#FFFFFF;padding:8px 14px;border-radius:8px;font-size:13.5px;font-weight:800;white-space:nowrap;box-shadow:0 4px 12px rgba(198,40,40,0.3);">
              Copy for Google Docs / Word
            </div>
          </div>
        </div>

        <!-- Formatted Document Body -->
        <div style="padding:20px 28px 22px;flex:1;display:flex;flex-direction:column;justify-content:space-between;">
          <div>
            <h2 style="font-size:26px;font-weight:850;color:#111318;letter-spacing:-0.025em;margin-bottom:6px;">Q4 Sales &amp; Marketing Report</h2>
            <p style="font-size:15px;color:#374151;line-height:1.45;margin-bottom:14px;">
              Quarterly demand accelerated across enterprise and mid-market cohorts, lifting overall ROI.
            </p>

            <table style="width:100%;border-collapse:collapse;font-size:14.5px;border:1px solid #DBE4F0;border-radius:8px;overflow:hidden;margin-bottom:14px;">
              <thead>
                <tr style="background:#2563EB;color:#FFFFFF;">
                  <th style="text-align:left;padding:9px 14px;font-weight:700;">Region</th>
                  <th style="text-align:right;padding:9px 14px;font-weight:700;">Q4 Revenue</th>
                  <th style="text-align:right;padding:9px 14px;font-weight:700;">YoY Growth</th>
                </tr>
              </thead>
              <tbody>
                <tr style="border-bottom:1px solid #E5E7EB;">
                  <td style="padding:8px 14px;font-weight:650;color:#111318;">North America</td>
                  <td style="padding:8px 14px;text-align:right;font-weight:600;">$1,400,000</td>
                  <td style="padding:8px 14px;text-align:right;color:#16A36A;font-weight:800;">+24%</td>
                </tr>
                <tr style="border-bottom:1px solid #E5E7EB;background:#F8FAFC;">
                  <td style="padding:8px 14px;font-weight:650;color:#111318;">Europe</td>
                  <td style="padding:8px 14px;text-align:right;font-weight:600;">$890,000</td>
                  <td style="padding:8px 14px;text-align:right;color:#16A36A;font-weight:800;">+19%</td>
                </tr>
                <tr>
                  <td style="padding:8px 14px;font-weight:650;color:#111318;">APAC</td>
                  <td style="padding:8px 14px;text-align:right;font-weight:600;">$640,000</td>
                  <td style="padding:8px 14px;text-align:right;color:#16A36A;font-weight:800;">+31%</td>
                </tr>
              </tbody>
            </table>

            <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:10px 14px;margin-bottom:14px;display:flex;justify-content:center;">
              ${eqHtml}
            </div>

            <div style="font-size:15.5px;font-weight:800;color:#111318;margin-bottom:6px;">Recommendations</div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
              <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:8px 11px;font-size:13.5px;font-weight:600;color:#1F2937;">1. Expand Q1 enterprise outreach</div>
              <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:8px 11px;font-size:13.5px;font-weight:600;color:#1F2937;">2. Boost APAC partner budget</div>
              <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:8px 11px;font-size:13.5px;font-weight:600;color:#1F2937;">3. Ship weekly KPI summaries</div>
            </div>
          </div>
        </div>
      </div>
    </div>`;

  return slideShell({
    theme: 'warm',
    headline: 'Copy AI Answers to Google Docs',
    subtitle: 'Keep tables, headings and equations intact.',
    headlineSize: 60,
    subtitleSize: 28,
    bodyHtml,
  });
}

function buildScreenshot3Html() {
  const sigmaEq = renderMath('\\sigma = \\sqrt{\\frac{1}{N}\\sum_{i=1}^{N}(x_i - \\mu)^2}');
  const integralEq = renderMath('\\int_{0}^{\\infty} e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}');

  const bodyHtml = `
    <div style="width:100%;display:flex;align-items:stretch;gap:22px;">
      <!-- LEFT: LaTeX Input + Download Word CTA (40%) -->
      <div style="width:40%;background:#181B22;border:1.5px solid #2C3240;border-radius:16px;padding:22px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 14px 34px rgba(17,19,24,0.16);">
        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #2A303D;">
            <span style="font-size:13px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#9CA3AF;">Markdown &amp; LaTeX Input</span>
            <span style="font-size:12.5px;font-weight:700;color:#93C5FD;background:#1E293B;padding:3px 9px;border-radius:6px;">.md → .docx</span>
          </div>

          <div style="font-family:${MONO_FONT_STACK};font-size:15px;line-height:1.72;color:#E5E7EB;">
            <div style="color:#93C5FD;font-weight:700;"># Statistical Analysis Report</div>
            <div style="margin-top:12px;color:#CBD5E1;">Population standard deviation:</div>
            <div style="margin-top:7px;background:#111318;border:1px solid #2D3546;border-radius:9px;padding:12px 14px;color:#FCA5A5;">
              $$\\sigma = \\sqrt{\\frac{1}{N}\\sum_{i=1}^{N}(x_i - \\mu)^2}$$
            </div>
            <div style="margin-top:14px;color:#CBD5E1;">Gaussian integral verification:</div>
            <div style="margin-top:7px;background:#111318;border:1px solid #2D3546;border-radius:9px;padding:12px 14px;color:#FCA5A5;">
              $$\\int_{0}^{\\infty} e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}$$
            </div>
            <div style="margin-top:14px;color:#94A3B8;font-size:13.5px;">- Converted to native editable Word math</div>
            <div style="color:#94A3B8;font-size:13.5px;">- Sharp at any zoom level &amp; print DPI</div>
          </div>
        </div>

        <div style="margin-top:16px;background:#C62828;color:#FFFFFF;border-radius:12px;padding:14px 18px;display:flex;align-items:center;justify-content:center;gap:10px;font-size:17px;font-weight:800;box-shadow:0 8px 22px rgba(198,40,40,0.34);">
          ${logoSvg(24)}
          <span>Download Word (.docx)</span>
        </div>
      </div>

      <!-- RIGHT: Stylized Word Window with Active Equation Frame (60%) -->
      <div style="width:60%;background:#FFFFFF;border:1.5px solid #CBD5E1;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 18px 44px rgba(17,19,24,0.14);">
        <!-- Classic Word Top Blue Bar -->
        <div style="background:#2B579A;color:#FFFFFF;padding:11px 18px;display:flex;align-items:center;justify-content:space-between;">
          <div style="display:flex;align-items:center;gap:10px;">
            <div style="width:26px;height:26px;border-radius:6px;background:#FFFFFF;color:#2B579A;font-weight:900;font-size:15px;display:flex;align-items:center;justify-content:center;">W</div>
            <span style="font-size:15px;font-weight:750;letter-spacing:-0.01em;">Statistical Analysis Report.docx</span>
          </div>
          <span style="font-size:12.5px;font-weight:700;background:rgba(255,255,255,0.18);padding:4px 10px;border-radius:6px;">Equation Editor Active</span>
        </div>

        <!-- Subtle Word Ribbon Bar -->
        <div style="background:#F3F4F6;border-bottom:1px solid #E2E8F0;padding:8px 18px;display:flex;align-items:center;gap:18px;font-size:13px;font-weight:650;color:#4B5563;">
          <span>Home</span>
          <span>Insert</span>
          <span>Layout</span>
          <span style="color:#2563EB;border-bottom:2.5px solid #2563EB;padding-bottom:3px;font-weight:800;">Equation</span>
          <span style="margin-left:auto;font-family:serif;font-size:14px;color:#1E293B;background:#FFFFFF;border:1px solid #CBD5E1;border-radius:5px;padding:2px 9px;">π   √x   ∑   ∫</span>
        </div>

        <!-- Word Paper Area -->
        <div style="flex:1;background:#EEF2F6;padding:22px 26px;display:flex;align-items:stretch;">
          <div style="width:100%;background:#FFFFFF;border:1px solid #D5DCE4;border-radius:8px;padding:24px 30px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 6px 20px rgba(15,23,42,0.06);">
            <div>
              <h2 style="font-size:25px;font-weight:850;color:#111318;letter-spacing:-0.02em;margin-bottom:8px;">Statistical Analysis Report</h2>
              <p style="font-size:15.5px;color:#374151;margin-bottom:16px;">Population standard deviation across sample measurements:</p>

              <!-- Active Editable Word Equation Selection Frame -->
              <div style="position:relative;border:2px solid #2563EB;background:#F8FBFF;border-radius:6px;padding:22px 24px 18px;display:flex;align-items:center;justify-content:center;margin-bottom:20px;">
                <span style="position:absolute;top:-12px;right:12px;background:#2563EB;color:#FFFFFF;font-size:12.5px;font-weight:800;padding:3px 11px;border-radius:999px;box-shadow:0 3px 10px rgba(37,99,235,0.28);">
                  Native Editable Word Equation
                </span>
                <!-- Resize handles -->
                <span style="position:absolute;top:-5px;left:-5px;width:9px;height:9px;background:#FFFFFF;border:2px solid #2563EB;border-radius:2px;"></span>
                <span style="position:absolute;bottom:-5px;left:-5px;width:9px;height:9px;background:#FFFFFF;border:2px solid #2563EB;border-radius:2px;"></span>
                <span style="position:absolute;bottom:-5px;right:-5px;width:9px;height:9px;background:#FFFFFF;border:2px solid #2563EB;border-radius:2px;"></span>
                <div style="transform:scale(1.18);">${sigmaEq}</div>
              </div>

              <p style="font-size:15.5px;color:#374151;margin-bottom:10px;">Gaussian integral verification:</p>
              <div style="border:1px solid #E2E8F0;background:#F8FAFC;border-radius:6px;padding:12px 18px;display:flex;justify-content:center;">
                <div style="transform:scale(1.06);">${integralEq}</div>
              </div>
            </div>

            <div style="font-size:13.5px;color:#16A36A;font-weight:750;display:flex;align-items:center;gap:8px;padding-top:10px;border-top:1px solid #F1F5F9;">
              <span>✓</span>
              <span>Click any symbol in Microsoft Word to edit — not a blurry screenshot</span>
            </div>
          </div>
        </div>
      </div>
    </div>`;

  return slideShell({
    theme: 'warm',
    headline: 'Equations You Can Edit in Word',
    subtitle: 'Turn LaTeX into native Word equations.',
    headlineSize: 60,
    subtitleSize: 28,
    bodyHtml,
  });
}

function buildScreenshot4Html() {
  const mermaidSvg = `
    <svg width="100%" height="88" viewBox="0 0 540 88" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="6" y="14" width="144" height="58" rx="10" fill="#EFF6FF" stroke="#2563EB" stroke-width="2"/>
      <text x="78" y="40" text-anchor="middle" fill="#1E3A8A" font-family="${COMMON_FONT_STACK}" font-size="14" font-weight="800">AI Chat / .md</text>
      <text x="78" y="58" text-anchor="middle" fill="#3B82F6" font-family="${COMMON_FONT_STACK}" font-size="11.5" font-weight="600">Tables + Charts</text>

      <path d="M154 43h38M185 36l8 7-8 7" stroke="#2563EB" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>

      <rect x="198" y="14" width="144" height="58" rx="10" fill="#F8FAFC" stroke="#475569" stroke-width="2"/>
      <text x="270" y="40" text-anchor="middle" fill="#111318" font-family="${COMMON_FONT_STACK}" font-size="14" font-weight="800">Local Engine</text>
      <text x="270" y="58" text-anchor="middle" fill="#475569" font-family="${COMMON_FONT_STACK}" font-size="11.5" font-weight="600">Smart Page Flow</text>

      <path d="M346 43h38M377 36l8 7-8 7" stroke="#16A36A" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>

      <rect x="390" y="14" width="144" height="58" rx="10" fill="#ECFDF3" stroke="#16A36A" stroke-width="2"/>
      <text x="462" y="40" text-anchor="middle" fill="#14532D" font-family="${COMMON_FONT_STACK}" font-size="14" font-weight="800">Clean PDF</text>
      <text x="462" y="58" text-anchor="middle" fill="#15803D" font-family="${COMMON_FONT_STACK}" font-size="11.5" font-weight="600">0 Sliced Blocks</text>
    </svg>`;

  const bodyHtml = `
    <div style="width:100%;display:flex;align-items:stretch;gap:22px;">
      <!-- LEFT: Muted Broken Standard Browser Print (43%) -->
      <div style="width:43%;background:#EDEBE4;border:1.5px solid #D5D2C8;border-radius:16px;padding:18px 20px;display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <span style="display:inline-flex;align-items:center;gap:7px;background:#FEE2E2;border:1.5px solid #FCA5A5;color:#B91C1C;padding:6px 13px;border-radius:999px;font-size:14.5px;font-weight:800;">
            ✕ Standard Browser Print
          </span>
          <span style="font-size:12.5px;font-weight:700;color:#6B7280;">Cut tables &amp; URL headers</span>
        </div>

        <!-- Broken Page 1 -->
        <div style="background:#FAF9F7;border:1px solid #CBD5E1;border-radius:8px;padding:10px 16px 0;opacity:0.88;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.06);">
          <div style="display:flex;justify-content:space-between;font-family:${MONO_FONT_STACK};font-size:10.5px;color:#94A3B8;border-bottom:1px solid #E2E8F0;padding-bottom:5px;margin-bottom:8px;">
            <span>12/15/2026, 4:12 PM</span>
            <span>https://chatgpt.com/c/98a1-4f2c</span>
          </div>
          <div style="font-size:17px;font-weight:800;color:#334155;margin-bottom:8px;">Q4 Financial Summary</div>
          <table style="width:100%;border-collapse:collapse;font-size:13px;color:#475569;border:1px solid #CBD5E1;">
            <tr style="background:#E2E8F0;">
              <th style="text-align:left;padding:6px 10px;">Metric</th>
              <th style="text-align:right;padding:6px 10px;">Q3</th>
              <th style="text-align:right;padding:6px 10px;">Q4</th>
            </tr>
            <tr style="border-top:1px solid #E2E8F0;">
              <td style="padding:6px 10px;">Gross Revenue</td>
              <td style="padding:6px 10px;text-align:right;">$2.1M</td>
              <td style="padding:6px 10px;text-align:right;">$2.9M</td>
            </tr>
            <tr style="border-top:1px solid #E2E8F0;">
              <td style="padding:6px 10px;color:#94A3B8;">Operating Margin (row sliced)</td>
              <td style="padding:6px 10px;text-align:right;color:#94A3B8;">18.4%</td>
              <td style="padding:6px 10px;text-align:right;color:#94A3B8;">22.1%</td>
            </tr>
          </table>
          <div style="height:6px;background:repeating-linear-gradient(90deg,#EF4444 0 10px,transparent 10px 18px);margin-top:4px;"></div>
        </div>

        <!-- Awkward Break Indicator -->
        <div style="display:flex;align-items:center;justify-content:center;gap:8px;font-size:12.5px;font-weight:800;color:#DC2626;letter-spacing:0.04em;">
          <span>▲ PAGE 1 SLICED TABLE &amp; DIAGRAM ▼</span>
        </div>

        <!-- Broken Page 2 -->
        <div style="background:#FAF9F7;border:1px solid #CBD5E1;border-radius:8px;padding:0 16px 12px;opacity:0.88;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.06);flex:1;display:flex;flex-direction:column;justify-content:space-between;">
          <div>
            <div style="height:6px;background:repeating-linear-gradient(90deg,#EF4444 0 10px,transparent 10px 18px);margin-bottom:8px;"></div>
            <div style="display:flex;justify-content:space-between;font-size:13px;color:#64748B;border-bottom:1px solid #E2E8F0;padding-bottom:6px;margin-bottom:10px;">
              <span>Net Cash Flow (orphan row)</span>
              <span>$610K</span>
            </div>
            <!-- Half-clipped SVG box -->
            <div style="border:1.5px dashed #FCA5A5;border-radius:8px;padding:8px 12px;background:#FFF5F5;display:flex;align-items:center;justify-content:space-between;color:#B91C1C;font-size:13px;font-weight:700;">
              <span>[ Diagram split across pages ]</span>
              <span>Broken Flow ✕</span>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;font-family:${MONO_FONT_STACK};font-size:10.5px;color:#94A3B8;padding-top:6px;">
            <span>about:blank</span>
            <span>2/2</span>
          </div>
        </div>
      </div>

      <!-- RIGHT: Bright Seamless Single-Page Continuous PDF (57%) -->
      <div style="width:57%;background:#FFFFFF;border:2px solid #16A36A;border-radius:16px;padding:18px 24px 20px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 18px 44px rgba(22,163,106,0.14);">
        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
            <span style="display:inline-flex;align-items:center;gap:8px;background:#ECFDF3;border:1.5px solid #86EFAC;color:#15803D;padding:6px 14px;border-radius:999px;font-size:15px;font-weight:800;">
              ✓ Single-Page Continuous PDF
            </span>
            <span style="display:inline-flex;align-items:center;gap:7px;font-size:13.5px;font-weight:750;color:#334155;">
              ${logoSvg(20)}
              <span>Zero URLs · Clean Margins</span>
            </span>
          </div>

          <h2 style="font-size:25px;font-weight:850;color:#111318;letter-spacing:-0.025em;margin-bottom:6px;">Q4 Financial &amp; Pipeline Summary</h2>
          <p style="font-size:14.5px;color:#475569;margin-bottom:12px;">All metrics, tables, and diagrams remain intact on one continuous page.</p>

          <table style="width:100%;border-collapse:collapse;font-size:14.5px;border:1px solid #DBE4F0;border-radius:9px;overflow:hidden;margin-bottom:14px;">
            <thead>
              <tr style="background:#2563EB;color:#FFFFFF;">
                <th style="text-align:left;padding:9px 14px;font-weight:700;">Financial Metric</th>
                <th style="text-align:right;padding:9px 14px;font-weight:700;">Q3</th>
                <th style="text-align:right;padding:9px 14px;font-weight:700;">Q4</th>
                <th style="text-align:right;padding:9px 14px;font-weight:700;">Delta</th>
              </tr>
            </thead>
            <tbody>
              <tr style="border-bottom:1px solid #E5E7EB;">
                <td style="padding:8px 14px;font-weight:650;color:#111318;">Gross Revenue</td>
                <td style="padding:8px 14px;text-align:right;">$2.10M</td>
                <td style="padding:8px 14px;text-align:right;font-weight:700;">$2.93M</td>
                <td style="padding:8px 14px;text-align:right;color:#16A36A;font-weight:800;">+39%</td>
              </tr>
              <tr style="border-bottom:1px solid #E5E7EB;background:#F8FAFC;">
                <td style="padding:8px 14px;font-weight:650;color:#111318;">Operating Margin</td>
                <td style="padding:8px 14px;text-align:right;">18.4%</td>
                <td style="padding:8px 14px;text-align:right;font-weight:700;">22.1%</td>
                <td style="padding:8px 14px;text-align:right;color:#16A36A;font-weight:800;">+3.7 pt</td>
              </tr>
              <tr>
                <td style="padding:8px 14px;font-weight:650;color:#111318;">Net Cash Flow</td>
                <td style="padding:8px 14px;text-align:right;">$420K</td>
                <td style="padding:8px 14px;text-align:right;font-weight:700;">$610K</td>
                <td style="padding:8px 14px;text-align:right;color:#16A36A;font-weight:800;">+45%</td>
              </tr>
            </tbody>
          </table>

          <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:12px 14px;">
            <div style="font-size:12px;font-weight:800;letter-spacing:0.05em;text-transform:uppercase;color:#64748B;margin-bottom:4px;">Rendering Pipeline</div>
            ${mermaidSvg}
          </div>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;padding-top:10px;border-top:1px solid #E2E8F0;font-size:13px;font-weight:700;color:#64748B;">
          <span>Executive Report · 100% Local PDF</span>
          <span style="color:#111318;">Page 1 of 1</span>
        </div>
      </div>
    </div>`;

  return slideShell({
    theme: 'warm',
    headline: 'PDFs Without Awkward Page Breaks',
    subtitle: 'Export clean multi-page reports or seamless Single-Page PDFs.',
    headlineSize: 58,
    subtitleSize: 28,
    bodyHtml,
  });
}

function buildScreenshot5Html() {
  const files = [
    {
      name: '01-Introduction.md',
      preview: 'Executive goals & 2026 strategy scope',
      snippet: '# 1. Introduction — Consolidated goals...',
      lines: '14 lines',
    },
    {
      name: '02-Market-Research.md',
      preview: 'Regional growth benchmarks & table',
      snippet: '| North America | 4,820 | +24% |',
      lines: '28 lines',
    },
    {
      name: '03-Conclusion.md',
      preview: 'Next-quarter priorities & checklist',
      snippet: '- [x] Standardize weekly KPI exports',
      lines: '19 lines',
    },
  ];

  const fileCardsHtml = files
    .map(
      (f) => `
      <div style="background:#FFFFFF;border:1.5px solid #DCD9D0;border-radius:14px;padding:16px 18px;display:flex;align-items:flex-start;gap:14px;box-shadow:0 6px 16px rgba(17,19,24,0.06);">
        <div style="color:#9CA3AF;font-size:16px;font-weight:800;letter-spacing:1px;padding-top:6px;user-select:none;">⋮⋮</div>
        <div style="width:38px;height:38px;border-radius:10px;background:#EFF6FF;border:1px solid #BFDBFE;color:#2563EB;font-family:${MONO_FONT_STACK};font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:2px;">.md</div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="font-size:17px;font-weight:800;color:#111318;letter-spacing:-0.01em;">${f.name}</div>
            <span style="font-size:12px;font-weight:750;color:#6B7280;background:#F3F4F6;padding:3px 9px;border-radius:6px;flex-shrink:0;">${f.lines}</span>
          </div>
          <div style="font-size:13.5px;color:#4B5563;margin-top:2px;">${f.preview}</div>
          <div style="margin-top:7px;font-family:${MONO_FONT_STACK};font-size:12px;color:#64748B;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:6px;padding:4px 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${f.snippet}</div>
        </div>
      </div>`
    )
    .join('');

  const bodyHtml = `
    <div style="width:100%;display:flex;align-items:stretch;gap:22px;">
      <!-- LEFT: 3 Markdown Files + Merge CTA (40%) -->
      <div style="width:40%;display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div style="font-size:13px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#6B7280;padding-left:4px;">
            3 Markdown Files Selected
          </div>
          ${fileCardsHtml}
        </div>

        <div style="display:flex;flex-direction:column;align-items:center;gap:8px;">
          <div style="font-size:13px;font-weight:750;color:#6B7280;display:flex;align-items:center;gap:8px;">
            <span>↓</span>
            <span>Combine chapters, tables &amp; page breaks</span>
            <span>↓</span>
          </div>
          <div style="width:100%;background:linear-gradient(135deg,#C62828,#E53935);color:#FFFFFF;border-radius:14px;padding:16px 20px;display:flex;align-items:center;justify-content:center;gap:12px;font-size:18px;font-weight:850;box-shadow:0 12px 26px rgba(198,40,40,0.34);">
            ${logoSvg(26)}
            <span>Merge into One Document</span>
            <svg width="24" height="18" viewBox="0 0 24 18" fill="none">
              <path d="M2 9h18M14 3l6 6-6 6" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
        </div>
      </div>

      <!-- RIGHT: Unified Annual Strategy Report (60%) -->
      <div style="width:60%;background:#FFFFFF;border:1.5px solid #D5D2C8;border-radius:16px;padding:22px 28px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 18px 42px rgba(17,19,24,0.11);">
        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #ECEAE3;">
            <div style="display:flex;align-items:center;gap:9px;">
              <span style="background:#ECFDF3;border:1px solid #86EFAC;color:#15803D;font-size:13px;font-weight:800;padding:4px 10px;border-radius:999px;">✓ 3 files merged in order</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <span style="font-size:13px;font-weight:750;color:#1E3A8A;background:#EFF6FF;border:1px solid #BFDBFE;padding:4px 10px;border-radius:7px;">Word (.docx)</span>
              <span style="font-size:13px;font-weight:750;color:#111318;background:#F3F4F6;border:1px solid #D1D5DB;padding:4px 10px;border-radius:7px;">Clean PDF</span>
            </div>
          </div>

          <h2 style="font-size:27px;font-weight:850;color:#111318;letter-spacing:-0.025em;margin-bottom:12px;">Annual Strategy Report</h2>

          <div style="margin-bottom:12px;">
            <h3 style="font-size:17px;font-weight:800;color:#2563EB;margin-bottom:4px;">1. Introduction</h3>
            <p style="font-size:14.5px;line-height:1.45;color:#374151;">
              Consolidated product roadmap and go-to-market priorities across our three core operating regions.
            </p>
          </div>

          <div style="margin-bottom:12px;">
            <h3 style="font-size:17px;font-weight:800;color:#2563EB;margin-bottom:6px;">2. Market Research</h3>
            <table style="width:100%;border-collapse:collapse;font-size:14px;border:1px solid #DBE4F0;border-radius:8px;overflow:hidden;">
              <thead>
                <tr style="background:#2563EB;color:#FFFFFF;">
                  <th style="text-align:left;padding:7px 12px;font-weight:700;">Region</th>
                  <th style="text-align:right;padding:7px 12px;font-weight:700;">Active Teams</th>
                  <th style="text-align:right;padding:7px 12px;font-weight:700;">Annual Growth</th>
                </tr>
              </thead>
              <tbody>
                <tr style="border-bottom:1px solid #E5E7EB;">
                  <td style="padding:7px 12px;font-weight:650;">North America</td>
                  <td style="padding:7px 12px;text-align:right;">4,820</td>
                  <td style="padding:7px 12px;text-align:right;color:#16A36A;font-weight:800;">+24%</td>
                </tr>
                <tr style="background:#F8FAFC;">
                  <td style="padding:7px 12px;font-weight:650;">Europe</td>
                  <td style="padding:7px 12px;text-align:right;">3,190</td>
                  <td style="padding:7px 12px;text-align:right;color:#16A36A;font-weight:800;">+19%</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div>
            <h3 style="font-size:17px;font-weight:800;color:#2563EB;margin-bottom:5px;">3. Conclusion</h3>
            <div style="display:flex;gap:14px;font-size:14px;font-weight:650;color:#1F2937;">
              <span>✓ Standardize weekly KPI exports</span>
              <span>✓ Launch Q1 regional onboarding</span>
            </div>
          </div>
        </div>

        <div style="margin-top:10px;padding-top:9px;border-top:1px solid #ECEAE3;display:flex;align-items:center;justify-content:space-between;font-size:13px;color:#6B7280;font-weight:650;">
          <span>Unified headings, tables &amp; page breaks</span>
          <span style="color:#111318;">Ready for Word &amp; PDF</span>
        </div>
      </div>
    </div>`;

  return slideShell({
    theme: 'warm',
    headline: 'Multiple Files. One Polished Document.',
    subtitle: 'Merge Markdown files into a single Word or PDF report.',
    headlineSize: 58,
    subtitleSize: 28,
    bodyHtml,
  });
}

async function renderHtmlToRgb24Png(browser, html, width, height, outPath) {
  const context = await browser.newContext({
    viewport: { width: Math.max(width, 1280), height: Math.max(height, 800) },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  await page.waitForTimeout(150);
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
    await renderHtmlToRgb24Png(
      browser,
      buildPromoTileHtml(),
      440,
      280,
      path.join(ASSETS_DIR, 'promo-440x280.png')
    );

    await renderHtmlToRgb24Png(
      browser,
      buildScreenshot1Html(),
      1280,
      800,
      path.join(ASSETS_DIR, 'screenshot-1-1280x800.png')
    );

    await renderHtmlToRgb24Png(
      browser,
      buildScreenshot2Html(),
      1280,
      800,
      path.join(ASSETS_DIR, 'screenshot-2-1280x800.png')
    );

    await renderHtmlToRgb24Png(
      browser,
      buildScreenshot3Html(),
      1280,
      800,
      path.join(ASSETS_DIR, 'screenshot-3-1280x800.png')
    );

    await renderHtmlToRgb24Png(
      browser,
      buildScreenshot4Html(),
      1280,
      800,
      path.join(ASSETS_DIR, 'screenshot-4-1280x800.png')
    );

    await renderHtmlToRgb24Png(
      browser,
      buildScreenshot5Html(),
      1280,
      800,
      path.join(ASSETS_DIR, 'screenshot-5-1280x800.png')
    );
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
