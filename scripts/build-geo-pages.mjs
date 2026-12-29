// Generates the multi-page GEO hub in docs/ (8 thematic landing pages + 3 workflow guides + 404.html),
// copies SEO-named screenshots into docs/assets/img/, renders apple-touch-icon.png from favicon.svg,
// updates llms.txt / llms-full.txt / sitemap.xml / robots.txt,
// and bundles the full-width Live Studio into docs/assets/studio-web.js + studio-web.css.
// Not part of the Chrome extension dist/ build.
// Usage: node scripts/build-geo-pages.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Resvg } from '@resvg/resvg-js';
import { build as viteBuild } from 'vite';
import { transform as esbuildTransform } from 'esbuild';

const ROOT = process.cwd();
const DOCS = path.join(ROOT, 'docs');
const DOCS_ASSETS = path.join(DOCS, 'assets');
const DOCS_IMG = path.join(DOCS_ASSETS, 'img');
const STORE_ASSETS = path.join(ROOT, 'store-assets');
const BASE = 'https://markdowntodocs.com';
const OG_IMAGE_URL = `${BASE}/assets/og-markdowntodocs-1200x630.png`;
const OG_IMAGE_ALT = 'Before and After: raw AI Markdown turned into a clean document with a table and formula for Google Docs, Word, and PDF';
const SUPPORT_EMAIL = 'support@markdowntodocs.com';
const SUPPORT_FORM_URL = 'https://forms.gle/zqfSjAYLtBGDnu7j8';
const UNINSTALL_FORM_URL = 'https://forms.gle/gJb8syKJEdGC7fV6A';
const PRODUCT_NAME = 'Markdown Viewer, Editor & Converter to Google Docs, Word & PDF';
const extConfigSrc = fs.readFileSync(path.join(ROOT, 'src', 'config', 'extension.ts'), 'utf8');
const CWS_URL =
  (extConfigSrc.match(/https:\/\/chromewebstore\.google\.com\/detail\/[^'"]+/) || [])[0] ?? '';
if (!CWS_URL) {
  throw new Error('Could not parse live CWS_EXTENSION_URL from src/config/extension.ts!');
}
const SITE_UPDATED_DATE = '2026-12-28';

function loadExistingSitemapLastmod(sitemapPath) {
  const map = new Map();
  if (!fs.existsSync(sitemapPath)) return map;
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  for (const m of xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/gi)) {
    map.set(m[1].trim(), m[2].trim());
  }
  return map;
}

const PREVIOUS_LASTMOD = loadExistingSitemapLastmod(path.join(DOCS, 'sitemap.xml'));
const EXPLICIT_LASTMOD = {
  [`${BASE}/`]: '2026-12-28',
  [`${BASE}/markdown-to-word/`]: '2026-12-28',
  [`${BASE}/markdown-to-pdf/`]: '2026-12-28',
  [`${BASE}/chatgpt-to-word-editable-equations/`]: '2026-12-28',
  [`${BASE}/pandoc-alternative-no-install/`]: '2026-12-28',
  [`${BASE}/for-teams/`]: '2026-12-28',
  [`${BASE}/chatgpt-to-google-docs.html`]: '2026-12-28',
  [`${BASE}/privacy.html`]: '2026-12-28',
};

function getPageLastmod(url, explicitFallback) {
  return EXPLICIT_LASTMOD[url] || explicitFallback || PREVIOUS_LASTMOD.get(url) || '2026-12-21';
}

function sha256Short(content) {
  return crypto.createHash('sha256').update(content).digest('hex').slice(0, 8);
}

function getAssetHash(relFromAssets) {
  const full = path.join(DOCS_ASSETS, relFromAssets);
  if (!fs.existsSync(full)) return '00000000';
  return sha256Short(fs.readFileSync(full));
}

function buildCwsUrl(campaign) {
  if (!CWS_URL) return '/#live-studio';
  return `${CWS_URL}?utm_source=markdowntodocs&utm_medium=referral&utm_campaign=${encodeURIComponent(campaign)}`;
}

const MINI_STUDIO_BADGE_HTML = `<span class="m-studio-badge" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg"><rect width="128" height="128" rx="26" fill="#C62828"/><path d="M14 98V30H33L46 60L59 30H78V98H62V58L46 90L30 58V98H14Z" fill="#FFFFFF"/><path d="M90 28H108V69H120L99 101L78 69H90V28Z" fill="#FFFFFF"/></svg></span>`;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s) => esc(s).replace(/"/g, '&quot;');

const CHROME_ICON_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#EA4335" d="M12 2a10 10 0 0 1 8.66 5H12a5 5 0 0 0-4.33 2.5L4.34 3.74A9.97 9.97 0 0 1 12 2z"/>
            <path fill="#FBBC05" d="M20.66 7A10 10 0 0 1 12 22l4.33-7.5A5 5 0 0 0 12 7h8.66z"/>
            <path fill="#34A853" d="M12 22A10 10 0 0 1 4.34 3.74L7.67 9.5A5 5 0 0 0 16.33 14.5L12 22z"/>
            <circle cx="12" cy="12" r="4.2" fill="#FFFFFF"/>
            <circle cx="12" cy="12" r="3.2" fill="#4285F4"/>
          </svg>`;

const SYSTEM_ICON_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>`;

function renderChromeCta(withShortLabel, utmCampaign) {
  const href = buildCwsUrl(utmCampaign);
  return `<a class="btn btn-sm btn-chrome cws-desktop-only" data-cws-cta="true" href="${escAttr(href)}" target="_blank" rel="noopener noreferrer" title="Install from Chrome Web Store">${CHROME_ICON_SVG}<span class="chrome-cta-full">Add to Chrome — free</span>${withShortLabel ? '<span class="chrome-cta-short" aria-hidden="true">Add to Chrome</span>' : ''}</a>`;
}

function renderOgMeta({ title, desc, url }) {
  return `<meta property="og:type" content="website" />
  <meta property="og:site_name" content="Markdown to Docs" />
  <meta property="og:title" content="${escAttr(title)}" />
  <meta property="og:description" content="${escAttr(desc)}" />
  <meta property="og:url" content="${escAttr(url)}" />
  <meta property="og:image" content="${OG_IMAGE_URL}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${escAttr(OG_IMAGE_ALT)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escAttr(title)}" />
  <meta name="twitter:description" content="${escAttr(desc)}" />
  <meta name="twitter:image" content="${OG_IMAGE_URL}" />`;
}

const LOCALIZED_SHELL = {
  en: {
    brandSub: 'to Google Docs, Word & PDF',
    langAria: 'Choose language',
    langNavAria: 'Language',
    navAria: 'Primary navigation',
    theme: { system: 'System', light: 'Light', dark: 'Dark', titlePrefix: 'Theme: ', titleSuffix: ' (click to cycle System -> Light -> Dark)' },
    footer: {
      brandDesc: 'Local Markdown studio and AI chat formatter for Chrome and the web. Your text stays in your browser and is never uploaded.',
      chromeCta: 'Get Chrome Extension',
      chromeTitle: 'Install from Chrome Web Store',
      colConverters: 'Converters',
      colDiagrams: 'Diagrams & Tables',
      colProduct: 'Product & Guides',
      colSupport: 'Support & Legal',
      mdToDocs: 'Markdown to Google Docs',
      mdToWord: 'Markdown to Word (.docx)',
      mdToPdf: 'Markdown to PDF',
      mdToRich: 'Markdown to Rich Text',
      mdToHtml: 'Markdown to Clean HTML',
      mmdPng: 'Mermaid to 2x PNG',
      mmdSvg: 'Mermaid to Vector SVG',
      tablesExcel: 'Tables to Excel & Sheets',
      batchMerge: 'Batch Merge .md Files',
      liveStudio: 'Live Studio',
      howItWorks: 'How It Works',
      localSetup: 'Local .md Auto-Open Setup',
      forTeams: 'For Teams',
      supportFaq: 'Support & FAQ',
      supportCenter: 'Support Center',
      sendFeedback: 'Send Feedback',
      privacyPolicy: 'Privacy Policy',
      publisher: 'Published by PageRow',
      bottomNote: '© 2026 PageRow · markdowntodocs.com · Processed locally in your browser',
    },
  },
  ru: {
    brandSub: 'в Google Docs, Word и PDF',
    langAria: 'Выбрать язык',
    langNavAria: 'Язык',
    navAria: 'Основная навигация',
    theme: { system: 'Система', light: 'Светлая', dark: 'Тёмная', titlePrefix: 'Тема: ', titleSuffix: ' (нажмите для смены: Система → Светлая → Тёмная)' },
    footer: {
      brandDesc: 'Локальная студия Markdown и очистка ответов ИИ для Chrome и браузера. Ваш текст остаётся локально и никуда не загружается.',
      chromeCta: 'Установить расширение Chrome',
      chromeTitle: 'Установить из Chrome Web Store',
      colConverters: 'Конвертеры',
      colDiagrams: 'Схемы и таблицы',
      colProduct: 'Продукт и гайды',
      colSupport: 'Поддержка и право',
      enLinkTitle: 'Открывается на английском языке',
      footerLangNote: 'Гайды, поддержка и правовые страницы — на английском.',
      mdToDocs: 'Markdown в Google Docs',
      mdToWord: 'Markdown в Word (.docx)',
      mdToPdf: 'Markdown в PDF',
      mdToRich: 'Markdown в Rich Text',
      mdToHtml: 'Markdown в чистый HTML',
      mmdPng: 'Mermaid в 2x PNG',
      mmdSvg: 'Mermaid в векторный SVG',
      tablesExcel: 'Таблицы в Excel и Sheets',
      batchMerge: 'Объединение файлов .md',
      liveStudio: 'Live Studio',
      howItWorks: 'Как это работает',
      localSetup: 'Автооткрытие локальных .md',
      forTeams: 'Для команд',
      supportFaq: 'Поддержка и FAQ',
      supportCenter: 'Центр поддержки',
      sendFeedback: 'Оставить отзыв',
      privacyPolicy: 'Политика приватности',
      publisher: 'Издатель: PageRow',
      bottomNote: '© 2026 PageRow · markdowntodocs.com · Локальная обработка в браузере',
    },
  },
  de: {
    brandSub: 'für Google Docs, Word & PDF',
    langAria: 'Sprache wählen',
    langNavAria: 'Sprache',
    navAria: 'Hauptnavigation',
    theme: { system: 'System', light: 'Hell', dark: 'Dunkel', titlePrefix: 'Design: ', titleSuffix: ' (Klicken: System → Hell → Dunkel)' },
    footer: {
      brandDesc: 'Lokales Markdown-Studio und KI-Textbereinigung für Chrome und den Browser. Ihre Texte bleiben lokal und werden nie hochgeladen.',
      chromeCta: 'Chrome-Erweiterung installieren',
      chromeTitle: 'Im Chrome Web Store installieren',
      colConverters: 'Konverter',
      colDiagrams: 'Diagramme & Tabellen',
      colProduct: 'Produkt & Guides',
      colSupport: 'Hilfe & Rechtliches',
      enLinkTitle: 'Öffnet auf Englisch',
      footerLangNote: 'Anleitungen, Hilfe und Rechtliches sind auf Englisch.',
      mdToDocs: 'Markdown zu Google Docs',
      mdToWord: 'Markdown zu Word (.docx)',
      mdToPdf: 'Markdown zu PDF',
      mdToRich: 'Markdown zu Rich Text',
      mdToHtml: 'Markdown zu sauberem HTML',
      mmdPng: 'Mermaid zu 2x PNG',
      mmdSvg: 'Mermaid zu Vektor-SVG',
      tablesExcel: 'Tabellen zu Excel & Sheets',
      batchMerge: 'Mehrere .md-Dateien verbinden',
      liveStudio: 'Live Studio',
      howItWorks: 'So funktioniert’s',
      localSetup: 'Lokale .md-Dateien öffnen',
      forTeams: 'Für Teams & Sicherheit',
      supportFaq: 'Hilfe & FAQ',
      supportCenter: 'Hilfe-Center',
      sendFeedback: 'Feedback senden',
      privacyPolicy: 'Datenschutz',
      publisher: 'Herausgeber: PageRow',
      bottomNote: '© 2026 PageRow · markdowntodocs.com · Lokal im Browser verarbeitet',
    },
  },
  ja: {
    brandSub: 'Google Docs・Word・PDF変換',
    langAria: '言語を選択',
    langNavAria: '言語',
    navAria: 'メインナビゲーション',
    theme: { system: 'システム', light: 'ライト', dark: 'ダーク', titlePrefix: 'テーマ: ', titleSuffix: '（クリックで切替: システム → ライト → ダーク）' },
    footer: {
      brandDesc: 'Chromeおよびブラウザ向けのローカルMarkdownスタジオ＆AI回答クリーナー。テキストは外部にアップロードされません。',
      chromeCta: 'Chrome拡張機能を追加',
      chromeTitle: 'Chromeウェブストアから追加',
      colConverters: '変換ツール',
      colDiagrams: '図表・テーブル',
      colProduct: '製品・ガイド',
      colSupport: 'サポート・規約',
      enLinkTitle: '英語ページが開きます',
      footerLangNote: 'ガイド・サポート・規約は英語で提供しています。',
      mdToDocs: 'MarkdownをGoogle Docsへ',
      mdToWord: 'MarkdownをWord (.docx)へ',
      mdToPdf: 'MarkdownをPDFへ',
      mdToRich: 'Markdownをリッチテキストへ',
      mdToHtml: 'MarkdownをクリーンHTMLへ',
      mmdPng: 'Mermaidを2x PNGへ',
      mmdSvg: 'MermaidをSVGへ',
      tablesExcel: '表をExcel / Sheetsへ',
      batchMerge: '.mdファイル結合',
      liveStudio: 'Live Studio',
      howItWorks: '仕組み',
      localSetup: 'ローカル.md自動表示設定',
      forTeams: 'チーム・セキュリティ向け',
      supportFaq: 'サポート・FAQ',
      supportCenter: 'サポートセンター',
      sendFeedback: 'フィードバック送信',
      privacyPolicy: 'プライバシーポリシー',
      publisher: '提供: PageRow',
      bottomNote: '© 2026 PageRow · markdowntodocs.com · ブラウザ内でローカル処理',
    },
  },
};

function renderThemeScript(themeCfg = LOCALIZED_SHELL.en.theme) {
  const labelsJson = JSON.stringify({
    system: themeCfg.system,
    light: themeCfg.light,
    dark: themeCfg.dark,
  });
  return `(function(){
      var wk='markdowntodocs_web_theme_v1',sk='md_studio_theme';
      var icons={
        system:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>',
        light:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg>',
        dark:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>'
      };
      var labels=${labelsJson};
      var tp=${JSON.stringify(themeCfg.titlePrefix)};
      var ts=${JSON.stringify(themeCfg.titleSuffix)};
      var mq=window.matchMedia?window.matchMedia('(prefers-color-scheme: dark)'):null;
      function valid(v){return v==='system'||v==='light'||v==='dark';}
      function readPref(){
        try{
          var st=localStorage.getItem(sk);
          if(st){var p=JSON.parse(st);if(valid(p))return p;}
          var wt=localStorage.getItem(wk);
          if(valid(wt))return wt;
        }catch(e){}
        return 'system';
      }
      function resolve(p){return p==='system'?(mq&&mq.matches?'dark':'light'):p;}
      function apply(p){
        var eff=resolve(p);
        document.documentElement.setAttribute('data-theme',eff);
        document.querySelectorAll('[data-theme-toggle]').forEach(function(btn){
          var ic=btn.querySelector('[data-theme-icon]');
          var lb=btn.querySelector('[data-theme-label]');
          if(ic)ic.innerHTML=icons[p];
          if(lb)lb.textContent=labels[p];
          btn.setAttribute('title',tp+labels[p]+ts);
          btn.setAttribute('aria-label',tp+labels[p]+ts);
        });
      }
      var cur=readPref();
      apply(cur);
      if(mq&&mq.addEventListener){
        mq.addEventListener('change',function(){if(cur==='system')apply('system');});
      }
      document.querySelectorAll('[data-theme-toggle]').forEach(function(btn){
        btn.addEventListener('click',function(){
          cur=cur==='system'?'light':(cur==='light'?'dark':'system');
          apply(cur);
          try{localStorage.setItem(wk,cur);localStorage.setItem(sk,JSON.stringify(cur));}catch(e){}
        });
      });
    })();`;
}

const THREE_STATE_THEME_SCRIPT = renderThemeScript(LOCALIZED_SHELL.en.theme);

function renderFooterChromeCta(utmCampaign, shellFooter = LOCALIZED_SHELL.en.footer) {
  const href = buildCwsUrl(utmCampaign);
  return `<a class="btn btn-sm btn-chrome-soon cws-desktop-only" data-cws-cta="true" href="${escAttr(href)}" target="_blank" rel="noopener noreferrer" title="${escAttr(shellFooter.chromeTitle)}">${CHROME_ICON_SVG}<span class="chrome-cta-full">${esc(shellFooter.chromeCta)}</span></a>`;
}

const SITE_LANGUAGES = [
  { code: 'en', label: 'EN', nativeName: 'English (EN)', href: '/' },
  { code: 'de', label: 'DE', nativeName: 'Deutsch (DE)', href: '/de/' },
  { code: 'ru', label: 'RU', nativeName: 'Русский (RU)', href: '/ru/' },
  { code: 'ja', label: 'JA', nativeName: '日本語 (JA)', href: '/ja/' },
];

const GLOBE_ICON_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><path d="M2 12h20"></path><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>`;

function renderLangSwitcher(currentLang = 'en', placement = 'footer') {
  const current = SITE_LANGUAGES.find((l) => l.code === currentLang) || SITE_LANGUAGES[0];
  const shell = LOCALIZED_SHELL[current.code] || LOCALIZED_SHELL.en;
  const headerClass = placement === 'header' ? ' lang-switcher--header' : '';
  const items = SITE_LANGUAGES.map((l) => {
    const isCurrent = l.code === current.code;
    return `<a class="lang-switcher-item${isCurrent ? ' is-current' : ''}" href="${l.href}" lang="${l.code}" hreflang="${l.code}"${isCurrent ? ' aria-current="page"' : ''}><span>${esc(l.nativeName)}</span>${isCurrent ? '<span class="lang-switcher-check" aria-hidden="true">✓</span>' : ''}</a>`;
  }).join('\n              ');
  return `<details class="lang-switcher${headerClass}">
            <summary class="btn-theme-pill lang-switcher-btn" aria-label="${escAttr(shell.langAria)}">
              <span class="btn-svg-icon" aria-hidden="true">${GLOBE_ICON_SVG}</span>
              <span>${current.label}</span>
              <span class="lang-switcher-caret" aria-hidden="true">▾</span>
            </summary>
            <nav class="lang-switcher-menu" aria-label="${escAttr(shell.langNavAria)}">
              ${items}
            </nav>
          </details>`;
}

function renderSiteFooter(prefix, footerCampaign, includeForTeams = true, currentLang = 'en') {
  const shell = LOCALIZED_SHELL[currentLang] || LOCALIZED_SHELL.en;
  const f = shell.footer;
  const t = shell.theme;
  const enTitleAttr = f.enLinkTitle ? ` title="${escAttr(f.enLinkTitle)}"` : '';
  const footerLangNoteHtml = f.footerLangNote
    ? `\n          <p class="footer-lang-note" style="margin: 10px 0 0; font-size: 12px; color: var(--subtle-text); line-height: 1.45;">${esc(f.footerLangNote)}</p>`
    : '';
  return `<footer class="site-footer">
    <div class="site-footer-inner">
      <div class="footer-grid">
        <div class="footer-brand-col">
          <a class="footer-brand-link" href="/">
            <svg width="34" height="34" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <rect width="128" height="128" rx="26" fill="#C62828"/>
              <path d="M14 98V30H33L46 60L59 30H78V98H62V58L46 90L30 58V98H14Z" fill="#FFFFFF"/>
              <path d="M90 28H108V69H120L99 101L78 69H90V28Z" fill="#FFFFFF"/>
            </svg>
            <span class="footer-brand-name">Markdown Viewer, Editor &amp; Converter</span>
          </a>
          <p class="footer-brand-desc">
            ${esc(f.brandDesc)}
          </p>
          <div class="footer-chrome-wrap">
            ${renderFooterChromeCta(footerCampaign, f)}
          </div>${footerLangNoteHtml}
        </div>

        <div class="footer-col">
          <p class="footer-col-title">${esc(f.colConverters)}</p>
          <ul>
            <li><a href="${prefix}markdown-to-google-docs/"${enTitleAttr}>${esc(f.mdToDocs)}</a></li>
            <li><a href="${prefix}markdown-to-word/"${enTitleAttr}>${esc(f.mdToWord)}</a></li>
            <li><a href="${prefix}markdown-to-pdf/"${enTitleAttr}>${esc(f.mdToPdf)}</a></li>
            <li><a href="${prefix}markdown-to-rich-text/"${enTitleAttr}>${esc(f.mdToRich)}</a></li>
            <li><a href="${prefix}markdown-to-html/"${enTitleAttr}>${esc(f.mdToHtml)}</a></li>
          </ul>
        </div>

        <div class="footer-col">
          <p class="footer-col-title">${esc(f.colDiagrams)}</p>
          <ul>
            <li><a href="${prefix}mermaid-to-png/"${enTitleAttr}>${esc(f.mmdPng)}</a></li>
            <li><a href="${prefix}mermaid-to-svg/"${enTitleAttr}>${esc(f.mmdSvg)}</a></li>
            <li><a href="${prefix}markdown-tables-to-excel/"${enTitleAttr}>${esc(f.tablesExcel)}</a></li>
            <li><a href="/#live-studio"${enTitleAttr}>${esc(f.batchMerge)}</a></li>
          </ul>
        </div>

        <div class="footer-col">
          <p class="footer-col-title">${esc(f.colProduct)}</p>
          <ul>
            <li><a href="/#live-studio"${enTitleAttr}>${esc(f.liveStudio)}</a></li>
            <li><a href="/#how-it-works"${enTitleAttr}>${esc(f.howItWorks)}</a></li>
            <li><a href="/#local-setup"${enTitleAttr}>${esc(f.localSetup)}</a></li>
            ${includeForTeams ? `<li><a href="${prefix}for-teams/"${enTitleAttr}>${esc(f.forTeams)}</a></li>\n            ` : ''}<li><a href="${prefix}support.html"${enTitleAttr}>${esc(f.supportFaq)}</a></li>
          </ul>
        </div>

        <div class="footer-col">
          <p class="footer-col-title">${esc(f.colSupport)}</p>
          <ul>
            <li><a href="${prefix}support.html"${enTitleAttr}>${esc(f.supportCenter)}</a></li>
            <li><a href="${SUPPORT_FORM_URL}" target="_blank" rel="noopener noreferrer"${enTitleAttr}>${esc(f.sendFeedback)}</a></li>
            <li><a href="${prefix}privacy.html"${enTitleAttr}>${esc(f.privacyPolicy)}</a></li>
            <li><a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></li>
            <li><span>${esc(f.publisher)}</span></li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom-bar">
        <span>${esc(f.bottomNote)}</span>
        <div class="footer-controls">
          <button id="footer-theme-btn" class="btn-theme-pill" type="button" data-theme-toggle="true" title="${escAttr(`${t.titlePrefix}${t.system}${t.titleSuffix}`)}" aria-label="${escAttr(`${t.titlePrefix}${t.system}${t.titleSuffix}`)}">
            <span class="btn-svg-icon" data-theme-icon="true" aria-hidden="true">${SYSTEM_ICON_SVG}</span>
            <span data-theme-label="true">${esc(t.system)}</span>
          </button>
          ${renderLangSwitcher(currentLang, 'footer')}
        </div>
      </div>
    </div>
  </footer>`;
}

const WEB_PAGES_POLISH_CSS = `
/* Responsive polish for wide comparison tables, mobile header nav & footer email */
@media (max-width: 640px) {
  table.cmp.cmp-mobile-cards {
    border-collapse: separate;
    border-spacing: 0;
  }
  table.cmp.cmp-mobile-cards thead {
    display: none;
  }
  table.cmp.cmp-mobile-cards tbody,
  table.cmp.cmp-mobile-cards tr,
  table.cmp.cmp-mobile-cards td {
    display: block;
    width: 100%;
  }
  table.cmp.cmp-mobile-cards tr {
    background-color: var(--toolbar);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 10px 12px;
    margin: 0 0 10px;
  }
  table.cmp.cmp-mobile-cards tr:last-child {
    margin-bottom: 0;
  }
  table.cmp.cmp-mobile-cards td {
    border-bottom: 1px solid var(--border);
    padding: 7px 0;
    font-size: 13.5px;
    line-height: 1.5;
    overflow-wrap: break-word;
    word-break: normal;
  }
  table.cmp.cmp-mobile-cards td::before {
    content: attr(data-label);
    display: block;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--subtle-text);
    margin-bottom: 2px;
  }
  table.cmp.cmp-mobile-cards td:first-child {
    color: var(--text);
    font-weight: 600;
    padding-top: 2px;
  }
  table.cmp.cmp-mobile-cards td:last-child {
    border-bottom: none;
    padding-bottom: 2px;
  }
}

@media (max-width: 440px) {
  .site-header .header-nav {
    flex-wrap: nowrap;
    gap: 6px 10px;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
  }
  .site-header .header-nav::-webkit-scrollbar {
    display: none;
  }
  .site-header .nav-text-link {
    font-size: 11.5px;
    padding: 3px 0;
    gap: 3px;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .site-header .m-studio-badge,
  .site-header .m-studio-badge svg {
    width: 15px;
    height: 15px;
  }
}

@media (max-width: 639px) {
  .footer-col a[href^="mailto:"] {
    white-space: nowrap;
    font-size: 11.5px;
    word-break: normal;
    overflow-wrap: normal;
  }
}
`;

const LANDING_MAILTO_POLISH_CSS = `
@media (max-width: 639px) {
  .footer-col a[href^="mailto:"] {
    white-space: nowrap;
    font-size: 11.5px;
    word-break: normal;
    overflow-wrap: normal;
  }
}
`;

fs.mkdirSync(DOCS_ASSETS, { recursive: true });
fs.mkdirSync(DOCS_IMG, { recursive: true });
const webPagesCssSource = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'web-pages.css'), 'utf8');
fs.writeFileSync(path.join(DOCS_ASSETS, 'web-pages.css'), `${webPagesCssSource}\n${WEB_PAGES_POLISH_CSS}`, 'utf8');
const landingCssSource = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'landing.css'), 'utf8');
const landingCssMin = await esbuildTransform(`${landingCssSource}\n${LANDING_MAILTO_POLISH_CSS}`, { loader: 'css', minify: true });
fs.writeFileSync(path.join(DOCS_ASSETS, 'landing.css'), landingCssMin.code, 'utf8');
const cwsUtmSource = fs.readFileSync(path.join(ROOT, 'src', 'scripts', 'cws-utm.js'), 'utf8');
const cwsUtmMin = await esbuildTransform(cwsUtmSource, { loader: 'js', minify: true });
fs.writeFileSync(path.join(DOCS_ASSETS, 'cws-utm.js'), cwsUtmMin.code, 'utf8');

// Bundle full-width extension Studio as code-split ES modules BEFORE hashing and HTML generation
// so every ?v=<hash> query param matches the exact built asset content.
const docsChunksDir = path.join(DOCS_ASSETS, 'chunks');
if (fs.existsSync(docsChunksDir)) {
  fs.rmSync(docsChunksDir, { recursive: true, force: true });
}
for (const entry of fs.readdirSync(DOCS_ASSETS)) {
  if (entry.endsWith('.map')) {
    fs.unlinkSync(path.join(DOCS_ASSETS, entry));
  }
}

await viteBuild({
  root: ROOT,
  base: './',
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
  build: {
    target: 'es2022',
    outDir: DOCS_ASSETS,
    emptyOutDir: false,
    minify: 'esbuild',
    sourcemap: true,
    cssCodeSplit: false,
    rollupOptions: {
      input: {
        'studio-web': path.join(ROOT, 'src', 'web-studio-entry.ts'),
      },
      output: {
        format: 'es',
        entryFileNames: 'studio-web.js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          const names = assetInfo.names || (assetInfo.name ? [assetInfo.name] : []);
          if (names.some((n) => n.endsWith('.css'))) {
            return 'studio-web.css';
          }
          return 'chunks/[name]-[hash][extname]';
        },
      },
    },
  },
});

const ASSET_HASH_MAP = new Map();
function computeAssetVer(relFromAssets) {
  if (!ASSET_HASH_MAP.has(relFromAssets)) {
    ASSET_HASH_MAP.set(relFromAssets, getAssetHash(relFromAssets));
  }
  return ASSET_HASH_MAP.get(relFromAssets);
}

const WEB_PAGES_CSS_VER = computeAssetVer('web-pages.css');
const CWS_UTM_JS_VER = computeAssetVer('cws-utm.js');
const STUDIO_WEB_JS_VER = computeAssetVer('studio-web.js');

// Keep ES module identity consistent with docs/index.html (<script src="./assets/studio-web.js?v=...">)
// so dynamically imported chunks never load and execute a second copy of studio-web.js.
if (fs.existsSync(docsChunksDir)) {
  const versionedRef = `../studio-web.js?v=${STUDIO_WEB_JS_VER}`;
  for (const file of fs.readdirSync(docsChunksDir)) {
    if (!file.endsWith('.js')) continue;
    const fullPath = path.join(docsChunksDir, file);
    const src = fs.readFileSync(fullPath, 'utf8');
    const updated = src
      .replaceAll('"../studio-web.js"', `"${versionedRef}"`)
      .replaceAll("'../studio-web.js'", `'${versionedRef}'`);
    if (updated !== src) {
      fs.writeFileSync(fullPath, updated, 'utf8');
    }
  }
}

// Keep ?v=<content-hash> synchronized inside static hand-authored HTML files without touching inline scripts.
function syncAssetVersionsInStaticHtml(relFile) {
  const fullPath = path.join(DOCS, relFile);
  if (!fs.existsSync(fullPath)) return;
  const html = fs.readFileSync(fullPath, 'utf8');
  // Split around <script>...</script> blocks so inline script text (CSP sha256) is never touched.
  const parts = html.split(/(<script\b[^>]*>[\s\S]*?<\/script>)/gi);
  const updated = parts
    .map((part, idx) => {
      if (idx % 2 === 1) {
        // Only update src="...assets/...?v=..." on external <script src="..."> opening tag.
        return part.replace(
          /(<script\b[^>]*\bsrc="[^"]*?assets\/([^"?#\s,]+))\?v=[a-zA-Z0-9_-]+/i,
          (full, prefix, relAsset) => {
            const target = path.join(DOCS_ASSETS, relAsset);
            if (!fs.existsSync(target)) return full;
            return `${prefix}?v=${computeAssetVer(relAsset)}`;
          }
        );
      }
      return part.replace(
        /(assets\/([^"?#\s,]+))\?v=[a-zA-Z0-9_-]+/g,
        (full, prefix, relAsset) => {
          const target = path.join(DOCS_ASSETS, relAsset);
          if (!fs.existsSync(target)) return full;
          return `${prefix}?v=${computeAssetVer(relAsset)}`;
        }
      );
    })
    .join('');
  if (updated !== html) {
    fs.writeFileSync(fullPath, updated, 'utf8');
  }
}

for (const staticHtml of ['index.html', 'privacy.html', 'support.html', 'uninstall.html']) {
  syncAssetVersionsInStaticHtml(staticHtml);
}

// Ensure docs/assets/img/ exists (11 unique Before -> After visuals generated by scripts/generate-guide-visuals.mjs)

const legacyWebConverter = path.join(DOCS_ASSETS, 'web-converter.js');
if (fs.existsSync(legacyWebConverter)) {
  fs.unlinkSync(legacyWebConverter);
}

// Render docs/apple-touch-icon.png (180x180 full-bleed opaque #C62828 square for iOS)
const appleTouchSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180">
  <rect x="0" y="0" width="180" height="180" fill="#C62828"/>
  <g transform="translate(19.65 22.28) scale(1.05)">
    <path d="M14 98V30H33L46 60L59 30H78V98H62V58L46 90L30 58V98H14Z" fill="#FFFFFF"/>
    <path d="M90 28H108V69H120L99 101L78 69H90V28Z" fill="#FFFFFF"/>
  </g>
</svg>`;
const appleIconPng = new Resvg(appleTouchSvg, {
  fitTo: { mode: 'width', value: 180 },
})
  .render()
  .asPng();
fs.writeFileSync(path.join(DOCS, 'apple-touch-icon.png'), appleIconPng);

function renderVisualPreview(previewType) {
  switch (previewType) {
    case 'word':
      return `<div class="ui-mock-sheet" aria-label="Word docx output preview">
            <div class="mock-chrome-top">
              <span>Microsoft Word · Report.docx</span>
              <span class="mock-pill">Editable equations</span>
            </div>
            <div class="mock-divider-bottom">Header: Technical Brief · Page 1 of 2</div>
            <div class="mock-math-box"><em>E</em> ≤ ∑<sub>k=1..M</sub> α<sub>k</sub> · √Δ<sub>k</sub> <span class="mock-subtext">(Editable in Word)</span></div>
            <table class="mock-table">
              <thead><tr><th>Element</th><th>Word Result</th><th>Layout</th></tr></thead>
              <tbody>
                <tr><td>Math Equation</td><td>Editable Word equation</td><td>Full width</td></tr>
                <tr><td>Table Columns</td><td>Fits the page</td><td>No split words</td></tr>
              </tbody>
            </table>
          </div>`;
    case 'pdf':
      return `<div class="ui-mock-sheet" aria-label="Clean A4 PDF preview">
            <div class="mock-chrome-top">
              <span>A4 Portrait · Clean Print</span>
              <span class="mock-pill mock-pill-ruby">No website URLs in the corners</span>
            </div>
            <p class="mock-h2">Quarterly Architecture Review</p>
            <table class="mock-table">
              <thead><tr><th>Section</th><th>Layout</th><th>Margins</th></tr></thead>
              <tbody>
                <tr><td>Overview</td><td>Multi-Page</td><td>25.4 mm (1.0")</td></tr>
                <tr><td>Metrics</td><td>Repeating header row</td><td>No corner links</td></tr>
              </tbody>
            </table>
            <div class="mock-divider-top">Page 1 / 2</div>
          </div>`;
    case 'offline-pdf':
      return `<div class="ui-mock-sheet" aria-label="Offline private PDF preview">
            <div class="mock-chrome-top">
              <span>Local File · Offline PDF</span>
              <span class="mock-pill mock-pill-ruby">Nothing uploaded</span>
            </div>
            <p class="mock-h2">Private Meeting Notes</p>
            <table class="mock-table">
              <thead><tr><th>Privacy check</th><th>Status</th></tr></thead>
              <tbody>
                <tr><td>Internet needed</td><td>No (works offline)</td></tr>
                <tr><td>Cloud upload</td><td>None</td></tr>
              </tbody>
            </table>
            <div class="mock-divider-top">Saved locally · Page 1 / 1</div>
          </div>`;
    case 'mermaid-svg':
      return `<div class="ui-mock-sheet" aria-label="Scalable vector SVG diagram preview">
            <div class="mock-mermaid-wrap">
              <div class="mock-float-bar">Zoom · SVG</div>
              <svg viewBox="0 0 260 66" width="100%" height="58" role="img" aria-label="Mermaid to vector SVG preview">
                <rect class="mock-mmd-node-ruby" x="4" y="16" width="66" height="32" rx="7" fill="#FFFFFF" stroke="#C62828" stroke-width="1.7"/>
                <text class="mock-mmd-text" x="37" y="36" text-anchor="middle" font-size="10" font-weight="700" fill="#1C1C1B" font-family="sans-serif">User</text>
                <path class="mock-mmd-arrow" d="M70 32 H94" stroke="#64748B" stroke-width="1.7"/>
                <polygon class="mock-mmd-arrowhead" points="92,28 99,32 92,36" fill="#64748B"/>
                <rect class="mock-mmd-node-mid" x="100" y="16" width="66" height="32" rx="7" fill="#F1F5F9" stroke="#94A3B8" stroke-width="1.6"/>
                <text class="mock-mmd-text" x="133" y="36" text-anchor="middle" font-size="10" font-weight="700" fill="#1C1C1B" font-family="sans-serif">Studio</text>
                <path class="mock-mmd-arrow" d="M166 32 H190" stroke="#64748B" stroke-width="1.7"/>
                <polygon class="mock-mmd-arrowhead" points="188,28 195,32 188,36" fill="#64748B"/>
                <rect x="196" y="16" width="60" height="32" rx="7" fill="#C62828"/>
                <text x="226" y="36" text-anchor="middle" font-size="10" font-weight="700" fill="#FFFFFF" font-family="sans-serif">SVG</text>
              </svg>
            </div>
          </div>`;
    case 'mermaid':
      return `<div class="ui-mock-sheet" aria-label="Rendered Mermaid diagram preview">
            <div class="mock-mermaid-wrap">
              <div class="mock-float-bar">Copy PNG · PNG · SVG</div>
              <svg viewBox="0 0 260 66" width="100%" height="58" role="img" aria-label="Mermaid flowchart preview">
                <rect class="mock-mmd-node-ruby" x="4" y="16" width="68" height="32" rx="7" fill="#FFFFFF" stroke="#C62828" stroke-width="1.7"/>
                <text class="mock-mmd-text" x="38" y="36" text-anchor="middle" font-size="10" font-weight="700" fill="#1C1C1B" font-family="sans-serif">Step (v2)</text>
                <path class="mock-mmd-arrow" d="M72 32 H94" stroke="#64748B" stroke-width="1.7"/>
                <polygon class="mock-mmd-arrowhead" points="92,28 99,32 92,36" fill="#64748B"/>
                <rect class="mock-mmd-node-mid" x="100" y="16" width="66" height="32" rx="7" fill="#F1F5F9" stroke="#94A3B8" stroke-width="1.6"/>
                <text class="mock-mmd-text" x="133" y="36" text-anchor="middle" font-size="10" font-weight="700" fill="#1C1C1B" font-family="sans-serif">Parse</text>
                <path class="mock-mmd-arrow" d="M166 32 H188" stroke="#64748B" stroke-width="1.7"/>
                <polygon class="mock-mmd-arrowhead" points="186,28 193,32 186,36" fill="#64748B"/>
                <rect x="194" y="16" width="62" height="32" rx="7" fill="#C62828"/>
                <text x="225" y="36" text-anchor="middle" font-size="10" font-weight="700" fill="#FFFFFF" font-family="sans-serif">Export</text>
              </svg>
            </div>
          </div>`;
    case 'sheets':
      return `<div class="ui-mock-sheet" aria-label="Excel and Google Sheets table grid">
            <div class="mock-chrome-top">
              <span>Excel &amp; Google Sheets Grid</span>
              <span class="mock-pill">Keeps Cyrillic &amp; accents</span>
            </div>
            <table class="mock-excel-grid">
              <thead><tr><th class="mock-excel-rowhead"></th><th>A</th><th>B</th><th>C</th></tr></thead>
              <tbody>
                <tr><td class="mock-excel-rowhead">1</td><td class="mock-excel-active"><strong>City</strong></td><td><strong>Code</strong></td><td><strong>Status</strong></td></tr>
                <tr><td class="mock-excel-rowhead">2</td><td>München</td><td>007</td><td>Healthy</td></tr>
                <tr><td class="mock-excel-rowhead">3</td><td>Warszawa</td><td>042</td><td>Healthy</td></tr>
              </tbody>
            </table>
          </div>`;
    case 'richtext':
      return `<div class="ui-mock-sheet" aria-label="Gmail and Notion formatted text preview">
            <div class="mock-chrome-top">
              <span>Gmail / Notion Compose</span>
              <span class="mock-pill mock-pill-ruby">Clean light background</span>
            </div>
            <p class="mock-h2">Weekly Product Update</p>
            <div class="mock-check-line">☑ Formatted text without # or **</div>
            <div class="mock-check-line">☑ No dark chat bubble background</div>
            <div class="mock-quote-line">Lists, bold text, and tables paste cleanly.</div>
          </div>`;
    case 'html':
      return `<div class="ui-mock-sheet" aria-label="Clean HTML preview">
            <div class="mock-chrome-top">
              <span>Clean Safe HTML</span>
              <span class="mock-pill">Works offline</span>
            </div>
            <pre class="mock-code-hl"><span class="mock-tag">&lt;article&gt;</span>
  <span class="mock-tag">&lt;h1&gt;</span>Release Notes<span class="mock-tag">&lt;/h1&gt;</span>
  <span class="mock-tag">&lt;table</span> <span class="mock-attr">style</span>="width:100%"<span class="mock-tag">&gt;</span>
    <span class="mock-tag">&lt;colgroup&gt;&lt;col</span> <span class="mock-attr">style</span>="width:40%"<span class="mock-tag">&gt;</span>...
<span class="mock-tag">&lt;/article&gt;</span></pre>
          </div>`;
    case 'gdocs':
    default:
      return `<div class="ui-mock-sheet" aria-label="Google Docs output preview">
            <div class="mock-chrome-top">
              <span>Google Docs · Untitled</span>
              <span class="mock-pill mock-pill-ruby">Sharp formulas · No login</span>
            </div>
            <p class="mock-h2">Findings &amp; Throughput</p>
            <div class="mock-math-box"><em>α</em> = 1 / √(1 − <em>v</em>² / <em>c</em>²)</div>
            <table class="mock-table">
              <thead><tr><th>City</th><th>Code</th><th>QPS</th></tr></thead>
              <tbody>
                <tr><td>München</td><td>007</td><td>14.2k</td></tr>
                <tr><td>US-East</td><td>042</td><td>18.6k</td></tr>
              </tbody>
            </table>
          </div>`;
  }
}

const DEFAULT_TESTED_NOTES = [
  ['Google Docs paste (tested):', 'Tables land as editable cells, leading zeros (007) and umlauts (München) stay intact, and math equations paste as sharp images ready for printing or zooming.'],
  ['Need editable math?', 'Download Word (.docx) instead — supported equations (fractions, roots, sums, integrals, sub/superscripts) become editable Word equations, while complex matrices and cases stay as source text with a warning.'],
  ['Sheets & Excel tip:', 'Format ID or ZIP columns as Plain text before pasting codes like 007 so spreadsheets do not drop the leading zeros.'],
  ['vs. Google Docs Paste from Markdown:', 'Built-in Paste from Markdown handles basic headings, bold/italic, and links well, while Live Studio adds cleaned AI tables, sharp formulas, and Mermaid diagrams.'],
];

const ROOT_PAGES = [
  {
    slug: 'chatgpt-to-google-docs.html',
    lastmod: '2026-12-28',
    name: 'ChatGPT & AI Chats to Google Docs',
    demoKey: 'google-docs',
    previewType: 'gdocs',
    seoTitle: 'ChatGPT & AI Chats to Google Docs | markdowntodocs.com',
    title: 'ChatGPT, Claude, Gemini, Mistral & Perplexity to Google Docs with Formulas',
    desc: 'Copy ChatGPT, Claude, Gemini, DeepSeek, Mistral, and Perplexity answers into Google Docs with clean tables, headings, and sharp math locally.',
    h1: 'Move ChatGPT, Claude, Gemini, Mistral &amp; Perplexity answers into Google Docs',
    answer: 'Paste any AI answer into Live Studio, click Paste AI to remove citation tags and dead file links, then click Copy for Google Docs. Headings, checklists, tables that fit the page, and math formulas paste cleanly with Ctrl+V or Cmd+V — processed locally in your browser without Google Drive login.',
    images: [
      ['guide-chatgpt-to-google-docs.png', 'Before and after: ChatGPT answer with citations cleaned for Google Docs', 'Citations removed, table & bold points clean'],
    ],
    beforeTitle: 'Raw AI Clipboard (ChatGPT / Mistral / Gemini)',
    beforeCode: 'Summary :chatgpt-content-reference{index="1"}\nDownload [Spec](sandbox:/mnt/data/spec.pdf)\n$$\\alpha = \\frac{1}{\\sqrt{1 - v^2/c^2}}$$\n| City | Code | QPS |',
    steps: [
      ['Open Live Studio', 'Paste your AI answer (or open a local .md file) in the split-screen editor. Everything runs inside your browser tab.'],
      ['Auto-clean AI clutter', 'Click Paste AI to remove citation tags, broken sandbox links, dark backgrounds, and common Mermaid mistakes across 14+ AI platforms.'],
      ['Pick font and layout', 'Choose from 10 office fonts and 10–24 pt (10 sizes), plus Portrait or Landscape if your answer contains a wide comparison table.'],
      ['Copy and paste into Docs', 'Click Copy for Google Docs, then press Ctrl+V or Cmd+V in Google Docs. Tables remain editable and markup symbols disappear.'],
    ],
    testedNotes: [
      ['Verified in Google Docs:', 'Every table cell stays editable after pasting, leading zeros (007) and umlauts (München) remain unchanged, and equations appear as sharp images.'],
      ['When you need editable formulas:', 'Switch to Word (.docx) export. Supported equations (fractions, roots, sums, integrals, sub/superscripts) become editable Word equations. Complex formulas (such as matrices or cases) are kept as source text with a warning.'],
      ['Why not just built-in Paste from Markdown?', 'Google Docs Paste from Markdown handles simple headings, bold/italic, and links cleanly. Live Studio goes further by cleaning AI citation markers and converting math equations, wide tables, and Mermaid diagrams.'],
      ['Spreadsheet tip:', 'If you paste codes like 007 into Google Sheets or Excel, set the column format to Plain text first so leading zeros are kept.'],
    ],
    table: {
      head: ['What you copy', 'markdowntodocs.com (Local)', 'Built-in Google Docs Paste from Markdown'],
      rows: [
        ['Headings, bold, italic & links', 'Clean formatted styles', 'Supported for simple Markdown'],
        ['Math equations ($...$, $$...$$)', 'Sharp images in Docs + editable equations in Word', 'Leaves raw math code on screen'],
        ['Mermaid diagrams', 'Auto-repairs syntax; exports PNG or SVG', 'Pastes raw code block'],
        ['AI citations & dead links', 'Removed automatically for 14+ AI platforms', 'Kept inside the pasted text'],
        ['Privacy & logins', 'Processed locally in your browser; no login', 'Requires working inside your Google account'],
      ],
    },
    extraTitle: 'Why not just native Google Docs Markdown?',
    faq: [
      ['How do I copy ChatGPT or Mistral output to Google Docs with formulas?', 'Paste the answer into Live Studio at markdowntodocs.com and press Copy for Google Docs. Each equation is rendered locally as a sharp formula image (Standard 2x free, High-res 3x in Early Access), so it stays crisp when zoomed or printed.'],
      ['Does it work for Claude, Gemini, DeepSeek, Mistral Le Chat and DeepL Write?', 'Yes. The cleaner strips citation markers and normalizes formatting across 14+ AI platforms, including ChatGPT, Claude, Gemini, DeepSeek, Mistral (Le Chat), DeepL Write, Perplexity, Qwen, Kimi, Copilot, Grok, Cursor, NotebookLM, and Doubao.'],
      ['Why do tables break when I paste straight from a chat?', 'Chats often copy raw pipe characters or tab-separated rows. Live Studio turns them into real HTML tables sized to fit the page so words stay whole instead of breaking letter by letter.'],
      ['Can I paste Markdown into Google Docs without symbols like # and **?', 'Yes. Copy for Google Docs converts headings, bold, italic, checklists, and links into real document styles with no raw symbols left behind.'],
      ['How do I keep a wide AI comparison table readable in Google Docs?', 'Switch Orientation to Landscape inside Page ▾ before clicking Copy for Google Docs, then open File → Page setup → Landscape in Google Docs before pressing Ctrl+V or Cmd+V.'],
      ['Are Google Docs equations editable, or should I use Word (.docx)?', 'Inside Google Docs, equations arrive as sharp formula images so they stay crisp when zoomed or printed. When you need clickable editable math, download Word (.docx) — supported equations (fractions, roots, sums, integrals, sub/superscripts) become editable Word equations, while complex matrices stay as source text with a warning.'],
      ['Is my AI chat text uploaded anywhere?', 'No. Your text is processed locally in your browser and is never uploaded to any server or external service.'],
    ],
    deepSections: [
      {
        heading: 'Before / After walkthrough: cleaning a real AI response for Google Docs',
        paragraphs: [
          'When you click Copy inside ChatGPT, Claude, Gemini, or DeepSeek, the clipboard often contains more than plain prose. It mixes Markdown headings with internal citation tags, broken sandbox file links, dark-mode inline styles, raw pipe tables, LaTeX math delimiters, and unquoted Mermaid diagram labels. Pasting that directly into Google Docs leaves messy symbols that take minutes to fix by hand.',
          'The neutral benchmark example below shows a typical quarterly update using London, Berlin, and München, a leading-zero account code (007), a display growth formula, and a short Mermaid flowchart. Clicking Paste AI cleans every artifact locally inside your browser tab before Copy for Google Docs builds fresh, light-background rich HTML for Ctrl+V or Cmd+V.',
        ],
        codeBlock: {
          label: 'Before · Raw AI Markdown with citations & dead link',
          code: '## Q4 Regional Brief :contentReference[oaicite:0]{index=0}\nDownload [Summary](sandbox:/mnt/data/q4.pdf)\n\n| Region | City | Code | Q3 | Q4 |\n|:---|:---|---:|---:|---:|\n| Western Europe | London | 007 | €120k | €148k |\n| Central Europe | Berlin | 042 | €96k | €114k |\n| Central Europe | München | 019 | €84k | €98k |\n\n$$G = \\frac{Q4 - Q3}{Q3}$$\n\n```mermaid\nflowchart LR\n  A[Raw Chat (v1)] --> B[Google Docs (Clean)]\n```',
        },
        bullets: [
          ['Citation & link cleanup:', 'Internal tokens like :contentReference[oaicite:0]{index=0}, inline citation badges, and dead sandbox:/mnt/data/ links are removed cleanly while your real sentences and valid web links remain intact.'],
          ['Live editable Google Docs table:', 'London, Berlin, and München land inside genuine Google Docs table cells that you can resize, sort, edit, or comment on right away. Leading zeros such as 007 and German umlauts stay untouched.'],
          ['Crisp formula image:', 'The display equation G = (Q4 − Q3) / Q3 renders locally into a high-contrast formula image (Standard 2x free, High-res 3x in Early Access) instead of dumping raw LaTeX text into the document.'],
          ['Repaired Mermaid flowchart:', 'Unquoted parentheses in AI-generated diagram labels are wrapped safely so the flowchart renders instead of crashing with a syntax error, and can be exported as 2x PNG or vector SVG.'],
        ],
      },
      {
        heading: 'How Paste AI normalizes 14+ AI platforms without cloud processing',
        paragraphs: [
          'Different assistants export different clipboard dialects. ChatGPT wraps references inside bracketed citation markers and sandbox paths; Gemini and Perplexity copy footnote numbers or tab-separated tables; DeepSeek and Kimi prefer bracket math delimiters (\\[...\\] and \\(...\\)); dark-mode web apps attach black or charcoal inline background colors that look broken on a white Google Doc.',
          'Live Studio runs its entire cleanup pipeline in browser memory across 14+ platforms: ChatGPT, Claude, Gemini, DeepSeek, Mistral Le Chat, Perplexity, Qwen, Kimi, DeepL Write, Microsoft Copilot, Grok, Cursor, NotebookLM, and Doubao. Nothing is sent to an external API, and no Google Drive login or OAuth token is ever requested because pasting happens through your local clipboard.',
        ],
        bullets: [
          ['Typography matched to office docs:', 'Choose any of 10 office fonts (including Arial, Calibri, Times New Roman, and Georgia) and 10–24 pt (10 sizes) before copying so pasted headings and body text immediately blend into your team template.'],
          ['Dark-mode background stripping:', 'Pasting into Google Docs, Gmail, Notion, Confluence, or Slack produces clean light-document styles with zero dark chat bubbles behind your paragraphs or code blocks.'],
          ['Tab-separated table repair:', 'Copied spreadsheet rows from Gemini, Excel, or Google Sheets are automatically converted into structured Markdown tables so you can format and re-export them seamlessly.'],
          ['Safe local sanitization:', 'All rendered HTML is cleaned locally inside your browser before touching the clipboard, stripping unsafe script tags and stray attributes.'],
        ],
      },
      {
        heading: 'Wide tables, Landscape setup & honest limitations',
        paragraphs: [
          'Most Google Docs formatting frustration happens when a five- or eight-column comparison table is forced into a narrow Portrait page. Words wrap awkwardly mid-syllable and numeric columns stack into unreadable strips. Switching Orientation to Landscape in Page ▾ adjusts the calculated column widths to the wider printable width before copying. Open File → Page setup → Landscape inside Google Docs before pasting to match the two layouts cleanly.',
          'It is equally important to be transparent about what Google Docs clipboard pasting can and cannot do, and when a different export target works better:',
        ],
        table: {
          head: ['Workflow edge case', 'What happens in Google Docs', 'Recommended option'],
          rows: [
            ['Math formula editing', 'Pastes as a sharp image (not clickable text inside Docs)', 'Download Word (.docx) for editable supported equations'],
            ['Complex LaTeX (matrices, cases, align)', 'Displays cleanly as a rendered image in Google Docs', 'In Word (.docx), kept as source text with a warning'],
            ['Spreadsheet codes (007)', 'Preserved in Google Docs tables automatically', 'Format target Excel/Sheets columns as Plain text first'],
            ['Local file:// .md auto-open', 'Requires manual opt-in in Chrome extension settings', 'Enable Allow access to file URLs in chrome://extensions'],
            ['Google Drive / account access', 'Not requested — works with local clipboard only', 'Paste with Ctrl+V / Cmd+V in any open doc'],
          ],
        },
      },
      {
        heading: 'Handling Claude Artifacts and Gemini tables cleanly',
        paragraphs: [
          'Teams rarely rely on a single AI assistant. Claude replies and Claude Artifacts frequently include inline citation chips, structured Markdown headings, fenced code blocks, and dense specification tables. Gemini often places tab-separated rows or footnote markers onto the clipboard when you copy a comparison table.',
          'Clicking Paste AI in Live Studio handles both workflows locally inside your browser tab before you paste into Google Docs — without sending text to any remote server:',
        ],
        bullets: [
          ['Claude & Claude Artifacts:', 'Inline citation chips and dark-mode styling are stripped cleanly while headings, task checklists, shaded code blocks, and Artifact tables convert into light-background Google Docs styles you can edit directly.'],
          ['Gemini tables & citations:', 'Consecutive tab-separated rows copied from Gemini are detected and normalized into structured editable tables sized to the page, while trailing footnote numbers and dead reference markers are removed.'],
          ['Formulas across all three:', 'Whether a derivation comes from ChatGPT, Claude, or Gemini ($...$, $$...$$, \\(...\\), \\[...\\]), Google Docs receives a sharp formula image (Standard 2x free, High-res 3x in Early Access). Need editable equations in Microsoft Word (.docx) instead? Open our ChatGPT to Word editable math guide below.'],
        ],
        links: [
          { label: 'ChatGPT, Claude & Gemini to Word (.docx) →', href: './chatgpt-to-word-editable-equations/' },
          { label: 'Public AI export benchmarks (GitHub)', href: 'https://github.com/pagerow-dev/markdown-ai-export-benchmarks', external: true },
        ],
      },
      {
        heading: 'Zero-upload privacy for workplace and academic drafts',
        paragraphs: [
          'Internal product specs, legal summaries, financial forecasts, and university papers often cannot be pasted into third-party online converters that store text on remote servers. Both markdowntodocs.com and the companion Chrome extension bundle their Markdown, math, diagram, and safety libraries directly inside the app — zero external CDNs, zero analytics scripts, zero cookies, and zero document uploads.',
          'In the Chrome extension, manifest permissions are limited strictly to storage (to save your local theme, font, zoom level, and draft) plus opt-in viewing of local file:///*.{md,markdown,mdown,mkd} files and raw Markdown on https://raw.githubusercontent.com/*. That makes it practical for teams that need clean Google Docs formatting without broadening browser permissions across every website they visit.',
        ],
      },
    ],
  },
  {
    slug: 'deepseek-kimi-to-word.html',
    name: 'DeepSeek, Kimi & Qwen to Word',
    demoKey: 'word',
    previewType: 'word',
    seoTitle: 'DeepSeek, Kimi & Qwen to Word DOCX | markdowntodocs.com',
    title: 'DeepSeek, Kimi, Mistral & Qwen to Word: Editable Math & Landscape Tables',
    desc: 'Convert DeepSeek, Kimi, Mistral, and Qwen answers to Word (.docx) locally with editable Word equations and wide tables that fit the page.',
    h1: 'DeepSeek, Kimi &amp; Qwen to Word: editable equations and clean tables',
    answer: 'Paste DeepSeek, Kimi, Mistral, or Qwen output into Live Studio and click Word (.docx). Supported equations (fractions, roots, sums, integrals, sub/superscripts) become editable Word equations. Complex formulas (such as matrices or cases) are kept as source text with a warning. Wide tables automatically match your chosen paper size, margins, and Portrait or Landscape layout.',
    images: [
      ['guide-deepseek-kimi-to-word.png', 'Before and after: DeepSeek and Kimi bracket LaTeX math exported to editable Word docx', 'Editable equations inside Word (.docx)'],
    ],
    beforeTitle: 'DeepSeek / Kimi Math Output',
    beforeCode: '\\[\nE \\le \\sum_{k=1}^{M} \\alpha_k \\cdot \\sqrt{\\Delta_k}\n\\]\n| Element | Width |\n|---|---|',
    steps: [
      ['Paste the AI answer', 'Live Studio recognizes both bracket formulas (\\[...\\], \\(...\\)) and dollar formulas ($$...$$, $...$) alongside tables, lists, and code blocks.'],
      ['Review the live preview', 'Compare raw text and formatted paper layout side by side with synced scrolling. Pick any of 10 office fonts and 10–24 pt (10 sizes).'],
      ['Pick paper and orientation', 'Open Page ▾ and choose A4, Letter, Legal, A3, or A5, plus Landscape when a wide table needs more horizontal room.'],
      ['Download Word (.docx)', 'The file is built right inside your browser and saved straight to disk. Open it in desktop Word to click and edit any equation.'],
    ],
    testedNotes: [
      ['Verified in desktop Word:', 'Supported equations (fractions, roots, sums, integrals, sub/superscripts) open as editable equations you can click and revise directly. Complex formulas (such as matrices or cases) are kept as source text with a warning.'],
      ['Table readability:', 'Columns are sized to fit the page width for your chosen orientation, keeping words intact without mid-word breaks.'],
      ['Currency safety:', 'Ordinary dollar prices like $100 remain plain text and are not mistaken for math formulas.'],
      ['Google Docs vs. Word:', 'Use Word (.docx) whenever you need editable equations; use Copy for Google Docs for quick editable tables with sharp formula images.'],
    ],
    table: {
      head: ['Element in the AI answer', 'Result in Word (.docx)', 'Editable'],
      rows: [
        ['Display formula in \\[...\\] or $$...$$', 'Supported formulas become centered editable Word equations; complex matrices/cases kept as source text', 'Supported'],
        ['Inline formula in \\(...\\) or $...$', 'Supported formulas become inline editable Word equations', 'Supported'],
        ['Markdown or pasted table', 'Tables that fit the page without split words', 'Yes'],
        ['Code block', 'Monospace block with soft background shading', 'Yes'],
        ['Multiple AI answers', 'Merge into one report with page breaks & headers', 'Yes'],
      ],
    },
    faq: [
      ['How do I convert a DeepSeek answer to Word with editable formulas?', 'Paste the answer into Live Studio at markdowntodocs.com and click Word (.docx). Supported equations (fractions, roots, sums, integrals, sub/superscripts) become editable Word equations. Complex formulas (such as matrices or cases) are kept as source text with a warning.'],
      ['Does Kimi, Mistral, or Qwen output work the same way?', 'Yes. All 14+ AI platforms — including DeepSeek, Kimi, Mistral, Qwen, ChatGPT, Claude, and Gemini — convert cleanly into Word documents.'],
      ['How do I keep a wide table readable in Word?', 'Switch Orientation to Landscape inside Page ▾ before downloading. Column widths adapt automatically to the wider printable area.'],
      ['Can I combine several AI answers into one Word file?', 'Yes. Click Merge in Live Studio, arrange your drafts in order, choose page breaks or dividers, and export the combined .docx file locally.'],
      ['Is anything sent to an external server?', 'No. The .docx file is processed locally in your browser. Your text is never uploaded.'],
    ],
  },
  {
    slug: 'offline-markdown-to-pdf.html',
    name: 'Offline Markdown to PDF',
    demoKey: 'pdf',
    previewType: 'offline-pdf',
    seoTitle: 'Offline Markdown to PDF — No Upload | markdowntodocs.com',
    title: 'Offline Markdown to PDF: Private Local .md Files, No Internet Needed',
    desc: 'Convert confidential local .md files to PDF offline inside Chrome with no uploads, bundled local libraries, and no website URLs in corners.',
    h1: 'Offline Markdown to PDF for private local files',
    answer: 'Keep confidential notes, contracts, and internal documentation strictly on your computer. The Chrome extension bundles every rendering library locally so you can open local .md files offline — with no internet connection, no account, and no uploads — and save clean PDFs without website URLs in the corners.',
    crossLink: {
      label: 'Looking for A4/Letter layout, margins, Landscape, or Single-Page PDF formatting?',
      href: './markdown-to-pdf/',
      text: 'See the Markdown to PDF formatting guide →',
    },
    images: [
      ['guide-offline-markdown-to-pdf.png', 'Before and after: private local Markdown file converted to PDF offline with no upload', 'Saved locally · No upload'],
    ],
    beforeTitle: 'Local Private .md File',
    beforeCode: '# Internal Audit Notes\n- Processed offline in browser memory\n- Opt-in file:// access only\n- No internet or upload required',
    steps: [
      ['Enable local file access once', 'Open chrome://extensions, click Details on the extension, and turn on Allow access to file URLs. Nothing else is requested — only local storage and opt-in file:// viewing.'],
      ['Open any local .md file offline', 'Double-click a .md, .markdown, .mdown, or .mkd file on your computer (or drop it into Live Studio). Rendering works even in airplane mode.'],
      ['Pick clean PDF output', 'Switch between Multi-Page and Single-Page Continuous PDF, choose Portrait or Landscape, and adjust font and margins in Page ▾.'],
      ['Save as PDF safely', 'Click PDF and pick Save as PDF in Chrome Print. Turn off Headers and footers and enable Background graphics for the clearest result.'],
    ],
    testedNotes: [
      ['Honest permission scope:', 'The Chrome extension uses only storage plus opt-in file:///*.{md,markdown,mdown,mkd} and https://raw.githubusercontent.com/* — it does not request access to all websites.'],
      ['Works without Wi-Fi:', 'Markdown, math, diagrams, and export engines are all bundled inside the extension package, with zero external CDNs or remote scripts.'],
      ['Zero document telemetry:', 'Version 1.0 includes zero analytics and zero tracking. Your text is never uploaded anywhere.'],
      ['Need print-layout tuning?', 'Visit our Markdown to PDF guide for full tips on A4/Letter/Legal/A3/A5 paper sizes, margins, and wide-table orientation.'],
    ],
    table: {
      head: ['Privacy check', 'This extension (Offline)', 'Typical online PDF converter'],
      rows: [
        ['Where your file is processed', 'Strictly in your browser memory', 'On a third-party server'],
        ['Internet required after install', 'No — works in airplane mode', 'Yes'],
        ['Cloud upload or account', 'None', 'Usually required'],
        ['Broad website permissions', 'No — only opt-in file:// & raw GitHub', 'Often asks for full site access'],
        ['Analytics & trackers', 'Zero in v1.0', 'Commonly bundled'],
      ],
    },
    faq: [
      ['How do I convert a private .md file to PDF without uploading it?', 'Open the file with the Chrome extension (after enabling Allow access to file URLs) or drag it into Live Studio, then click PDF and choose Save as PDF. Your text is processed locally in your browser and never uploaded.'],
      ['How do I export a long ChatGPT chat to PDF without broken tables or page cuts?', 'Paste the chat into Live Studio using Paste AI to clean citation tags and fix diagrams, switch PDF Mode to Single-Page Continuous under Page ▾, and click PDF. The whole chat exports as one uninterrupted PDF without website URLs in the corners.'],
      ['Does offline PDF export work with formulas and Mermaid diagrams?', 'Yes. Both KaTeX math rendering and Mermaid diagram generation are bundled locally, so equations and flowcharts render cleanly with no internet connection.'],
      ['What Chrome permissions does offline mode use?', 'Only storage (for your theme, fonts, and local draft), opt-in access to local file:// Markdown files, and https://raw.githubusercontent.com/* for raw GitHub Markdown files.'],
      ['Can I combine several confidential .md files into one PDF?', 'Yes. Use Merge inside Live Studio to order local files, add page breaks or dividers, and save the combined document as a single PDF.'],
      ['How is this different from the main Markdown to PDF guide?', 'This page focuses on private offline conversion of local .md files in Chrome. For paper sizes, margins, Landscape layout, and print dialog settings, read the Markdown to PDF formatting guide.'],
    ],
  },
];

const LANDING_PAGES = [
  {
    slug: 'markdown-to-google-docs/index.html',
    path: 'markdown-to-google-docs/',
    name: 'Markdown to Google Docs',
    demoKey: 'google-docs',
    previewType: 'gdocs',
    seoTitle: 'Markdown to Google Docs Converter | markdowntodocs.com',
    title: 'Markdown to Google Docs Converter — ChatGPT, Claude, Gemini, DeepSeek & Mistral',
    desc: 'Convert Markdown and AI chats from ChatGPT, Claude, Gemini, DeepSeek, and Mistral into clean Google Docs locally with tables and sharp formulas.',
    h1: 'Markdown to Google Docs converter',
    answer: 'Turn Markdown and AI chats from 14+ AI platforms into formatted Google Docs in one click. Headings, checklists, tables that fit the page, and sharp math formulas paste cleanly with Ctrl+V or Cmd+V — processed locally in your browser with no Google Drive sign-in.',
    images: [
      ['guide-markdown-to-google-docs.png', 'Before and after: Markdown to clean Google Docs with table and formula', 'Clean table, 007, München & sharp formula'],
    ],
    beforeTitle: 'ChatGPT / Claude / Mistral Markdown',
    beforeCode: '## Findings :contentReference[oaicite:0]{index=0}\n$$\\alpha = \\frac{1}{\\sqrt{1 - v^2/c^2}}$$\n| City | Code | QPS |\n|---|---|---|',
    steps: [
      ['Paste Markdown or AI output', 'Click Paste AI in Live Studio to clean citation markers, convert copied spreadsheet rows, and repair broken Mermaid diagrams.'],
      ['Pick font and orientation', 'Choose from 10 office fonts (Arial, Calibri, Times New Roman, Georgia, and more) in 10–24 pt (10 sizes), plus Portrait or Landscape.'],
      ['Click Copy for Google Docs', 'Builds clean formatted text, tables that fit the page, and sharp formula images directly on your clipboard.'],
      ['Paste into docs.new', 'Press Ctrl+V or Cmd+V in Google Docs. For wide tables, set File → Page setup → Landscape in Docs first.'],
    ],
    testedNotes: [
      ['Verified paste quality (T01):', 'Tables arrive as real editable Google Docs cells. Leading zeros (007) and umlauts (München) are preserved accurately.'],
      ['Formulas stay sharp:', 'Math equations paste as high-contrast images so they stay legible on screen and in print. For editable math, export Word (.docx).'],
      ['Sheets & Excel tip:', 'When pasting IDs such as 007 into Google Sheets or Excel, switch the column to Plain text first.'],
      ['Honest Docs comparison:', 'Built-in Google Docs Paste from Markdown handles headings, bold, italic, and links well. Live Studio adds clean AI tables, equations, and diagrams.'],
    ],
    table: {
      head: ['Feature', 'Live Studio', 'Plain Copy & Paste'],
      rows: [
        ['Headings, lists & checklists', 'Formatted Google Docs styles', 'Raw # and ** symbols'],
        ['Tables', 'Tables that fit the page; editable cells', 'Broken pipes or cramped columns'],
        ['Math & diagrams', 'Sharp formula images & repaired charts', 'Raw math syntax and code blocks'],
        ['Privacy', 'Processed locally; no uploads or login', 'Often needs manual cleanup or Drive upload'],
      ],
    },
    faq: [
      ['Does it require Google Drive login?', 'No. It uses your local browser clipboard only — zero Google Drive permissions or accounts needed.'],
      ['How do I paste wide tables cleanly?', 'Switch Orientation to Landscape in Page ▾, click Copy for Google Docs, and set File → Page setup → Landscape in Google Docs before pasting.'],
      ['How are Markdown and LaTeX formulas ($...$, $$...$$, \\[...\\]) handled in Google Docs?', 'Every inline ($...$, \\(...\\)) and display ($$...$$, \\[...\\]) formula is rendered locally and pasted as a sharp image (Standard 2x free, High-res 3x in Early Access) inside Google Docs, with no raw code left behind.'],
      ['What if I need to edit a formula inside the document?', 'Download Word (.docx) from Live Studio instead. Supported equations (fractions, roots, sums, integrals, sub/superscripts) become editable Word equations. Complex formulas (such as matrices or cases) are kept as source text with a warning.'],
    ],
  },
  {
    slug: 'markdown-to-word/index.html',
    path: 'markdown-to-word/',
    name: 'Markdown to Word (.docx)',
    demoKey: 'word',
    previewType: 'word',
    seoTitle: 'Markdown to Word (.docx) Converter | markdowntodocs.com',
    title: 'Markdown to Word (.docx) Converter — Editable Equations & Clean Tables',
    desc: 'Export Markdown and DeepSeek, ChatGPT, or Mistral answers to Word (.docx) locally with editable equations, clean tables, and custom margins.',
    h1: 'Markdown to Word (.docx) with editable equations',
    answer: 'Create real Microsoft Word (.docx) files completely locally in your browser. Supported equations (fractions, roots, sums, integrals, sub/superscripts) become editable Word equations. Complex formulas (such as matrices or cases) are kept as source text with a warning. Tables automatically match your paper format, orientation, and margins.',
    crossLink: {
      label: 'Working with bracket LaTeX math from DeepSeek, Kimi, or Qwen?',
      href: '../deepseek-kimi-to-word.html',
      text: 'Export DeepSeek and Kimi answers to Word →',
    },
    images: [
      ['guide-markdown-to-word.png', 'Before and after: Markdown math converted into editable Microsoft Word equations', 'Click and edit formulas in desktop Word'],
    ],
    beforeTitle: 'Markdown + Math Source',
    beforeCode: '\\[ E \\le \\sum_{k=1}^{M} \\alpha_k \\sqrt{\\Delta_k} \\]\n| Element | Width |\n|---|---|',
    steps: [
      ['Load or paste Markdown', 'Paste AI answers from any of 14+ AI platforms or drop local .md files. Tables, callouts, checklists, images, Mermaid charts, and equations all work.'],
      ['Choose font, paper, and margins', 'Pick from 10 office fonts, 10–24 pt (10 sizes), and A4, Letter, Legal, A3, or A5 in Portrait or Landscape.'],
      ['Add optional headers or merge files', 'Need multiple chapters in one report? Open Merge to order files and add running headers, footers, or page breaks.'],
      ['Download Word (.docx)', 'Your .docx file builds locally inside browser memory and saves immediately — your text is never uploaded.'],
    ],
    testedNotes: [
      ['Verified in desktop Word (T02):', 'Supported equations (fractions, roots, sums, integrals, sub/superscripts) open as editable equations in desktop Word. Complex formulas (such as matrices or cases) are kept as source text with a warning.'],
      ['Tables that fit the page:', 'Column widths match your selected paper width and margins so words wrap cleanly instead of breaking mid-word.'],
      ['Google Docs vs. Word:', 'Use Copy for Google Docs for instant browser pasting with sharp formula images; use Word (.docx) when recipients must edit equations directly.'],
      ['Leading zeros & accents:', 'Characters like 007 and München stay intact across both tables and paragraphs.'],
    ],
    table: {
      head: ['Markdown Input', 'Word (.docx) Result', 'Compatibility'],
      rows: [
        ['Inline & display math', 'Editable equations in Word', 'Desktop Word, LibreOffice, Pages'],
        ['Tables', 'Tables that fit the page without split words', 'Word 2016+ & Office 365'],
        ['Mermaid diagrams', 'Sharp embedded diagram images', 'All Word & DOCX viewers'],
        ['Multiple .md files', 'Merged chapters with optional page breaks', 'Standard .docx reports'],
      ],
    },
    faq: [
      ['Are Word equations actually editable?', 'Supported equations (fractions, roots, sums, integrals, sub/superscripts) become editable Word equations. Complex formulas (such as matrices or cases) are kept as source text with a warning.'],
      ['Which Markdown and LaTeX math delimiters convert into native Word equations?', 'Inline $...$ and \\(...\\) as well as display $$...$$ and \\[...\\] formulas are supported for fractions, roots, sums, integrals, and sub/superscripts. Complex formulas (such as matrices or cases) are kept as source text with a warning, while dollar amounts like $100 and code blocks stay untouched.'],
      ['Are table words broken in the middle?', 'No. Columns adjust to text length and page width so whole words wrap cleanly between spaces.'],
      ['Can I merge several Markdown chapters into one Word (.docx) file?', 'Yes. Click Merge in Live Studio, add multiple .md or .txt files in order, choose optional filename headings, horizontal dividers, or page breaks, add running headers/footers, and export one combined .docx file locally.'],
      ['How do I keep a wide table readable when converting Markdown to Word?', 'Open Page ▾ and switch Orientation to Landscape (and choose A4, Letter, Legal, A3, or A5 if needed) before clicking Word (.docx). Column widths recalculate automatically to match the wider printable area.'],
      ['What happens to complex matrices or multi-line align blocks in .docx export?', 'They are intentionally kept as readable source text with a warning notification so nothing is silently distorted or dropped. For visual display of matrices, export PDF or Copy for Google Docs.'],
      ['Does creating the .docx file upload my document?', 'No. Every step runs locally in your browser. Your text is never uploaded.'],
    ],
    deepSections: [
      {
        heading: 'Before / After: converting Markdown to Word (.docx) with a real example',
        paragraphs: [
          'Converting Markdown to Word sounds simple until you open the resulting .docx file and discover collapsed table columns, broken Unicode letters, or raw LaTeX dollar signs sitting in the middle of a report. Generic copy-paste drops page margins and leaves equations uneditable, while server-side upload converters force you to send confidential notes to an unknown backend.',
          'The neutral benchmark below tests the parts that usually break first in a real Markdown to Word workflow: European city names with accents (London, Berlin, München), leading-zero account codes (007, 042, 019), a display growth equation, an inline square-root formula, a task checklist, and a Mermaid diagram.',
        ],
        codeBlock: {
          label: 'Before · Neutral Markdown source (London / Berlin / 007)',
          code: '# Q4 Engineering & Revenue Summary\n\n| Region | City | Code | Q3 | Q4 |\n|:---|:---|---:|---:|---:|\n| Western Europe | London | 007 | €120,000 | €148,000 |\n| Central Europe | Berlin | 042 | €96,000 | €114,500 |\n| Central Europe | München | 019 | €84,000 | €98,200 |\n\n$$G = \\frac{Q4 - Q3}{Q3}$$\nInline factor: $\\alpha = \\sqrt{\\Delta}$\n\n- [x] Export locally to Word (.docx)\n- [x] Keep leading zeros and umlauts intact',
        },
        bullets: [
          ['Native Word table geometry:', 'The generated .docx sets explicit page dimensions, margins, and proportional column widths so London, Berlin, and München wrap cleanly across words rather than breaking letter by letter.'],
          ['Editable Word equations (OMML):', 'The fraction G = (Q4 − Q3) / Q3 and inline √Δ become real Microsoft Word equation objects you can click, revise, and restyle inside desktop Word, Office 365, or compatible viewers.'],
          ['Preserved characters & currency:', 'Leading zeros like 007 remain text strings, umlauts like München survive intact, and ordinary prices such as $100 are left as plain text rather than parsed as math.'],
          ['Embedded diagrams & code styling:', 'Mermaid flowcharts convert locally into crisp embedded images inside the .docx archive, and fenced code blocks receive monospace fonts with subtle shading.'],
        ],
      },
      {
        heading: 'Editable equations vs. honest fallback rules in Word (.docx)',
        paragraphs: [
          'Not every LaTeX environment maps cleanly to Microsoft Word native OMML without losing structure. Rather than pretending every possible LaTeX macro converts flawlessly, Live Studio draws a clear line between supported math and complex edge cases — and warns you automatically when a document contains an unsupported environment.',
          'Supported delimiters include inline $...$ and \\(...\\) plus display $$...$$ and \\[...\\]. Fractions, square and nth roots, summations, integrals, Greek letters, and subscripts/superscripts build into editable Word equations. Complex environments such as matrices (pmatrix, bmatrix), piecewise cases, and multi-line align blocks are kept as source text with a clear warning so reviewers immediately see what needs manual adjustment.',
        ],
        table: {
          head: ['Math or Markdown construct', 'Result inside downloaded .docx', 'Honest caveat'],
          rows: [
            ['Fractions, roots, sums, integrals', 'Editable native Word equation (OMML)', 'Click directly in Word to revise'],
            ['Inline $...$ and \\(...\\) math', 'Inline editable equation run', 'Currency amounts like $100 stay untouched'],
            ['Matrices, cases, align blocks', 'Kept as source text + warning notice', 'Prevents silently corrupted equation layout'],
            ['Wide GFM & AI pipe tables', 'Sized to page width and margins', 'Use Landscape in Page ▾ for 6+ columns'],
            ['Code blocks & checklists', 'Shaded monospace blocks & neat lists', 'Works offline with no external fonts'],
          ],
        },
      },
      {
        heading: 'Paper formats, 10 office fonts, headers & multi-file Batch Merge',
        paragraphs: [
          'Teams switch between regional office standards daily. Before clicking Word (.docx), open Page ▾ to pick A4 (210 × 297 mm), Letter (8.5 × 11 in), Legal, A3, or A5, choose Portrait or Landscape orientation, adjust margins, and pick from 10 classic office fonts (including Arial, Calibri, Times New Roman, and Georgia) across 10–24 pt (10 sizes). The Word file mirrors those exact dimensions inside its XML section properties.',
          'When you are assembling a multi-chapter specification, thesis section, or weekly report from separate AI responses, click Merge to combine multiple .md or .txt files in one pass. Reorder files, optionally insert filename headings as H2 sections, place horizontal dividers or explicit page breaks between chapters, add running Word headers and footers, and download a single polished .docx — all built in browser memory using bundled fflate ZIP compression with zero server uploads.',
        ],
      },
      {
        heading: 'Local permissions, Early Access & Word (.docx) limitations',
        paragraphs: [
          'The web Live Studio at markdowntodocs.com runs without sign-up, cookies, or trackers. If you also install the companion Chrome extension to view local .md files directly, manifest permissions stay strictly limited to storage plus opt-in access to file:///*.{md,markdown,mdown,mkd} (only after you manually enable Allow access to file URLs in chrome://extensions) and https://raw.githubusercontent.com/*.',
          'During Early Access, PRO features — including native Word (.docx) export with editable supported equations, Batch Multi-File .md Merge, headers/footers, Quick Styles, Document Accent colors, and Single-Page Continuous PDF — are unlocked free for everyone with no card or sign-up. Any future pricing change will be announced at least 14 days ahead, while core viewer, Paste AI, Google Docs copy, Multi-Page PDF, Mermaid 2x PNG & vector SVG, and Excel/CSV tools remain Free Forever ($0).',
        ],
      },
    ],
  },
  {
    slug: 'markdown-to-pdf/index.html',
    path: 'markdown-to-pdf/',
    name: 'Markdown to PDF',
    demoKey: 'pdf',
    previewType: 'pdf',
    seoTitle: 'Markdown to PDF Layout & Print Guide | markdowntodocs.com',
    title: 'Markdown to PDF Formatting — Paper Sizes, Margins, Landscape & Single-Page',
    desc: 'Format Markdown reports for clean PDF export: A4, Letter, Legal, A3, A5, margins, Portrait or Landscape, Single-Page PDF, and no corner URLs.',
    h1: 'Markdown to PDF — report formatting &amp; print layout',
    answer: 'Turn Markdown into crisp, print-ready PDF reports with full control over paper size (A4, Letter, Legal, A3, A5), Portrait or Landscape layout, margins, fonts (10–24 pt, 10 sizes), and Multi-Page or Single-Page Continuous pagination — without website URLs in the corners.',
    crossLink: {
      label: 'Need private airplane-mode conversion of local .md files in Chrome?',
      href: '../offline-markdown-to-pdf.html',
      text: 'See Offline Markdown to PDF →',
    },
    images: [
      ['guide-markdown-to-pdf.png', 'Before and after: clean PDF export without website URLs or cut tables', 'Clean PDF without corner URLs or split rows'],
    ],
    beforeTitle: 'Studio Layout Settings',
    beforeCode: 'Paper: A4 / Letter / Legal / A3 / A5\nOrientation: Portrait / Landscape\nPDF Mode: Multi-Page or Single-Page\nMargins: Normal (25.4 mm)',
    steps: [
      ['Choose your paper and orientation', 'Open Page ▾ to pick A4, Letter, Legal, A3, or A5. Switch to Landscape whenever wide comparison tables or wide diagrams need extra breathing room.'],
      ['Pick Multi-Page or Single-Page PDF', 'Multi-Page fits standard printed sheets with repeating table headers. Single-Page Continuous outputs one tall page with zero awkward table cuts.'],
      ['Fine-tune margins and typography', 'Select Normal, Narrow, Wide, or Borderless margins, line spacing, and any of 10 office fonts in 10–24 pt (10 sizes).'],
      ['Print with clean Chrome settings', 'Click PDF and pick Save as PDF. Keep Background graphics ON (for table headers and code shading) and Headers and footers OFF (no website URLs in the corners).'],
    ],
    testedNotes: [
      ['Verified print checklist (T03):', 'Turning Background graphics ON preserves subtle table shading and callout borders; keeping Headers and footers OFF removes date/URL stamps cleanly.'],
      ['Repeating headers:', 'In Multi-Page mode, long tables automatically repeat their header row at the top of the next page.'],
      ['Google Docs & Word options:', 'Use PDF for final locked layout; use Copy for Google Docs or Word (.docx) when teammates need to keep editing text or equations.'],
      ['Privacy:', 'Everything renders locally in your browser. Your text is never uploaded.'],
    ],
    table: {
      head: ['PDF Setting', 'Available Options', 'When to use'],
      rows: [
        ['Paper sizes', 'A4, Letter, Legal, A3, A5', 'Matches regional print or presentation specs'],
        ['Orientation', 'Portrait or Landscape', 'Landscape keeps wide tables & charts readable'],
        ['PDF mode', 'Multi-Page or Single-Page Continuous', 'Single-Page avoids slicing tall diagrams'],
        ['Margins', 'Normal, Narrow, Wide, Borderless', 'Consistent spacing on every exported page'],
        ['Chrome Print tip', 'Background graphics ON · Headers/footers OFF', 'Clean shading with no website URLs in corners'],
      ],
    },
    faq: [
      ['How can I save a long ChatGPT conversation to PDF without cut-off tables or diagrams?', 'Paste the conversation into Live Studio with Paste AI, open Page ▾, switch PDF Mode to Single-Page Continuous (or Landscape for wide tables), and click PDF. Everything saves as one clean PDF with no website URLs in the corners.'],
      ['Should I turn on Background graphics when saving as PDF?', 'Yes. In the Chrome Print dialog, turn Background graphics ON so shaded table headers, callouts, and code blocks appear correctly, and leave Headers and footers OFF.'],
      ['Why do other web converters shrink PDF text?', 'Many sites print directly from narrow scrolling panels. Live Studio prints from a dedicated full-scale document frame so fonts and margins stay accurate.'],
      ['How do I switch between A4, Letter, Legal, A3, and A5 paper sizes?', 'Open Page ▾ above the preview pane, select your target paper size and Portrait or Landscape orientation, adjust margins, and click PDF. The print stylesheet updates immediately to match your choice.'],
      ['Can I remove the date and markdowntodocs.com URL from the PDF corners?', 'Yes. In the browser Print dialog, simply uncheck Headers and footers. Live Studio also uses explicit @page print rules for clean margins without clipped borders.'],
      ['Can I merge several .md files into one continuous PDF report?', 'Yes. Click Merge in Live Studio, order your .md or .txt files, select dividers or page breaks between sections, and export them together as one clean PDF without uploading anything.'],
      ['Where should I go for private offline .md files without internet?', 'Read our Offline Markdown to PDF guide for Chrome extension setup and local file:// access details.'],
    ],
    deepSections: [
      {
        heading: 'Before / After: clean A4 & Letter PDF output without cut tables',
        paragraphs: [
          'Printing a Markdown document or long AI thread directly from a chat interface rarely looks publishable. Narrow sidebars squeeze tables into skinny columns, browser defaults stamp timestamps and website URLs into the corners, dark-mode bubbles waste ink, and tall Mermaid diagrams slice straight across page boundaries.',
          'The neutral benchmark document below combines London, Berlin, and München rows, a leading-zero account code (007), a display formula, and a Mermaid workflow. Instead of printing a cramped web panel, Live Studio builds a dedicated full-scale print frame sized exactly to A4, Letter, Legal, A3, or A5 paper with repeating table headers and zero corner URLs.',
        ],
        codeBlock: {
          label: 'Before · Neutral Markdown report ready for PDF export',
          code: '# Q4 Operations Report (A4 / Letter PDF)\n\n| Region | City | Code | Q3 Revenue | Q4 Revenue | Status |\n|:---|:---|---:|---:|---:|:---|\n| Western Europe | London | 007 | €120,000 | €148,000 | On Track |\n| Central Europe | Berlin | 042 | €96,000 | €114,500 | On Track |\n| Central Europe | München | 019 | €84,000 | €98,200 | Exceeded |\n\n$$G = \\frac{Q4 - Q3}{Q3}$$\n\n```mermaid\nflowchart LR\n  A[Local .md / AI Chat] --> B[Clean Print Frame]\n  B --> C[A4 / Letter PDF]\n```',
        },
        bullets: [
          ['No shrunken typography:', 'Because rendering happens inside a full-scale hidden print frame matching your chosen paper width, 11 pt Arial or 12 pt Georgia prints at true physical point size instead of getting auto-shrunk.'],
          ['Intact tables & repeating headers:', 'In Multi-Page mode, long tables avoid slicing individual rows and repeat their column header row at the top of continuation pages.'],
          ['No website URLs or dates in corners:', 'Turning off Headers and footers in Chrome Print removes automatic URL and timestamp stamps, keeping reports ready for clients or print binders.'],
          ['Crisp shaded blocks & math:', 'Turning on Background graphics preserves light table header tints, callout accents, and shaded code blocks alongside sharp locally rendered KaTeX formulas and Mermaid diagrams.'],
        ],
      },
      {
        heading: 'Multi-Page vs. Single-Page Continuous PDF: which mode to choose?',
        paragraphs: [
          'Different reading contexts need different pagination. Multi-Page mode is designed for physical printing, formal submissions, university papers, and PDF attachments that people view page by page on A4 or Letter sheets. You can control margins (Normal, Narrow, Wide, or Borderless), paper orientation, optional page breaks between merged chapters, and running headers or footers.',
          'Single-Page Continuous mode solves a different problem: saving a long ChatGPT conversation to PDF, archiving technical specs with tall architecture diagrams, or sharing a scrollable executive memo on screens. Because the entire document exports onto one continuous tall sheet, no diagram or wide comparison table ever gets sliced awkwardly in half between pages.',
        ],
        table: {
          head: ['Mode / Setting', 'Best for', 'Key tip'],
          rows: [
            ['Multi-Page (A4 / Letter)', 'Printed reports, invoices, academic papers', 'Enable Background graphics; disable Headers/footers'],
            ['Single-Page Continuous', 'Long AI chats & tall Mermaid diagrams', 'Zero page-break cuts across tables or flowcharts'],
            ['Landscape orientation', 'Wide 6–10 column comparison tables', 'Matches wider horizontal printable area automatically'],
            ['Margins (Normal/Narrow/Wide)', 'Balancing density vs. clean whitespace', 'Normal uses classic 25.4 mm (1.0 in) print spacing'],
            ['10 office fonts (10–24 pt)', 'Matching corporate or school style guides', 'Pick from Arial, Calibri, Georgia, Times New Roman & more'],
          ],
        },
      },
      {
        heading: 'Exact Chrome Print checklist for reliable PDF export',
        paragraphs: [
          'Because PDF creation runs locally through your browser print engine with zero server uploads, two quick switches inside the Save as PDF dialog make the biggest visual difference. First, choose Destination: Save as PDF (not a physical printer with restrictive defaults). Second, open More settings and set Background graphics to ON while leaving Headers and footers set to OFF.',
          'Leave Scale at Default (100%) and Margins at Default inside Chrome Print so they do not double-stack on top of the exact @page margins configured in Page ▾. On macOS, Windows, Linux, and ChromeOS, those exact settings produce consistent, sharp vector text, legible math formulas, and clean table borders without clipping.',
        ],
      },
      {
        heading: 'Honest limitations, privacy & local file:// access',
        paragraphs: [
          'No web page can bypass the browser print dialog silently — you click PDF, confirm the two dialog settings once (Chrome remembers them for future exports), and save directly to disk. If you need recipients to edit text or formulas after export rather than read a locked PDF, switch to Copy for Google Docs or download Word (.docx). Note that in Word (.docx), complex LaTeX environments like matrices or cases stay as source text with a warning, whereas PDF displays them visually using KaTeX.',
          'Everything executes strictly in local browser memory with zero uploads, zero cookies, and zero tracking scripts. When using the companion Chrome extension to auto-open local .md files offline, access to file:///*.{md,markdown,mdown,mkd} is strictly opt-in: Chrome only grants it after you manually turn on Allow access to file URLs in chrome://extensions.',
        ],
      },
    ],
  },
  {
    slug: 'mermaid-to-png/index.html',
    path: 'mermaid-to-png/',
    name: 'Mermaid to PNG (2x)',
    demoKey: 'mermaid',
    previewType: 'mermaid',
    seoTitle: 'Mermaid to PNG Converter (Standard 2x) | markdowntodocs.com',
    title: 'Mermaid to PNG Converter — Crisp White or Transparent Diagrams',
    desc: 'Auto-repair AI Mermaid syntax and export flowcharts, sequence, Gantt, and pie charts as sharp 2x PNG with White or Transparent background.',
    h1: 'Mermaid to sharp PNG (white or transparent)',
    answer: 'Hover over any Mermaid diagram in Live Studio to copy or download a crisp Standard (2x) PNG with an opaque White or Transparent background (High-res 3x PNG is also unlocked free during Early Access). Syntax quirks from 14+ AI platforms are fixed automatically in your browser.',
    images: [
      ['guide-mermaid-to-png.png', 'Before and after: Mermaid flowchart code rendered as crisp PNG image', 'Auto-repaired flowchart with opaque arrow labels'],
    ],
    beforeTitle: 'Broken AI Mermaid Block',
    beforeCode: 'flowchart LR\n  A[Step (v2)] → B(Parse (UTF-8))\n  B --> C{Export?}',
    steps: [
      ['Paste your Mermaid block', 'Paste AI output directly into Live Studio. Paste AI automatically quotes labels with parentheses or colons and normalizes arrow symbols.'],
      ['Choose your background', 'Hover the rendered diagram to reveal the quick bar with Copy PNG, PNG, SVG, Zoom, and White / Transparent toggle.'],
      ['Check density with Zoom', 'Open the Pan & Zoom viewer for large architecture diagrams to verify every label before exporting.'],
      ['Copy or download PNG', 'Save a crisp Standard (2x) PNG (or High-res 3x during Early Access) directly from your browser with zero uploads.'],
    ],
    testedNotes: [
      ['Tested workflow:', 'Transparent PNGs drop smoothly onto dark or colored slide decks; White PNGs look clean in Word, Google Docs, and email.'],
      ['No external chart server:', 'Mermaid renders inside your browser with strict safety rules — diagrams are never sent to external servers.'],
      ['Need infinite scaling?', 'Download vector SVG on the same hover toolbar so Figma, Illustrator, or web docs stay sharp at any zoom level.'],
    ],
    table: {
      head: ['Export option', 'Output', 'Best for'],
      rows: [
        ['White background', 'Opaque #FFFFFF Standard (2x) PNG', 'Slides, Word, PDFs, email'],
        ['Transparent background', 'Clear alpha-channel PNG', 'Dark decks, Notion & Canva'],
        ['High-res (3x) PNG', 'Extra-sharp raster export (Early Access)', 'Print posters & dense docs'],
        ['Auto-repair', 'Fixes quotes, colons, arrows & subgraphs', 'ChatGPT, Claude, DeepSeek & Mistral'],
      ],
    },
    faq: [
      ['How does Mermaid auto-repair work?', 'It wraps labels containing unescaped parentheses or colons in quotes, converts Unicode arrows into valid Mermaid arrows, and balances subgraph blocks locally.'],
      ['Are diagrams sent to a Mermaid server?', 'Never. Your diagram code is processed locally in your browser and is never uploaded.'],
      ['Can I copy the PNG directly without saving a file?', 'Yes. Click Copy PNG in the diagram hover bar and paste directly into Google Docs, Slides, Notion, or Slack.'],
    ],
  },
  {
    slug: 'mermaid-to-svg/index.html',
    path: 'mermaid-to-svg/',
    name: 'Mermaid to SVG',
    demoKey: 'mermaid-svg',
    previewType: 'mermaid-svg',
    seoTitle: 'Mermaid to SVG + Pan & Zoom Viewer | markdowntodocs.com',
    title: 'Mermaid to SVG Vector Converter + Pan & Zoom Viewer',
    desc: 'Render Mermaid diagrams locally, inspect large graphs in a Pan & Zoom modal, and download clean scalable vector SVG files in one click.',
    h1: 'Mermaid to scalable SVG + pan &amp; zoom',
    answer: 'Render Mermaid blocks locally into clean vector SVG files with proper dimensions so they scale sharply at any size in Figma, Illustrator, Notion, or websites. Click Zoom to explore large diagrams with wheel zoom (0.3x–4x) and drag panning before saving.',
    images: [
      ['guide-mermaid-to-svg.png', 'Before and after: Mermaid diagram exported as crisp vector SVG at 400 percent zoom', '400% Zoom — Crisp Vector SVG'],
    ],
    beforeTitle: 'Mermaid Flowchart Source',
    beforeCode: 'flowchart LR\n  A[User] -->|Click| B[Studio]\n  B -->|Export| C[SVG]',
    steps: [
      ['Paste any Mermaid diagram', 'Supports flowcharts, sequence, class, state, ER, Gantt, and pie charts copied from 14+ AI platforms.'],
      ['Open Pan & Zoom', 'Hover the diagram and click Zoom to inspect complex connections smoothly with scroll-wheel zoom and drag panning.'],
      ['Download clean SVG', 'Click SVG right from the hover bar or inside the Zoom viewer to save a standalone vector .svg file.'],
      ['Drop into design or doc tools', 'Use the SVG in Figma, Illustrator, GitHub docs, or web pages with zero blur at any resolution.'],
    ],
    testedNotes: [
      ['Vector vs. PNG:', 'Choose SVG for web docs, Figma, and large prints; choose Standard (2x) PNG for email, Slack, and Google Slides.'],
      ['Full privacy:', 'Diagrams render locally in your browser with zero external server calls — your architecture never leaves your device.'],
      ['Quick repair:', 'If an AI chat forgot quotes around parentheses in a node label, click Paste AI first to fix syntax automatically.'],
    ],
    table: {
      head: ['Capability', 'Included locally', 'Notes'],
      rows: [
        ['Clean vector SVG export', 'Yes', 'Proper dimensions & standalone format'],
        ['Pan & Zoom viewer', 'Yes', '0.3x–4x wheel zoom & drag panning'],
        ['PNG fallback in same modal', 'Yes', 'Standard (2x) PNG copy or download'],
        ['Offline rendering', 'Yes', 'Your text is never uploaded'],
      ],
    },
    faq: [
      ['Can I inspect huge diagrams before exporting?', 'Yes. Click Zoom in the diagram hover bar to open the fullscreen Pan & Zoom modal and check every node and label clearly.'],
      ['Can I also export PNG from the Zoom modal?', 'Yes. Both PNG copy/download and SVG download sit right in the Zoom toolbar.'],
      ['Does SVG export require internet?', 'No. All rendering runs locally inside your browser tab.'],
    ],
  },
  {
    slug: 'markdown-to-rich-text/index.html',
    path: 'markdown-to-rich-text/',
    name: 'Markdown to Rich Text',
    demoKey: 'rich-text',
    previewType: 'richtext',
    seoTitle: 'Markdown to Rich Text Converter | markdowntodocs.com',
    title: 'Markdown to Rich Text Converter — Gmail, Notion, Confluence & Slack',
    desc: 'Copy clean formatted text from Markdown and AI chats into Gmail, Notion, Confluence, Slack, and Google Docs with no dark backgrounds or clutter.',
    h1: 'Markdown to rich text for Gmail, Notion &amp; Slack',
    answer: 'Copy clean formatted text straight to your clipboard without dark chat backgrounds or raw ** and ### symbols. Paste smoothly into Gmail, Notion, Confluence, Slack, or Google Docs with headings, checklists, quotes, and tables that fit the page.',
    images: [
      ['guide-markdown-to-rich-text.png', 'Before and after: Markdown turned into clean formatted text for Gmail, Notion, and Slack', 'Clean light background for Gmail, Notion & Slack'],
    ],
    beforeTitle: 'Markdown / AI Chat Output',
    beforeCode: '# Weekly Update\n- [x] Formatted cleanly locally\n> Headings, lists & quotes intact',
    steps: [
      ['Paste your AI answer', 'Click Paste AI to strip citation tags and stray symbols across 14+ AI platforms.'],
      ['Check outline and layout', 'Use Outline to jump between sections and adjust font or size (10–24 pt, 10 sizes) before copying.'],
      ['Click Copy for Google Docs', 'Copies clean light-background formatted text ready for email, wikis, chat apps, and docs.'],
      ['Paste with Ctrl+V / Cmd+V', 'Drop straight into Gmail, Notion, Confluence, Slack, or Google Docs without manual restyling.'],
    ],
    testedNotes: [
      ['Google Docs verified (T01):', 'Cells stay editable, leading zeros (007) and accents (München) stay intact, and math appears as sharp images.'],
      ['Email-safe formatting:', 'Builds fresh light-document styles so recipients never see black or gray chat-bubble boxes behind your message.'],
      ['Editable Word option:', 'When you need editable formulas, export Word (.docx) — supported equations become editable Word equations, while complex matrices and cases stay as source text with a warning.'],
    ],
    table: {
      head: ['Target app', 'What arrives on paste', 'Cleanup done'],
      rows: [
        ['Gmail & Slack', 'Clean headings, lists, bold, links & code', 'Removes dark chat backgrounds'],
        ['Notion & Confluence', 'Structured sections, checklists & tables', 'Removes raw # and ** symbols'],
        ['Google Docs', 'Editable table cells & sharp formula images', 'Tables sized to fit the page'],
      ],
    },
    faq: [
      ['Does it remove dark-mode chat bubble backgrounds?', 'Yes. Copy for Google Docs writes clean light-document styles ready for email, wikis, and documents.'],
      ['Are checklists and quotes preserved?', 'Yes. Task lists, nested bullets, blockquotes, and tables paste cleanly without broken markup.'],
      ['Is my message uploaded anywhere?', 'No. Your text is processed locally in your browser and is never uploaded.'],
    ],
  },
  {
    slug: 'markdown-to-html/index.html',
    path: 'markdown-to-html/',
    name: 'Markdown to Clean HTML',
    demoKey: 'html',
    previewType: 'html',
    seoTitle: 'Markdown to Clean HTML Converter | markdowntodocs.com',
    title: 'Markdown to Clean HTML & Safe Standalone .html Snippets',
    desc: 'Turn Markdown into clean, safe HTML snippets with tables that fit the page and self-contained formulas — processed locally with zero uploads.',
    h1: 'Markdown to clean semantic HTML',
    answer: 'Convert Markdown into clean, safe HTML with semantic headings, tables that fit the page, sharp math formulas, and inline Mermaid diagrams. Everything is cleaned inside your browser with zero external scripts or trackers — ideal for blogs, help centers, newsletters, and offline archives.',
    images: [
      ['guide-markdown-to-html.png', 'Before and after: Markdown converted into clean safe HTML for blogs and websites', 'Safe HTML with no script tags, ready for CMS'],
    ],
    beforeTitle: 'Markdown Source',
    beforeCode: '# Release Notes\n| Module | Status |\n|---|---|\n| HTML Export | Safe & Clean |',
    steps: [
      ['Author or paste Markdown', 'Type Markdown or click Paste AI to remove stray citation markers from 14+ AI platforms.'],
      ['Review structure live', 'Check headings with Outline and verify tables, checklists, formulas, and Mermaid diagrams side by side.'],
      ['Copy clean formatted output', 'Copy cleanly into CMS editors, email builders, or documentation tools with zero external font or script dependencies.'],
    ],
    testedNotes: [
      ['Safe by default:', 'Potentially unsafe scripts and attributes are stripped automatically inside your browser before rendering or copying.'],
      ['AI & crawler friendly:', 'Clear heading hierarchy, clean lists, and standard HTML tables stay easy for browsers, CMS importers, and AI crawlers to read.'],
      ['Zero external assets:', 'Rendered output never injects third-party analytics, trackers, or external CDN links.'],
    ],
    table: {
      head: ['HTML feature', 'How it behaves', 'Best for'],
      rows: [
        ['Automatic safety cleanup', 'Strips unsafe scripts and clutter locally', 'Blogs, CMS & help centers'],
        ['Tables that fit the page', 'Clean column sizing and normal word wrap', 'Readable docs on desktop & mobile'],
        ['Self-contained output', 'Zero external CDNs, fonts, or trackers', 'Offline archiving & newsletters'],
      ],
    },
    faq: [
      ['Does generated HTML load any external fonts or CDNs?', 'No. Rendered equations and diagrams are self-contained and work cleanly offline.'],
      ['Is the exported HTML clean and compatible with static parsers and AI crawlers?', 'Yes. Output uses semantic headings, clean lists, code blocks, and standard tables with zero trackers, inline scripts, or external CDNs, so browsers, CMS tools, and AI crawlers parse it reliably.'],
      ['Is unsafe HTML removed automatically?', 'Yes. Potentially harmful tags and attributes are stripped locally inside your browser.'],
    ],
  },
  {
    slug: 'markdown-tables-to-excel/index.html',
    path: 'markdown-tables-to-excel/',
    name: 'Markdown Tables to Excel & Sheets',
    demoKey: 'tables',
    previewType: 'sheets',
    seoTitle: 'Markdown Tables to Excel & Sheets | markdowntodocs.com',
    title: 'Markdown Tables to Excel, Google Sheets & CSV — 1-Click Copy',
    desc: 'Copy Markdown and AI chat tables straight into Microsoft Excel and Google Sheets in 1 click, or download CSV that keeps Cyrillic & accents.',
    h1: 'Markdown tables to Excel, Sheets &amp; CSV',
    answer: 'Hover over any table in Live Studio to access the quick export bar: click Copy for Sheets / Excel to paste real spreadsheet cells with intact columns, or click CSV to download an Excel & Sheets CSV file that keeps Cyrillic, German umlauts, and French accents readable.',
    images: [
      ['guide-tables-to-excel.png', 'Before and after: Markdown pipe table copied into Excel and Sheets keeping Cyrillic and accents', 'Clean spreadsheet rows keeping Cyrillic & accents'],
    ],
    beforeTitle: 'GFM Pipe Table or AI Rows',
    beforeCode: '| City | Code | Status |\n|---|---|---|\n| München | 007 | Healthy |\n| Warszawa | 042 | Healthy |',
    steps: [
      ['Paste Markdown or AI table', 'Use Paste AI in Live Studio for pipe tables or tab-separated rows copied from Gemini or spreadsheets.'],
      ['Hover the rendered table', 'A compact bar appears above the table with Copy for Sheets / Excel and CSV download buttons.'],
      ['Keep leading zeros safe', 'In Google Sheets or Excel, set ID/ZIP columns to Plain text before pasting codes like 007 so leading zeros stay intact.'],
      ['Paste or open the CSV', 'Press Ctrl+V / Cmd+V into Excel or Google Sheets, or double-click the downloaded CSV with Cyrillic and accents preserved.'],
    ],
    testedNotes: [
      ['Tested with Cyrillic & umlauts:', 'Downloaded CSV files include the compatibility marker Excel needs so names like München and Cyrillic text never turn into garbled symbols.'],
      ['Leading-zero tip:', 'When pasting directly into Excel or Sheets, pre-format code columns (like 007) as Plain text so spreadsheets do not convert them to 7.'],
      ['Google Docs tables:', 'Pasting the same table into Google Docs keeps editable cells, leading zeros (007), and umlauts (München) intact automatically.'],
    ],
    table: {
      head: ['Export action', 'What it gives you', 'Why it matters'],
      rows: [
        ['Copy for Sheets / Excel', 'Real spreadsheet columns on paste', 'Every cell drops neatly into Excel or Sheets'],
        ['CSV download', 'Excel & Sheets CSV (keeps Cyrillic & accents)', 'Opens cleanly in Excel without garbled letters'],
        ['Paste AI table cleanup', 'Converts copied tab-separated rows to Markdown', 'Turns Gemini & Excel selections into neat tables'],
      ],
    },
    faq: [
      ['How do I import a Markdown table into Excel or Google Sheets?', 'Paste your table into Live Studio, hover over the rendered table, and click Copy for Sheets / Excel (then press Ctrl+V or Cmd+V in Excel or Google Sheets), or click CSV to download an Excel & Sheets CSV file that keeps Cyrillic and accents intact.'],
      ['How do I keep leading zeros like 007 in Excel or Google Sheets?', 'Select the target column and set its format to Plain text before pasting. That stops spreadsheets from turning 007 into 7.'],
      ['Why do downloaded CSV files open cleanly with Cyrillic and accents in Excel?', 'The CSV file includes a standard encoding marker that tells Microsoft Excel on Windows and macOS to read UTF-8 letters (Cyrillic, German umlauts, French accents) automatically.'],
      ['Can I paste a table from Gemini or Excel back into Markdown?', 'Yes. Clicking Paste AI detects consecutive tab-separated rows and turns them into a neat Markdown table automatically.'],
    ],
  },
  {
    slug: 'chatgpt-to-word-editable-equations/index.html',
    path: 'chatgpt-to-word-editable-equations/',
    lastmod: '2026-12-28',
    name: 'ChatGPT to Word (.docx) Editable Math',
    demoKey: 'word',
    previewType: 'word',
    seoTitle: 'ChatGPT to Word (.docx) Editable Math | markdowntodocs.com',
    title: 'ChatGPT, Claude & Gemini to Word (.docx) with Editable Equations',
    desc: 'Export ChatGPT, Claude, and Gemini answers to Microsoft Word (.docx) with editable supported LaTeX equations and clean tables locally in your browser.',
    h1: 'ChatGPT, Claude &amp; Gemini to Word (.docx) with editable equations',
    answer: 'Paste an AI answer containing LaTeX math and comparison tables into Live Studio, click Paste AI to strip citations and broken links, and download a genuine Microsoft Word (.docx) file built locally in your browser. Supported equations (fractions, roots, sums, integrals, sub/superscripts) export as editable Word equations; complex structures such as matrices (pmatrix), cases, or multi-line align environments stay as editable source text with a clear warning.',
    images: [
      ['guide-markdown-to-word.png', 'Before and after: ChatGPT and AI LaTeX math exported to editable Microsoft Word equations', 'Supported equations become editable inside desktop Word'],
    ],
    beforeTitle: 'Raw AI Math & Table (ChatGPT / Claude / Gemini)',
    beforeCode: '| City | Code | Sales |\n|:---|---:|---:|\n| London | 007 | €500K |\n| Berlin | 019 | €630K |\n| München | 042 | €890K |\n**Total:** €2,020K\n\n$$G = \\frac{Q4 - Q3}{Q3}$$',
    steps: [
      ['Copy from ChatGPT, Claude, or Gemini', 'Copy the full AI answer including tables, bullet points, and LaTeX math ($...$, $$...$$, \\(...\\), or \\[...\\]).'],
      ['Clean clutter with Paste AI', 'Open Live Studio and click Paste AI to strip citation chips, dead sandbox links, and dark-mode backgrounds locally.'],
      ['Set page layout & font', 'Pick from 10 office fonts (including Cambria, Arial, Calibri, Georgia), 10–24 pt (10 sizes), and A4/Letter/Legal/A3/A5 in Portrait or Landscape.'],
      ['Download Word (.docx)', 'Click Word (.docx). Your file builds inside browser memory with editable supported equations and page-fitted tables — zero uploads.'],
    ],
    testedNotes: [
      ['Built for analysts, consultants & STEM/PhD drafts:', 'Eliminates manual retyping when moving formulas and multi-column tables from AI assistants into Word deliverables and journal drafts.'],
      ['Honest equation support:', 'Fractions, roots, sums, integrals, subscripts, and superscripts convert to native Word equations. Complex matrices (pmatrix), cases, and multi-line align blocks remain as readable source text with a warning instead of breaking silently.'],
      ['Leading zeros & UTF-8 verified:', 'Values like 007, 019, 042 and umlauts like München survive cleanly in Word tables without mid-word wrapping.'],
      ['Verify yourself:', 'Run the neutral benchmark fixture in our public GitHub repository to check every supported formula and the pmatrix fallback before using it on live reports.'],
    ],
    deepSections: [
      {
        heading: 'Neutral benchmark example: table + supported math + matrix fallback',
        paragraphs: [
          'Consulting briefs and STEM notes typically combine structured KPI tables with inline or display derivations. The reproducible example below mirrors our public benchmark fixture using London, Berlin, and München (total €2,020K), growth rate G, standard deviation σ, and an intentional pmatrix block so you can inspect the warning behavior directly.',
        ],
        codeBlock: {
          label: 'Sample AI output ready for Word (.docx) export',
          code: '## Q4 Performance Summary\n\n| City | Code | Sales |\n|:---|---:|---:|\n| London | 007 | €500K |\n| Berlin | 019 | €630K |\n| München | 042 | €890K |\n\n**Total:** €2,020K\n\n$$G = \\frac{Q4 - Q3}{Q3}$$\n\n$$\\sigma = \\sqrt{\\frac{1}{N}\\sum_{i=1}^{N}(x_i - \\mu)^2}$$\n\n$$\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}$$',
        },
        bullets: [
          ['Editable Word equations:', 'Both G = (Q4 − Q3) / Q3 and σ export as native Word equation objects you can click, edit, and restyle inside desktop Word or Microsoft 365.'],
          ['Page-fitted KPI table:', 'London (007, €500K), Berlin (019, €630K), and München (042, €890K) render as an editable Word table sized to the printable width with Total: €2,020K intact.'],
          ['Transparent matrix warning:', 'When the exporter encounters the pmatrix block, it displays a clear notice and preserves the LaTeX text cleanly so you never ship a silently corrupted equation.'],
        ],
        links: [
          { label: 'Inspect public benchmark fixtures (GitHub)', href: 'https://github.com/pagerow-dev/markdown-ai-export-benchmarks', external: true },
          { label: 'Export DeepSeek and Kimi answers to Word →', href: '../deepseek-kimi-to-word.html' },
          { label: 'Try this benchmark in Live Studio →', href: '/?demo=word-benchmark#live-studio' },
        ],
      },
      {
        heading: 'What becomes an editable Word equation vs. source text',
        paragraphs: [
          'Instead of promising flawless conversion of every conceivable LaTeX package, Live Studio explicitly separates supported equation structures from complex environments that stay as editable source text:',
        ],
        table: {
          mobileCards: true,
          head: ['Formula type', 'Word (.docx) export result', 'Recommended action'],
          rows: [
            ['Fractions (\\frac{a}{b})', 'Editable Word equation', 'Click in desktop Word to adjust numerator/denominator'],
            ['Roots (\\sqrt{x}, \\sqrt[n]{x})', 'Editable Word equation', 'Works cleanly inline or display'],
            ['Sums & integrals (\\sum, \\int)', 'Editable Word equation with limits', 'Inspect bounds in Word after opening'],
            ['Subscripts & superscripts (x_i^2)', 'Editable Word equation', 'Renders cleanly in Cambria Math'],
            ['Matrices (pmatrix, bmatrix)', 'Editable source text + warning notice', 'Use PDF or Google Docs for visual image display, or Pandoc/TeX for complex matrices'],
            ['Piecewise cases & multi-line align', 'Editable source text + warning notice', 'Format manually in Word Equation Editor or export PDF'],
          ],
        },
      },
      {
        heading: 'Plans & privacy for research and consulting teams',
        paragraphs: [
          'All Word (.docx) generation runs strictly in local browser memory using bundled fflate and XML builders — your drafts are never sent to a remote server. Core tools (viewer, Paste AI, Google Docs paste, Multi-Page PDF, Mermaid 2x PNG & vector SVG, Excel/CSV) are Free Forever ($0). PRO features — including Word (.docx) export with editable supported equations and multi-file Merge — are unlocked free for everyone during Early Access with no card or sign-up required.',
        ],
        links: [
          { label: 'Compare Free vs. PRO · Early Access →', href: '/#pro-comparison' },
          { label: 'Security overview for teams →', href: '../for-teams/' },
        ],
      },
    ],
    extraTitle: 'Export comparison for math-heavy AI answers',
    table: {
      head: ['Target format', 'Equations', 'Tables & citations'],
      rows: [
        ['Word (.docx) via Live Studio', 'Supported math becomes editable; matrices/cases stay text with warning', 'Editable page-fitted tables; citations removed'],
        ['Google Docs via Copy for Google Docs', 'Sharp 2x/3x formula images (not clickable text)', 'Editable table cells; citations removed'],
        ['A4 / Letter PDF via Live Studio', 'Crisp typeset math including matrices & cases', 'Zero corner URLs; Multi-Page or Single-Page Continuous'],
        ['Direct copy-paste from AI chat', 'Raw LaTeX source code left visible', 'Broken pipes, citation tags, and dark backgrounds'],
      ],
    },
    faq: [
      ['Can I convert ChatGPT, Claude, and Gemini math into editable Word equations?', 'Yes. Paste the answer into Live Studio, click Paste AI, and export Word (.docx). Supported equations (fractions, roots, sums, integrals, subscripts, and superscripts) convert into editable Word equations locally in your browser.'],
      ['What happens to matrices (pmatrix), cases, or multi-line align blocks?', 'They stay as readable, editable source text with an explicit warning notice so nothing is silently broken or dropped. For visual rendering of complex matrices, export a clean PDF or copy into Google Docs.'],
      ['Does this preserve dollar amounts like $100 and code blocks?', 'Yes. Currency values such as $100 or €500K and fenced code blocks are ignored by the math parser so normal text and code remain untouched.'],
      ['Can I combine several AI answers or .md chapters into one .docx report?', 'Yes. Open Merge in Live Studio to order multiple .md or .txt files, add page breaks, dividers, and optional running headers/footers, then export a single .docx file.'],
      ['Are my research notes or client tables uploaded to build the .docx file?', 'No. The .docx archive builds completely inside your browser memory using bundled libraries. Nothing is uploaded and no Microsoft or Google login is requested.'],
      ['Where can I verify the benchmark examples used on this page?', 'You can inspect and download the neutral Markdown test fixture on GitHub at github.com/pagerow-dev/markdown-ai-export-benchmarks.'],
    ],
  },
  {
    slug: 'pandoc-alternative-no-install/index.html',
    path: 'pandoc-alternative-no-install/',
    lastmod: '2026-12-28',
    name: 'Pandoc Alternative (No Install)',
    demoKey: 'word',
    previewType: 'pdf',
    seoTitle: 'Pandoc Alternative (No Install) | markdowntodocs.com',
    title: 'Browser-Based Pandoc Alternative — Zero Install, No Command Line',
    desc: 'Browser-based Pandoc alternative with zero install or admin rights. Compare Markdown to Docs vs. Pandoc CLI for Word equations, A4 PDFs, and Google Docs.',
    h1: 'Pandoc alternative in your browser — no install, no CLI',
    answer: 'Pandoc is a remarkable command-line converter for books, academic bibliographies, and automated build pipelines. When you work on a locked-down corporate or university laptop without admin rights—or simply need to clean an AI chat into Google Docs, Word (.docx), or a clean A4 PDF in seconds—Markdown to Docs gives you an immediate visual workflow right inside your browser with zero installation.',
    images: [
      ['guide-markdown-to-pdf.png', 'Before and after: clean A4 PDF generated in the browser without installing Pandoc or TeX Live', 'Visual A4/Letter preview without installing TeX or CLI tools'],
    ],
    beforeTitle: 'Instead of installing Pandoc + TeX Live',
    beforeCode: '# Typical CLI setup (requires admin / GBs):\npandoc report.md --pdf-engine=xelatex -o out.pdf\n\n# In Live Studio (0 installs, runs in browser):\nPaste AI / drop report.md -> Copy Docs, .docx or PDF',
    steps: [
      ['Open Live Studio in any browser', 'Visit markdowntodocs.com (or install the optional Chrome extension) — no installers, no admin passwords, no PATH setup.'],
      ['Paste AI text or drop .md files', 'Works with raw .md/.txt files as well as messy clipboard output from ChatGPT, Claude, Gemini, DeepSeek, and 14+ AI platforms.'],
      ['Preview A4/Letter & tweak fonts', 'Inspect tables, equations, and Mermaid diagrams live across 10 office fonts (10–24 pt, 10 sizes), margins, and Portrait or Landscape.'],
      ['Export Docs, Word, or clean PDF', 'Copy directly into Google Docs, download Word (.docx) with editable supported equations, or save a clean PDF without corner URLs.'],
    ],
    testedNotes: [
      ['Respects Pandoc where Pandoc shines:', 'For full dissertations, BibTeX/CSL citations, custom LaTeX templates, or GitHub Actions CI/CD builds, keep using Pandoc CLI — it is built for scripted publishing.'],
      ['Zero IT tickets on locked laptops:', 'Because Live Studio runs strictly in browser memory with bundled libraries, analysts and students without admin rights can export Word and PDF immediately.'],
      ['Honest Word math note:', 'Supported equations (fractions, roots, sums, integrals, sub/superscripts) export as editable Word equations; complex matrices (pmatrix), cases, and multi-line align stay as source text with a warning.'],
      ['Public benchmark fixture:', 'Test identical inputs (London | 007, Berlin | 019, München | 042, €2,020K, G = (Q4 − Q3)/Q3, Mermaid, and pmatrix) in both tools using our open benchmark repo.'],
    ],
    deepSections: [
      {
        heading: 'Reproducible test fixture: compare Markdown to Docs vs. Pandoc CLI',
        paragraphs: [
          'If you want an objective side-by-side comparison before choosing a tool for a project, run the same neutral fixture in both Pandoc CLI and Live Studio. It checks UTF-8 cities (London, Berlin, München), leading-zero codes (007, 019, 042), a growth formula, a Mermaid flowchart with parentheses in labels, and an intentional pmatrix fallback test.',
        ],
        codeBlock: {
          label: 'Neutral comparison input (London / Berlin / München)',
          code: '| City | Code | Sales |\n|:---|---:|---:|\n| London | 007 | €500K |\n| Berlin | 019 | €630K |\n| München | 042 | €890K |\n**Total:** €2,020K\n\n$$G = \\frac{Q4 - Q3}{Q3}$$\n\n```mermaid\nflowchart LR\n  A[Raw AI (v1)] --> B[Clean Doc]\n```',
        },
        bullets: [
          ['Zero plugins for Mermaid:', 'Live Studio renders and repairs common AI Mermaid syntax mistakes automatically to 2x/3x PNG or vector SVG, whereas CLI pipelines typically require separate Mermaid filters or headless Chrome.'],
          ['Direct Google Docs pasting:', 'Pandoc targets files on disk; Live Studio also generates clean light-background rich HTML for one-click Ctrl+V / Cmd+V into Google Docs, Gmail, Notion, and Slack.'],
          ['Local privacy in both workflows:', 'Like running Pandoc locally on your machine, Live Studio processes document text exclusively in browser memory with zero file uploads.'],
        ],
        links: [
          { label: 'View markdown-ai-export-benchmarks on GitHub', href: 'https://github.com/pagerow-dev/markdown-ai-export-benchmarks', external: true },
          { label: 'Try this benchmark in Live Studio →', href: '/?demo=word-benchmark#live-studio' },
        ],
      },
      {
        heading: 'When to use Pandoc CLI vs. Markdown to Docs',
        paragraphs: [
          'Many engineers and researchers use both tools depending on the task. Use this practical checklist to pick the right workflow without unnecessary friction:',
        ],
        table: {
          mobileCards: true,
          head: ['Task / requirement', 'Pandoc CLI', 'Markdown to Docs (Browser)'],
          rows: [
            ['Dissertations & full books', 'Recommended (mature LaTeX/EPUB pipeline)', 'Better for shorter briefs, memos & chapters'],
            ['BibTeX / CSL bibliography formatting', 'Recommended (built-in citeproc)', 'Not included'],
            ['Custom LaTeX or Word reference templates', 'Recommended (--reference-doc / custom .tex)', '10 built-in office fonts, sizes, margins & accents'],
            ['CI/CD & automated batch scripting', 'Recommended (runs headless in shell/CI)', 'Interactive visual studio (multi-file Merge UI)'],
            ['Complex matrices in Word (.docx)', 'Full LaTeX / OMML coverage in many cases', 'Kept as source text with a clear warning notice'],
            ['Corporate / university laptop (no admin)', 'Requires binary install + TeX Live for PDF', 'Zero install — runs directly in the browser'],
            ['Cleaning AI chat citations & dead links', 'Manual preprocessing required', 'Built-in Paste AI for 14+ AI platforms'],
            ['Live editable Google Docs tables', 'No direct Google Docs clipboard bridge', '1-click Copy for Google Docs with editable cells'],
            ['Visual A4/Letter PDF without corner URLs', 'Requires editing .tex / CSS & re-running CLI', 'Instant live preview + Portrait/Landscape + Single-Page'],
            ['Mermaid diagrams (PNG / SVG)', 'Requires external filter (mermaid-filter/mmdc)', 'Built-in rendering, auto-repair & 2x/3x PNG + SVG'],
          ],
        },
      },
    ],
    extraTitle: 'Quick decision guide by role',
    table: {
      mobileCards: true,
      head: ['Role', 'Typical hurdle with CLI tools', 'How Live Studio helps'],
      rows: [
        ['Corporate analyst / consultant', 'Locked laptop blocks installers & Homebrew/winget', 'Open markdowntodocs.com, clean AI output, export Word or A4 PDF'],
        ['University student / researcher', 'TeX Live install takes gigabytes before a deadline', 'Draft math notes visually; use Pandoc later for thesis BibTeX'],
        ['Product manager / designer', 'Needs quick Google Docs & Mermaid slides, not flags', '1-click Copy for Google Docs + Mermaid PNG/SVG'],
        ['Engineer / devops', 'Already uses Pandoc in CI for automated docs', 'Handy visual helper for ad-hoc AI replies and spreadsheet CSV'],
      ],
    },
    faq: [
      ['Is Markdown to Docs a full replacement for Pandoc?', 'No. Pandoc remains the right tool for books, BibTeX/CSL bibliographies, custom LaTeX templates, and CI/CD automation. Markdown to Docs is designed for fast, zero-install browser workflows: cleaning AI answers, pasting live tables to Google Docs, building Word (.docx) files with supported editable equations, rendering Mermaid diagrams, and saving clean A4/Letter PDFs.'],
      ['Do I need administrator rights or command-line tools?', 'No. Live Studio opens directly in any modern browser with nothing to install, no terminal commands, and no account required.'],
      ['Does using the browser version upload my files like an online Pandoc wrapper?', 'No. Unlike server-side conversion APIs, parsing, math rendering, Mermaid diagramming, and Word/PDF generation happen locally inside browser memory with zero document uploads.'],
      ['How does Word (.docx) equation export compare?', 'Supported equations (fractions, roots, sums, integrals, sub/superscripts) export as editable Word equations. Complex structures such as matrices (pmatrix), cases, or multi-line align remain as editable source text with a warning. If your document relies heavily on complex editable Word matrices, Pandoc or LaTeX may be a better fit.'],
      ['Can I render Mermaid diagrams without installing Node.js or mermaid-cli?', 'Yes. Mermaid flowcharts, sequence, class, state, ER, Gantt, and pie diagrams render directly inside the browser and export as Standard (2x) PNG (free), vector SVG with Pan & Zoom (free), or High-res (3x) PNG (Early Access).'],
      ['Where can I test the comparison fixture myself?', 'Open github.com/pagerow-dev/markdown-ai-export-benchmarks to inspect the neutral Markdown file with London/Berlin/München tables, formulas, Mermaid, and matrix fallback tests.'],
    ],
  },
  {
    slug: 'for-teams/index.html',
    path: 'for-teams/',
    lastmod: '2026-12-28',
    name: 'For Teams & Security',
    demoKey: 'pdf',
    previewType: 'offline-pdf',
    seoTitle: 'Markdown to Docs for Teams & Security | markdowntodocs.com',
    title: 'Markdown to Docs for Teams, NDA Workloads & IT Security Review',
    desc: 'Local browser architecture for consulting, legal, finance, and R&D teams under NDA. Zero document uploads, bundled libraries, and minimal MV3 permissions.',
    h1: 'Local-first Markdown &amp; AI formatting for NDA teams and IT review',
    answer: 'Consulting, legal, finance, analytics, and R&D teams often need to format sensitive memos and local .md notes without pasting drafts into cloud converters. Both the web studio and the companion Chrome extension process document text strictly inside local browser memory with zero file uploads, bundled open-source libraries, and a minimal Manifest V3 permission set you can inspect in minutes.',
    images: [
      ['guide-offline-markdown-to-pdf.png', 'Local offline document workflow with zero cloud uploads for NDA teams', 'Local in-browser processing — verify with DevTools Network tab'],
    ],
    beforeTitle: 'Verify in DevTools (0 KB document upload)',
    beforeCode: 'manifest.json permissions: ["storage"]\nBundled libs: marked, DOMPurify, KaTeX, Mermaid, fflate\nExternal CDNs: none\nDocument upload endpoint: none',
    steps: [
      ['Inspect network & permissions', 'Review the manifest scope below or open Chrome DevTools → Network while converting a sample file to verify zero document payloads leave the tab.'],
      ['Use the web studio or Chrome extension', 'Teams can start directly at markdowntodocs.com with no sign-up, or install the Chrome Manifest V3 extension for local .md auto-open.'],
      ['Keep file:// access strictly opt-in', 'Local file viewing is disabled by default; users only turn on Allow access to file URLs in chrome://extensions if they want double-click .md rendering.'],
      ['Contact us for team rollout needs', 'Reach out to support@markdowntodocs.com for academic/team licensing questions, offline activation keys, or organizational invoicing.'],
    ],
    testedNotesIntro: 'Key verification notes for IT and security reviewers:',
    testedNotes: [
      ['Zero invented compliance badges:', 'We do not claim SOC 2, ISO 27001, or "GDPR certified" badges. Instead, we document the exact local architecture and minimal permissions so IT and security reviewers can verify behavior directly.'],
      ['Honest separation of extension vs. website:', 'Both the extension and the static website process documents locally with zero document uploads, zero cookies, and zero Google Analytics scripts. See the full audit breakdown table below.'],
      ['Sanitized HTML rendering:', 'Output passes through bundled DOMPurify with strict CSP rules (connect-src \'self\') to prevent unsafe scripts or unintended remote calls.'],
      ['Word equation transparency:', 'Supported LaTeX equations become editable Word equations; complex matrices (pmatrix), cases, and multi-line align stay as editable source text with a warning.'],
    ],
    deepSections: [
      {
        heading: 'Extension security & architecture summary',
        paragraphs: [
          'The table below summarizes the verifiable technical facts IT, procurement, and security reviewers typically request before approving a browser productivity tool for NDA environments:',
        ],
        table: {
          mobileCards: true,
          head: ['Security review area', 'Verified architecture', 'How reviewers can confirm'],
          rows: [
            ['Document processing location', '100% local in browser memory (parsing, math, Mermaid, DOCX/CSV build)', 'Open DevTools → Network while converting sample text — 0 upload requests'],
            ['Document upload / cloud backend', 'None — no document storage servers or user accounts', 'No login prompt, no OAuth flow, no remote API calls'],
            ['Bundled runtime libraries', 'marked, DOMPurify, KaTeX, Mermaid, fflate bundled locally', 'Zero external CDNs or remote script execution'],
            ['Manifest V3 permissions', 'Single permission: ["storage"]', 'Inspect manifest.json; no broad all-website host permissions'],
            ['Local file:// auto-open', 'Opt-in only for .md, .markdown, .mdown, .mkd', 'Off by default until user enables Allow access to file URLs in chrome://extensions'],
            ['Remote host match pattern', 'Limited strictly to https://raw.githubusercontent.com/*', 'Only renders raw Markdown extensions (.md, .markdown, .mdown, .mkd)'],
            ['HTML & SVG safety', 'DOMPurify sanitization + Mermaid strict security level', 'Unsafe script tags and inline event handlers are stripped before render/copy'],
            ['Google Drive / external OAuth', 'Not requested', 'Uses local browser clipboard only (Ctrl+V / Cmd+V)'],
          ],
        },
      },
      {
        heading: 'Website & storefront transparency (verified audit)',
        paragraphs: [
          'To keep security reviews completely accurate, it is important to distinguish between the extension runtime, the documentation website itself, and third-party storefront statistics:',
        ],
        table: {
          mobileCards: true,
          head: ['Surface', 'Analytics / cookies', 'Local storage / external links'],
          rows: [
            ['Chrome extension (v1.0.2)', 'Zero analytics, zero telemetry, zero cookies', 'chrome.storage.local stores UI theme, font, zoom, draft, temporary draftBackup for Undo (removable via Delete draft & backup), and optional offline key'],
            ['markdowntodocs.com (static site)', 'Zero Google Analytics (GA4), zero tracking scripts, zero cookies (CSP connect-src \'self\')', 'localStorage holds theme/draft (plus temporary draftBackup after Clear until Delete draft & backup); cws-utm.js stores incoming UTM only in tab-scoped sessionStorage (no network calls)'],
            ['Homepage walkthrough video', 'Zero third-party cookies until Play is clicked', 'Uses youtube-nocookie.com facade loaded only on explicit user click'],
            ['Optional feedback forms', 'External Google Forms linked only when user clicks', 'Never attaches document text, filenames, or paths automatically'],
            ['Chrome Web Store listing', 'Aggregated views/installs collected by Google on the store side', 'Subject to Google\'s platform privacy policy — never accessed by the app'],
          ],
        },
        links: [
          { label: 'Read full Privacy Policy →', href: '../privacy.html' },
          { label: 'Inspect neutral benchmark fixtures (GitHub)', href: 'https://github.com/pagerow-dev/markdown-ai-export-benchmarks', external: true },
        ],
      },
      {
        heading: 'Team & academic inquiries',
        paragraphs: [
          'Today, all core workflows (viewer, Paste AI, Google Docs paste, Multi-Page PDF, Mermaid 2x PNG & vector SVG, Excel/Sheets copy & CSV) are Free Forever ($0). PRO features (Word .docx with editable supported equations, Batch Merge, Single-Page Continuous PDF, headers/footers, Quick Styles, Document Accent, and High-res 3x PNG) are unlocked free for everyone during Early Access — no card, no sign-up, and pricing will be announced at least 14 days ahead.',
          'We do not publish enterprise price sheets or fabricated tier packages here. If your consulting firm, R&D group, or university department needs guidance on browser rollout, offline activation keys, or organizational invoicing, email us directly:',
        ],
        bullets: [
          ['Direct contact:', 'support@markdowntodocs.com (published by PageRow)'],
          ['Helpful details to include:', 'Approximate team size, browser environment, and whether you need offline key distribution or an organization invoice.'],
          ['What we will never ask for:', 'Do not send confidential client documents or NDA drafts — use the neutral London/Berlin/München fixture on GitHub if you want to reproduce a formatting question.'],
        ],
        links: [
          { label: 'Email support@markdowntodocs.com →', href: 'mailto:support@markdowntodocs.com?subject=Team%20%26%20Academic%20Inquiry%20%E2%80%94%20Markdown%20to%20Docs' },
          { label: 'View Free vs. PRO · Early Access →', href: '/#pro-comparison' },
        ],
      },
    ],
    extraTitle: 'Quick check: local studio vs. cloud document converters',
    table: {
      head: ['Criterion', 'Markdown to Docs (Local)', 'Typical cloud converter'],
      rows: [
        ['Where client text is parsed', 'Inside local browser memory', 'Uploaded to vendor servers'],
        ['Mandatory account / SSO', 'None required', 'Often required for Word/PDF export'],
        ['External runtime CDNs', 'None — all libraries bundled', 'Often loads remote scripts or fonts'],
        ['Browser permission footprint', 'Single "storage" permission', 'May request broad site or Drive access'],
        ['Offline airplane-mode use', 'Supported after load / extension install', 'Fails without internet connection'],
      ],
    },
    faq: [
      ['What data is stored locally by the extension or website?', 'Only your UI preferences (Light/Dark/System theme, selected font and size, zoom level), your current editor draft, a temporary local draftBackup created when clicking Clear for Undo (removable anytime via More → Delete draft & backup), dismissed helper banners, and an optional locally stored PRO activation key. No document history is sent to any server.'],
      ['Is there any cloud backend that receives document text?', 'No. All Markdown parsing, HTML sanitization, KaTeX math rendering, Mermaid diagram generation, DOCX packaging, and CSV export execute strictly in browser memory with zero upload endpoints.'],
      ['Does it work offline after loading or installing the extension?', 'Yes. Because marked, DOMPurify, KaTeX, Mermaid, and fflate are bundled directly inside the app with zero external CDNs, local formatting and exports work without an internet connection.'],
      ['Can IT teams verify network traffic and permissions before rollout?', 'Yes. Open DevTools → Network while testing a sample file to confirm zero outbound document requests, and review manifest.json to confirm only the "storage" permission is declared.'],
      ['Do you claim SOC 2, ISO 27001, or GDPR certification?', 'No. We do not hold or claim third-party security certifications. Our security posture relies on minimizing risk architecturally: keeping documents strictly local inside the user\'s browser with zero server uploads.'],
      ['How do teams handle local .md files or inquire about offline licensing?', 'Local file:// viewing is opt-in per browser via chrome://extensions → Details → Allow access to file URLs. For team rollout questions, offline activation keys, or organizational invoicing, email support@markdowntodocs.com.'],
    ],
  },
];

const ALL_HUB_LINKS = [
  ['Live Studio (Home)', `${BASE}/`],
  ...LANDING_PAGES.map((p) => [p.name, `${BASE}/${p.path}`]),
  ...ROOT_PAGES.map((p) => [p.name, `${BASE}/${p.slug}`]),
  ['Support', `${BASE}/support.html`],
  ['Privacy Policy', `${BASE}/privacy.html`],
];

const org = {
  '@type': 'Organization',
  name: 'PageRow',
  url: `${BASE}/`,
  email: SUPPORT_EMAIL,
};

function renderPage(p, isNestedDir) {
  const prefix = isNestedDir ? '../' : './';
  const canonicalPath = isNestedDir ? p.path : p.slug;
  const url = `${BASE}/${canonicalPath}`;
  const demoHref = `/?demo=${encodeURIComponent(p.demoKey || 'google-docs')}#live-studio`;
  const pageTitle = p.seoTitle || `${p.title} | markdowntodocs.com`;
  const notes = p.testedNotes || DEFAULT_TESTED_NOTES;
  const imgs = p.images || [];

  const utmSlug = (isNestedDir ? p.path.replace(/\/+$/, '') : p.slug.replace(/\.html$/, '')).replace(/[^a-z0-9_-]/gi, '_');
  const nav = `<nav class="nav header-nav" aria-label="Primary navigation">
        <a class="nav-text-link nav-text-link-strong" href="/#live-studio"><span>←</span> ${MINI_STUDIO_BADGE_HTML}<span>Live Studio</span></a>
        <a class="nav-text-link" href="/#how-it-works">How It Works</a>
        <a class="nav-text-link" href="/#guides-converters">Guides</a>
        <a class="nav-text-link" href="${prefix}support.html">Support</a>
        <a class="nav-text-link" href="${prefix}privacy.html">Privacy</a>
      </nav>
      <div class="header-actions">
        <button id="theme-btn" class="btn-theme-pill" type="button" data-theme-toggle="true" title="Theme: System (click to cycle System -> Light -> Dark)" aria-label="Theme: System (click to cycle System -> Light -> Dark)">
          <span class="btn-svg-icon" data-theme-icon="true" aria-hidden="true">${SYSTEM_ICON_SVG}</span>
          <span data-theme-label="true">System</span>
        </button>
        ${renderChromeCta(true, `guide_${utmSlug}_header`)}
      </div>`;

  const pageLastmod = getPageLastmod(url, p.lastmod);
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        name: pageTitle,
        url,
        description: p.desc,
        dateModified: pageLastmod,
        publisher: org,
      },
      {
        '@type': 'SoftwareApplication',
        name: PRODUCT_NAME,
        url: `${BASE}/`,
        operatingSystem: 'Web, Chrome, Windows, macOS, Linux, ChromeOS',
        applicationCategory: 'ProductivityApplication',
        softwareVersion: '1.0.2',
        description: p.desc,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        publisher: org,
      },
      {
        '@type': 'FAQPage',
        mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      },
      {
        '@type': 'HowTo',
        name: p.title,
        step: p.steps.map(([n, t], i) => ({ '@type': 'HowToStep', position: i + 1, name: n, text: t })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Live Studio', item: `${BASE}/` },
          { '@type': 'ListItem', position: 2, name: 'Guides & Converters', item: `${BASE}/#guides-converters` },
          { '@type': 'ListItem', position: 3, name: p.name, item: url },
        ],
      },
      org,
    ],
  };

  const t = p.table;
  const imgGridHtml = imgs.length
    ? `<div class="visual-shot-grid${imgs.length === 1 ? ' visual-shot-single' : ''}">
        ${imgs
          .map(
            ([file, alt, caption]) => {
              const lightFile = file.replace(/\.png$/, '-light.png');
              return `<figure class="visual-shot-card">
          <img class="guide-img-light" src="${prefix}assets/img/${lightFile}?v=${computeAssetVer(`img/${lightFile}`)}" width="1200" height="750" loading="lazy" alt="${escAttr(alt)}" />
          <img class="guide-img-dark" src="${prefix}assets/img/${file}?v=${computeAssetVer(`img/${file}`)}" width="1200" height="750" loading="lazy" alt="${escAttr(alt)}" />
          <figcaption>${esc(caption)}</figcaption>
        </figure>`;
            }
          )
          .join('\n        ')}
      </div>`
    : '';

  const crossLinkHtml = p.crossLink
    ? `<p class="intent-cross-link">${esc(p.crossLink.label)} <a href="${p.crossLink.href}">${esc(p.crossLink.text)}</a></p>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="referrer" content="strict-origin-when-cross-origin" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; form-action 'self' https://forms.gle https://docs.google.com; base-uri 'self'; object-src 'none';" />
  <title>${esc(pageTitle)}</title>
  <meta name="description" content="${escAttr(p.desc)}" />
  <link rel="canonical" href="${url}" />
  ${renderOgMeta({ title: pageTitle, desc: p.desc, url })}
  <link rel="icon" href="/favicon.ico" sizes="32x32" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
  <link rel="stylesheet" href="${prefix}assets/web-pages.css?v=${WEB_PAGES_CSS_VER}" />
  <script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
  <div class="web-header-wrap">
    <header class="site-header">
      <a class="brand" href="/" title="Markdown Viewer, Editor &amp; Converter — Live Studio">
        <span class="mark" aria-hidden="true">
          <svg width="36" height="36" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg">
            <rect width="128" height="128" rx="26" fill="#C62828"/>
            <path d="M14 98V30H33L46 60L59 30H78V98H62V58L46 90L30 58V98H14Z" fill="#FFFFFF"/>
            <path d="M90 28H108V69H120L99 101L78 69H90V28Z" fill="#FFFFFF"/>
          </svg>
        </span>
        <div class="brand-title-wrap">
          <span class="brand-line-1">Markdown Viewer, Editor &amp; Converter</span>
          <span class="brand-line-2">to Google Docs, Word &amp; PDF</span>
        </div>
      </a>
      ${nav}
    </header>
  </div>
  <main class="wrap">
    <section class="page-hero">
      <h1>${p.h1}</h1>
      <p style="margin-bottom: 0;">${esc(p.answer)}</p>
      ${crossLinkHtml}
    </section>

    <section class="surface-card">
      <div class="seo-demo-grid">
        <div class="seo-demo-src">
          <span class="seo-demo-label">${esc(p.beforeTitle)}</span>
          <pre>${esc(p.beforeCode)}</pre>
        </div>
        ${renderVisualPreview(p.previewType)}
      </div>
      ${imgGridHtml}
      <div class="nav">
        <a class="btn btn-primary" href="${demoHref}"><span>Try This Workflow in</span> ${MINI_STUDIO_BADGE_HTML}<span>Live Studio →</span></a>
      </div>
    </section>

    <section class="section-block">
      <h2>Step by step</h2>
      <div class="steps-row">
        ${p.steps.map(([n, s], i) => `<div class="step-open"><h3>${i + 1}. ${esc(n)}</h3><p>${esc(s)}</p></div>`).join('\n        ')}
      </div>
    </section>

    <section class="section-block">
      <h2>What to expect in real apps</h2>
      <div class="surface-card">
        <p style="margin-top: 0;">${esc(p.testedNotesIntro || 'Every note below reflects hands-on testing in Google Docs, desktop Microsoft Word, Chrome Print, and spreadsheets:')}</p>
        <ul class="tested-notes-list">
          ${notes.map(([lead, body]) => `<li><strong>${esc(lead)}</strong> ${esc(body)}</li>`).join('\n          ')}
        </ul>
      </div>
    </section>

    ${p.deepSections?.length ? p.deepSections
      .map(
        (sec) => `<section class="section-block">
      <h2>${esc(sec.heading)}</h2>
      <div class="surface-card">
        ${(sec.paragraphs || []).map((para, idx) => `<p${idx === 0 ? ' style="margin-top: 0;"' : ''}>${esc(para)}</p>`).join('\n        ')}
        ${sec.codeBlock ? `<div class="seo-demo-src" style="margin: 14px 0;"><span class="seo-demo-label">${esc(sec.codeBlock.label)}</span><pre>${esc(sec.codeBlock.code)}</pre></div>` : ''}
        ${sec.bullets ? `<ul class="tested-notes-list">\n          ${sec.bullets.map(([lead, body]) => `<li><strong>${esc(lead)}</strong> ${esc(body)}</li>`).join('\n          ')}\n        </ul>` : ''}
        ${sec.table ? `<div style="overflow-x: auto; margin-top: 12px;"><table class="cmp${sec.table.mobileCards ? ' cmp-mobile-cards' : ''}"><thead><tr>${sec.table.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>\n          ${sec.table.rows.map((r) => `<tr>${r.map((c, idx) => `<td${sec.table.mobileCards ? ` data-label="${escAttr(sec.table.head[idx] || '')}"` : ''}>${esc(c)}</td>`).join('')}</tr>`).join('\n          ')}\n        </tbody></table></div>` : ''}
        ${sec.links?.length ? `<div class="nav" style="margin-top: 14px; margin-left: 0; flex-wrap: wrap;">${sec.links.map((lk) => `<a class="btn btn-sm btn-key-action" href="${escAttr(lk.href)}"${lk.external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(lk.label)}</a>`).join(' ')}</div>` : ''}
      </div>
    </section>`
      )
      .join('\n\n    ') + '\n\n    ' : ''}<section class="section-block">
      <h2>${esc(p.extraTitle || 'Comparison')}</h2>
      <div class="surface-card" style="padding: 8px 18px; overflow-x: auto;">
        <table class="cmp${t.mobileCards ? ' cmp-mobile-cards' : ''}"><thead><tr>${t.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>
          ${t.rows.map((r) => `<tr>${r.map((c, idx) => `<td${t.mobileCards ? ` data-label="${escAttr(t.head[idx] || '')}"` : ''}>${esc(c)}</td>`).join('')}</tr>`).join('\n          ')}
        </tbody></table>
      </div>
    </section>

    <section class="section-block">
      <h2>Frequently asked questions</h2>
      <div class="faq-accordion">
        ${p.faq
          .map(
            ([q, a], i) =>
              `<details class="faq-item"${i === 0 ? ' open' : ''}><summary><h3>${esc(q)}</h3></summary><div class="faq-body">${esc(a)}</div></details>`
          )
          .join('\n        ')}
      </div>
    </section>

    <section class="section-block">
      <h2>Guides &amp; converters</h2>
      <div class="tools-grid">
        ${(() => {
          const cards = [
            { path: 'markdown-to-google-docs/', title: 'Markdown to Google Docs', sub: 'Clean tables, bold text & sharp formulas', icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>' },
            { path: 'markdown-to-word/', title: 'Markdown to Word (.docx)', sub: 'Editable equations & clean tables', icon: '<path d="M4 4h16v16H4z"/><path d="M8 9l2 6 2-4 2 4 2-6"/>' },
            { path: 'markdown-to-pdf/', title: 'Markdown to PDF', sub: 'Clean PDFs without website URLs in corners', icon: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>' },
            { path: 'mermaid-to-png/', title: 'Mermaid to PNG (2x)', sub: 'White or transparent slide images', icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>' },
            { path: 'mermaid-to-svg/', title: 'Mermaid to SVG', sub: 'Scalable vector SVG + Pan & Zoom', icon: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>' },
            { path: 'markdown-to-rich-text/', title: 'Markdown to Rich Text', sub: 'Paste into Gmail, Notion, Slack & Docs', icon: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>' },
            { path: 'markdown-to-html/', title: 'Markdown to Clean HTML', sub: 'Safe clean HTML for blogs & docs', icon: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>' },
            { path: 'markdown-tables-to-excel/', title: 'Tables to Excel & Sheets', sub: 'Keeps Cyrillic, accents & clean columns', icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/>' },
            { path: 'chatgpt-to-word-editable-equations/', title: 'ChatGPT to Word Math', sub: 'AI LaTeX to editable .docx equations', icon: '<path d="M18 4H6l6 8-6 8h12"/>' },
            { path: 'pandoc-alternative-no-install/', title: 'Pandoc Alternative', sub: 'Zero-install browser vs. Pandoc CLI', icon: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>' },
            { path: 'for-teams/', title: 'For Teams & Security', sub: 'Local architecture for NDA & IT review', icon: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>' },
          ];
          const isNewB2b =
            canonicalPath === 'chatgpt-to-word-editable-equations/' ||
            canonicalPath === 'pandoc-alternative-no-install/' ||
            canonicalPath === 'for-teams/';
          if (isNewB2b) {
            cards.push(
              { path: 'chatgpt-to-google-docs.html', title: 'ChatGPT to Google Docs', sub: 'Remove citation tags, stars & raw hashes', icon: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>' },
              { path: 'offline-markdown-to-pdf.html', title: 'Private Offline PDF', sub: 'Convert local .md files with no internet', icon: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>' }
            );
          }
          return cards
            .filter((c) => c.path !== canonicalPath)
            .map(
              (c) => `<a class="tool-card" href="${prefix}${c.path}">
          <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${c.icon}</svg></span>
          <div class="tool-card-body"><div class="tool-card-top"><strong>${esc(c.title)}</strong><span class="tool-arrow">→</span></div><span>${esc(c.sub)}</span></div>
        </a>`
            )
            .join('\n        ');
        })()}
      </div>
    </section>

  </main>
  ${renderSiteFooter(prefix, `guide_${utmSlug}_footer`)}
  <script>
    ${THREE_STATE_THEME_SCRIPT}
  </script>
  <script src="${prefix}assets/cws-utm.js?v=${CWS_UTM_JS_VER}" defer></script>
</body>
</html>
`;
}

