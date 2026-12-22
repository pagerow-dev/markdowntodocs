// Captures clean, subtitle-free Live Studio takes in a fresh ISOLATED Chromium profile (1920x1080),
// exports real Q4_Summary.docx and Q4_Business_Report_preview.pdf, renders end card + honest draft frames,
// and prepares the full HyperFrames Studio source kit in store-assets/video-sources/.
// Uses CDP Page.startScreencast + bundled FFmpeg (no Playwright ffmpeg download needed).
// Never touches personal Chrome profile or repo UI files.
// Usage: node scripts/capture-studio-takes.mjs
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = process.cwd();
const DOCS_DIR = path.join(ROOT, 'docs');
const VIDEO_DIR = path.join(ROOT, 'store-assets', 'video-sources');
const MANUAL_DIR = path.join(VIDEO_DIR, 'manual');
const PORT = 8768;
const BASE_URL = `http://127.0.0.1:${PORT}/`;

fs.mkdirSync(MANUAL_DIR, { recursive: true });

// Exact fixed demo snippet (triple-backtick mermaid fence so Mermaid renders cleanly)
const DEMO_SNIPPET = `:contentReference[oaicite:0]{index=0}
### Q4 Summary

**Total:** €1,520K

| City | Code | Sales |
|------|------|-------|
| Celje | 007 | €630K |
| München | 042 | €890K |

\\[G = \\frac{Q4 - Q3}{Q3}\\]

\`\`\`mermaid
flowchart LR
  Draft --> Review --> Share
\`\`\``;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

function findFfmpeg() {
  if (process.env.FFMPEG_PATH && fs.existsSync(process.env.FFMPEG_PATH)) return process.env.FFMPEG_PATH;
  const fixed = ['/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg', '/usr/bin/ffmpeg'];
  for (const p of fixed) if (fs.existsSync(p)) return p;
  const hfRoot = path.join(os.homedir(), 'Library', 'Application Support', 'HyperFrames', 'runtimes');
  if (fs.existsSync(hfRoot)) {
    for (const d of fs.readdirSync(hfRoot)) {
      if (d.startsWith('ffmpeg-')) {
        const bin = path.join(hfRoot, d, 'ffmpeg');
        if (fs.existsSync(bin)) return bin;
      }
    }
  }
  throw new Error('ffmpeg not found. Set FFMPEG_PATH.');
}

function findFfprobe(ffmpegBin) {
  const sibling = path.join(path.dirname(ffmpegBin), 'ffprobe');
  if (fs.existsSync(sibling)) return sibling;
  return 'ffprobe';
}

function findChromeExecutable() {
  const candidates = [
    process.env.CHROME_EXECUTABLE_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean);
  for (const p of candidates) if (fs.existsSync(p)) return p;
  return undefined;
}

