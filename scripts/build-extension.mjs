import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { build } from 'vite';
import { transform as esbuildTransform } from 'esbuild';

const targetArg = process.argv.find((a) => a.startsWith('--target='));
const TARGET = targetArg ? targetArg.slice('--target='.length).trim().toLowerCase() : '';
if (!['chrome', 'edge', 'firefox'].includes(TARGET)) {
  console.error('Usage: node scripts/build-extension.mjs --target=chrome|edge|firefox');
  process.exit(1);
}

const ROOT = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const VERSION = pkg.version;
const DIST = path.join(ROOT, `dist-${TARGET}`);
const RELEASE_DIR = path.join(ROOT, 'release');
const ZIP_PATH = path.join(RELEASE_DIR, `markdown-docs-pdf-studio-${TARGET}-v${VERSION}.zip`);
const MAX_BYTES = 5 * 1024 * 1024;

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else {
      out.push(full);
    }
  }
  return out;
}

function replaceOrThrow(content, search, replacement, fileLabel) {
  if (typeof search === 'string') {
    if (!content.includes(search)) {
      throw new Error(`[${TARGET}] Expected pattern not found in ${fileLabel}: ${search.slice(0, 80)}`);
    }
    return content.replaceAll(search, replacement);
  }
  if (!search.test(content)) {
    throw new Error(`[${TARGET}] Expected regex not found in ${fileLabel}: ${search}`);
  }
  return content.replace(search, replacement);
}