function render404Page() {
  const title = 'Page Not Found — Markdown to Docs | markdowntodocs.com';
  const desc = 'This page could not be found. Return to Live Studio or open a Markdown converter for Google Docs, Word (.docx), PDF, Mermaid, or Excel.';
  const url = `${BASE}/404.html`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex" />
  <meta name="referrer" content="strict-origin-when-cross-origin" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; form-action 'self' https://forms.gle https://docs.google.com; base-uri 'self'; object-src 'none';" />
  <title>${esc(title)}</title>
  <meta name="description" content="${escAttr(desc)}" />
  <link rel="canonical" href="${BASE}/" />
  ${renderOgMeta({ title, desc, url })}
  <link rel="icon" href="/favicon.ico" sizes="32x32" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
  <link rel="stylesheet" href="/assets/web-pages.css?v=${WEB_PAGES_CSS_VER}" />
</head>
<body>
  <div class="web-header-wrap">
    <header class="site-header">
      <a class="brand" href="/" title="Markdown Viewer, Editor &amp; Converter — Live Studio">
        <span class="mark" aria-hidden="true">
          <svg width="36" height="36" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg">
            <rect width="128" height="128" rx="26" fill="#C62828"/>
            <path d="M14 98V30H33L46 60L59 30H78V98H62V58L46 90L30 58V98H14Z" fill="#FFFFFF"/>
            <path d="M90 28H108V69H120L99 101L78 69H90V28Z" fill="#FFFFFF"/>
          </svg>
        </span>
        <div class="brand-title-wrap">
          <span class="brand-line-1">Markdown Viewer, Editor &amp; Converter</span>
          <span class="brand-line-2">to Google Docs, Word &amp; PDF</span>
        </div>
      </a>
      <nav class="nav header-nav" aria-label="Primary navigation">
        <a class="nav-text-link nav-text-link-strong" href="/#live-studio"><span>←</span> ${MINI_STUDIO_BADGE_HTML}<span>Live Studio</span></a>
        <a class="nav-text-link" href="/#how-it-works">How It Works</a>
        <a class="nav-text-link" href="/#guides-converters">Guides</a>
        <a class="nav-text-link" href="/support.html">Support</a>
        <a class="nav-text-link" href="/privacy.html">Privacy</a>
      </nav>
      <div class="header-actions">
        <button id="theme-btn" class="btn-theme-pill" type="button" data-theme-toggle="true" title="Theme: System (click to cycle System -> Light -> Dark)" aria-label="Theme: System (click to cycle System -> Light -> Dark)">
          <span class="btn-svg-icon" data-theme-icon="true" aria-hidden="true">${SYSTEM_ICON_SVG}</span>
          <span data-theme-label="true">System</span>
        </button>
        ${renderChromeCta(true, '404_header')}
      </div>
    </header>
  </div>

  <main class="wrap">
    <section class="surface-card not-found-card">
      <span class="not-found-code">ERROR 404</span>
      <h1 style="margin: 0 0 12px;">We could not find that page</h1>
      <p style="margin: 0 auto; max-width: 520px; color: var(--muted);">
        The link may be outdated or mistyped. You can open Live Studio right away or jump straight to one of our main converters below.
      </p>
      <div class="not-found-actions">
        <a class="btn btn-primary" href="/#live-studio">${MINI_STUDIO_BADGE_HTML}<span>Open Live Studio →</span></a>
        <a class="btn btn-key-action" href="/support.html">Support &amp; FAQ</a>
      </div>
      <div class="not-found-links">
        <div class="tools-grid">
          <a class="tool-card" href="/markdown-to-google-docs/">
            <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></span>
            <div class="tool-card-body"><div class="tool-card-top"><strong>Markdown to Google Docs</strong><span class="tool-arrow">→</span></div><span>Clean tables &amp; sharp formulas</span></div>
          </a>
          <a class="tool-card" href="/markdown-to-word/">
            <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v16H4z"/><path d="M8 9l2 6 2-4 2 4 2-6"/></svg></span>
            <div class="tool-card-body"><div class="tool-card-top"><strong>Markdown to Word (.docx)</strong><span class="tool-arrow">→</span></div><span>Editable equations in Word</span></div>
          </a>
          <a class="tool-card" href="/markdown-to-pdf/">
            <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><rect x="6" y="14" width="12" height="8"/></svg></span>
            <div class="tool-card-body"><div class="tool-card-top"><strong>Markdown to PDF</strong><span class="tool-arrow">→</span></div><span>No website URLs in corners</span></div>
          </a>
          <a class="tool-card" href="/markdown-tables-to-excel/">
            <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="3" x2="9" y2="21"/></svg></span>
            <div class="tool-card-body"><div class="tool-card-top"><strong>Tables to Excel &amp; Sheets</strong><span class="tool-arrow">→</span></div><span>Keeps Cyrillic &amp; accents</span></div>
          </a>
        </div>
      </div>
    </section>
  </main>

  ${renderSiteFooter('/', '404_footer')}
  <script>
    ${THREE_STATE_THEME_SCRIPT}
  </script>
  <script src="/assets/cws-utm.js?v=${CWS_UTM_JS_VER}" defer></script>
</body>
</html>
`;
}

const HREFLANG_LINKS_HTML = `<link rel="alternate" hreflang="en" href="${BASE}/" />
  <link rel="alternate" hreflang="ru" href="${BASE}/ru/" />
  <link rel="alternate" hreflang="de" href="${BASE}/de/" />
  <link rel="alternate" hreflang="ja" href="${BASE}/ja/" />
  <link rel="alternate" hreflang="x-default" href="${BASE}/" />`;

const LOCALIZED_HUB_PAGES = [
  {
    lang: 'ru',
    ogLocale: 'ru_RU',
    slug: 'ru/index.html',
    path: 'ru/',
    seoTitle: 'Markdown в Google Docs, Word и PDF | markdowntodocs.com',
    desc: 'Перенесите ответы ChatGPT, DeepSeek и файлы .md в Google Docs, редактируемый Word (.docx) и чистый PDF локально в браузере без загрузок и регистрации.',
    h1: 'Markdown и ответы ИИ в Google Docs, Word и PDF — локально в браузере',
    answer: 'Вставьте ответ ChatGPT, DeepSeek, Claude, Gemini или локальный файл .md в бесплатную браузерную студию Live Studio и нажмите кнопку нужного формата: таблицы, списки и формулы аккуратно перенесутся в Google Docs, редактируемый Word (.docx) и чистый PDF на A4 без обрезки и лишних URL в углах. Вся обработка идёт строго локально в вашем браузере — без регистрации, cookies и загрузки текста на сервер.',
    ctaLabel: 'Открыть Live Studio бесплатно →',
    heroNote: 'Интерфейс Live Studio на английском языке, но ввод, таблицы и экспорт на русском полностью поддерживаются.',
    chromeLabel: 'Установить в Chrome',
    navLabels: { studio: 'Live Studio', how: 'Как работает', guides: 'Гайды', support: 'Поддержка', privacy: 'Приватность' },
    scenariosTitle: 'Пошаговые сценарии',
    scenarios: [
      {
        title: '1. Таблицы и текст из ChatGPT / DeepSeek в Google Docs',
        steps: [
          'Откройте Live Studio и вставьте ответ ИИ через «Paste AI» — очистятся метки цитирований, битые sandbox-ссылки и тёмный фон чата.',
          'Выберите шрифт (10 офисных шрифтов, 10–24 pt) и ориентацию Landscape, если таблица широкая.',
          'Нажмите «Copy for Google Docs» и вставьте через Ctrl+V или Cmd+V: ячейки останутся редактируемыми, ведущие нули (007) и символы вроде München сохранятся.',
        ],
      },
      {
        title: '2. Формулы в редактируемый Word (.docx)',
        steps: [
          'Поддерживаются разделители $...$, $$...$$, \\(...\\) и \\[...\\].',
          'Выберите формат страницы (A4, Letter, Legal, A3, A5) и поля в меню Page ▾.',
          'Нажмите «Word (.docx)»: дроби, корни, суммы, интегралы и индексы станут настоящими редактируемыми формулами Microsoft Word.',
        ],
      },
      {
        title: '3. Чистый PDF на A4 без обрезки таблиц и угловых URL',
        steps: [
          'Для печати по страницам выберите Multi-Page (повторяющиеся заголовки таблиц); для длинных чатов ИИ — Single-Page Continuous.',
          'Нажмите «PDF» и выберите «Сохранить как PDF».',
          'В окне печати Chrome включите «Фоновая графика» и отключите «Верхние и нижние колонтитулы», чтобы в углах не было адресов сайта и дат.',
        ],
      },
    ],
    sampleHeading: 'Тестовый пример Markdown (нейтральные данные)',
    sampleLabel: 'Исходный Markdown (London / Berlin / 007)',
    sampleCode: '# Отчёт по продажам Q4\n\n| Регион | Город | Код | Q3 | Q4 |\n|:---|:---|---:|---:|---:|\n| Западная Европа | London | 007 | €120,000 | €148,000 |\n| Центральная Европа | Berlin | 042 | €96,000 | €114,500 |\n| Центральная Европа | München | 019 | €84,000 | €98,200 |\n\n$$G = \\frac{Q4 - Q3}{Q3}$$\n\n```mermaid\nflowchart LR\n  A[Ответ ИИ / .md] --> B[Очистка локально]\n  B --> C[Docs / Word / PDF]\n```',
    sampleNote: 'Этот пример проверяет сохранение ведущих нулей (007), умляутов (München), отображение формулы роста и автоматическую починку Mermaid-диаграммы со скобками.',
    limitsHeading: 'Честные ограничения и приватность',
    limitsHead: ['Что важно знать', 'Как работает на практике', 'Рекомендация'],
    limitsRows: [
      ['Сложные формулы в Word (.docx)', 'Матрицы (pmatrix, bmatrix, cases) уже конвертируются в редактируемые формулы OMML; многострочный align* / gather и редкие макросы остаются исходным текстом с предупреждением', 'Для align* и сложных LaTeX-пакетов используйте PDF или Google Docs'],
      ['Локальные файлы file:// в Chrome', 'Автооткрытие .md отключено браузером по умолчанию (opt-in)', 'Включите «Разрешить доступ к URL файлов» в chrome://extensions вручную'],
      ['Ведущие нули (007) в Excel / Sheets', 'Таблицы могут автоматически превратить 007 в 7 при прямой вставке', 'Заранее задайте столбцу формат «Обычный текст» (Plain text)'],
      ['Счётчики и хранение данных', '0 трекеров, 0 cookies на сайте, текст никуда не отправляется', 'Только разрешение storage для локальных настроек и черновика'],
    ],
    faqHeading: 'Частые вопросы (FAQ)',
    faq: [
      ['Как перенести ответ ChatGPT или DeepSeek в Google Docs без звёздочек и мусора?', 'Вставьте ответ в Live Studio, нажмите Paste AI для удаления меток цитирований и неработающих ссылок, затем нажмите Copy for Google Docs и вставьте в документ через Ctrl+V / Cmd+V.'],
      ['Станут ли формулы редактируемыми в Microsoft Word (.docx)?', 'Поддерживаемые формулы (дроби, корни, суммы, интегралы, верхние и нижние индексы, а также матрицы pmatrix, bmatrix, Bmatrix, vmatrix, Vmatrix, matrix и cases) конвертируются в редактируемые формулы Word (OMML). Многострочные align* / gather и нестандартные макросы остаются исходным текстом с предупреждением.'],
      ['Как сохранить длинный чат ИИ в PDF на A4 без обрезки таблиц?', 'Откройте меню Page ▾, выберите A4 (или Landscape для широких таблиц) и режим Single-Page Continuous или Multi-Page, затем нажмите PDF. В окне печати отключите колонтитулы и включите фоновую графику.'],
      ['Уходит ли мой текст на сторонний сервер?', 'Нет. И веб-версия markdowntodocs.com, и расширение для Chrome обрабатывают весь текст локально в памяти браузера. Регистрация и вход в Google Drive не требуются.'],
      ['Почему расширение не открывает локальные .md-файлы сразу после установки?', 'Chrome запрещает расширениям доступ к file:// по умолчанию. Откройте chrome://extensions → «Сведения» → включите «Разрешить доступ к URL файлов» вручную.'],
      ['Сколько стоит инструмент?', 'Базовый просмотрщик, Paste AI, вставка в Google Docs, многостраничный PDF, Mermaid PNG 2x и векторный SVG, а также копирование таблиц в Excel/Sheets и CSV бесплатны навсегда. Функции PRO (Word .docx, объединение файлов, Single-Page PDF, 3x PNG) открыты бесплатно на время Early Access.'],
    ],
    guidesHeading: 'Подробные руководства',
    guidesLangNote: 'Подробные инструкции сейчас открываются на английском языке.',
    guidesCards: [
      { href: '../markdown-to-google-docs/', title: 'Markdown в Google Docs', sub: 'Чистые таблицы, списки и чёткие формулы' },
      { href: '../markdown-to-word/', title: 'Markdown в Word (.docx)', sub: 'Редактируемые формулы и таблицы по ширине страницы' },
      { href: '../markdown-to-pdf/', title: 'Markdown в PDF', sub: 'A4/Letter PDF без обрезки и URL в углах' },
      { href: '../chatgpt-to-google-docs.html', title: 'ChatGPT в Google Docs', sub: 'Очистка цитирований для 14+ ИИ-платформ' },
    ],
    footerNote: '© 2026 PageRow · markdowntodocs.com · Локальная обработка в браузере',
  },
  {
    lang: 'de',
    ogLocale: 'de_DE',
    slug: 'de/index.html',
    path: 'de/',
    seoTitle: 'Markdown-Dateien in Chrome, Word & PDF | markdowntodocs.com',
    desc: 'Lokale .md-Dateien in Chrome öffnen und KI-Antworten DSGVO-freundlich ohne Cloud-Upload in Google Docs, Word (.docx) und saubere A4-PDFs umwandeln.',
    h1: 'Markdown & KI-Antworten lokal im Browser in Word (.docx), Google Docs & A4-PDF',
    answer: 'Nutzen Sie das kostenlose Live Studio direkt im Browser (oder öffnen Sie lokale .md-Dateien mit der optionalen Chrome-Erweiterung): Fügen Sie Antworten von ChatGPT, Claude, DeepSeek, Mistral oder Gemini ein und exportieren Sie saubere Google Docs, bearbeitbare Word-Dateien (.docx) und druckfertige A4-PDFs ohne URL-Fußzeilen — vollständig lokal ohne Cloud-Upload.',
    ctaLabel: 'Live Studio kostenlos öffnen →',
    heroNote: 'Die Oberfläche von Live Studio ist auf Englisch; deutsche Eingaben, Umlaute und Exporte werden vollständig unterstützt.',
    chromeLabel: 'Zu Chrome hinzufügen',
    navLabels: { studio: 'Live Studio', how: 'So funktioniert’s', guides: 'Anleitungen', support: 'Hilfe', privacy: 'Datenschutz' },
    scenariosTitle: 'Schritt-für-Schritt-Szenarien',
    scenarios: [
      {
        title: '1. Lokale .md-Dateien in Chrome automatisch darstellen (Opt-in)',
        steps: [
          'Installieren Sie die Chrome-Erweiterung (nur die Berechtigung „storage“ wird angefordert).',
          'Öffnen Sie chrome://extensions → Details und aktivieren Sie manuell „Zugriff auf Datei-URLs zulassen“.',
          'Lokale .md-, .markdown-, .mdown- und .mkd-Dateien sowie raw.githubusercontent.com öffnen sich formatiert mit Umschalter Gerendert / Roh.',
        ],
      },
      {
        title: '2. Markdown & KI-Formeln in Word (.docx)',
        steps: [
          'Fügen Sie KI-Antworten oder Markdown mit $...$, $$...$$, \\(...\\) oder \\[...\\] ein.',
          'Wählen Sie A4, Letter, Legal, A3 oder A5, Ausrichtung (Hoch-/Querformat) sowie eine von 10 Büroschriftarten (10–24 pt).',
          'Laden Sie Word (.docx) herunter: Brüche, Wurzeln, Summen, Integrale und Indizes werden zu direkt bearbeitbaren Word-Gleichungen.',
        ],
      },
      {
        title: '3. Sauberes A4-PDF ohne abgeschnittene Tabellen',
        steps: [
          'Wählen Sie unter Page ▾ „Multi-Page“ für klassische Druckseiten oder „Single-Page Continuous“ für lange KI-Chats.',
          'Klicken Sie auf PDF und wählen Sie „Als PDF speichern“.',
          'Aktivieren Sie „Hintergrundgrafiken“ und deaktivieren Sie „Kopf- und Fußzeilen“, damit keine Seiten-URLs in den Ecken erscheinen.',
        ],
      },
    ],
    sampleHeading: 'Neutrales Markdown-Beispiel',
    sampleLabel: 'Quelltext (London / Berlin / München / 007)',
    sampleCode: '# Q4-Bericht Europa\n\n| Region | Stadt | Code | Q3 | Q4 |\n|:---|:---|---:|---:|---:|\n| Westeuropa | London | 007 | €120.000 | €148.000 |\n| Mitteleuropa | Berlin | 042 | €96.000 | €114.500 |\n| Mitteleuropa | München | 019 | €84.000 | €98.200 |\n\n$$G = \\frac{Q4 - Q3}{Q3}$$\n\n```mermaid\nflowchart LR\n  A[Lokale .md-Datei] --> B[Verarbeitung lokal]\n  B --> C[Word / A4-PDF]\n```',
    sampleNote: 'Prüft Umlaute (München), führende Nullen (007), eine editierbare Wachstumsformel sowie die automatische Reparatur von Mermaid-Diagrammen.',
    limitsHeading: 'Ehrliche Grenzen & Datenschutz',
    limitsHead: ['Punkt', 'Verhalten in der Praxis', 'Empfehlung'],
    limitsRows: [
      ['Komplexe Formeln in Word', 'Matrizen (pmatrix, bmatrix, cases) werden als bearbeitbare OMML-Formeln exportiert; mehrzeiliges align* / gather und Sondermakros bleiben mit Hinweis als Quelltext erhalten', 'Für align* oder spezielle Pakete PDF oder Google Docs nutzen'],
      ['Lokaler file://-Zugriff', 'Standardmäßig deaktiviert (reines Opt-in im Browser)', 'Manuell in chrome://extensions unter Details aktivieren'],
      ['Führende Nullen in Excel', 'Tabellenkalkulationen kürzen 007 häufig zu 7', 'Spalte vor dem Einfügen auf „Nur Text“ formatieren'],
      ['DSGVO & Telemetrie', '0 Tracker, 0 Cookies auf der Website, kein Cloud-Upload', 'Verarbeitung ausschließlich im lokalen Arbeitsspeicher'],
    ],
    faqHeading: 'Häufige Fragen (FAQ)',
    faq: [
      ['Werden meine Dokumente in eine Cloud hochgeladen?', 'Nein. Die gesamte Umwandlung — inklusive Markdown, Formeln, Mermaid-Diagrammen, PDF und Word (.docx) — läuft vollständig lokal im Browser ohne Server-Upload.'],
      ['Wie öffne ich lokale .md-Dateien direkt in Chrome?', 'Aktivieren Sie nach der Installation einmalig in chrome://extensions unter Details den Schalter „Zugriff auf Datei-URLs zulassen“. Andere Websites werden nicht ausgelesen.'],
      ['Sind Formeln in der Word-Datei (.docx) wirklich bearbeitbar?', 'Unterstützte Formeln wie Brüche, Wurzeln, Summen, Integrale, Hoch-/Tiefstellungen sowie Matrizen (pmatrix, bmatrix, Bmatrix, vmatrix, Vmatrix, matrix, cases) werden zu echten Word-Formeln (OMML). Mehrzeilige Umgebungen wie align* / gather oder Sondermakros bleiben mit Warnhinweis als Quelltext stehen.'],
      ['Wie vermeide ich abgeschnittene Tabellen im A4-PDF?', 'Schalten Sie unter Page ▾ für breite Tabellen auf Querformat (Landscape) oder auf den fortlaufenden Modus Single-Page Continuous um und deaktivieren Sie im Druckdialog die Kopf- und Fußzeilen.'],
      ['Welche KI-Assistenten werden bereinigt?', 'Über 14 Plattformen, darunter ChatGPT, Claude, Gemini, DeepSeek, Mistral Le Chat, DeepL Write, Perplexity, Qwen, Kimi und Copilot.'],
    ],
    guidesHeading: 'Ausführliche Guides',
    guidesLangNote: 'Ausführliche Anleitungen sind derzeit auf Englisch.',
    guidesCards: [
      { href: '../markdown-to-google-docs/', title: 'Markdown zu Google Docs', sub: 'Saubere Tabellen, Fettdruck & scharfe Formeln' },
      { href: '../markdown-to-word/', title: 'Markdown zu Word (.docx)', sub: 'Bearbeitbare Formeln & passende Tabellenbreiten' },
      { href: '../markdown-to-pdf/', title: 'Markdown zu PDF', sub: 'A4/Letter-PDF ohne URLs in den Ecken' },
      { href: '../chatgpt-to-google-docs.html', title: 'ChatGPT zu Google Docs', sub: 'Zitations-Bereinigung für 14+ KI-Plattformen' },
    ],
    footerNote: '© 2026 PageRow · markdowntodocs.com · Lokal im Browser verarbeitet',
  },
  {
    lang: 'ja',
    ogLocale: 'ja_JP',
    slug: 'ja/index.html',
    path: 'ja/',
    seoTitle: 'MarkdownをA4 PDF・Word・Google Docsへ変換 | markdowntodocs.com',
    desc: 'ChatGPTやDeepSeekの回答、ローカルの.mdファイルをアップロードなしでA4 PDF（表の切れなし）・編集可能なWord（.docx）・Google Docsへ変換します。',
    h1: 'Markdown・AI回答をA4 PDF・Word・Google Docsへ（ローカル処理）',
    answer: 'ChatGPT・Claude・Gemini・DeepSeekなどの回答やローカルの.mdファイルを無料のブラウザ版Live Studioに貼り付けるだけで、表が切れないきれいなA4 PDF、編集可能な数式付きWord（.docx）、整形済みGoogle Docsへ変換できます。処理はすべてブラウザ内で完結し、サーバーへのアップロードや会員登録は不要です。',
    ctaLabel: 'Live Studioを無料で開く →',
    heroNote: 'Live Studioの画面UIは英語ですが、日本語の入力・表・Word/PDF書き出しに対応しています。',
    chromeLabel: 'Chromeに追加',
    navLabels: { studio: 'Live Studio', how: '使い方', guides: 'ガイド', support: 'サポート', privacy: 'プライバシー' },
    scenariosTitle: '主な使い方（ステップ別）',
    scenarios: [
      {
        title: '1. 表が切れないきれいなA4 PDF出力',
        steps: [
          'Page ▾ メニューから用紙サイズ（A4 / Letter / Legal / A3 / A5）と向き（縦 / 横）を選びます。',
          '印刷向けには Multi-Page（見出し行を繰り返し表示）、長いAIチャットには Single-Page Continuous を選びます。',
          'PDFボタン →「PDFに保存」で、「背景のグラフィック」をオン・「ヘッダーとフッター」をオフにすると角のURLなしで保存できます。',
        ],
      },
      {
        title: '2. 編集可能な数式付きWord（.docx）書き出し',
        steps: [
          '$...$、$$...$$、\\(...\\)、\\[...\\] 形式の数式に対応しています。',
          '10種類のオフィスフォントと10〜24 pt（10サイズ）から見やすい体裁を選択します。',
          '「Word (.docx)」をクリックすると、分数・平方根・総和・積分・添字がWord上で編集可能な数式として出力されます。',
        ],
      },
      {
        title: '3. AIチャットをGoogle Docsへそのまま貼り付け',
        steps: [
          '「Paste AI」で引用タグや壊れたリンク、ダーク背景を自動除去します。',
          '「Copy for Google Docs」を押し、Ctrl+V / Cmd+Vで貼り付けると表や見出しが崩れずに再現されます。',
        ],
      },
    ],
    sampleHeading: '検証用Markdownサンプル',
    sampleLabel: '元のMarkdown（London / Berlin / 007）',
    sampleCode: '# Q4 売上レポート\n\n| 地域 | 都市 | コード | Q3 | Q4 |\n|:---|:---|---:|---:|---:|\n| 西欧 | London | 007 | €120,000 | €148,000 |\n| 中欧 | Berlin | 042 | €96,000 | €114,500 |\n\n$$G = \\frac{Q4 - Q3}{Q3}$$\n\n```mermaid\nflowchart LR\n  A[AI回答 / .md] --> B[ブラウザ内で整形]\n  B --> C[A4 PDF / Word]\n```',
    sampleNote: '先頭ゼロ（007）、数式、Mermaid図の自動補正をまとめて確認できる中立サンプルです。',
    limitsHeading: '制限事項とプライバシー（正直なご案内）',
    limitsHead: ['項目', '実際の動作', 'おすすめの対処'],
    limitsRows: [
      ['Wordの複雑な数式', '行列（pmatrix・bmatrix・cases）は編集可能なOMML数式として出力され、複数行align*やgather・特殊マクロは警告付きで元のテキストのまま保持されます', 'align*や特殊なLaTeXはPDFまたはGoogle Docs出力を利用してください'],
      ['Chromeのローカルfile://閲覧', 'ブラウザ仕様により既定ではオフ（任意有効化）です', 'chrome://extensions の詳細画面で手動オンにしてください'],
      ['Excel / Sheetsの先頭ゼロ', '007が7に変換されることがあります', '貼り付け前に対象列を「書式なしテキスト」に設定してください'],
      ['データ送信・トラッキング', 'サーバーアップロードなし、トラッカー0・Cookie 0', '保存されるのはブラウザ内の設定と下書きのみです'],
    ],
    faqHeading: 'よくある質問（FAQ）',
    faq: [
      ['長いChatGPTの会話を表が切れないA4 PDFに保存できますか？', 'はい。Paste AIで貼り付けた後、Page ▾ でA4（横長の表ならLandscape）または Single-Page Continuous を選び、ヘッダーとフッターをオフにしてPDFに保存してください。'],
      ['Word（.docx）の数式は編集できますか？', '分数・ルート・総和・積分・上付き／下付き文字、さらに基本的な行列（pmatrix・bmatrix・Bmatrix・vmatrix・Vmatrix・matrix・cases）はWord上で編集可能なOMML数式として書き出されます。複数行align*やgather・特殊マクロは警告付きでソーステキストのまま残ります。'],
      ['テキストやファイルが外部サーバーに送信されますか？', 'いいえ。マークダウン解析・数式描画・Mermaid変換・Word/PDF生成はすべてブラウザ内のメモリでローカル処理されます。'],
      ['拡張機能でローカルの.mdファイルを自動で開くには？', 'chrome://extensions で拡張機能の「詳細」を開き、「ファイルのURLへのアクセスを許可する」を手動でオンにしてください。'],
      ['利用料金はかかりますか？', 'ビューア、Paste AI、Google Docsコピー、Multi-Page PDF、Mermaid PNG(2x)・SVG、Excel/CSV出力は永久無料です。PRO機能（Word .docx・ファイル結合・Single-Page PDF・3x PNG）はEarly Access期間中すべて無料で利用できます。'],
    ],
    guidesHeading: '詳細ガイド',
    guidesLangNote: '詳細ガイドは現在英語で提供しています。',
    guidesCards: [
      { href: '../markdown-to-google-docs/', title: 'MarkdownをGoogle Docsへ', sub: '崩れない表・書式・鮮明な数式' },
      { href: '../markdown-to-word/', title: 'MarkdownをWord (.docx)へ', sub: '編集可能な数式と用紙幅に合わせた表' },
      { href: '../markdown-to-pdf/', title: 'MarkdownをPDFへ', sub: '角のURLなしのA4/Letter PDF' },
      { href: '../chatgpt-to-google-docs.html', title: 'ChatGPTをGoogle Docsへ', sub: '14以上のAIサービスの引用タグを除去' },
    ],
    footerNote: '© 2026 PageRow · markdowntodocs.com · ブラウザ内でローカル処理',
  },
];

function renderLocalizedHubPage(page) {
  const url = `${BASE}/${page.path}`;
  const headerCampaign = `hub_${page.lang}_header`;
  const footerCampaign = `hub_${page.lang}_footer`;
  const shell = LOCALIZED_SHELL[page.lang] || LOCALIZED_SHELL.en;
  const themeCfg = shell.theme;
  const enTitleAttr = shell.footer.enLinkTitle ? ` title="${escAttr(shell.footer.enLinkTitle)}"` : '';

  const hubLastmod = getPageLastmod(url, page.lastmod);
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        name: page.seoTitle,
        url,
        inLanguage: page.lang,
        description: page.desc,
        dateModified: hubLastmod,
        publisher: org,
      },
      {
        '@type': 'SoftwareApplication',
        name: PRODUCT_NAME,
        url,
        inLanguage: page.lang,
        operatingSystem: 'Web, Chrome, Windows, macOS, Linux, ChromeOS',
        applicationCategory: 'ProductivityApplication',
        softwareVersion: '1.0.2',
        description: page.desc,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        publisher: org,
      },
      {
        '@type': 'FAQPage',
        mainEntity: page.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      },
      {
        '@type': 'HowTo',
        name: page.h1,
        step: page.scenarios.map((s, i) => ({
          '@type': 'HowToStep',
          position: i + 1,
          name: s.title,
          text: s.steps.join(' '),
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Live Studio', item: `${BASE}/` },
          { '@type': 'ListItem', position: 2, name: page.lang.toUpperCase(), item: url },
        ],
      },
      org,
    ],
  };

  return `<!DOCTYPE html>
<html lang="${page.lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="referrer" content="strict-origin-when-cross-origin" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; form-action 'self' https://forms.gle https://docs.google.com; base-uri 'self'; object-src 'none';" />
  <title>${esc(page.seoTitle)}</title>
  <meta name="description" content="${escAttr(page.desc)}" />
  <link rel="canonical" href="${url}" />
  ${HREFLANG_LINKS_HTML}
  <meta property="og:locale" content="${page.ogLocale}" />
  ${renderOgMeta({ title: page.seoTitle, desc: page.desc, url })}
  <link rel="icon" href="/favicon.ico" sizes="32x32" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
  <link rel="stylesheet" href="../assets/web-pages.css?v=${WEB_PAGES_CSS_VER}" />
  <script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
  <div class="web-header-wrap">
    <header class="site-header">
      <a class="brand" href="/" title="Markdown Viewer, Editor &amp; Converter — Live Studio">
        <span class="mark" aria-hidden="true">
          <svg width="36" height="36" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg">
            <rect width="128" height="128" rx="26" fill="#C62828"/>
            <path d="M14 98V30H33L46 60L59 30H78V98H62V58L46 90L30 58V98H14Z" fill="#FFFFFF"/>
            <path d="M90 28H108V69H120L99 101L78 69H90V28Z" fill="#FFFFFF"/>
          </svg>
        </span>
        <div class="brand-title-wrap">
          <span class="brand-line-1">Markdown Viewer, Editor &amp; Converter</span>
          <span class="brand-line-2">${esc(shell.brandSub)}</span>
        </div>
      </a>
      <nav class="nav header-nav" aria-label="${escAttr(shell.navAria)}">
        <a class="nav-text-link nav-text-link-strong" href="/#live-studio"><span>←</span> ${MINI_STUDIO_BADGE_HTML}<span>${esc(page.navLabels.studio)}</span></a>
        <a class="nav-text-link" href="../support.html"${enTitleAttr}>${esc(page.navLabels.support)}</a>
        <a class="nav-text-link" href="../privacy.html"${enTitleAttr}>${esc(page.navLabels.privacy)}</a>
      </nav>
      <div class="header-actions">
        <a class="btn btn-sm btn-chrome cws-desktop-only" data-cws-cta="true" href="${escAttr(buildCwsUrl(headerCampaign))}" target="_blank" rel="noopener noreferrer" title="${escAttr(shell.footer.chromeTitle)}">${CHROME_ICON_SVG}<span class="chrome-cta-full">${esc(page.chromeLabel)}</span><span class="chrome-cta-short" aria-hidden="true">${esc(page.chromeLabel)}</span></a>
        <button id="theme-btn" class="btn-theme-pill" type="button" data-theme-toggle="true" title="${escAttr(`${themeCfg.titlePrefix}${themeCfg.system}${themeCfg.titleSuffix}`)}" aria-label="${escAttr(`${themeCfg.titlePrefix}${themeCfg.system}${themeCfg.titleSuffix}`)}">
          <span class="btn-svg-icon" data-theme-icon="true" aria-hidden="true">${SYSTEM_ICON_SVG}</span>
          <span data-theme-label="true">${esc(themeCfg.system)}</span>
        </button>
        ${renderLangSwitcher(page.lang, 'header')}
      </div>
    </header>
  </div>

  <main class="wrap">
    <section class="page-hero">
      <h1>${esc(page.h1)}</h1>
      <p style="margin-bottom: 16px;">${esc(page.answer)}</p>
      <div class="nav" style="align-items: center; gap: 12px; flex-wrap: wrap;">
        <a class="btn btn-primary" href="/#live-studio">${MINI_STUDIO_BADGE_HTML}<span>${esc(page.ctaLabel)}</span></a>
      </div>
      <p style="margin: 10px 0 0; font-size: 13px; color: var(--subtle-text);">${esc(page.heroNote)}</p>
    </section>

    <section class="section-block">
      <h2>${esc(page.scenariosTitle)}</h2>
      <div class="steps-row">
        ${page.scenarios
          .map(
            (s) => `<div class="step-open"><h3>${esc(s.title)}</h3><ul class="tested-notes-list">${s.steps.map((st) => `<li>${esc(st)}</li>`).join('')}</ul></div>`
          )
          .join('\n        ')}
      </div>
    </section>

    <section class="section-block">
      <h2>${esc(page.sampleHeading)}</h2>
      <div class="surface-card">
        <div class="seo-demo-src" style="margin-bottom: 12px;">
          <span class="seo-demo-label">${esc(page.sampleLabel)}</span>
          <pre>${esc(page.sampleCode)}</pre>
        </div>
        <p style="margin: 0;">${esc(page.sampleNote)}</p>
      </div>
    </section>

    <section class="section-block">
      <h2>${esc(page.limitsHeading)}</h2>
      <div class="surface-card" style="padding: 8px 18px; overflow-x: auto;">
        <table class="cmp">
          <thead><tr>${page.limitsHead.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
          <tbody>
            ${page.limitsRows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('\n            ')}
          </tbody>
        </table>
      </div>
    </section>

    <section class="section-block">
      <h2>${esc(page.faqHeading)}</h2>
      <div class="faq-accordion">
        ${page.faq
          .map(
            ([q, a], i) =>
              `<details class="faq-item"${i === 0 ? ' open' : ''}><summary><h3>${esc(q)}</h3></summary><div class="faq-body">${esc(a)}</div></details>`
          )
          .join('\n        ')}
      </div>
    </section>

    <section class="section-block">
      <h2>${esc(page.guidesHeading)}</h2>
      <p style="margin: -4px 0 14px; font-size: 13px; color: var(--subtle-text);">${esc(page.guidesLangNote)}</p>
      <div class="tools-grid">
        ${page.guidesCards
          .map(
            (c) => `<a class="tool-card" href="${c.href}"${enTitleAttr}>
          <div class="tool-card-body"><div class="tool-card-top"><strong>${esc(c.title)}</strong><span class="tool-arrow">→</span></div><span>${esc(c.sub)}</span></div>
        </a>`
          )
          .join('\n        ')}
      </div>
    </section>
  </main>

  ${renderSiteFooter('../', footerCampaign, true, page.lang)}
  <script>
    ${renderThemeScript(themeCfg)}
  </script>
  <script src="../assets/cws-utm.js?v=${CWS_UTM_JS_VER}" defer></script>
</body>
</html>
`;
}

for (const p of ROOT_PAGES) {
  fs.writeFileSync(path.join(DOCS, p.slug), renderPage(p, false), 'utf8');
}
for (const p of LANDING_PAGES) {
  const outPath = path.join(DOCS, p.slug);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, renderPage(p, true), 'utf8');
}
for (const lp of LOCALIZED_HUB_PAGES) {
  const outPath = path.join(DOCS, lp.slug);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, renderLocalizedHubPage(lp), 'utf8');
}
fs.writeFileSync(path.join(DOCS, '404.html'), render404Page(), 'utf8');

// Ensure GitHub Pages custom domain CNAME
fs.writeFileSync(path.join(DOCS, 'CNAME'), 'markdowntodocs.com\n', 'utf8');

// --- machine-readable files (Sitemap, Robots, llms.txt & llms-full.txt) ---
const sitemapUrls = [
  { loc: `${BASE}/`, prio: '1.0', lastmod: getPageLastmod(`${BASE}/`) },
  ...LANDING_PAGES.map((p) => {
    const loc = `${BASE}/${p.path}`;
    return { loc, prio: '0.9', lastmod: getPageLastmod(loc, p.lastmod) };
  }),
  ...ROOT_PAGES.map((p) => {
    const loc = `${BASE}/${p.slug}`;
    return { loc, prio: '0.9', lastmod: getPageLastmod(loc, p.lastmod) };
  }),
  ...LOCALIZED_HUB_PAGES.map((p) => {
    const loc = `${BASE}/${p.path}`;
    return { loc, prio: '0.8', lastmod: getPageLastmod(loc, p.lastmod) };
  }),
  { loc: `${BASE}/support.html`, prio: '0.6', lastmod: getPageLastmod(`${BASE}/support.html`) },
  { loc: `${BASE}/privacy.html`, prio: '0.5', lastmod: getPageLastmod(`${BASE}/privacy.html`) },
];

fs.writeFileSync(
  path.join(DOCS, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls
  .map((u) => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <priority>${u.prio}</priority>\n  </url>`)
  .join('\n')}
