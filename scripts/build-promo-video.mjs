// Assembles Variant 1 promo video (store-assets/promo-variant1-auto-1920x1080.mp4) via FFmpeg.
// Produces clean, silent, 1920x1080 30fps CFR masters in store-assets/video-sources/:
//   - take-03-gdocs-clean.mp4 (6.0s: blank page -> paste -> 007->008 edit with smooth ~1.2x zoom)
//   - take-04-word-clean.mp4  (6.5s: cropped #FFFFFF strip, blue equation box ▾, Q4->Q5 edit, clean close)
//   - take-05-combined-clean.mp4 (6.0s: Business Report Light -> Dark Mode hold + real A4 PDF export)
// Never overwrites, renames, or deletes source recordings in store-assets/video-sources/manual/.
// Usage: node scripts/build-promo-video.mjs
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';

const ROOT = process.cwd();
const VIDEO_DIR = path.join(ROOT, 'store-assets', 'video-sources');
const MANUAL_DIR = path.join(VIDEO_DIR, 'manual');
const OUT_MP4 = path.join(ROOT, 'store-assets', 'promo-variant1-auto-1920x1080.mp4');

function findFfmpeg() {
  if (process.env.FFMPEG_PATH && fs.existsSync(process.env.FFMPEG_PATH)) return process.env.FFMPEG_PATH;
  if (process.env.HYPERFRAMES_FFMPEG_PATH && fs.existsSync(process.env.HYPERFRAMES_FFMPEG_PATH)) {
    return process.env.HYPERFRAMES_FFMPEG_PATH;
  }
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
  if (process.env.HYPERFRAMES_FFPROBE_PATH && fs.existsSync(process.env.HYPERFRAMES_FFPROBE_PATH)) {
    return process.env.HYPERFRAMES_FFPROBE_PATH;
  }
  const sibling = path.join(path.dirname(ffmpegBin), 'ffprobe');
  if (fs.existsSync(sibling)) return sibling;
  return 'ffprobe';
}

// Matches stems with trailing/leading whitespace (e.g. "take-03-gdocs .mov") without renaming manual files
function findManualFile(baseName) {
  if (!fs.existsSync(MANUAL_DIR)) return null;
  const allowedExts = new Set(['.mov', '.mp4', '.webm']);
  for (const entry of fs.readdirSync(MANUAL_DIR)) {
    const ext = path.extname(entry).toLowerCase();
    if (!allowedExts.has(ext)) continue;
    const stem = path.basename(entry, path.extname(entry)).trim();
    if (stem === baseName) return path.join(MANUAL_DIR, entry);
  }
  return null;
}