function applyEdgeTransforms(distDir) {
  // 1. manifest.json sanity
  const manifestPath = path.join(distDir, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.version = VERSION;
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

  // 2. All 54 locales
  const localesDir = path.join(distDir, '_locales');
  for (const locale of fs.readdirSync(localesDir).sort()) {
    const msgPath = path.join(localesDir, locale, 'messages.json');
    if (!fs.existsSync(msgPath)) continue;
    const data = JSON.parse(fs.readFileSync(msgPath, 'utf8'));
    if (locale === 'en' && typeof data.extDescription?.message === 'string') {
      data.extDescription.message = data.extDescription.message.replace(/\bin Chrome\b/g, 'in Edge');
    }
    for (const key of Object.keys(data)) {
      if (typeof data[key]?.description === 'string') {
        data[key].description = data[key].description.replace(/Chrome Web Store/g, 'Microsoft Edge Add-ons');
      }
    }
    fs.writeFileSync(msgPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
  }

  // 3. studio.html
  const studioPath = path.join(distDir, 'studio.html');
  let studio = fs.readFileSync(studioPath, 'utf8');
  studio = studio
    .replaceAll('chrome://extensions', 'edge://extensions')
    .replaceAll('Open Chrome Extensions', 'Open Edge Extensions')
    .replaceAll('Enable Chrome permission', 'Enable Edge permission')
    .replaceAll('Generated locally in Chrome', 'Generated locally in Edge');
  studio = replaceOrThrow(
    studio,
    '<div><strong>PDF:</strong> Chrome &amp; Edge (not supported in Firefox)</div>',
    '<div><strong>PDF:</strong> Edge (not supported in Firefox)</div>',
    'studio.html'
  );
  studio = replaceOrThrow(
    studio,
    /<aside id="rating-widget"[\s\S]*?<\/aside>/,
    `<aside id="rating-widget" class="rating-widget rating-widget--feedback-only hidden" aria-label="Share feedback">
    <div class="modal-header">
      <div class="rating-widget-heading">
        <span class="rating-widget-icon" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
        </span>
        <strong id="rating-widget-title">How is it working so far?</strong>
      </div>
      <button id="btn-dismiss-rating" class="btn btn-sm" type="button" aria-label="Dismiss">✕</button>
    </div>
    <p id="rating-widget-body" class="form-msg">Share a quick note or report an issue so we can keep improving it (100% optional).</p>
    <div class="rating-actions">
      <a id="btn-rate-cws" class="btn btn-sm rating-action-link hidden" href="https://markdowntodocs.com/" target="_blank" rel="noopener noreferrer">Rate this extension</a>
      <a id="btn-rate-feedback" class="btn btn-sm rating-action-link" href="https://forms.gle/zqfSjAYLtBGDnu7j8" target="_blank" rel="noopener noreferrer">Send Feedback / Report Issue</a>
    </div>
  </aside>`,
    'studio.html'
  );
  fs.writeFileSync(studioPath, studio, 'utf8');

  // 4. welcome.html
  const welcomePath = path.join(distDir, 'welcome.html');
  let welcome = fs.readFileSync(welcomePath, 'utf8');
  welcome = welcome
    .replaceAll('chrome://extensions', 'edge://extensions')
    .replaceAll('directly inside Chrome.', 'directly inside Edge.')
    .replaceAll('Chrome disables extension access', 'Edge disables extension access');
  fs.writeFileSync(welcomePath, welcome, 'utf8');
}

function applyFirefoxTransforms(distDir) {
  // 1. manifest.json: Firefox MV3 background.scripts + gecko Desktop-only + keep include_globs
  const manifestPath = path.join(distDir, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.version = VERSION;
  manifest.background = {
    scripts: ['background.js'],
    type: 'module',
  };
  manifest.browser_specific_settings = {
    gecko: {
      id: 'markdown-to-docs@markdowntodocs.com',
      strict_min_version: '142.0',
      data_collection_permissions: {
        required: ['none'],
      },
    },
  };
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

  // 2. All 54 locales
  const localesDir = path.join(distDir, '_locales');
  for (const locale of fs.readdirSync(localesDir).sort()) {
    const msgPath = path.join(localesDir, locale, 'messages.json');
    if (!fs.existsSync(msgPath)) continue;
    const data = JSON.parse(fs.readFileSync(msgPath, 'utf8'));
    if (locale === 'en' && typeof data.extDescription?.message === 'string') {
      data.extDescription.message = data.extDescription.message.replace(/\bin Chrome\b/g, 'in Firefox');
    }
    for (const key of Object.keys(data)) {
      if (typeof data[key]?.description === 'string') {
        data[key].description = data[key].description.replace(/Chrome Web Store/g, 'Firefox Add-ons (AMO)');
      }
    }
    fs.writeFileSync(msgPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
  }

  // 3. studio.html
  const studioPath = path.join(distDir, 'studio.html');
  let studio = fs.readFileSync(studioPath, 'utf8');
  studio = replaceOrThrow(
    studio,
    'title="Export clean PDF without website URL header or footer"',
    'title="Save PDF — in Firefox print dialog: More settings → uncheck Headers and footers to hide URL &amp; date"',
    'studio.html'
  );
  studio = replaceOrThrow(
    studio,
    '<span id="pdf-btn-sub" class="btn-sub-caption">Clean A4 · No URL</span>',
    '<span id="pdf-btn-sub" class="btn-sub-caption">A4 / Letter · Print PDF</span>',
    'studio.html'
  );
  studio = replaceOrThrow(
    studio,
    /<div id="file-url-hint" class="hint-banner hidden">[\s\S]*?<\/span>/,
    `<div id="file-url-hint" class="hint-banner hidden">
      <span>
        <strong>Local <code>.md</code> Files:</strong>
        Drag &amp; drop any <code>.md</code> file into Live Studio or click <strong>Open</strong>. For optional <code>file://</code> &amp; GitHub Raw access, open <code>about:addons</code> → <strong>Permissions</strong> to manage site or local-file permissions if available in your Firefox version.
      </span>`,
    'studio.html'
  );
  studio = replaceOrThrow(
    studio,
    'Generated locally in Chrome',
    'Generated locally in Firefox',
    'studio.html'
  );
  studio = replaceOrThrow(
    studio,
    '<div><strong>PDF:</strong> Chrome &amp; Edge (not supported in Firefox)</div>',
    '<div><strong>PDF:</strong> not supported in Firefox</div>',
    'studio.html'
  );
  studio = replaceOrThrow(
    studio,
    /<p class="modal-subtitle">\s*Enable Chrome permission once[\s\S]*?<div class="modal-footer">\s*<button id="btn-copy-extensions-url" class="btn btn-primary" type="button">Copy chrome:\/\/extensions<\/button>\s*<\/div>/,
    `<p class="modal-subtitle">
        You can open local <code>.md</code> files immediately by dragging them into Live Studio or clicking <strong>Open</strong>. For optional direct <code>file://</code> &amp; GitHub Raw viewing:
      </p>
      <ol class="local-setup-steps">
        <li>
          <strong>Step 1 — Open Add-ons Manager:</strong>
          Copy <code>about:addons</code> below, open it in a new tab, select this extension, and open the <strong>Permissions</strong> tab.
        </li>
        <li>
          <strong>Step 2 — Review Permissions:</strong>
          Manage site and optional local-file permissions if available in your Firefox version. Return here anytime to check status.
        </li>
      </ol>
      <div class="modal-footer">
        <button id="btn-copy-extensions-url" class="btn btn-primary" type="button">Copy about:addons</button>
      </div>`,
    'studio.html'
  );
  studio = replaceOrThrow(
    studio,
    /<aside id="rating-widget"[\s\S]*?<\/aside>/,
    `<aside id="rating-widget" class="rating-widget rating-widget--feedback-only hidden" aria-label="Share feedback">
    <div class="modal-header">
      <div class="rating-widget-heading">
        <span class="rating-widget-icon" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
        </span>
        <strong id="rating-widget-title">How is it working so far?</strong>
      </div>
      <button id="btn-dismiss-rating" class="btn btn-sm" type="button" aria-label="Dismiss">✕</button>
    </div>
    <p id="rating-widget-body" class="form-msg">Share a quick note or report an issue so we can keep improving it (100% optional).</p>
    <div class="rating-actions">
      <a id="btn-rate-cws" class="btn btn-sm rating-action-link hidden" href="https://markdowntodocs.com/" target="_blank" rel="noopener noreferrer">Rate this extension</a>
      <a id="btn-rate-feedback" class="btn btn-sm rating-action-link" href="https://forms.gle/zqfSjAYLtBGDnu7j8" target="_blank" rel="noopener noreferrer">Send Feedback / Report Issue</a>
    </div>
  </aside>`,
    'studio.html'
  );
  fs.writeFileSync(studioPath, studio, 'utf8');

  // 4. welcome.html
  const welcomePath = path.join(distDir, 'welcome.html');
  let welcome = fs.readFileSync(welcomePath, 'utf8');
  welcome = replaceOrThrow(
    welcome,
    'or a <strong>Clean PDF without website URL header/footer</strong> — directly inside Chrome.',
    'or a <strong>Multi-Page &amp; Single-Page PDF</strong> (uncheck Headers and footers under More settings in Firefox Print to hide URL &amp; date) — directly inside Firefox.',
    'welcome.html'
  );
  welcome = replaceOrThrow(
    welcome,
    /<section class="card">\s*<h2>Enable Automatic Viewing for Local <code>\.md<\/code> Files<\/h2>[\s\S]*?<\/section>/,
    `<section class="card">
      <h2>Open Local <code>.md</code> Files &amp; GitHub Raw in Firefox</h2>
      <p>
        In Firefox, the fastest and most reliable way to open local <code>.md</code> files is to drag and drop them into Live Studio (or click <strong>Open</strong>). For optional direct viewing on GitHub Raw and supported <code>file://</code> tabs:
      </p>
      <ol class="steps-list">
        <li>Open <span class="code-chip">about:addons</span> in a new tab.</li>
        <li>Select <strong>Markdown Viewer, Editor &amp; Converter to Google Docs, Word &amp; PDF</strong> and open the <strong>Permissions</strong> tab.</li>
        <li>Verify site permissions (and if your Firefox version offers a local-file permission toggle, you can enable it here). If Firefox prompts to save a local <code>.md</code> file instead of displaying it, drop it directly into Live Studio.</li>
      </ol>
    </section>`,
    'welcome.html'
  );
  welcome = replaceOrThrow(
    welcome,
    '<li><strong>Clean Multi-Page &amp; Single-Page PDF:</strong> <strong>10 office fonts, 10–24 pt, 5 paper sizes</strong> (<code>A4</code>, <code>Letter</code>, <code>Legal</code>, <code>A3</code>, <code>A5</code>), <code>Portrait</code> / <code>Landscape</code>, optional running headers/page numbers, and <strong>Clean PDF without website URL header/footer</strong>.</li>',
    '<li><strong>Multi-Page &amp; Single-Page PDF:</strong> <strong>10 office fonts, 10–24 pt, 5 paper sizes</strong> (<code>A4</code>, <code>Letter</code>, <code>Legal</code>, <code>A3</code>, <code>A5</code>), <code>Portrait</code> / <code>Landscape</code> (in Firefox Print, open <em>More settings</em> and uncheck <em>Headers and footers</em> to hide URL &amp; date).</li>',
    'welcome.html'
  );
  fs.writeFileSync(welcomePath, welcome, 'utf8');
}

function validateTargetOutput(distDir) {
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const textExts = new Set(['.js', '.css', '.html', '.json']);
  let checkedTextFiles = 0;
  let checkedJsFiles = 0;

  // Forbidden directories
  for (const forbiddenDir of ['store-listings', 'store-assets', 'docs', 'growth-kit']) {
    if (fs.existsSync(path.join(distDir, forbiddenDir))) {
      throw new Error(`[${TARGET}] Forbidden directory "${forbiddenDir}" found inside dist!`);
    }
  }

  // Manifest sanity
  const manifest = JSON.parse(fs.readFileSync(path.join(distDir, 'manifest.json'), 'utf8'));
  if (manifest.version !== VERSION) {
    throw new Error(`[${TARGET}] manifest.json version ${manifest.version} !== ${VERSION}`);
  }

  // External CDN check
  const cdnRegex = /(?:cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|https:\/\/cdn\.)/i;

  for (const filePath of walkFiles(distDir)) {
    const ext = path.extname(filePath).toLowerCase();
    if (!textExts.has(ext)) continue;

    const buf = fs.readFileSync(filePath);
    const rel = path.relative(distDir, filePath);
    const decoded = decoder.decode(buf);
    checkedTextFiles++;

    // Unicode non-characters check
    for (let i = 0; i < decoded.length; i++) {
      const cp = decoded.codePointAt(i);
      if (
        cp !== undefined &&
        ((cp >= 0xfdd0 && cp <= 0xfdef) || (cp & 0xffff) === 0xfffe || (cp & 0xffff) === 0xffff)
      ) {
        throw new Error(`[${TARGET}] Forbidden Unicode non-character U+${cp.toString(16).toUpperCase()} in ${rel}`);
      }
      if (cp !== undefined && cp > 0xffff) i++;
    }

    if (ext === '.js') {
      for (let i = 0; i < buf.length; i++) {
        if (buf[i] > 0x7f) {
          throw new Error(`[${TARGET}] Non-ASCII byte 0x${buf[i].toString(16)} at offset ${i} in ${rel}`);
        }
      }
      checkedJsFiles++;
    }

    if ((ext === '.js' || ext === '.css' || ext === '.html') && cdnRegex.test(decoded)) {
      throw new Error(`[${TARGET}] External CDN URL detected in ${rel}`);
    }

    if (/celje/i.test(decoded)) {
      throw new Error(`[${TARGET}] Forbidden city "Celje" found in ${rel}`);
    }

    // Target-specific forbidden visible strings in HTML & _locales
    if (ext === '.html' || (rel.startsWith('_locales/') && ext === '.json')) {
      const forbidden =
        TARGET === 'edge'
          ? [/\bchrome\b/i, /chrome:\/\//i, /chromewebstore/i, /share a review/i]
          : TARGET === 'firefox'
            ? [
                /\bchrome\b/i,
                /chrome:\/\//i,
                /chromewebstore/i,
                /\bedge\b/i,
                /edge:\/\//i,
                /allow access to file urls/i,
                /clean a4\s*·\s*no url/i,
                /firefox\s*153\+/i,
                /share a review/i,
              ]
            : [];
      for (const rx of forbidden) {
        if (rx.test(decoded)) {
          throw new Error(`[${TARGET}] Forbidden pattern ${rx} found in ${rel}`);
        }
      }
    }
  }

  // Validate all 54 locales JSON + length limits
  const localesDir = path.join(distDir, '_locales');
  const locales = fs
    .readdirSync(localesDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
  if (locales.length !== 54) {
    throw new Error(`[${TARGET}] Expected 54 locales in dist, found ${locales.length}`);
  }
  for (const locale of locales) {
    const data = JSON.parse(fs.readFileSync(path.join(localesDir, locale, 'messages.json'), 'utf8'));
    const nameLen = (data.extName?.message ?? '').length;
    const descLen = (data.extDescription?.message ?? '').length;
    if (nameLen < 1 || nameLen > 75) {
      throw new Error(`[${TARGET}] Locale ${locale} extName length ${nameLen} out of 1..75`);
    }
    if (descLen < 1 || descLen > 132) {
      throw new Error(`[${TARGET}] Locale ${locale} extDescription length ${descLen} out of 1..132`);
    }
  }

  // Ensure content.js never pulls in docx-export / fflate / mermaid
  const contentJs = fs.readFileSync(path.join(distDir, 'content.js'), 'utf8');
  if (contentJs.includes('word/document.xml') || contentJs.includes('fflate') || contentJs.includes('mermaid.initialize')) {
    throw new Error(`[${TARGET}] content.js unexpectedly contains docx-export / fflate / mermaid code!`);
  }

  // Verify no Chrome Web Store / wrong-browser strings leaked into built JS
  const nonChromeJsForbidden =
    TARGET === 'edge'
      ? [/chromewebstore\.google\.com/i, /chrome:\/\/extensions/i, /Copy Chrome Web Store/i, /Chrome Extension Details/i, /Rate on Chrome Web Store/i, /Share a review/i]
      : TARGET === 'firefox'
        ? [
            /chromewebstore\.google\.com/i,
            /chrome:\/\/extensions/i,
            /edge:\/\/extensions/i,
            /Copy Chrome Web Store/i,
            /Chrome Extension Details/i,
            /Edge Extension Details/i,
            /Rate on Chrome Web Store/i,
            /Share a review/i,
            /Allow access to file URLs/i,
            /Clean A4 \\u00b7 No URL/i,
            /Firefox 153\+/i,
          ]
        : [];
  for (const filePath of walkFiles(distDir)) {
    if (path.extname(filePath).toLowerCase() !== '.js') continue;
    const js = fs.readFileSync(filePath, 'utf8');
    const rel = path.relative(distDir, filePath);
    for (const rx of nonChromeJsForbidden) {
      if (rx.test(js)) {
        throw new Error(`[${TARGET}] Forbidden string ${rx} leaked into built JS ${rel}`);
      }
    }
  }

  return { checkedTextFiles, checkedJsFiles, localeCount: locales.length };
}

console.log(`[${TARGET}] Running TypeScript typecheck...`);
execSync('npx tsc --noEmit', { stdio: 'inherit', cwd: ROOT });

console.log(`[${TARGET}] Building HTML pages and background script (v${VERSION})...`);
await build({
  root: ROOT,
  base: './',
  publicDir: 'public',
  define: {
    __STORE_TARGET__: JSON.stringify(TARGET),
  },
  resolve: {
    dedupe: ['marked'],
    alias: {
      marked: path.join(ROOT, 'node_modules', 'marked'),
    },
  },
  esbuild: {
    charset: 'ascii',
  },
  build: {
    target: 'es2022',
    outDir: path.basename(DIST),
    emptyOutDir: true,
    minify: 'esbuild',
    sourcemap: false,
    rollupOptions: {
      input: {
        studio: path.join(ROOT, 'studio.html'),
        welcome: path.join(ROOT, 'welcome.html'),
        uninstall: path.join(ROOT, 'uninstall.html'),
        background: path.join(ROOT, 'src', 'background.ts'),
      },
      output: {
        entryFileNames: (chunk) => (chunk.name === 'background' ? 'background.js' : 'assets/[name]-[hash].js'),
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
  },
});

console.log(`[${TARGET}] Building self-contained content.js (IIFE)...`);
await build({
  root: ROOT,
  publicDir: false,
  define: {
    __STORE_TARGET__: JSON.stringify(TARGET),
  },
  resolve: {
    dedupe: ['marked'],
    alias: {
      marked: path.join(ROOT, 'node_modules', 'marked'),
    },
  },
  esbuild: {
    charset: 'ascii',
  },
  build: {
    target: 'es2022',
    outDir: path.basename(DIST),
    emptyOutDir: false,
    minify: 'esbuild',
    sourcemap: false,
    lib: {
      entry: path.join(ROOT, 'src', 'content.ts'),
      name: 'MarkdownStudioViewer',
      formats: ['iife'],
      fileName: () => 'content.js',
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});

if (TARGET === 'edge') {
  applyEdgeTransforms(DIST);
} else if (TARGET === 'firefox') {
  applyFirefoxTransforms(DIST);
} else {
  const manifestPath = path.join(DIST, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.version = VERSION;
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
}

// Re-emit every JS bundle with pure-ASCII esbuild + RegExp literal escaping
for (const filePath of walkFiles(DIST)) {
  if (path.extname(filePath).toLowerCase() === '.js') {
    const source = fs.readFileSync(filePath, 'utf8');
    const result = await esbuildTransform(source, {
      loader: 'js',
      minify: true,
      charset: 'ascii',
    });
    const asciiCode = result.code.replace(/[^\x00-\x7F]/g, (ch) => {
      return `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`;
    });
    await esbuildTransform(asciiCode, { loader: 'js', minify: false, charset: 'ascii' });
    fs.writeFileSync(filePath, asciiCode, 'utf8');
  }
}

const checks = validateTargetOutput(DIST);

fs.mkdirSync(RELEASE_DIR, { recursive: true });
if (fs.existsSync(ZIP_PATH)) {
  fs.unlinkSync(ZIP_PATH);
}
execSync(
  `zip -9 -r "${ZIP_PATH}" . -x '*.DS_Store' '*/.DS_Store' '__MACOSX/*' '*/__MACOSX/*' '*Thumbs.db' '*.map'`,
  { cwd: DIST, stdio: 'inherit' }
);

const stat = fs.statSync(ZIP_PATH);
const kb = (stat.size / 1024).toFixed(2);
if (stat.size >= MAX_BYTES) {
  throw new Error(`[${TARGET}] ZIP size ${stat.size} bytes (${kb} KB) exceeds 5 MB limit!`);
}

const listing = execSync(`unzip -l "${ZIP_PATH}"`, { encoding: 'utf8' });
if (!/^\s*\d+\s+\S+\s+\S+\s+manifest\.json$/m.test(listing)) {
  throw new Error(`[${TARGET}] manifest.json is not strictly at the root of the ZIP!`);
}
for (const junk of ['.DS_Store', '__MACOSX', 'Thumbs.db']) {
  if (listing.includes(junk)) {
    throw new Error(`[${TARGET}] Forbidden OS junk "${junk}" found inside ZIP!`);
  }
}
if (/\.map\b/i.test(listing)) {
  throw new Error(`[${TARGET}] Source map (*.map) found inside ZIP!`);
}

console.log(
  `[${TARGET}] Verified ${checks.checkedTextFiles} UTF-8 files, ${checks.checkedJsFiles} pure-ASCII JS files, ${checks.localeCount} locales.`
);
console.log(`[${TARGET}] Packaged ${path.relative(ROOT, ZIP_PATH)}: ${stat.size} bytes (${kb} KB)`);