function startStaticServer(rootDir, port) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const reqUrl = new URL(req.url || '/', `http://127.0.0.1:${port}`);
        let rel = decodeURIComponent(reqUrl.pathname);
        if (rel === '/') rel = '/index.html';
        if (rel.endsWith('/')) rel += 'index.html';
        const full = path.normalize(path.join(rootDir, rel));
        if (!full.startsWith(rootDir) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const ext = path.extname(full).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME[ext] || 'application/octet-stream',
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
          Pragma: 'no-cache',
        });
        fs.createReadStream(full).pipe(res);
      } catch (err) {
        res.writeHead(500);
        res.end(String(err));
      }
    });
    server.on('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

class ScreencastRecorder {
  constructor(cdp, frameDir) {
    this.cdp = cdp;
    this.frameDir = frameDir;
    this.frames = [];
    this.running = false;
    this.startTime = 0;
    this.onFrame = async (params) => {
      if (!this.running) return;
      const idx = this.frames.length;
      const file = path.join(this.frameDir, `f-${String(idx).padStart(5, '0')}.jpg`);
      fs.writeFileSync(file, Buffer.from(params.data, 'base64'));
      const ts = typeof params.metadata?.timestamp === 'number' ? params.metadata.timestamp : Date.now() / 1000;
      this.frames.push({ file, ts });
      try {
        await this.cdp.send('Page.screencastFrameAck', { sessionId: params.sessionId });
      } catch {}
    };
  }

  async start() {
    fs.mkdirSync(this.frameDir, { recursive: true });
    this.frames = [];
    this.running = true;
    this.startTime = Date.now() / 1000;
    this.cdp.on('Page.screencastFrame', this.onFrame);
    await this.cdp.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 94,
      maxWidth: 1920,
      maxHeight: 1080,
      everyNthFrame: 1,
    });
  }

  async stopAndEncode(ffmpegBin, outMp4, { targetDur = null, vf = 'scale=1920:1080:flags=lanczos' } = {}) {
    this.running = false;
    try { await this.cdp.send('Page.stopScreencast'); } catch {}
    try { this.cdp.off('Page.screencastFrame', this.onFrame); } catch {}
    const endTime = Date.now() / 1000;

    if (this.frames.length === 0) {
      throw new Error(`No screencast frames captured for ${path.basename(outMp4)}`);
    }

    // Build exact real-time FFmpeg concat list using screencast timestamps
    const lines = [];
    for (let i = 0; i < this.frames.length; i++) {
      const cur = this.frames[i];
      const nextTs = i + 1 < this.frames.length ? this.frames[i + 1].ts : Math.max(cur.ts + 0.05, endTime);
      const dur = Math.max(0.02, Math.min(5.0, nextTs - cur.ts));
      lines.push(`file '${cur.file}'`);
      lines.push(`duration ${dur.toFixed(4)}`);
    }
    // Repeat last frame per FFmpeg concat spec
    lines.push(`file '${this.frames[this.frames.length - 1].file}'`);
    const listPath = path.join(this.frameDir, 'frames.txt');
    fs.writeFileSync(listPath, lines.join('\n') + '\n', 'utf8');

    const args = ['-y', '-f', 'concat', '-safe', '0', '-i', listPath];
    if (targetDur !== null) args.push('-t', String(targetDur));
    args.push(
      '-vf',
      `${vf},fps=30,format=yuv420p`,
      '-an',
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-crf',
      '18',
      '-movflags',
      '+faststart',
      outMp4
    );
    execFileSync(ffmpegBin, args, { stdio: 'pipe' });
    return this.frames.length;
  }
}