function escXml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function renderSubtitlePng(text, outPath) {
  const fontSize = 48;
  const approxWidth = Math.max(480, Math.round(text.length * fontSize * 0.56) + 96);
  const pillW = Math.min(1680, approxWidth);
  const pillH = 88;
  const x = (1920 - pillW) / 2;
  const y = 1080 - Math.round(1080 * 0.12) - pillH; // y=862, safe bottom 12-15% zone
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
    <rect x="${x}" y="${y}" width="${pillW}" height="${pillH}" rx="12" fill="#0F172A" fill-opacity="0.86"/>
    <text x="960" y="${y + 60}" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" font-size="${fontSize}" font-weight="700" fill="#FFFFFF">${escXml(text)}</text>
  </svg>`;
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1920 } }).render().asPng();
  fs.writeFileSync(outPath, png);
}

function buildGdocsClean(ffmpegBin, inputPath, outPath, tmpDir) {
  // Source: 1586x1422 VFR 120/1; left border x=0..4; content y=225..995.
  // Fit content into 1920x840 padded at y=20 onto pure #FFFFFF so bottom caption pill (y=862..950) never overlaps diagram.
  const baseVf =
    'crop=1562:855:12:200,scale=1920:840:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:20:color=#FFFFFF,fps=30';

  const partA = path.join(tmpDir, 'gdocs-a.mp4');
  const partB = path.join(tmpDir, 'gdocs-b.mp4');

  // Part A (1.70s): ~0.6s blank page -> paste between 3.0s and 3.2s -> ~1.0s settle
  execFileSync(
    ffmpegBin,
    [
      '-y', '-ss', '2.5', '-t', '1.7', '-i', inputPath,
      '-vf', `${baseVf},format=yuv420p`,
      '-fps_mode', 'cfr', '-r', '30', '-an',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
      partA,
    ],
    { stdio: 'pipe' }
  );

  // Part B (4.30s): skip pause 4.2-7.2s; play 7.2-13.8s (6.6s) at 1.535x -> 4.30s with smooth 1.0->1.18x zoom on table
  // Keeping y bias around 0.44 keeps Q4 Summary visible AND Draft->Review->Share cleanly above the bottom caption pill.
  const zoomVf = [
    baseVf,
    'setpts=(PTS-STARTPTS)/1.535',
    'fps=30',
    'scale=3840:2160:flags=lanczos',
    "zoompan=z='1+0.18*min(1,on/72)':x='(iw-iw/zoom)*0.50':y='(ih-ih/zoom)*0.44':d=1:s=1920x1080:fps=30",
    'format=yuv420p',
  ].join(',');

  execFileSync(
    ffmpegBin,
    [
      '-y', '-ss', '7.2', '-t', '6.6', '-i', inputPath,
      '-vf', zoomVf,
      '-t', '4.3', '-fps_mode', 'cfr', '-r', '30', '-an',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
      partB,
    ],
    { stdio: 'pipe' }
  );

  const list = path.join(tmpDir, 'gdocs-list.txt');
  fs.writeFileSync(list, `file '${partA}'\nfile '${partB}'\n`, 'utf8');
  execFileSync(
    ffmpegBin,
    [
      '-y', '-f', 'concat', '-safe', '0', '-i', list,
      '-t', '6.0', '-fps_mode', 'cfr', '-r', '30', '-an',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
      outPath,
    ],
    { stdio: 'pipe' }
  );
  console.log(`Built clean Google Docs clip -> ${path.relative(ROOT, outPath)} (from ${path.basename(inputPath)})`);
}

function buildWordClean(ffmpegBin, inputPath, outPath, tmpDir) {
  // Source: 1434x1422 VFR 120/1; Q4 Summary y~115..Draft->Review->Share y~745; stray cursor y~860..1240.
  // Crop y=45..815 removes stray cursor & square bottom, fitted into 1920x840 and padded onto pure #FFFFFF at y=20.
  const baseVf =
    'crop=1434:770:0:45,scale=1920:840:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:20:color=#FFFFFF,fps=30';

  const part1 = path.join(tmpDir, 'word-1.mp4');
  const part2 = path.join(tmpDir, 'word-2.mp4');
  const part3 = path.join(tmpDir, 'word-3.mp4');

  // Part 1 (2.50s): 2.2-5.6s (3.4s) at 1.36x -> smooth 1.0->1.25x zoom onto equation + blue box opening
  const vf1 = [
    baseVf,
    'setpts=(PTS-STARTPTS)/1.36',
    'fps=30',
    'scale=3840:2160:flags=lanczos',
    "zoompan=z='1+0.25*min(1,on/66)':x='(iw-iw/zoom)*0.50':y='(ih-ih/zoom)*0.50':d=1:s=1920x1080:fps=30",
    'format=yuv420p',
  ].join(',');
  execFileSync(
    ffmpegBin,
    [
      '-y', '-ss', '2.2', '-t', '3.4', '-i', inputPath,
      '-vf', vf1,
      '-t', '2.5', '-fps_mode', 'cfr', '-r', '30', '-an',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
      part1,
    ],
    { stdio: 'pipe' }
  );

  // Part 2 (2.60s): 5.6-9.4s (3.8s) at 1.46x -> static 1.25x zoom on blue box during Q4->Q5 edit
  const vf2 = [
    baseVf,
    'setpts=(PTS-STARTPTS)/1.46',
    'fps=30',
    'scale=3840:2160:flags=lanczos',
    'crop=w=3072:h=1728:x=384:y=216',
    'scale=1920:1080:flags=lanczos',
    'fps=30',
    'format=yuv420p',
  ].join(',');
  execFileSync(
    ffmpegBin,
    [
      '-y', '-ss', '5.6', '-t', '3.8', '-i', inputPath,
      '-vf', vf2,
      '-t', '2.6', '-fps_mode', 'cfr', '-r', '30', '-an',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
      part2,
    ],
    { stdio: 'pipe' }
  );

  // Part 3 (1.40s): 9.8-12.0s (2.2s) at 1.57x -> blue box closes, clean Q5 confirmed, ease zoom 1.25->1.05x
  const vf3 = [
    baseVf,
    'setpts=(PTS-STARTPTS)/1.57',
    'fps=30',
    'scale=3840:2160:flags=lanczos',
    "zoompan=z='1.25-0.20*min(1,on/30)':x='(iw-iw/zoom)*0.50':y='(ih-ih/zoom)*0.50':d=1:s=1920x1080:fps=30",
    'format=yuv420p',
  ].join(',');
  execFileSync(
    ffmpegBin,
    [
      '-y', '-ss', '9.8', '-t', '2.2', '-i', inputPath,
      '-vf', vf3,
      '-t', '1.4', '-fps_mode', 'cfr', '-r', '30', '-an',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
      part3,
    ],
    { stdio: 'pipe' }
  );

  const list = path.join(tmpDir, 'word-list.txt');
  fs.writeFileSync(list, `file '${part1}'\nfile '${part2}'\nfile '${part3}'\n`, 'utf8');
  execFileSync(
    ffmpegBin,
    [
      '-y', '-f', 'concat', '-safe', '0', '-i', list,
      '-t', '6.5', '-fps_mode', 'cfr', '-r', '30', '-an',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
      outPath,
    ],
    { stdio: 'pipe' }
  );
  console.log(`Built clean Word clip -> ${path.relative(ROOT, outPath)} (from ${path.basename(inputPath)})`);
}

function buildScene5Combined(ffmpegBin, outPath, tmpDir) {
  const s5PartA = path.join(tmpDir, 's5-a.mp4');
  const s5PartB = path.join(tmpDir, 's5-b.mp4');
  // 4.0s Business Report Light -> Dark Mode click -> Dark Mode hold (tpad after -t before -i)
  execFileSync(
    ffmpegBin,
    [
      '-y', '-ss', '3.2', '-t', '2.8',
      '-i', path.join(VIDEO_DIR, 'take-05-pdf-dark.mp4'),
      '-vf', 'scale=1920:1080:out_range=tv:out_color_matrix=bt709,fps=30,tpad=stop_mode=clone:stop_duration=1.2,format=yuv420p',
      '-fps_mode', 'cfr', '-r', '30', '-color_range', 'tv', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
      s5PartA,
    ],
    { stdio: 'pipe' }
  );
  // 2.0s real exported A4 PDF preview (no corner URLs)
  execFileSync(
    ffmpegBin,
    [
      '-y', '-loop', '1', '-t', '2.0',
      '-i', path.join(VIDEO_DIR, 'Q4_Business_Report_preview-p1.png'),
      '-vf', 'scale=1920:1080:out_range=tv:out_color_matrix=bt709,fps=30,format=yuv420p',
      '-fps_mode', 'cfr', '-r', '30', '-color_range', 'tv', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
      s5PartB,
    ],
    { stdio: 'pipe' }
  );
  const s5List = path.join(tmpDir, 's5.txt');
  fs.writeFileSync(s5List, `file '${s5PartA}'\nfile '${s5PartB}'\n`, 'utf8');
  execFileSync(
    ffmpegBin,
    [
      '-y', '-f', 'concat', '-safe', '0', '-i', s5List,
      '-t', '6.0', '-fps_mode', 'cfr', '-r', '30', '-an',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
      outPath,
    ],
    { stdio: 'pipe' }
  );
  console.log(`Built shared Scene 5 clip -> ${path.relative(ROOT, outPath)}`);
}

function buildSceneWithCaption(ffmpegBin, scene, tmpDir, outPath, index) {
  const args = ['-y'];
  if (scene.isImage) {
    args.push('-loop', '1', '-t', String(scene.dur), '-i', scene.src);
  } else {
    if (scene.mediaStart) args.push('-ss', String(scene.mediaStart));
    args.push('-t', String(scene.dur), '-i', scene.src);
  }

  if (scene.caption) {
    const subPng = path.join(tmpDir, `sub-${index}.png`);
    renderSubtitlePng(scene.caption, subPng);
    const fadeOutStart = Math.max(0.2, scene.dur - 0.18).toFixed(2);
    args.push('-loop', '1', '-t', String(scene.dur), '-i', subPng);
    const fc = [
      `[0:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=#18202C,fps=30,setpts=PTS-STARTPTS,trim=duration=${scene.dur}[bg]`,
      `[1:v]format=rgba,fade=t=in:st=0:d=0.18:alpha=1,fade=t=out:st=${fadeOutStart}:d=0.18:alpha=1[ov]`,
      `[bg][ov]overlay=0:0:shortest=1,format=yuv420p[v]`,
    ].join(';');
    args.push('-filter_complex', fc, '-map', '[v]');
  } else {
    args.push(
      '-vf',
      `scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=#18202C,fps=30,setpts=PTS-STARTPTS,trim=duration=${scene.dur},format=yuv420p`
    );
  }

  args.push('-t', String(scene.dur), '-fps_mode', 'cfr', '-r', '30', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', outPath);
  execFileSync(ffmpegBin, args, { stdio: 'pipe' });
}

