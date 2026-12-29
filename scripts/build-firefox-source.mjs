import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const VERSION = pkg.version;
const RELEASE_DIR = path.join(ROOT, 'release');
const OUT_ZIP = path.join(RELEASE_DIR, `markdown-docs-pdf-studio-firefox-v${VERSION}-source.zip`);
const STAGE = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-source-stage-'));

function copyRecursiveFiltered(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      if (entry === '.DS_Store' || entry === '__MACOSX' || entry === 'Thumbs.db') continue;
      copyRecursiveFiltered(path.join(src, entry), path.join(dest, entry));
    }
    return;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

try {
  // Strictly required source files to reproduce release/markdown-docs-pdf-studio-firefox-v1.0.3.zip
  for (const file of ['package.json', 'package-lock.json', 'tsconfig.json', 'studio.html', 'welcome.html', 'uninstall.html']) {
    copyRecursiveFiltered(path.join(ROOT, file), path.join(STAGE, file));
  }
  copyRecursiveFiltered(
    path.join(ROOT, 'scripts', 'README_BUILD_FIREFOX.md'),
    path.join(STAGE, 'README_BUILD_FIREFOX.md')
  );
  copyRecursiveFiltered(
    path.join(ROOT, 'scripts', 'build-extension.mjs'),
    path.join(STAGE, 'scripts', 'build-extension.mjs')
  );
  copyRecursiveFiltered(path.join(ROOT, 'src'), path.join(STAGE, 'src'));
  copyRecursiveFiltered(path.join(ROOT, 'public'), path.join(STAGE, 'public'));

  fs.mkdirSync(RELEASE_DIR, { recursive: true });
  if (fs.existsSync(OUT_ZIP)) {
    fs.unlinkSync(OUT_ZIP);
  }
  execSync(
    `zip -9 -r "${OUT_ZIP}" . -x '*.DS_Store' '*/.DS_Store' '__MACOSX/*' '*/__MACOSX/*' '*Thumbs.db'`,
    { cwd: STAGE, stdio: 'inherit' }
  );

  const stat = fs.statSync(OUT_ZIP);
  const listing = execSync(`unzip -l "${OUT_ZIP}"`, { encoding: 'utf8' });
  const entryLines = listing
    .split('\n')
    .slice(3)
    .map((l) => l.trim().split(/\s+/).slice(3).join(' '))
    .filter(Boolean);
  for (const forbidden of ['node_modules/', 'docs/', 'release/', 'store-listings/', 'store-assets/', '.git/', '.DS_Store', '__MACOSX']) {
    if (entryLines.some((name) => name.includes(forbidden))) {
      throw new Error(`Forbidden entry "${forbidden}" found inside Firefox source ZIP!`);
    }
  }
  console.log(`Packaged ${path.relative(ROOT, OUT_ZIP)}: ${stat.size} bytes (${(stat.size / 1024).toFixed(2)} KB)`);
} finally {
  fs.rmSync(STAGE, { recursive: true, force: true });
}
