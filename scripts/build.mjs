import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { build } from 'vite';
import { transform as esbuildTransform } from 'esbuild';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');

console.log('Running TypeScript typecheck...');
execSync('npx tsc --noEmit', { stdio: 'inherit', cwd: ROOT });

console.log('Building HTML pages and background service worker...');
await build({
  root: ROOT,
  base: './',
  publicDir: 'public',
  define: {
    __STORE_TARGET__: JSON.stringify('chrome'),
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
    outDir: 'dist',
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

console.log('Building self-contained content.js (IIFE)...');
await build({
  root: ROOT,
  publicDir: false,
  define: {
    __STORE_TARGET__: JSON.stringify('chrome'),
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
    outDir: 'dist',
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

// Verify forbidden directories never entered dist/
for (const forbiddenDir of ['store-listings', 'store-assets', 'docs', 'growth-kit']) {
  if (fs.existsSync(path.join(DIST, forbiddenDir))) {
    throw new Error(`Forbidden directory "${forbiddenDir}" found inside dist/!`);
  }
}

// Re-emit every JS bundle in dist/ with esbuild charset: 'ascii' so all Unicode literals
// (including KaTeX/DOMPurify regexes) become pure ASCII \uXXXX escapes.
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

for (const filePath of walkFiles(DIST)) {
  if (path.extname(filePath).toLowerCase() === '.js') {
    const source = fs.readFileSync(filePath, 'utf8');
    const result = await esbuildTransform(source, {
      loader: 'js',
      minify: true,
      charset: 'ascii',
    });
    // esbuild charset:'ascii' escapes strings & comments, while keeping literal UTF-8 inside RegExp
    // literals (/.../). Escape any remaining non-ASCII UTF-16 code units as \uXXXX.
    const asciiCode = result.code.replace(/[^\x00-\x7F]/g, (ch) => {
      return `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`;
    });
    // Verify JS syntax (both ES modules and IIFE) remains 100% valid after escaping RegExp literals
    await esbuildTransform(asciiCode, { loader: 'js', minify: false, charset: 'ascii' });
    fs.writeFileSync(filePath, asciiCode, 'utf8');
  }
}

// Verify all text assets in dist/ are strict valid UTF-8 and JS bundles are pure ASCII
const decoder = new TextDecoder('utf-8', { fatal: true });
const textExts = new Set(['.js', '.css', '.html', '.json']);
let checkedTextFiles = 0;
let checkedJsFiles = 0;

for (const filePath of walkFiles(DIST)) {
  const ext = path.extname(filePath).toLowerCase();
  if (!textExts.has(ext)) continue;

  const buf = fs.readFileSync(filePath);
  const rel = path.relative(ROOT, filePath);
  let decoded;
  try {
    decoded = decoder.decode(buf);
  } catch (err) {
    throw new Error(`Invalid UTF-8 byte sequence in ${rel}: ${err.message}`);
  }
  checkedTextFiles++;

  // Verify no Chromium-forbidden Unicode non-characters (U+FDD0..U+FDEF, U+FFFE, U+FFFF)
  for (let i = 0; i < decoded.length; i++) {
    const cp = decoded.codePointAt(i);
    if (
      cp !== undefined &&
      ((cp >= 0xfdd0 && cp <= 0xfdef) || (cp & 0xffff) === 0xfffe || (cp & 0xffff) === 0xffff)
    ) {
      throw new Error(`Forbidden Unicode non-character U+${cp.toString(16).toUpperCase()} in ${rel}`);
    }
    if (cp !== undefined && cp > 0xffff) i++;
  }

  if (ext === '.js') {
    for (let i = 0; i < buf.length; i++) {
      if (buf[i] > 0x7f) {
        throw new Error(`Non-ASCII byte 0x${buf[i].toString(16)} at offset ${i} in ${rel}`);
      }
    }
    checkedJsFiles++;
  }
}

// Verify content.js does not bundle docx-export, fflate, or mermaid
const contentJs = fs.readFileSync(path.join(DIST, 'content.js'), 'utf8');
if (contentJs.includes('word/document.xml') || contentJs.includes('fflate') || contentJs.includes('mermaid.initialize')) {
  throw new Error('dist/content.js unexpectedly contains docx-export / fflate / mermaid code!');
}

for (const forbidden of ['store-listings', 'store-assets', 'docs', 'growth-kit', 'competitor_ux_audit.md', 'markdown_seo_geo_masterplan.md', 'markdown_seo_masterplan.md']) {
  if (fs.existsSync(path.join(DIST, forbidden))) {
    throw new Error(`Forbidden path "${forbidden}" found inside dist/!`);
  }
}

console.log(
  `Verified ${checkedTextFiles} UTF-8 text files and ${checkedJsFiles} pure-ASCII JS files in dist/.`
);
console.log('Build completed cleanly into dist/.');
