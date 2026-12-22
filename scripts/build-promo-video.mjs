// Assembles Variant 1 promo video (store-assets/promo-variant1-auto-1920x1080.mp4) via FFmpeg.
// Automatically detects optional manual recordings in store-assets/video-sources/manual/:
//   - take-03-gdocs.{mov,mp4,webm} -> auto-cropped (hides tabs/paths/avatars) -> take-03-gdocs-clean.mp4
//   - take-04-word.{mov,mp4,webm}  -> auto-cropped (hides tabs/paths/avatars) -> take-04-word-clean.mp4
// When manual recordings are absent, uses honest real-output draft cards (NO fake Google Docs/Word HTML!).
// Usage: node scripts/build-promo-video.mjs
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';

// Easy-to-adjust anonymizing crop ratios for manual recordings (0..0.4)
const MANUAL_CROP = {
  gdocs: { topPct: 0.16, bottomPct: 0.04, leftPct: 0.06, rightPct: 0.14, zoom: 1.25 },
  word: { topPct: 0.17, bottomPct: 0.05, leftPct: 0.06, rightPct: 0.12, zoom: 1.3 },
};

const ROOT = process.cwd();
const VIDEO_DIR = path.join(ROOT, 'store-assets', 'video-sources');
const MANUAL_DIR = path.join(VIDEO_DIR, 'manual');
const OUT_MP4 = path.join(ROOT, 'store-assets', 'promo-variant1-auto-1920x1080.mp4');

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

function findManualFile(baseName) {
  for (const ext of ['.mov', '.mp4', '.webm']) {
    const p = path.join(MANUAL_DIR, `${baseName}${ext}`);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function escXml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function renderSubtitlePng(text, outPath) {
  const fontSize = 46;
  const approxWidth = Math.max(460, Math.round(text.length * fontSize * 0.56) + 96);
  const pillW = Math.min(1680, approxWidth);
  const pillH = 86;
  const x = (1920 - pillW) / 2;
  const y = 1080 - Math.round(1080 * 0.12) - pillH; // safe bottom 12-15% zone
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
    <rect x="${x}" y="${y}" width="${pillW}" height="${pillH}" rx="12" fill="#0F172A" fill-opacity="0.86"/>
    <text x="960" y="${y + 58}" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" font-size="${fontSize}" font-weight="700" fill="#FFFFFF">${escXml(text)}</text>
  </svg>`;
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1920 } }).render().asPng();
  fs.writeFileSync(outPath, png);
}

function anonymizeAndCropManual(ffmpegBin, inputPath, outPath, cfg, targetDur = 6.0) {
  const keepW = (1 - cfg.leftPct - cfg.rightPct).toFixed(4);
  const keepH = (1 - cfg.topPct - cfg.bottomPct).toFixed(4);
  const offX = cfg.leftPct.toFixed(4);
  const offY = cfg.topPct.toFixed(4);
  const zw = Math.round(1920 * cfg.zoom);
  const zh = Math.round(1080 * cfg.zoom);
  // 1) Crop away browser tab bar / file paths / top-right avatar
  // 2) Scale & punch-in zoom smoothly into 1920x1080 centered
  const vf = [
    `crop=iw*${keepW}:ih*${keepH}:iw*${offX}:ih*${offY}`,
    `scale=1920:1080:force_original_aspect_ratio=increase`,
    `crop=1920:1080`,
    `scale=${zw}:${zh}:flags=lanczos`,
    `crop=1920:1080:(iw-1920)/2:(ih-1080)/2`,
    `fps=30`,
    `format=yuv420p`,
  ].join(',');
  execFileSync(
    ffmpegBin,
    ['-y', '-i', inputPath, '-t', String(targetDur), '-vf', vf, '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-movflags', '+faststart', outPath],
    { stdio: 'pipe' }
  );
  console.log(`Anonymized & cropped manual clip -> ${path.relative(ROOT, outPath)}`);
}

function buildSceneWithCaption(ffmpegBin, inputPath, isImage, durationSec, captionText, tmpDir, outPath, index) {
  const args = ['-y'];
  if (isImage) {
    args.push('-loop', '1', '-t', String(durationSec), '-i', inputPath);
  } else {
    args.push('-i', inputPath);
  }

  if (captionText) {
    const subPng = path.join(tmpDir, `sub-${index}.png`);
    renderSubtitlePng(captionText, subPng);
    const fadeOutStart = Math.max(0.2, durationSec - 0.18).toFixed(2);
    args.push('-loop', '1', '-t', String(durationSec), '-i', subPng);
    const fc = [
      `[0:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=#18202C,fps=30,setpts=PTS-STARTPTS,trim=duration=${durationSec}[bg]`,
      `[1:v]format=rgba,fade=t=in:st=0:d=0.18:alpha=1,fade=t=out:st=${fadeOutStart}:d=0.18:alpha=1[ov]`,
      `[bg][ov]overlay=0:0:shortest=1,format=yuv420p[v]`,
    ].join(';');
    args.push('-filter_complex', fc, '-map', '[v]');
  } else {
    args.push(
      '-vf',
      `scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=#18202C,fps=30,setpts=PTS-STARTPTS,trim=duration=${durationSec},format=yuv420p`
    );
  }

  args.push('-t', String(durationSec), '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', outPath);
  execFileSync(ffmpegBin, args, { stdio: 'pipe' });
}

const ffmpegBin = findFfmpeg();
const ffprobeBin = findFfprobe(ffmpegBin);
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'promo-build-'));

