import { renderMarkdownToHtml } from './markdown-engine';
import { copyRichTextToClipboard } from './clipboard-html';
import {
  getStorageValues,
  resolveEffectiveTheme,
  setStorageValue,
  type ThemeMode,
} from './storage';

const VIEWER_HOST_ID = 'md-studio-viewer-host';

const MARKDOWN_EXT_RE = /\.(md|markdown|mdown|mkd)$/;

export function shouldRenderRawGithubUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.toLowerCase() !== 'raw.githubusercontent.com') {
      return false;
    }
    return MARKDOWN_EXT_RE.test(parsed.pathname.toLowerCase());
  } catch {
    return false;
  }
}

function isRawMarkdownDocument(): boolean {
  const ct = (document.contentType || '').toLowerCase();
  const isRawGithubHost = window.location.hostname.toLowerCase() === 'raw.githubusercontent.com';
  if (isRawGithubHost) {
    return shouldRenderRawGithubUrl(window.location.href);
  }
  if (ct === 'text/markdown' || ct === 'text/x-markdown') {
    return true;
  }
  if (ct === 'text/plain') {
    const path = window.location.pathname.toLowerCase();
    if (MARKDOWN_EXT_RE.test(path)) {
      return true;
    }
  }
  // Fallback check if browser exposed a single <pre> raw text document on .md URL
  const path = window.location.pathname.toLowerCase();
  if (
    MARKDOWN_EXT_RE.test(path) &&
    document.body &&
    document.body.children.length === 1 &&
    document.body.firstElementChild?.tagName === 'PRE'
  ) {
    return true;
  }
  return false;
}

function getRawMarkdownText(): { rawText: string; rawPre: HTMLPreElement | null } {
  const pre = document.body?.querySelector('pre');
  if (pre && document.body.children.length === 1) {
    return { rawText: pre.textContent ?? '', rawPre: pre };
  }
  return { rawText: document.body?.textContent ?? '', rawPre: null };
}

function buildViewerStyles(theme: ThemeMode): string {
  const isDark = theme === 'dark';
  const bgApp = isDark ? '#161615' : '#FAF9F6';
  const bgSurface = isDark ? '#1F1F1D' : '#FFFFFF';
  const bgToolbar = isDark ? '#222220' : '#FAF9F6';
  const bgElevated = isDark ? '#2A2A27' : '#F3F1EC';
  const border = isDark ? '#2E2E2B' : '#E7E4DC';
  const borderStrong = isDark ? '#3E3E3A' : '#D6D2C7';
  const text = isDark ? '#F5F4F0' : '#1C1C1B';
  const muted = isDark ? '#B8B5AC' : '#575550';
  const accent = isDark ? '#F5F4F0' : '#1C1C1B';

  return `
    :host {
      all: initial;
      display: block;
      font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, Arial, sans-serif;
      color: ${text};
      background-color: ${bgApp};
      min-height: 100vh;
    }
    * { box-sizing: border-box; }
    .toolbar {
      position: sticky;
      top: 0;
      z-index: 99999;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 20px;
      background-color: ${bgToolbar};
      border-bottom: 1.5px solid ${border};
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 14px;
      font-weight: 700;
      color: ${text};
    }
    .mark {
      width: 32px;
      height: 32px;
      border-radius: 9px;
      background-color: #C62828;
      color: #FFFFFF;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      overflow: hidden;
      flex-shrink: 0;
    }
    .controls {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .seg {
      display: inline-flex;
      border: 1.5px solid ${borderStrong};
      border-radius: 10px;
      overflow: hidden;
      background-color: ${bgElevated};
    }
    .seg button {
      height: 36px;
      padding: 0 14px;
      border: none;
      background: transparent;
      color: ${muted};
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
    }
    .seg button.active {
      background-color: ${bgSurface};
      color: ${text};
    }
    .btn {
      height: 38px;
      padding: 0 14px;
      border-radius: 10px;
      border: 1.5px solid ${borderStrong};
      background-color: ${bgElevated};
      color: ${text};
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
    }
    .btn-theme {
      width: 36px;
      height: 36px;
      padding: 0;
      font-size: 16px;
    }
    .btn-primary {
      background-color: #C62828;
      border-color: #C62828;
      color: #FFFFFF;
    }
    .btn-primary:hover {
      background-color: #A61D1D;
    }
    .file-banner {
      max-width: 860px;
      margin: 16px auto 0;
      padding: 12px 16px;
      border-radius: 10px;
      border: 1px solid ${borderStrong};
      background-color: ${bgElevated};
      color: ${text};
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 13.5px;
    }
    .container {
      max-width: 860px;
      margin: 22px auto 48px;
      padding: 36px 44px;
      background-color: ${bgSurface};
      border: 1.5px solid ${border};
      border-radius: 12px;
      font-size: 15.5px;
      line-height: 1.65;
      overflow-wrap: anywhere;
    }
    .container h1, .container h2, .container h3 {
      margin: 1.2em 0 0.5em;
      line-height: 1.3;
    }
    .container h1 {
      margin-top: 0;
      padding-bottom: 8px;
      border-bottom: 1.5px solid ${border};
    }
    .container h2 {
      padding-bottom: 6px;
      border-bottom: 1.5px solid ${border};
    }
    .container a { color: ${isDark ? '#E5E7EB' : accent}; }
    .container mark {
      background-color: ${isDark ? '#363C4A' : '#F3F1EC'};
      color: ${isDark ? '#F3F4F6' : '#1C1C1B'} !important;
      padding: 1px 4px;
      border-radius: 3px;
    }
    .container pre {
      padding: 14px;
      border-radius: 8px;
      background-color: ${bgElevated};
      border: 1.5px solid ${border};
      overflow-x: auto;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 13.5px;
    }
    .container code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 13.5px;
      background-color: ${bgElevated};
      padding: 2px 5px;
      border-radius: 4px;
    }
    .container pre code { background: transparent; padding: 0; }
    .container table {
      width: 100%;
      table-layout: fixed;
      border-collapse: collapse;
      margin: 1em 0;
    }
    .container th, .container td {
      border: 1px solid ${border};
      padding: 8px 12px;
      text-align: left;
      overflow-wrap: break-word;
      word-break: normal;
      hyphens: none;
      vertical-align: top;
    }
    .container th {
      background-color: ${bgElevated};
    }
    .container blockquote {
      margin: 1em 0;
      padding: 10px 16px;
      border-left: 4px solid ${accent};
      background-color: ${bgElevated};
      color: ${muted};
    }
    .hidden { display: none !important; }
  `;
}