async function injectPromoCursorAndFraming(page, { showTopBar = false } = {}) {
  const hideList = showTopBar
    ? '.web-hero, #before-after-gallery, #how-it-works, #guides-converters, #local-setup, #pro-comparison, .site-footer, #quick-guide-card'
    : '.site-top-bar, .web-hero, #before-after-gallery, #how-it-works, #guides-converters, #local-setup, #pro-comparison, .site-footer, #quick-guide-card';
  const topBarCss = showTopBar
    ? `.site-top-bar { position: fixed !important; top: 0; left: 0; right: 0; z-index: 500; height: 48px !important; min-height: 48px !important; }
       .site-top-header { min-height: 48px !important; height: 48px !important; }`
    : '';
  const studioPadTop = showTopBar ? '48px' : '0';
  const workspaceH = showTopBar ? 'calc(100vh - 116px)' : 'calc(100vh - 68px)';
  await page.addStyleTag({
    content: `
      ${hideList} {
        display: none !important;
      }
      ${topBarCss}
      html, body {
        margin: 0 !important;
        padding: 0 !important;
        overflow: hidden !important;
        height: 100vh !important;
        width: 100vw !important;
      }
      #live-studio, .studio-shell, .studio-wrap {
        margin: 0 !important;
        padding: ${studioPadTop} 0 0 0 !important;
        max-width: 100vw !important;
        width: 100vw !important;
        height: 100vh !important;
        min-height: 100vh !important;
        border-radius: 0 !important;
        border: none !important;
      }
      #workspace.workspace {
        height: ${workspaceH} !important;
        min-height: ${workspaceH} !important;
      }
      #promo-cursor {
        position: fixed;
        top: 0;
        left: 0;
        width: 28px;
        height: 28px;
        pointer-events: none;
        z-index: 999999;
        transform: translate(760px, 420px);
        transition: transform 0.38s cubic-bezier(0.4, 0, 0.2, 1);
        filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.35));
      }
      #promo-click-ring {
        position: fixed;
        top: 0;
        left: 0;
        width: 34px;
        height: 34px;
        border-radius: 999px;
        border: 3px solid #C62828;
        pointer-events: none;
        z-index: 999998;
        opacity: 0;
        transform: translate(-100px, -100px) scale(0.4);
      }
      #promo-click-ring.is-pulsing {
        animation: promoClickPulse 0.42s ease-out forwards;
      }
      @keyframes promoClickPulse {
        0% { opacity: 0.95; transform: translate(var(--rx), var(--ry)) scale(0.4); }
        100% { opacity: 0; transform: translate(var(--rx), var(--ry)) scale(1.65); }
      }
    `,
  });

  await page.evaluate(() => {
    if (document.getElementById('promo-cursor')) return;
    const c = document.createElement('div');
    c.id = 'promo-cursor';
    c.innerHTML = `<svg width="26" height="26" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M4 2 L20 12 L13 13.5 L16.5 21 L13.8 22 L10.3 14.5 L4 18.5 Z" fill="#111111" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
    document.body.appendChild(c);

    const r = document.createElement('div');
    r.id = 'promo-click-ring';
    document.body.appendChild(r);
  });
}

async function moveCursorToSelector(page, selector, waitMs = 460) {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`Element not visible for cursor move: ${selector}`);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.evaluate(
    ([cx, cy]) => {
      const el = document.getElementById('promo-cursor');
      if (el) el.style.transform = `translate(${cx}px, ${cy}px)`;
    },
    [x, y]
  );
  await page.waitForTimeout(waitMs);
  return { x, y };
}

async function smoothClick(page, selector, pauseAfter = 850) {
  const { x, y } = await moveCursorToSelector(page, selector, 440);
  await page.evaluate(
    ([cx, cy]) => {
      const ring = document.getElementById('promo-click-ring');
      if (!ring) return;
      ring.classList.remove('is-pulsing');
      ring.style.setProperty('--rx', `${cx - 17}px`);
      ring.style.setProperty('--ry', `${cy - 17}px`);
      void ring.offsetWidth;
      ring.classList.add('is-pulsing');
    },
    [x, y]
  );
  await page.locator(selector).first().click();
  await page.waitForTimeout(pauseAfter);
}

function probeMedia(ffprobeBin, filePath) {
  const out = execFileSync(
    ffprobeBin,
    ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,codec_name,r_frame_rate', '-show_entries', 'format=duration,size', '-of', 'json', filePath],
    { encoding: 'utf8' }
  );
  return JSON.parse(out);
}

function renderPdfPage1ToPng(pdfPath, outPngPath) {
  const swiftCode = `
import Foundation
import PDFKit
import AppKit

let pdfUrl = URL(fileURLWithPath: CommandLine.arguments[1])
let outUrl = URL(fileURLWithPath: CommandLine.arguments[2])
guard let doc = PDFDocument(url: pdfUrl), let page = doc.page(at: 0) else {
  fputs("Failed to open PDF\\n", stderr)
  exit(1)
}
let rect = page.bounds(for: .mediaBox)
let scale: CGFloat = 2.0
let size = NSSize(width: rect.width * scale, height: rect.height * scale)
let img = NSImage(size: size)
img.lockFocus()
NSColor.white.setFill()
NSRect(origin: .zero, size: size).fill()
if let ctx = NSGraphicsContext.current?.cgContext {
  ctx.scaleBy(x: scale, y: scale)
  page.draw(with: .mediaBox, to: ctx)
}
img.unlockFocus()
guard let tiff = img.tiffRepresentation,
      let rep = NSBitmapImageRep(data: tiff),
      let png = rep.representation(using: .png, properties: [:]) else {
  fputs("Failed to encode PNG\\n", stderr)
  exit(1)
}
try png.write(to: outUrl)
`;
  const tmpSwift = path.join(os.tmpdir(), `pdf-p1-${Date.now()}.swift`);
  fs.writeFileSync(tmpSwift, swiftCode, 'utf8');
  try {
    execFileSync('swift', [tmpSwift, pdfPath, outPngPath], { stdio: 'pipe' });
  } finally {
    try { fs.unlinkSync(tmpSwift); } catch {}
  }
}

async function renderFramedPdfPreview(browser, rawPage1Png, outPng) {
  const b64 = fs.readFileSync(rawPage1Png).toString('base64');
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 1920px; height: 1080px; overflow: hidden; background: #F6F2EB; font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, Arial, sans-serif; }
    .wrap { width: 1920px; height: 1080px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; padding: 36px 64px 140px; }
    .badge { background: #18202C; color: #FFFFFF; font-size: 20px; font-weight: 700; padding: 8px 18px; border-radius: 999px; letter-spacing: 0.01em; }
    .sheet { height: 790px; background: #FFFFFF; border: 1px solid #D5CEC2; border-radius: 10px; overflow: hidden; box-shadow: 0 18px 48px rgba(24,32,44,0.12); display: flex; align-items: center; justify-content: center; }
    .sheet img { height: 100%; width: auto; display: block; }
  </style></head><body><div class="wrap">
    <div class="badge">Real Exported PDF · A4 Clean Print · No Corner URLs</div>
    <div class="sheet"><img src="data:image/png;base64,${b64}" alt="PDF preview" /></div>
  </div></body></html>`;
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await p.setContent(html, { waitUntil: 'load' });
  await p.screenshot({ path: outPng, type: 'png' });
  await p.close();
}

async function renderEndCard(browser, outPng) {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 1920px; height: 1080px; overflow: hidden; background: #18202C; font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, Arial, sans-serif; }
    .card {
      width: 1920px; height: 1080px; display: flex; flex-direction: column;
      align-items: center; justify-content: center; text-align: center;
      background: #18202C; border-left: 14px solid #C62828; padding: 80px;
    }
    .logo { margin-bottom: 34px; }
    h1 { font-size: 74px; font-weight: 800; color: #FFFFFF; letter-spacing: -0.03em; line-height: 1.08; margin-bottom: 22px; }
    .sub { font-size: 30px; font-weight: 600; color: #CBD5E1; margin-bottom: 34px; }
    .url { font-size: 34px; font-weight: 800; color: #FFFFFF; margin-bottom: 38px; letter-spacing: -0.01em; }
    .cta {
      display: inline-flex; align-items: center; gap: 14px;
      background: #C62828; color: #FFFFFF; font-size: 28px; font-weight: 800;
      padding: 18px 36px; border-radius: 14px;
    }
  </style></head><body><div class="card">
    <div class="logo">
      <svg width="112" height="112" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg"><rect width="128" height="128" rx="26" fill="#C62828"/><path d="M14 98V30H33L46 60L59 30H78V98H62V58L46 90L30 58V98H14Z" fill="#FFFFFF"/><path d="M90 28H108V69H120L99 101L78 69H90V28Z" fill="#FFFFFF"/></svg>
    </div>
    <h1>Markdown to Docs, Word &amp; PDF</h1>
    <div class="sub">Chrome Extension &amp; Web Studio · Local · No sign-up</div>
    <div class="url">markdowntodocs.com</div>
    <div class="cta">Add to Chrome</div>
  </div></body></html>`;
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await p.setContent(html, { waitUntil: 'load' });
  await p.screenshot({ path: outPng, type: 'png' });
  await p.close();
}

async function renderHonestDraftCard(browser, rawStudioPng, { title, subtitle, note, outPng }) {
  const b64 = fs.readFileSync(rawStudioPng).toString('base64');
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 1920px; height: 1080px; overflow: hidden; background: #18202C; font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, Arial, sans-serif; }
    .wrap { width: 1920px; height: 1080px; padding: 38px 80px 180px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; }
    .banner {
      background: #2A3342; border: 2px solid #EF4444; color: #FFFFFF;
      font-size: 23px; font-weight: 800; padding: 11px 26px; border-radius: 10px;
      letter-spacing: 0.01em;
    }
    .meta { color: #CBD5E1; font-size: 21px; font-weight: 600; }
    .frame {
      flex: 1; min-height: 0; width: 100%; border-radius: 14px; overflow: hidden;
      border: 1px solid #334155; background: #FFFFFF; display: flex; align-items: center; justify-content: center;
    }
    .frame img { width: 100%; height: 100%; object-fit: contain; display: block; }
  </style></head><body><div class="wrap">
    <div class="banner">${note}</div>
    <div class="meta">${title} · ${subtitle}</div>
    <div class="frame"><img src="data:image/png;base64,${b64}" alt="Real Live Studio output" /></div>
  </div></body></html>`;
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await p.setContent(html, { waitUntil: 'load' });
  await p.screenshot({ path: outPng, type: 'png' });
  await p.close();
}

function writeKitDocs() {
  fs.writeFileSync(
    path.join(MANUAL_DIR, 'README.txt'),
    `Manual 6-second clips for Scenes 3 & 4 (keep recordings clean, 1920x1080 preferred):

1) take-03-gdocs.mov (or .mp4):
   - Open https://docs.new in a clean window (incognito or zoomed).
   - Paste (Cmd+V / Ctrl+V) the table copied from Live Studio.
   - Click inside cell "007" (or "München") and edit it live (~6 seconds total).
   - Save as: store-assets/video-sources/manual/take-03-gdocs.mov

2) take-04-word.mov (or .mp4):
   - Open ../Q4_Summary.docx in desktop Word.
   - Click directly inside the fraction numerator "Q4" and change it to "Q5" (~6 seconds total).
   - Save as: store-assets/video-sources/manual/take-04-word.mov

Then rebuild Variant 1 automatically (auto-crops tabs, file paths, and avatar corners):
   node scripts/build-promo-video.mjs
`,
    'utf8'
  );

  fs.writeFileSync(
    path.join(VIDEO_DIR, 'captions.srt'),
    `1
00:00:00,000 --> 00:00:03,000
Stop fixing AI text by hand.

2
00:00:03,000 --> 00:00:08,500
1 click cleans text, math & diagrams.

3
00:00:08,500 --> 00:00:14,500
Real editable cells. Not an image.

4
00:00:14,500 --> 00:00:20,500
Edit math right inside Word.

5
00:00:20,500 --> 00:00:26,500
Dark mode. Clean PDFs. Crisp SVG.

6
00:00:26,500 --> 00:00:31,500
markdowntodocs.com
`,
    'utf8'
  );

  fs.writeFileSync(
    path.join(VIDEO_DIR, 'README-hyperframes.md'),
    `# HyperFrames Studio Source Kit (Variant 2 — Clean, Zero Burned-In Captions)

All clips are clean 1920x1080, 30 fps, H.264 (yuv420p) masters captured from a fresh isolated Chrome profile.

## Timeline Order (31.5s Total)

| Scene | Time | File | Recommended Zoom / Motion | Caption |
|---|---|---|---|---|
| 1 | 0:00–0:03.0 | \`take-01-raw-hook.mp4\` | Gentle push-in 1.0x → 1.06x on left raw editor | Stop fixing AI text by hand. |
| 2 | 0:03.0–0:08.5 | \`take-02-paste-ai.mp4\` | Static 1.0x (Mermaid Draft → Review → Share renders live) | 1 click cleans text, math & diagrams. |
| 3 | 0:08.5–0:14.5 | \`manual/take-03-gdocs.*\` (or clean output \`take-03-gdocs-clean.mp4\`) | Punch-in 1.25x centered on \`007\` / \`München\` | Real editable cells. Not an image. |
| 4 | 0:14.5–0:20.5 | \`manual/take-04-word.*\` (or clean output \`take-04-word-clean.mp4\`) | Punch-in 1.30x on fraction numerator \`Q4 → Q5\` | Edit math right inside Word. |
| 5 | 0:20.5–0:26.5 | \`take-05-pdf-dark.mp4\` + \`Q4_Business_Report_preview-p1.png\` | Smooth cut to real exported PDF, then Dark Mode flash | Clean PDFs. Dark mode. Crisp SVG. |
| 6 | 0:26.5–0:31.5 | \`endcard-1920x1080.png\` | Hold cleanly (no caption overlap over logo) | *(end card text already built in)* |

## Included Exports & Assets
- \`Q4_Summary.docx\` — real downloaded Word file with editable equation (\`<m:oMath>\`)
- \`Q4_Business_Report_preview.pdf\` — real A4 PDF export (no corner URLs)
- \`Q4_Business_Report_preview-p1.png\` — framed Page 1 preview
- \`captions.srt\` — synced 6-scene subtitles

## Subtitle Styling (Muted Autoplay Ready)
- Pill backdrop: \`rgba(15, 23, 42, 0.86)\`, border radius \`12px\`, padding \`14px 28px\`
- Font: SF Pro Display / Inter / Arial Bold (\`700\`), \`48px\` at \`1920x1080\`, \`#FFFFFF\`
- Position: centered horizontally, safe bottom zone (\`15%\` above bottom edge)
- Fade in / out: \`0.18s\`

## Export Settings (Single Master for YouTube & CWS)
- Resolution: **1920×1080** (16:9)
- Codec: **H.264 (yuv420p)**, **30 fps**, **8–12 Mbps**, \`+faststart\`
- Confirm zero personal tabs, bookmarks, avatars, emails, or \`file:///Users/...\` paths appear in manual clips.

## Rebuild Variant 1 After Dropping Manual Clips
\`\`\`bash
node scripts/build-promo-video.mjs
\`\`\`
`,
    'utf8'
  );
}

const ffmpegBin = findFfmpeg();
const ffprobeBin = findFfprobe(ffmpegBin);
const executablePath = findChromeExecutable();
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-takes-'));
let server;
let browser;

const watchdog = setTimeout(() => {
  console.error('Capture watchdog timeout (180s) hit — exiting.');
  process.exit(1);
}, 180000);
watchdog.unref();

try {
  server = await startStaticServer(DOCS_DIR, PORT);
  browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-extensions'],
  });

  // --- TAKE 1: Raw AI Hook (3.0s) ---
  {
    const ctx = await browser.newContext({
      viewport: { width: 1536, height: 864 },
      deviceScaleFactor: 2,
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    const cdp = await ctx.newCDPSession(page);
    await page.goto(BASE_URL, { waitUntil: 'load' });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await injectPromoCursorAndFraming(page);
    await page.locator('#markdown-input').fill(DEMO_SNIPPET);
    await page.waitForTimeout(800);

    const rec = new ScreencastRecorder(cdp, path.join(tmpDir, 't1'));
    await rec.start();
    await page.waitForTimeout(3200);
    const out = path.join(VIDEO_DIR, 'take-01-raw-hook.mp4');
    // Gentle left-side crop zoom so raw AI clutter (:contentReference, pipes, LaTeX, mermaid) is big & sharp
    const nFrames = await rec.stopAndEncode(ffmpegBin, out, {
      targetDur: 3.0,
      vf: 'crop=iw*0.62:ih*0.62:0:ih*0.07,scale=1920:1080:flags=lanczos',
    });
    await ctx.close();
    const p = probeMedia(ffprobeBin, out);
    console.log(`TAKE 1 saved: ${path.relative(ROOT, out)} (${nFrames} src frames, ${p.streams[0].width}x${p.streams[0].height}, ${Number(p.format.duration).toFixed(2)}s, ${(p.format.size / 1024).toFixed(0)} KB)`);
  }

  // --- TAKE 2: Real Paste AI + Mermaid Render + Copy for Google Docs (5.5s) ---
  {
    const ctx = await browser.newContext({
      viewport: { width: 1536, height: 864 },
      deviceScaleFactor: 2,
      permissions: ['clipboard-read', 'clipboard-write'],
      acceptDownloads: true,
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(25000);
    const cdp = await ctx.newCDPSession(page);
    await page.goto(BASE_URL, { waitUntil: 'load' });
    await page.evaluate(async (snippet) => {
      document.documentElement.setAttribute('data-theme', 'light');
      await navigator.clipboard.writeText(snippet);
    }, DEMO_SNIPPET);
    await injectPromoCursorAndFraming(page);
    await page.locator('#markdown-input').fill('');
    await page.waitForTimeout(700);

    const rec = new ScreencastRecorder(cdp, path.join(tmpDir, 't2'));
    await rec.start();
    await page.waitForTimeout(500);
    await smoothClick(page, '#btn-paste-ai', 1400);

    // Wait and ASSERT real Mermaid SVG rendered!
    await page.waitForFunction(() => {
      const svgs = [...document.querySelectorAll('#preview-body svg')];
      return svgs.some((s) => {
        const t = s.textContent || '';
        return t.includes('Draft') && t.includes('Review') && t.includes('Share');
      });
    }, { timeout: 15000 });
    await page.waitForTimeout(1000);

    const realCleanShot = path.join(tmpDir, 'clean-studio.png');
    await page.screenshot({ path: realCleanShot });

    await smoothClick(page, '#btn-copy-rich', 1400);

    const out = path.join(VIDEO_DIR, 'take-02-paste-ai.mp4');
    const nFrames = await rec.stopAndEncode(ffmpegBin, out, {
      targetDur: 5.5,
      vf: 'scale=1920:1080:flags=lanczos',
    });
    const p = probeMedia(ffprobeBin, out);
    console.log(`TAKE 2 saved: ${path.relative(ROOT, out)} (${nFrames} src frames, ${p.streams[0].width}x${p.streams[0].height}, ${Number(p.format.duration).toFixed(2)}s, ${(p.format.size / 1024).toFixed(0)} KB) | MERMAID_RENDERED=true`);

    // Download REAL Word (.docx) file!
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#btn-download-docx').click(),
    ]);
    const docxOut = path.join(VIDEO_DIR, 'Q4_Summary.docx');
    await dl.saveAs(docxOut);
    await ctx.close();

    // Verify Q4_Summary.docx contains REAL editable Word math (<m:oMath)!
    const docXml = execFileSync('unzip', ['-p', docxOut, 'word/document.xml'], { encoding: 'utf8' });
    const hasOMath = docXml.includes('<m:oMath');
    const hasCities = docXml.includes('Celje') && docXml.includes('007') && docXml.includes('München');
    console.log(`DOCX CHECK: ${path.relative(ROOT, docxOut)} (${fs.statSync(docxOut).size} bytes) | hasOMath=${hasOMath} | hasCities=${hasCities}`);
    if (!hasOMath) throw new Error('Q4_Summary.docx is missing editable <m:oMath> equation!');

    // Honest draft fallback cards (real Live Studio screenshots, NO fake Docs/Word HTML!)
    await renderHonestDraftCard(browser, realCleanShot, {
      title: 'Live Studio Output Ready for Google Docs',
      subtitle: 'Celje (007) & München (042) copied as real editable table cells',
      note: '[DRAFT: drop manual/take-03-gdocs.mov for live Google Docs edit]',
      outPng: path.join(VIDEO_DIR, 'draft-scene3-gdocs.png'),
    });
    await renderHonestDraftCard(browser, realCleanShot, {
      title: 'Verified Q4_Summary.docx exported locally',
      subtitle: 'Contains editable Word equation (m:oMath) + Celje/München table',
      note: '[DRAFT: drop manual/take-04-word.mov for live Word Q4->Q5 edit]',
      outPng: path.join(VIDEO_DIR, 'draft-scene4-word.png'),
    });
  }

  // --- TAKE 5: Samples -> Business Report -> Real Clean PDF + Dark Mode (6.0s) ---
  {
    const ctx = await browser.newContext({
      viewport: { width: 1536, height: 864 },
      deviceScaleFactor: 2,
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(25000);
    const cdp = await ctx.newCDPSession(page);
    await page.goto(BASE_URL, { waitUntil: 'load' });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await injectPromoCursorAndFraming(page, { showTopBar: true });
    await page.waitForTimeout(500);

    const rec = new ScreencastRecorder(cdp, path.join(tmpDir, 't5'));
    await rec.start();
    await page.waitForTimeout(400);
    await smoothClick(page, '#btn-sample', 650);
    await smoothClick(page, '[data-sample-preset="business-report"]', 1600);

    // Switch real theme button until Dark Mode is active
    for (let i = 0; i < 3; i++) {
      const cur = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
      if (cur === 'dark') break;
      await smoothClick(page, '#btn-theme-cycle', 450);
    }
    const finalTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    if (finalTheme !== 'dark') throw new Error(`Expected dark theme, got ${finalTheme}`);
    await page.waitForTimeout(1900);

    const out = path.join(VIDEO_DIR, 'take-05-pdf-dark.mp4');
    const nFrames = await rec.stopAndEncode(ffmpegBin, out, {
      targetDur: 6.0,
      vf: 'scale=1920:1080:flags=lanczos',
    });
    const p = probeMedia(ffprobeBin, out);
    console.log(`TAKE 5 saved: ${path.relative(ROOT, out)} (${nFrames} src frames, ${p.streams[0].width}x${p.streams[0].height}, ${Number(p.format.duration).toFixed(2)}s, ${(p.format.size / 1024).toFixed(0)} KB)`);

    // Export REAL clean PDF of rendered Business Report (no browser URLs, no headers/footers)
    const printHtml = await page.evaluate(() => {
      const bodyHtml = document.getElementById('preview-body')?.innerHTML || '';
      const styles = [...document.querySelectorAll('link[rel="stylesheet"]')]
        .map((l) => `<link rel="stylesheet" href="${l.href}">`)
        .join('\n');
      return `<!DOCTYPE html><html lang="en" data-theme="light"><head><meta charset="utf-8">${styles}
        <style>
          @page { size: A4 portrait; margin: 14mm; }
          html, body { background: #FFFFFF !important; color: #1C1C1B !important; margin: 0; padding: 0; height: auto !important; overflow: visible !important; }
          .print-sheet { background: #FFFFFF; padding: 0; max-width: 100%; }
        </style></head><body><div class="print-sheet doc-body">${bodyHtml}</div></body></html>`;
    });
    const pdfPage = await browser.newPage({ viewport: { width: 1024, height: 1448 } });
    await pdfPage.setContent(printHtml, { waitUntil: 'load' });
    await pdfPage.waitForTimeout(400);
    const pdfOut = path.join(VIDEO_DIR, 'Q4_Business_Report_preview.pdf');
    await pdfPage.pdf({
      path: pdfOut,
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: false,
      margin: { top: '14mm', bottom: '14mm', left: '14mm', right: '14mm' },
    });
    await pdfPage.close();
    await ctx.close();

    const rawPdfPng = path.join(tmpDir, 'pdf-p1-raw.png');
    renderPdfPage1ToPng(pdfOut, rawPdfPng);
    await renderFramedPdfPreview(browser, rawPdfPng, path.join(VIDEO_DIR, 'Q4_Business_Report_preview-p1.png'));
    console.log(`PDF CHECK: ${path.relative(ROOT, pdfOut)} (${fs.statSync(pdfOut).size} bytes)`);
  }

  // --- ENDCARD ---
  await renderEndCard(browser, path.join(VIDEO_DIR, 'endcard-1920x1080.png'));
  writeKitDocs();
  console.log('All source clips, exports, endcard & HyperFrames docs written to store-assets/video-sources/');
} finally {
  clearTimeout(watchdog);
  if (browser) {
    const proc = browser.process?.();
    try { await browser.close(); } catch {}
    if (proc && !proc.killed) { try { proc.kill('SIGKILL'); } catch {} }
  }
  if (server) server.close();
  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
}
