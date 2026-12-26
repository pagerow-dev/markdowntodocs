// Generates the multi-page GEO hub in docs/ (8 thematic landing pages + 3 workflow guides + 404.html),
// copies SEO-named screenshots into docs/assets/img/, renders apple-touch-icon.png from favicon.svg,
// updates llms.txt / llms-full.txt / sitemap.xml / robots.txt,
// and bundles the full-width Live Studio into docs/assets/studio-web.js + studio-web.css.
// Not part of the Chrome extension dist/ build.
// Usage: node scripts/build-geo-pages.mjs
import fs from 'node:fs';
import path from 'node:path';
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
const CWS_URL = (extConfigSrc.match(/export const CWS_EXTENSION_URL\s*=\s*'([^']*)';/) || [])[1] ?? '';
const TODAY = '2026-12-21';
const ASSET_VER = '20261227a';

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

const THREE_STATE_THEME_SCRIPT = `(function(){
      var wk='markdowntodocs_web_theme_v1',sk='md_studio_theme';
      var icons={
        system:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>',
        light:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg>',
        dark:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>'
      };
      var labels={system:'System',light:'Light',dark:'Dark'};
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
          btn.setAttribute('title','Theme: '+labels[p]+' (click to cycle System -> Light -> Dark)');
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

function renderFooterChromeCta(utmCampaign) {
  const href = buildCwsUrl(utmCampaign);
  return `<a class="btn btn-sm btn-chrome-soon cws-desktop-only" data-cws-cta="true" href="${escAttr(href)}" target="_blank" rel="noopener noreferrer" title="Install from Chrome Web Store">${CHROME_ICON_SVG}<span class="chrome-cta-full">Get Chrome Extension</span></a>`;
}

function renderSiteFooter(prefix, footerCampaign) {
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
            Local Markdown studio and AI chat formatter for Chrome and the web. Your text stays in your browser and is never uploaded.
          </p>
          <div class="footer-chrome-wrap">
            ${renderFooterChromeCta(footerCampaign)}
          </div>
        </div>

        <div class="footer-col">
          <p class="footer-col-title">Converters</p>
          <ul>
            <li><a href="${prefix}markdown-to-google-docs/">Markdown to Google Docs</a></li>
            <li><a href="${prefix}markdown-to-word/">Markdown to Word (.docx)</a></li>
            <li><a href="${prefix}markdown-to-pdf/">Markdown to PDF</a></li>
            <li><a href="${prefix}markdown-to-rich-text/">Markdown to Rich Text</a></li>
            <li><a href="${prefix}markdown-to-html/">Markdown to Clean HTML</a></li>
          </ul>
        </div>

        <div class="footer-col">
          <p class="footer-col-title">Diagrams &amp; Tables</p>
          <ul>
            <li><a href="${prefix}mermaid-to-png/">Mermaid to 2x PNG</a></li>
            <li><a href="${prefix}mermaid-to-svg/">Mermaid to Vector SVG</a></li>
            <li><a href="${prefix}markdown-tables-to-excel/">Tables to Excel &amp; Sheets</a></li>
            <li><a href="/#live-studio">Batch Merge .md Files</a></li>
          </ul>
        </div>

        <div class="footer-col">
          <p class="footer-col-title">Product &amp; Guides</p>
          <ul>
            <li><a href="/#live-studio">Live Studio</a></li>
            <li><a href="/#how-it-works">How It Works</a></li>
            <li><a href="/#local-setup">Local .md Auto-Open Setup</a></li>
            <li><a href="${prefix}support.html">Support &amp; FAQ</a></li>
          </ul>
        </div>

        <div class="footer-col">
          <p class="footer-col-title">Support &amp; Legal</p>
          <ul>
            <li><a href="${prefix}support.html">Support Center</a></li>
            <li><a href="${SUPPORT_FORM_URL}" target="_blank" rel="noopener noreferrer">Send Feedback</a></li>
            <li><a href="${prefix}privacy.html">Privacy Policy</a></li>
            <li><a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></li>
            <li><span>Published by PageRow</span></li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom-bar">
        <span>© 2026 PageRow · markdowntodocs.com · Processed locally in your browser</span>
        <button id="footer-theme-btn" class="btn-theme-pill" type="button" data-theme-toggle="true" title="Theme: System (click to cycle System -> Light -> Dark)">
          <span class="btn-svg-icon" data-theme-icon="true" aria-hidden="true">${SYSTEM_ICON_SVG}</span>
          <span data-theme-label="true">System</span>
        </button>
      </div>
    </div>
  </footer>`;
}