async function mountMarkdownViewer(): Promise<void> {
  if (!isRawMarkdownDocument()) return;
  if (document.getElementById(VIEWER_HOST_ID)) return;

  const { rawText, rawPre } = getRawMarkdownText();
  const isFileUrl = window.location.protocol === 'file:';
  const filename = decodeURIComponent(window.location.pathname.split('/').pop() || 'document.md');

  const stored = await getStorageValues(['theme', 'dismissedFileUrlHint']);
  let currentTheme: ThemeMode = resolveEffectiveTheme(stored.theme);
  let mode: 'rendered' | 'raw' = 'rendered';

  if (rawPre) {
    rawPre.style.display = 'none';
  } else if (document.body) {
    document.body.style.margin = '0';
  }

  const host = document.createElement('div');
  host.id = VIEWER_HOST_ID;
  const shadow = host.attachShadow({ mode: 'open' });

  const styleEl = document.createElement('style');
  styleEl.textContent = buildViewerStyles(currentTheme);

  const toolbar = document.createElement('header');
  toolbar.className = 'toolbar';

  const brand = document.createElement('div');
  brand.className = 'brand';
  const mark = document.createElement('span');
  mark.className = 'mark';
  mark.setAttribute('aria-hidden', 'true');
  mark.innerHTML =
    '<svg width="32" height="32" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg"><rect width="128" height="128" rx="28" fill="#C62828"/><path d="M13 102V26H31L48 56L65 26H83V102H66V57L48 87L30 57V102H13Z" fill="#FFFFFF"/><path d="M107 26V72H118L98 103L78 72H89V26H107Z" fill="#FFFFFF"/></svg>';
  const title = document.createElement('span');
  title.textContent = filename;
  brand.append(mark, title);

  const controls = document.createElement('div');
  controls.className = 'controls';

  const seg = document.createElement('div');
  seg.className = 'seg';
  const btnRendered = document.createElement('button');
  btnRendered.type = 'button';
  btnRendered.className = 'active';
  btnRendered.textContent = 'Rendered';
  const btnRaw = document.createElement('button');
  btnRaw.type = 'button';
  btnRaw.textContent = 'Raw';
  seg.append(btnRendered, btnRaw);

  const btnTheme = document.createElement('button');
  btnTheme.type = 'button';
  btnTheme.className = 'btn btn-theme';
  btnTheme.textContent = currentTheme === 'dark' ? '☀' : '☾';
  btnTheme.title = 'Toggle Light / Dark';

  const btnCopy = document.createElement('button');
  btnCopy.type = 'button';
  btnCopy.className = 'btn';
  btnCopy.textContent = 'Copy for Google Docs';
  btnCopy.title = 'Paste cleanly with Ctrl+V / Cmd+V';

  const btnStudio = document.createElement('button');
  btnStudio.type = 'button';
  btnStudio.className = 'btn btn-primary';
  btnStudio.textContent = 'Open in Live Studio';

  controls.append(seg, btnTheme, btnCopy, btnStudio);
  toolbar.append(brand, controls);

  const fileBanner = document.createElement('div');
  fileBanner.className = isFileUrl && !stored.dismissedFileUrlHint ? 'file-banner' : 'file-banner hidden';
  const bannerText = document.createElement('span');
  bannerText.innerHTML =
    'Local <strong>file://</strong> access enabled. Tip: You can toggle or manage <strong>"Allow access to file URLs"</strong> anytime in Chrome Extension Details.';
  const btnDismissBanner = document.createElement('button');
  btnDismissBanner.type = 'button';
  btnDismissBanner.className = 'btn';
  btnDismissBanner.textContent = '✕ Dismiss';
  btnDismissBanner.addEventListener('click', () => {
    fileBanner.classList.add('hidden');
    void setStorageValue('dismissedFileUrlHint', true);
  });
  fileBanner.append(bannerText, btnDismissBanner);

  const container = document.createElement('article');
  container.className = 'container';
  container.innerHTML = renderMarkdownToHtml(rawText);

  const rawFallbackPre = document.createElement('pre');
  rawFallbackPre.className = 'container hidden';
  rawFallbackPre.textContent = rawText;

  btnRendered.addEventListener('click', () => {
    mode = 'rendered';
    btnRendered.classList.add('active');
    btnRaw.classList.remove('active');
    container.classList.remove('hidden');
    if (rawPre) {
      rawPre.style.display = 'none';
    } else {
      rawFallbackPre.classList.add('hidden');
    }
  });

  btnRaw.addEventListener('click', () => {
    mode = 'raw';
    btnRaw.classList.add('active');
    btnRendered.classList.remove('active');
    container.classList.add('hidden');
    if (rawPre) {
      rawPre.style.display = 'block';
      rawPre.style.padding = '24px';
      rawPre.style.margin = '0';
    } else {
      rawFallbackPre.classList.remove('hidden');
    }
  });

  btnTheme.addEventListener('click', () => {
    currentTheme = currentTheme === 'light' ? 'dark' : 'light';
    btnTheme.textContent = currentTheme === 'dark' ? '☀' : '☾';
    styleEl.textContent = buildViewerStyles(currentTheme);
    void setStorageValue('theme', currentTheme);
  });

  btnCopy.addEventListener('click', async () => {
    const prev = btnCopy.textContent || 'Copy for Google Docs';
    const res = await copyRichTextToClipboard(rawText, { docFont: 'arial', fontSizePt: 11 });
    if (res.mode === 'rich') {
      btnCopy.textContent = 'Copied!';
    } else if (res.mode === 'plain') {
      btnCopy.textContent = 'Copied (plain text)';
    } else {
      btnCopy.textContent = 'Copy failed';
    }
    setTimeout(() => {
      btnCopy.textContent = prev;
    }, 2200);
  });

  btnStudio.addEventListener('click', async () => {
    await setStorageValue('viewerHandoff', {
      markdown: rawText,
      filename,
      sourceUrl: window.location.href,
      isFileUrl,
      timestamp: Date.now(),
    });
    chrome.runtime.sendMessage({ type: 'OPEN_IN_STUDIO' });
  });

  shadow.append(styleEl, toolbar, fileBanner, container, rawFallbackPre);
  document.body?.prepend(host);
  void mode;
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  void mountMarkdownViewer();
}