try {
  // Check & anonymize optional manual clips
  const rawGdocs = findManualFile('take-03-gdocs');
  const rawWord = findManualFile('take-04-word');
  const cleanGdocs = path.join(VIDEO_DIR, 'take-03-gdocs-clean.mp4');
  const cleanWord = path.join(VIDEO_DIR, 'take-04-word-clean.mp4');

  if (rawGdocs) anonymizeAndCropManual(ffmpegBin, rawGdocs, cleanGdocs, MANUAL_CROP.gdocs, 6.0);
  if (rawWord) anonymizeAndCropManual(ffmpegBin, rawWord, cleanWord, MANUAL_CROP.word, 6.0);

  // Scene 5 stitches real take-05 (from Business Report Light -> Dark click -> Dark hold) with real PDF preview
  const s5PartA = path.join(tmpDir, 's5-a.mp4');
  const s5PartB = path.join(tmpDir, 's5-b.mp4');
  const s5Combined = path.join(tmpDir, 's5-raw.mp4');
  execFileSync(
    ffmpegBin,
    [
      '-y',
      '-ss', '3.2',
      '-t', '2.8',
      '-i', path.join(VIDEO_DIR, 'take-05-pdf-dark.mp4'),
      '-vf', 'scale=1920:1080,fps=30,tpad=stop_mode=clone:stop_duration=1.2,format=yuv420p',
      '-an', '-c:v', 'libx264', '-crf', '18',
      s5PartA,
    ],
    { stdio: 'pipe' }
  );
  execFileSync(
    ffmpegBin,
    ['-y', '-loop', '1', '-t', '2.0', '-i', path.join(VIDEO_DIR, 'Q4_Business_Report_preview-p1.png'), '-vf', 'scale=1920:1080,fps=30,format=yuv420p', '-an', '-c:v', 'libx264', '-crf', '18', s5PartB],
    { stdio: 'pipe' }
  );
  const s5List = path.join(tmpDir, 's5.txt');
  fs.writeFileSync(s5List, `file '${s5PartA}'\nfile '${s5PartB}'\n`, 'utf8');
  execFileSync(ffmpegBin, ['-y', '-f', 'concat', '-safe', '0', '-i', s5List, '-c', 'copy', s5Combined], { stdio: 'pipe' });

  const scenes = [
    { src: path.join(VIDEO_DIR, 'take-01-raw-hook.mp4'), isImage: false, dur: 3.0, caption: 'Stop fixing AI text by hand.' },
    { src: path.join(VIDEO_DIR, 'take-02-paste-ai.mp4'), isImage: false, dur: 5.5, caption: '1 click cleans text, math & diagrams.' },
    rawGdocs
      ? { src: cleanGdocs, isImage: false, dur: 6.0, caption: 'Real editable cells. Not an image.' }
      : { src: path.join(VIDEO_DIR, 'draft-scene3-gdocs.png'), isImage: true, dur: 6.0, caption: 'Real editable cells. Not an image.' },
    rawWord
      ? { src: cleanWord, isImage: false, dur: 6.0, caption: 'Edit math right inside Word.' }
      : { src: path.join(VIDEO_DIR, 'draft-scene4-word.png'), isImage: true, dur: 6.0, caption: 'Edit math right inside Word.' },
    { src: s5Combined, isImage: false, dur: 6.0, caption: 'Dark mode. Clean PDFs. Crisp SVG.' },
    { src: path.join(VIDEO_DIR, 'endcard-1920x1080.png'), isImage: true, dur: 5.0, caption: '' },
  ];

  const segPaths = [];
  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i];
    const seg = path.join(tmpDir, `scene-${i + 1}.mp4`);
    buildSceneWithCaption(ffmpegBin, s.src, s.isImage, s.dur, s.caption, tmpDir, seg, i + 1);
    segPaths.push(seg);
    console.log(`Built scene ${i + 1} (${s.dur.toFixed(1)}s): ${path.basename(s.src)}`);
  }

  const listFile = path.join(tmpDir, 'concat.txt');
  fs.writeFileSync(listFile, segPaths.map((p) => `file '${p}'`).join('\n') + '\n', 'utf8');
  execFileSync(
    ffmpegBin,
    ['-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT_MP4],
    { stdio: 'pipe' }
  );

  const probe = JSON.parse(
    execFileSync(
      ffprobeBin,
      ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,codec_name,r_frame_rate', '-show_entries', 'format=duration,size', '-of', 'json', OUT_MP4],
      { encoding: 'utf8' }
    )
  );
  const st = probe.streams[0];
  const mb = (Number(probe.format.size) / (1024 * 1024)).toFixed(2);
  console.log(
    `\nDONE: ${path.relative(ROOT, OUT_MP4)} | ${st.width}x${st.height} ${st.codec_name} ${st.r_frame_rate} | ${Number(probe.format.duration).toFixed(2)}s | ${mb} MB`
  );
  if (!rawGdocs || !rawWord) {
    console.log(
      `NOTE: Using honest DRAFT fallback cards for missing manual clip(s): ${[!rawGdocs && 'take-03-gdocs.*', !rawWord && 'take-04-word.*'].filter(Boolean).join(', ')}`
    );
  }
} finally {
  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
}