fs.mkdirSync(DOCS_ASSETS, { recursive: true });
fs.mkdirSync(DOCS_IMG, { recursive: true });
fs.copyFileSync(path.join(ROOT, 'src', 'styles', 'web-pages.css'), path.join(DOCS_ASSETS, 'web-pages.css'));
const landingCssSource = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'landing.css'), 'utf8');
const landingCssMin = await esbuildTransform(landingCssSource, { loader: 'css', minify: true });
fs.writeFileSync(path.join(DOCS_ASSETS, 'landing.css'), landingCssMin.code, 'utf8');
const cwsUtmSource = fs.readFileSync(path.join(ROOT, 'src', 'scripts', 'cws-utm.js'), 'utf8');
const cwsUtmMin = await esbuildTransform(cwsUtmSource, { loader: 'js', minify: true });
fs.writeFileSync(path.join(DOCS_ASSETS, 'cws-utm.js'), cwsUtmMin.code, 'utf8');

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
  ['Need editable math?', 'Download Word (.docx) instead — formulas become real clickable equations inside Microsoft Word.'],
  ['Sheets & Excel tip:', 'Format ID or ZIP columns as Plain text before pasting codes like 007 so spreadsheets do not drop the leading zeros.'],
  ['vs. Google Docs Paste from Markdown:', 'Built-in Paste from Markdown handles basic headings, bold/italic, and links well, while Live Studio adds cleaned AI tables, sharp formulas, and Mermaid diagrams.'],
];