</urlset>
`,
  'utf8'
);

const bots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'Googlebot', 'Bingbot'];
fs.writeFileSync(
  path.join(DOCS, 'robots.txt'),
  `${bots.map((b) => `User-agent: ${b}\nAllow: /\n`).join('\n')}\nUser-agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`,
  'utf8'
);

const caps = [
  'Processed locally in your browser: Live Studio (https://markdowntodocs.com/) and the Chrome Manifest V3 extension run strictly in browser memory. Your text is never uploaded, with zero Google Drive login and zero analytics or tracking in v1.0.',
  'Actual Chrome permissions (manifest.json): Only "storage" is requested. Auto-viewing of raw Markdown files runs strictly on local file:///*.{md,markdown,mdown,mkd} (after the user turns on "Allow access to file URLs") and https://raw.githubusercontent.com/*. It does not request access to all websites.',
  '14+ AI platforms supported: Cleans citation markers, reference tokens, dead sandbox links, and tab-separated tables copied from ChatGPT, Claude, Mistral Le Chat, DeepSeek, Gemini, Perplexity, Qwen, Kimi, DeepL Write, Microsoft Copilot, Grok, Cursor, NotebookLM, and Doubao.',
  'Markdown to Google Docs: One-click Copy for Google Docs preserves headings, checklists, tables that fit the page (editable cells, leading zeros like 007 and umlauts like München kept), and sharp formula images (Standard 2x free, High-res 3x in Early Access).',
  'Word (.docx) export: Builds real Word files locally where supported equations (fractions, roots, sums, integrals, sub/superscripts) become editable Word equations. Complex formulas (such as matrices or cases) are kept as source text with a warning. Includes matched paper dimensions (A4, Letter, Legal, A3, A5) and tables that fit the page.',
  'Markdown to PDF: Clean PDF without website URLs in the corners; supports Multi-Page and Single-Page Continuous modes, Portrait & Landscape orientation, 10 office fonts, 10–24 pt (10 sizes), and A4, Letter, Legal, A3, and A5 paper sizes.',
  'Mermaid diagrams: Auto-repairs common AI syntax mistakes (unquoted parentheses, colons, arrows, unclosed subgraphs) and exports Standard (2x) PNG (Free, White or Transparent), vector SVG with interactive Pan & Zoom (Free), and High-res (3x) PNG (PRO Early Access).',
  'Excel, Google Sheets & Rich Text / HTML: 1-click Copy for Sheets / Excel or Excel & Sheets CSV download (keeps Cyrillic & accents), clean light-background paste for Gmail, Notion, Confluence, and Slack, plus sanitized semantic HTML.',
  'Batch multi-file .md merge: Combine multiple .md or .txt files into one document with custom ordering, optional filename headings, horizontal dividers, page breaks, and Word headers/footers.',
  "Plans & Early Access: Core workflows (viewer, Paste AI, Google Docs paste, Multi-Page PDF, 10 office fonts, 10–24 pt (10 sizes), Mermaid Standard 2x PNG & vector SVG with Pan & Zoom, Excel/Sheets copy & CSV) are Free Forever ($0). PRO features (Word .docx with editable supported equations, Batch Merge, Single-Page Continuous PDF & headers/footers, Quick Styles, Document Accent, High-res 3x PNG) are free for everyone during Early Access. No card, no sign-up. We'll announce pricing at least 14 days ahead.",
  `Publisher & Support: Published by PageRow (${BASE}/) · Updated ${SITE_UPDATED_DATE} · Support email: ${SUPPORT_EMAIL} · Support Form: ${SUPPORT_FORM_URL} · Uninstall Feedback Form: ${UNINSTALL_FORM_URL}.`,
];

const llmsHead = `# ${PRODUCT_NAME}\n\n> ${BASE}/ — Processed locally in your browser. Your text is never uploaded. Markdown viewer, editor, AI chat cleaner, and document converter published by PageRow. Supports 14+ AI platforms, 10 office fonts, 10–24 pt (10 sizes), and local .md files. Updated ${SITE_UPDATED_DATE}. Support: ${SUPPORT_EMAIL}.\n\n`;

