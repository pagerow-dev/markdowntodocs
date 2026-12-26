import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const BASE = 'https://markdowntodocs.com';

export function extractSitemapUrls(xml) {
  if (typeof xml !== 'string' || !xml.trim()) return [];
  const seen = new Set();
  const out = [];
  for (const match of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)) {
    const url = match[1].trim();
    if (url && !seen.has(url)) {
      seen.add(url);
      out.push(url);
    }
  }
  return out;
}

function extractSitemapLastmodMap(xml) {
  const map = new Map();
  if (typeof xml !== 'string' || !xml.trim()) return map;
  for (const match of xml.matchAll(/<url>([\s\S]*?)<\/url>/gi)) {
    const block = match[1];
    const locMatch = block.match(/<loc>\s*([^<\s]+)\s*<\/loc>/i);
    if (!locMatch) continue;
    const loc = locMatch[1].trim();
    const modMatch = block.match(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/i);
    map.set(loc, modMatch ? modMatch[1].trim() : '');
  }
  return map;
}

export function mapChangedFilesToUrls(
  changedFiles,
  sitemapUrls,
  { prevSitemapXml = '', currentSitemapXml = '', keyFilename = '', submitAll = false } = {}
) {
  const allowed = new Set(sitemapUrls);
  const files = (changedFiles || []).map((f) => f.trim().replace(/\\/g, '/')).filter(Boolean);

  const globalTriggers = new Set(
    [
      keyFilename ? `docs/${keyFilename}` : '',
      'docs/assets/web-pages.css',
      'docs/assets/cws-utm.js',
    ].filter(Boolean)
  );

  if (submitAll || files.some((f) => globalTriggers.has(f))) {
    return [...sitemapUrls];
  }

  const candidates = new Set();

  if (currentSitemapXml) {
    const prevMap = extractSitemapLastmodMap(prevSitemapXml);
    const currMap = extractSitemapLastmodMap(currentSitemapXml);
    for (const [loc, mod] of currMap.entries()) {
      if (!prevMap.has(loc) || prevMap.get(loc) !== mod) {
        candidates.add(loc);
      }
    }
  }

  for (const file of files) {
    if (!file.startsWith('docs/')) continue;
    if (
      file === 'docs/index.html' ||
      file === 'docs/assets/landing.css' ||
      file === 'docs/assets/studio-web.js' ||
      file === 'docs/assets/studio-web.css'
    ) {
      candidates.add(`${BASE}/`);
      continue;
    }

    const subIndex = file.match(/^docs\/(.+)\/index\.html$/);
    if (subIndex) {
      candidates.add(`${BASE}/${subIndex[1]}/`);
      continue;
    }

    const rootHtml = file.match(/^docs\/([^/]+\.html)$/);
    if (rootHtml) {
      candidates.add(`${BASE}/${rootHtml[1]}`);
    }
  }

  return [...candidates].filter((url) => allowed.has(url));
}

export function buildIndexNowPayload({ host, key, urlList }) {
  return {
    host,
    key,
    keyLocation: `https://${host}/${key}.txt`,
    urlList,
  };
}

async function waitForKeyFile(keyLocation, expectedKey, { maxAttempts = 8, delayMs = 15000 } = {}) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(keyLocation, { cache: 'no-store' });
      if (res.ok) {
        const body = (await res.text()).trim();
        if (body === expectedKey) {
          console.log(`Verified IndexNow key file at ${keyLocation} (attempt ${attempt}).`);
          return true;
        }
        console.warn(
          `Key file mismatch at ${keyLocation} (attempt ${attempt}): got length ${body.length}.`
        );
      } else {
        console.warn(`Key file check HTTP ${res.status} at ${keyLocation} (attempt ${attempt}).`);
      }
    } catch (err) {
      console.warn(`Key file fetch error (attempt ${attempt}): ${err.message}`);
    }
    if (attempt < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  return false;
}

async function main() {
  const key = (process.env.INDEXNOW_KEY || '').trim();
  const host = (process.env.INDEXNOW_HOST || 'markdowntodocs.com').trim();
  const submitAll = String(process.env.SUBMIT_ALL || 'false').toLowerCase() === 'true';
  const changedFiles = (process.env.CHANGED_FILES || '').split(/\r?\n/).filter(Boolean);
  const prevSitemapXml = process.env.PREV_SITEMAP_XML || '';

  if (!/^[a-f0-9]{32}$/.test(key)) {
    throw new Error('INDEXNOW_KEY must be a 32-character lowercase hexadecimal string.');
  }

  const keyFilename = `${key}.txt`;
  const keyPath = path.join(process.cwd(), 'docs', keyFilename);
  if (!fs.existsSync(keyPath)) {
    throw new Error(`Missing IndexNow key file: docs/${keyFilename}`);
  }
  const keyFileContent = fs.readFileSync(keyPath, 'utf8').trim();
  if (keyFileContent !== key) {
    throw new Error(`docs/${keyFilename} content does not match INDEXNOW_KEY.`);
  }

  const sitemapPath = path.join(process.cwd(), 'docs', 'sitemap.xml');
  const currentSitemapXml = fs.readFileSync(sitemapPath, 'utf8');
  const sitemapUrls = extractSitemapUrls(currentSitemapXml);

  const urlList = mapChangedFilesToUrls(changedFiles, sitemapUrls, {
    prevSitemapXml,
    currentSitemapXml,
    keyFilename,
    submitAll,
  });

  if (urlList.length === 0) {
    console.log('No changed sitemap URLs to submit.');
    return;
  }

  const payload = buildIndexNowPayload({ host, key, urlList });
  const keyOk = await waitForKeyFile(payload.keyLocation, key);
  if (!keyOk) {
    throw new Error(
      `IndexNow key file was not reachable at ${payload.keyLocation} after waiting for deploy.`
    );
  }

  console.log(`Submitting ${urlList.length} URL(s) to IndexNow:`, urlList);
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  console.log(`IndexNow response: HTTP ${res.status}${text ? ` — ${text}` : ''}`);
  if (res.status !== 200 && res.status !== 202) {
    throw new Error(`IndexNow submission failed with HTTP ${res.status}: ${text}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err.message || err);
    process.exit(1);
  });
}