const ROOT_PAGES = [
  {
    slug: 'chatgpt-to-google-docs.html',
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
      ['Is my AI chat text uploaded anywhere?', 'No. Your text is processed locally in your browser and is never uploaded to any server or external service.'],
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
      ['Does creating the .docx file upload my document?', 'No. Every step runs locally in your browser. Your text is never uploaded.'],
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
      ['Where should I go for private offline .md files without internet?', 'Read our Offline Markdown to PDF guide for Chrome extension setup and local file:// access details.'],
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
      ['Editable Word option:', 'When you need clickable math formulas, export Word (.docx) from the top bar.'],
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
        <button id="theme-btn" class="btn-theme-pill" type="button" data-theme-toggle="true" title="Theme: System (click to cycle System -> Light -> Dark)">
          <span class="btn-svg-icon" data-theme-icon="true" aria-hidden="true">${SYSTEM_ICON_SVG}</span>
          <span data-theme-label="true">System</span>
        </button>
        ${renderChromeCta(true, `guide_${utmSlug}_header`)}
      </div>`;

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: PRODUCT_NAME,
        url: `${BASE}/`,
        operatingSystem: 'Web, Chrome, Windows, macOS, Linux, ChromeOS',
        applicationCategory: 'ProductivityApplication',
        description: p.desc,
        dateModified: TODAY,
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
          <img class="guide-img-light" src="${prefix}assets/img/${lightFile}?v=${ASSET_VER}" width="1200" height="750" loading="lazy" alt="${escAttr(alt)}" />
          <img class="guide-img-dark" src="${prefix}assets/img/${file}?v=${ASSET_VER}" width="1200" height="750" loading="lazy" alt="${escAttr(alt)}" />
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
  <link rel="stylesheet" href="${prefix}assets/web-pages.css?v=${ASSET_VER}" />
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
  <div class="wrap">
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
        <p style="margin-top: 0;">Every note below reflects hands-on testing in Google Docs, desktop Microsoft Word, Chrome Print, and spreadsheets:</p>
        <ul class="tested-notes-list">
          ${notes.map(([lead, body]) => `<li><strong>${esc(lead)}</strong> ${esc(body)}</li>`).join('\n          ')}
        </ul>
      </div>
    </section>

    <section class="section-block">
      <h2>${esc(p.extraTitle || 'Comparison')}</h2>
      <div class="surface-card" style="padding: 8px 18px; overflow-x: auto;">
        <table class="cmp"><thead><tr>${t.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>
          ${t.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('\n          ')}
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
        <a class="tool-card" href="${prefix}markdown-to-google-docs/">
          <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg></span>
          <div class="tool-card-body"><div class="tool-card-top"><strong>Markdown to Google Docs</strong><span class="tool-arrow">→</span></div><span>Clean tables, bold text &amp; sharp formulas</span></div>
        </a>
        <a class="tool-card" href="${prefix}markdown-to-word/">
          <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v16H4z"/><path d="M8 9l2 6 2-4 2 4 2-6"/></svg></span>
          <div class="tool-card-body"><div class="tool-card-top"><strong>Markdown to Word (.docx)</strong><span class="tool-arrow">→</span></div><span>Editable equations &amp; clean tables</span></div>
        </a>
        <a class="tool-card" href="${prefix}markdown-to-pdf/">
          <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg></span>
          <div class="tool-card-body"><div class="tool-card-top"><strong>Markdown to PDF</strong><span class="tool-arrow">→</span></div><span>Clean PDFs without website URLs in corners</span></div>
        </a>
        <a class="tool-card" href="${prefix}mermaid-to-png/">
          <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></span>
          <div class="tool-card-body"><div class="tool-card-top"><strong>Mermaid to PNG (2x)</strong><span class="tool-arrow">→</span></div><span>White or transparent slide images</span></div>
        </a>
        <a class="tool-card" href="${prefix}mermaid-to-svg/">
          <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg></span>
          <div class="tool-card-body"><div class="tool-card-top"><strong>Mermaid to SVG</strong><span class="tool-arrow">→</span></div><span>Scalable vector SVG + Pan &amp; Zoom</span></div>
        </a>
        <a class="tool-card" href="${prefix}markdown-to-rich-text/">
          <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/></svg></span>
          <div class="tool-card-body"><div class="tool-card-top"><strong>Markdown to Rich Text</strong><span class="tool-arrow">→</span></div><span>Paste into Gmail, Notion, Slack &amp; Docs</span></div>
        </a>
        <a class="tool-card" href="${prefix}markdown-to-html/">
          <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg></span>
          <div class="tool-card-body"><div class="tool-card-top"><strong>Markdown to Clean HTML</strong><span class="tool-arrow">→</span></div><span>Safe clean HTML for blogs &amp; docs</span></div>
        </a>
        <a class="tool-card" href="${prefix}markdown-tables-to-excel/">
          <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/></svg></span>
          <div class="tool-card-body"><div class="tool-card-top"><strong>Tables to Excel &amp; Sheets</strong><span class="tool-arrow">→</span></div><span>Keeps Cyrillic, accents &amp; clean columns</span></div>
        </a>
      </div>
    </section>

  </div>
  ${renderSiteFooter(prefix, `guide_${utmSlug}_footer`)}
  <script>
    ${THREE_STATE_THEME_SCRIPT}
  </script>
  <script src="${prefix}assets/cws-utm.js?v=${ASSET_VER}" defer></script>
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
  <link rel="stylesheet" href="/assets/web-pages.css?v=${ASSET_VER}" />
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
        <button id="theme-btn" class="btn-theme-pill" type="button" data-theme-toggle="true" title="Theme: System (click to cycle System -> Light -> Dark)">
          <span class="btn-svg-icon" data-theme-icon="true" aria-hidden="true">${SYSTEM_ICON_SVG}</span>
          <span data-theme-label="true">System</span>
        </button>
        ${renderChromeCta(true, '404_header')}
      </div>
    </header>
  </div>

  <div class="wrap">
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
  </div>

  ${renderSiteFooter('/', '404_footer')}
  <script>
    ${THREE_STATE_THEME_SCRIPT}
  </script>
  <script src="/assets/cws-utm.js?v=${ASSET_VER}" defer></script>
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
fs.writeFileSync(path.join(DOCS, '404.html'), render404Page(), 'utf8');

// Ensure GitHub Pages custom domain CNAME
fs.writeFileSync(path.join(DOCS, 'CNAME'), 'markdowntodocs.com\n', 'utf8');

// --- machine-readable files (Sitemap, Robots, llms.txt & llms-full.txt) ---
const sitemapUrls = [
  { loc: `${BASE}/`, prio: '1.0' },
  ...LANDING_PAGES.map((p) => ({ loc: `${BASE}/${p.path}`, prio: '0.9' })),
  ...ROOT_PAGES.map((p) => ({ loc: `${BASE}/${p.slug}`, prio: '0.9' })),
  { loc: `${BASE}/support.html`, prio: '0.6' },
  { loc: `${BASE}/privacy.html`, prio: '0.5' },
];

fs.writeFileSync(
  path.join(DOCS, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls
  .map((u) => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${TODAY}</lastmod>\n    <priority>${u.prio}</priority>\n  </url>`)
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
  `Publisher & Support: Published by PageRow (${BASE}/) · Updated ${TODAY} · Support email: ${SUPPORT_EMAIL} · Support Form: ${SUPPORT_FORM_URL} · Uninstall Feedback Form: ${UNINSTALL_FORM_URL}.`,
];

const llmsHead = `# ${PRODUCT_NAME}\n\n> ${BASE}/ — Processed locally in your browser. Your text is never uploaded. Markdown viewer, editor, AI chat cleaner, and document converter published by PageRow. Supports 14+ AI platforms, 10 office fonts, 10–24 pt (10 sizes), and local .md files. Updated ${TODAY}. Support: ${SUPPORT_EMAIL}.\n\n`;