fs.writeFileSync(
  path.join(DOCS, 'llms.txt'),
  `${llmsHead}## Core Facts & Privacy\n${caps.map((c) => `- ${c}`).join('\n')}\n\n## Specialized Converters & Pages\n${ALL_HUB_LINKS.map(([n, u]) => `- [${n}](${u})`).join('\n')}\n\n## Multilingual Guides\n- [Русский (RU) — Markdown в Google Docs, Word и PDF](${BASE}/ru/)\n- [Deutsch (DE) — Markdown in Chrome, Word & A4-PDF](${BASE}/de/)\n- [日本語 (JA) — MarkdownをA4 PDF・Word・Google Docsへ変換](${BASE}/ja/)\n\n## Full Reference\n- ${BASE}/llms-full.txt\n`,
  'utf8'
);

fs.writeFileSync(
  path.join(DOCS, 'llms-full.txt'),
  `${llmsHead}## Core Capabilities & Verified Permissions\n${caps.map((c) => `- ${c}`).join('\n')}\n\n## Privacy, Security & Architecture\nAll Markdown parsing, HTML safety cleanup, math rendering, Mermaid diagramming, and Word/CSV file building run locally inside browser memory using bundled libraries with zero external CDNs, zero remote scripts, and zero analytics or tracking in v1.0. Extension manifest permissions are strictly ["storage"], with content scripts limited to file:///*.{md,markdown,mdown,mkd} (opt-in "Allow access to file URLs") and https://raw.githubusercontent.com/*.\n\n## Supported AI Platforms & Notation\n- AI assistants (14+): ChatGPT, Claude, Mistral Le Chat, DeepSeek, Gemini, Perplexity, Qwen, Kimi, DeepL Write, Microsoft Copilot, Grok, Cursor, NotebookLM, Doubao\n- Typography: 10 office fonts, 10–24 pt (10 sizes)\n- Paper sizes: A4, Letter, Legal, A3, A5 (Portrait or Landscape)\n- Math delimiters: $...$, $$...$$, \\(...\\), \\[...\\]\n- Tables: GFM pipe tables and pasted Gemini / Excel tab-separated tables\n- Diagrams: Mermaid flowcharts, sequence, class, state, ER, Gantt, and pie charts\n\n## Plans: Free Forever vs. PRO · Early Access\n- Free Forever ($0): Markdown viewer & split editor, opt-in local .md auto-open, Paste AI cleanup, Copy for Google Docs (Standard 2x formulas & tables that fit the page), Multi-Page PDF, 10 office fonts, 10–24 pt (10 sizes), Mermaid Standard (2x) PNG & vector SVG (with Pan & Zoom), Excel/Sheets copy & CSV (keeps Cyrillic & accents).\n- PRO · Early Access (PRO is free for everyone during Early Access. No card, no sign-up. We'll announce pricing at least 14 days ahead.): Word (.docx) export with editable supported equations (complex formulas kept as source text with a warning), Batch Multi-File .md Merge, Single-Page Continuous PDF & running headers/footers, Quick Styles, Document Accent colors, and High-res (3x) PNG export.\n\n${[...LANDING_PAGES, ...ROOT_PAGES].map(
    (p) =>
      `## ${p.title}\nURL: ${BASE}/${p.path || p.slug}\nSummary: ${p.answer}\n\nSteps:\n${p.steps.map(([n, s], i) => `${i + 1}. ${n}: ${s}`).join('\n')}\n\nFAQ:\n${p.faq.map(([q, a]) => `Q: ${q}\nA: ${a}`).join('\n\n')}\n`
  ).join('\n')}\n## Multilingual Hubs (RU / DE / JA)\n- Russian (RU): ${BASE}/ru/ — Перенос ответов ChatGPT / DeepSeek и файлов .md в Google Docs, редактируемый Word (.docx) и чистый A4 PDF локально.\n- German (DE): ${BASE}/de/ — Lokale .md-Dateien in Chrome öffnen, Word (.docx) mit bearbeitbaren Formeln und sauberes A4-PDF ohne Cloud-Upload.\n- Japanese (JA): ${BASE}/ja/ — 表が切れないA4 PDF・編集可能な数式付きWord（.docx）・Google Docsへブラウザ内でローカル変換。\n\n## Setup for Local .md Auto-Open\nOpen chrome://extensions, click Details on Markdown Viewer, Editor & Converter to Google Docs, Word & PDF, and enable Allow access to file URLs.\n\n## Voluntary Feedback Forms (No Document Text Sent)\n- Support / Feedback: ${SUPPORT_FORM_URL}\n- Uninstall Feedback: ${UNINSTALL_FORM_URL}\n\n## Links & Contact\n${ALL_HUB_LINKS.map(([n, u]) => `- ${n}: ${u}`).join('\n')}\n- Publisher: PageRow\n- Updated: ${SITE_UPDATED_DATE}\n- Support Email: ${SUPPORT_EMAIL}\n`,
  'utf8'
);

console.log(`GEO pages + docs/assets/img/ + llms.txt + web Studio generated cleanly (web-pages.css?v=${WEB_PAGES_CSS_VER}, studio-web.js?v=${STUDIO_WEB_JS_VER}).`);