function writeSyncedSrt() {
  fs.writeFileSync(
    path.join(VIDEO_DIR, 'captions.srt'),
    `1
00:00:00,000 --> 00:00:03,000
Stop fixing AI text by hand.

2
00:00:03,000 --> 00:00:08,000
1 click cleans text, math & diagrams.

3
00:00:08,000 --> 00:00:14,000
Real editable cells. Not an image.

4
00:00:14,000 --> 00:00:20,500
Edit math right inside Word.

5
00:00:20,500 --> 00:00:26,500
Clean PDFs. Dark mode. Crisp SVG.

6
00:00:26,500 --> 00:00:31,500
markdowntodocs.com
`,
    'utf8'
  );
}

const ffmpegBin = findFfmpeg();
const ffprobeBin = findFfprobe(ffmpegBin);
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'promo-build-'));

try {
  const rawGdocs = findManualFile('take-03-gdocs');
  const rawWord = findManualFile('take-04-word');
  const cleanGdocs = path.join(VIDEO_DIR, 'take-03-gdocs-clean.mp4');
  const cleanWord = path.join(VIDEO_DIR, 'take-04-word-clean.mp4');
  const cleanScene5 = path.join(VIDEO_DIR, 'take-05-combined-clean.mp4');

  if (rawGdocs) buildGdocsClean(ffmpegBin, rawGdocs, cleanGdocs, tmpDir);
  if (rawWord) buildWordClean(ffmpegBin, rawWord, cleanWord, tmpDir);
  buildScene5Combined(ffmpegBin, cleanScene5, tmpDir);

  const scenes = [
    { src: path.join(VIDEO_DIR, 'take-01-raw-hook.mp4'), isImage: false, dur: 3.0, caption: 'Stop fixing AI text by hand.' },
    { src: path.join(VIDEO_DIR, 'take-02-paste-ai.mp4'), isImage: false, mediaStart: 0.3, dur: 5.0, caption: '1 click cleans text, math & diagrams.' },
    rawGdocs
      ? { src: cleanGdocs, isImage: false, dur: 6.0, caption: 'Real editable cells. Not an image.' }
      : { src: path.join(VIDEO_DIR, 'draft-scene3-gdocs.png'), isImage: true, dur: 6.0, caption: 'Real editable cells. Not an image.' },
    rawWord
      ? { src: cleanWord, isImage: false, dur: 6.5, caption: 'Edit math right inside Word.' }
      : { src: path.join(VIDEO_DIR, 'draft-scene4-word.png'), isImage: true, dur: 6.5, caption: 'Edit math right inside Word.' },
    { src: cleanScene5, isImage: false, dur: 6.0, caption: 'Clean PDFs. Dark mode. Crisp SVG.' },
    { src: path.join(VIDEO_DIR, 'endcard-1920x1080.png'), isImage: true, dur: 5.0, caption: '' },
  ];

  const segPaths = [];
  for (let i = 0; i < scenes.length; i++) {
    const seg = path.join(tmpDir, `scene-${i + 1}.mp4`);
    buildSceneWithCaption(ffmpegBin, scenes[i], tmpDir, seg, i + 1);
    segPaths.push(seg);
    console.log(`Built scene ${i + 1} (${scenes[i].dur.toFixed(1)}s): ${path.basename(scenes[i].src)}`);
  }

  const listFile = path.join(tmpDir, 'concat.txt');
  fs.writeFileSync(listFile, segPaths.map((p) => `file '${p}'`).join('\n') + '\n', 'utf8');
  execFileSync(
    ffmpegBin,
    [
      '-y', '-f', 'concat', '-safe', '0', '-i', listFile,
      '-vf', 'scale=1920:1080:out_range=tv:out_color_matrix=bt709,format=yuv420p',
      '-an', '-fps_mode', 'cfr', '-r', '30', '-color_range', 'tv',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
      OUT_MP4,
    ],
    { stdio: 'pipe' }
  );

  writeSyncedSrt();

  const probe = JSON.parse(
    execFileSync(
      ffprobeBin,
      ['-v', 'error', '-show_entries', 'stream=codec_type,width,height,codec_name,pix_fmt,r_frame_rate,bit_rate', '-show_entries', 'format=duration,size,bit_rate', '-of', 'json', OUT_MP4],
      { encoding: 'utf8' }
    )
  );
  const st = probe.streams.find((s) => s.codec_type === 'video');
  const audioStreams = probe.streams.filter((s) => s.codec_type === 'audio').length;
  const mb = (Number(probe.format.size) / (1024 * 1024)).toFixed(2);
  const kbps = Math.round(Number(probe.format.bit_rate) / 1000);
  console.log(
    `\nDONE: ${path.relative(ROOT, OUT_MP4)} | ${st.width}x${st.height} ${st.codec_name} ${st.pix_fmt} ${st.r_frame_rate} | ${Number(probe.format.duration).toFixed(2)}s | ${kbps} kbps | ${mb} MB | audio=${audioStreams}`
  );
  if (!rawGdocs || !rawWord) {
    console.log(
      `NOTE: Missing manual clip(s): ${[!rawGdocs && 'take-03-gdocs.*', !rawWord && 'take-04-word.*'].filter(Boolean).join(', ')}`
    );
  }
} finally {
  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
}