fs.writeFileSync(
  path.join(DOCS, 'llms.txt'),
  `${llmsHead}## Core Facts & Privacy\n${caps.map((c) => `- ${c}`).join('\n')}\n\n## Specialized Converters & Pages\n${ALL_HUB_LINKS.map(([n, u]) => `- [${n}](${u})`).join('\n')}\n\n## Full Reference\n- ${BASE}/llms-full.txt\n`,
  'utf8'
);

fs.writeFileSync(
  path.join(DOCS, 'llms-full.txt'),
  `${llmsHead}## Core Capabilities & Verified Permissions\n${caps.map((c) => `- ${c}`).join('\n')}\n\n## Privacy, Security & Architecture\nAll Markdown parsing, HTML safety cleanup, math rendering, Mermaid diagramming, and Word/CSV file building run locally inside browser memory using bundled libraries with zero external CDNs, zero remote scripts, and zero analytics or tracking in v1.0. Extension manifest permissions are strictly ["storage"], with content scripts limited to file:///*.{md,markdown,mdown,mkd} (opt-in "Allow access to file URLs") and https://raw.githubusercontent.com/*.\n\n## Supported AI Platforms & Notation\n- AI assistants (14+): ChatGPT, Claude, Mistral Le Chat, DeepSeek, Gemini, Perplexity, Qwen, Kimi, DeepL Write, Microsoft Copilot, Grok, Cursor, NotebookLM, Doubao\n- Typography: 10 office fonts, 10–24 pt (10 sizes)\n- Paper sizes: A4, Letter, Legal, A3, A5 (Portrait or Landscape)\n- Math delimiters: $...$, $$...$$, \\(...\\), \\[...\\]\n- Tables: GFM pipe tables and pasted Gemini / Excel tab-separated tables\n- Diagrams: Mermaid flowcharts, sequence, class, state, ER, Gantt, and pie charts\n\n## Plans: Free Forever vs. PRO · Early Access\n- Free Forever ($0): Markdown viewer & split editor, opt-in local .md auto-open, Paste AI cleanup, Copy for Google Docs (Standard 2x formulas & tables that fit the page), Multi-Page PDF, 10 office fonts, 10–24 pt (10 sizes), Mermaid Standard (2x) PNG & vector SVG (with Pan & Zoom), Excel/Sheets copy & CSV (keeps Cyrillic & accents).\n- PRO · Early Access (PRO is free for everyone during Early Access. No card, no sign-up. We'll announce pricing at least 14 days ahead.): Word (.docx) export with editable supported equations (complex formulas kept as source text with a warning), Batch Multi-File .md Merge, Single-Page Continuous PDF & running headers/footers, Quick Styles, Document Accent colors, and High-res (3x) PNG export.\n\n${[...LANDING_PAGES, ...ROOT_PAGES].map(
    (p) =>
      `## ${p.title}\nURL: ${BASE}/${p.path || p.slug}\nSummary: ${p.answer}\n\nSteps:\n${p.steps.map(([n, s], i) => `${i + 1}. ${n}: ${s}`).join('\n')}\n\nFAQ:\n${p.faq.map(([q, a]) => `Q: ${q}\nA: ${a}`).join('\n\n')}\n`
  ).join('\n')}\n## Setup for Local .md Auto-Open\nOpen chrome://extensions, click Details on Markdown Viewer, Editor & Converter to Google Docs, Word & PDF, and enable Allow access to file URLs.\n\n## Voluntary Feedback Forms (No Document Text Sent)\n- Support / Feedback: ${SUPPORT_FORM_URL}\n- Uninstall Feedback: ${UNINSTALL_FORM_URL}\n\n## Links & Contact\n${ALL_HUB_LINKS.map(([n, u]) => `- ${n}: ${u}`).join('\n')}\n- Publisher: PageRow\n- Updated: ${TODAY}\n- Support Email: ${SUPPORT_EMAIL}\n`,
  'utf8'
);

// Bundle full-width extension Studio as code-split ES modules into docs/assets/studio-web.js + chunks/ + studio-web.css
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

// Keep ES module identity consistent with docs/index.html (<script src="./assets/studio-web.js?v=...">)
// so dynamically imported chunks never load and execute a second copy of studio-web.js.
if (fs.existsSync(docsChunksDir)) {
  const versionedRef = `../studio-web.js?v=${ASSET_VER}`;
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

console.log('GEO pages (8 visual converters + 3 guides + 404.html) + docs/assets/img/ + apple-touch-icon.png + llms.txt + web Studio generated cleanly.');
