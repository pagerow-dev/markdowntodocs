// Generates the multi-page GEO hub in docs/ (8 thematic landing pages + 3 workflow guides),
// renders apple-touch-icon.png from favicon.svg, updates llms.txt / llms-full.txt / sitemap.xml / robots.txt,
// and bundles the full-width Live Studio into docs/assets/studio-web.js + studio-web.css.
// Not part of the Chrome extension dist/ build.
// Usage: node scripts/build-geo-pages.mjs
import fs from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { build as viteBuild } from 'vite';

const ROOT = process.cwd();
const DOCS = path.join(ROOT, 'docs');
const DOCS_ASSETS = path.join(DOCS, 'assets');
const BASE = 'https://markdowntodocs.com';
const SUPPORT_EMAIL = 'support@markdowntodocs.com';
const SUPPORT_FORM_URL = 'https://forms.gle/zqfSjAYLtBGDnu7j8';
const UNINSTALL_FORM_URL = 'https://forms.gle/gJb8syKJEdGC7fV6A';
const PRODUCT_NAME = 'Markdown Viewer, Editor & Converter to Google Docs, Word & PDF';
const extConfigSrc = fs.readFileSync(path.join(ROOT, 'src', 'config', 'extension.ts'), 'utf8');
const CWS_URL = (extConfigSrc.match(/export const CWS_EXTENSION_URL = '([^']*)';/) || [])[1] ?? '';
const CWS_COMING_SOON_MSG =
  (extConfigSrc.match(/export const CWS_COMING_SOON_MESSAGE =\s*'([^']*)';/) || [])[1] ??
  'Chrome Extension is in final Chrome Web Store review — use the full Live Studio right here on this page in the meantime.';
const TODAY = '2026-12-15';
const ASSET_VER = '20261215a';

const MINI_STUDIO_BADGE_HTML = `<span class="m-studio-badge" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg"><rect width="128" height="128" rx="26" fill="#C62828"/><path d="M14 98V30H33L46 60L59 30H78V98H62V58L46 90L30 58V98H14Z" fill="#FFFFFF"/><path d="M90 28H108V69H120L99 101L78 69H90V28Z" fill="#FFFFFF"/></svg></span>`;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const CHROME_ICON_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#EA4335" d="M12 2a10 10 0 0 1 8.66 5H12a5 5 0 0 0-4.33 2.5L4.34 3.74A9.97 9.97 0 0 1 12 2z"/>
            <path fill="#FBBC05" d="M20.66 7A10 10 0 0 1 12 22l4.33-7.5A5 5 0 0 0 12 7h8.66z"/>
            <path fill="#34A853" d="M12 22A10 10 0 0 1 4.34 3.74L7.67 9.5A5 5 0 0 0 16.33 14.5L12 22z"/>
            <circle cx="12" cy="12" r="4.2" fill="#FFFFFF"/>
            <circle cx="12" cy="12" r="3.2" fill="#4285F4"/>
          </svg>`;

const SYSTEM_ICON_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>`;

function renderChromeCta(withShortLabel) {
  if (CWS_URL) {
    return `<a class="btn btn-sm btn-chrome" data-cws-cta="true" href="${esc(CWS_URL)}" target="_blank" rel="noopener noreferrer" title="Install from Chrome Web Store">${CHROME_ICON_SVG}<span class="chrome-cta-full">Get Chrome Extension</span>${withShortLabel ? '<span class="chrome-cta-short" aria-hidden="true">Get Extension</span>' : ''}</a>`;
  }
  return `<a class="btn btn-sm btn-chrome" data-cws-cta="true" href="/#live-studio" title="${esc(CWS_COMING_SOON_MSG)}">${CHROME_ICON_SVG}<span class="chrome-cta-full">Chrome Extension · Coming Soon</span>${withShortLabel ? '<span class="chrome-cta-short" aria-hidden="true">Coming Soon</span>' : ''}</a>`;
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
      var cwsUrl=${JSON.stringify(CWS_URL)};
      if(!cwsUrl){
        var cwsTimer=null;
        function showCwsToast(){
          var existing=document.getElementById('cws-coming-soon-toast');
          if(!existing){
            existing=document.createElement('div');
            existing.id='cws-coming-soon-toast';
            existing.className='cws-coming-soon-toast';
            existing.setAttribute('role','status');
            var msg=document.createElement('span');
            msg.textContent=${JSON.stringify(CWS_COMING_SOON_MSG)};
            var link=document.createElement('a');
            link.href='/#live-studio';
            link.className='cws-toast-link';
            link.textContent='Open Live Studio \\u2192';
            var close=document.createElement('button');
            close.type='button';
            close.className='cws-toast-close';
            close.setAttribute('aria-label','Close notice');
            close.textContent='\\u00d7';
            close.addEventListener('click',function(){existing.classList.add('is-hidden');});
            existing.appendChild(msg);
            existing.appendChild(link);
            existing.appendChild(close);
            document.body.appendChild(existing);
          }
          existing.classList.remove('is-hidden');
          if(cwsTimer)clearTimeout(cwsTimer);
          cwsTimer=setTimeout(function(){existing.classList.add('is-hidden');},7000);
        }
        document.querySelectorAll('[data-cws-cta]').forEach(function(cta){
          cta.addEventListener('click',function(e){
            e.preventDefault();
            showCwsToast();
          });
        });
      }
    })();`;

function renderSiteFooter(prefix) {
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
            100% local Markdown studio and AI chat formatter for Chrome and the web. Zero server uploads.
          </p>
          <div class="footer-chrome-wrap">
            ${renderChromeCta(false)}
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
        <span>© 2026 PageRow · markdowntodocs.com · 100% Client-Side Processing</span>
        <button id="footer-theme-btn" class="btn-theme-pill" type="button" data-theme-toggle="true" title="Theme: System (click to cycle System -> Light -> Dark)">
          <span class="btn-svg-icon" data-theme-icon="true" aria-hidden="true">${SYSTEM_ICON_SVG}</span>
          <span data-theme-label="true">System</span>
        </button>
      </div>
    </div>
  </footer>`;
}

fs.mkdirSync(DOCS_ASSETS, { recursive: true });
fs.copyFileSync(path.join(ROOT, 'src', 'styles', 'web-pages.css'), path.join(DOCS_ASSETS, 'web-pages.css'));
fs.copyFileSync(path.join(ROOT, 'src', 'styles', 'landing.css'), path.join(DOCS_ASSETS, 'landing.css'));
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
      return `<div class="ui-mock-sheet" aria-label="Native Word docx preview">
            <div class="mock-chrome-top">
              <span>Microsoft Word · Report.docx</span>
              <span class="mock-pill">Editable Math · Zero Cloud</span>
            </div>
            <div class="mock-divider-bottom">Header: Technical Brief · Page 1 of 2</div>
            <div class="mock-math-box"><em>E</em> ≤ ∑<sub>k=1..M</sub> α<sub>k</sub> · √Δ<sub>k</sub> <span class="mock-subtext">(Editable Word Equation)</span></div>
            <table class="mock-table">
              <thead><tr><th>Element</th><th>Word Result</th><th>Layout</th></tr></thead>
              <tbody>
                <tr><td>Math Equation</td><td>Native Word Equation</td><td>Full Width</td></tr>
                <tr><td>Table Columns</td><td>Balanced Widths</td><td>No Word Splits</td></tr>
              </tbody>
            </table>
          </div>`;
    case 'pdf':
      return `<div class="ui-mock-sheet" aria-label="Clean A4 PDF preview">
            <div class="mock-chrome-top">
              <span>A4 Portrait · Clean Print</span>
              <span class="mock-pill mock-pill-ruby">Symmetrical @page Margins · Zero Browser URLs</span>
            </div>
            <p class="mock-h2">Quarterly Architecture Review</p>
            <table class="mock-table">
              <thead><tr><th>Section</th><th>Pagination</th><th>Margins</th></tr></thead>
              <tbody>
                <tr><td>Overview</td><td>Multi-Page</td><td>25.4 mm (1.0")</td></tr>
                <tr><td>Metrics</td><td>Repeating thead</td><td>Zero URL footers</td></tr>
              </tbody>
            </table>
            <div class="mock-divider-top">Page 1 / 2</div>
          </div>`;
    case 'mermaid':
      return `<div class="ui-mock-sheet" aria-label="Rendered Mermaid vector diagram">
            <div class="mock-mermaid-wrap">
              <div class="mock-float-bar">Copy PNG · PNG · SVG</div>
              <svg viewBox="0 0 260 66" width="100%" height="58" role="img" aria-label="Mermaid diagram in ruby and slate palette">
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
              <span class="mock-pill">UTF-8 BOM CSV</span>
            </div>
            <table class="mock-excel-grid">
              <thead><tr><th class="mock-excel-rowhead"></th><th>A</th><th>B</th><th>C</th></tr></thead>
              <tbody>
                <tr><td class="mock-excel-rowhead">1</td><td class="mock-excel-active"><strong>Region</strong></td><td><strong>P50</strong></td><td><strong>Status</strong></td></tr>
                <tr><td class="mock-excel-rowhead">2</td><td>EU-Central</td><td>3.8 ms</td><td>Healthy</td></tr>
                <tr><td class="mock-excel-rowhead">3</td><td>US-East</td><td>5.1 ms</td><td>Healthy</td></tr>
              </tbody>
            </table>
          </div>`;
    case 'richtext':
      return `<div class="ui-mock-sheet" aria-label="Gmail and Notion Rich Text preview">
            <div class="mock-chrome-top">
              <span>Gmail / Notion Compose</span>
              <span class="mock-pill mock-pill-ruby">Clean Light Theme</span>
            </div>
            <p class="mock-h2">Weekly Product Update</p>
            <div class="mock-check-line">☑ Shipped 100% local Rich Text bridge</div>
            <div class="mock-check-line">☑ Zero dark chat background artifacts</div>
            <div class="mock-quote-line">Formatted lists, bold text, and tables paste cleanly.</div>
          </div>`;
    case 'html':
      return `<div class="ui-mock-sheet" aria-label="Clean HTML preview">
            <div class="mock-chrome-top">
              <span>Clean Safe HTML</span>
              <span class="mock-pill">Offline Ready</span>
            </div>
            <pre class="mock-code-hl"><span class="mock-tag">&lt;article&gt;</span>
  <span class="mock-tag">&lt;h1&gt;</span>Release Notes<span class="mock-tag">&lt;/h1&gt;</span>
  <span class="mock-tag">&lt;table</span> <span class="mock-attr">style</span>="width:100%"<span class="mock-tag">&gt;</span>
    <span class="mock-tag">&lt;colgroup&gt;&lt;col</span> <span class="mock-attr">style</span>="width:40%"<span class="mock-tag">&gt;</span>...
<span class="mock-tag">&lt;/article&gt;</span></pre>
          </div>`;
    case 'gdocs':
    default:
      return `<div class="ui-mock-sheet" aria-label="Google Docs output mockup">
            <div class="mock-chrome-top">
              <span>Google Docs · Untitled</span>
              <span class="mock-pill mock-pill-ruby">3x Retina PNG · Zero OAuth</span>
            </div>
            <p class="mock-h2">Findings &amp; Throughput</p>
            <div class="mock-math-box"><em>α</em> = 1 / √(1 − <em>v</em>² / <em>c</em>²)</div>
            <table class="mock-table">
              <thead><tr><th>Cluster</th><th>P95</th><th>QPS</th></tr></thead>
              <tbody>
                <tr><td>EU-Central</td><td>11 ms</td><td>14.2k</td></tr>
                <tr><td>US-East</td><td>13 ms</td><td>18.6k</td></tr>
              </tbody>
            </table>
          </div>`;
  }
}

const ROOT_PAGES = [
  {
    slug: 'chatgpt-to-google-docs.html',
    name: 'ChatGPT & AI Chats to Google Docs',
    demoKey: 'google-docs',
    previewType: 'gdocs',
    seoTitle: 'ChatGPT & AI Chats to Google Docs | markdowntodocs.com',
    title: 'ChatGPT, Claude, Gemini, Mistral & Perplexity to Google Docs with Formulas',
    desc: 'Copy ChatGPT, Claude, Gemini, DeepSeek, Mistral, and Perplexity answers into Google Docs with balanced tables, headings, and crisp 3x PNG math locally.',
    h1: 'Move ChatGPT, Claude, Gemini, Mistral &amp; Perplexity answers into Google Docs',
    answer: 'Paste any AI response into Live Studio, click Paste AI to remove citation markers automatically, and press Copy for Google Docs / Word. Headings, lists, balanced tables, and math equations arrive in Google Docs crisp and clean — zero Google Drive login or file uploads.',
    beforeTitle: 'Raw AI Clipboard (ChatGPT / Mistral / Gemini)',
    beforeCode: 'Summary :chatgpt-content-reference{index="1"}\nDownload [Spec](sandbox:/mnt/data/spec.pdf)\n$$\\alpha = \\frac{1}{\\sqrt{1 - v^2/c^2}}$$\n| Cluster | P95 | QPS |',
    steps: [
      ['Open Live Studio', 'Paste your AI response (or open a .md file) in the split-screen editor.'],
      ['Auto-clean clutter', 'Citation tags, broken file links, messy tables, and Mermaid syntax quirks are repaired locally.'],
      ['Copy for Google Docs / Word', 'One click copies clean formatted headings, sharp equation images, and balanced tables straight to your clipboard.'],
      ['Paste in Docs', 'Press Ctrl+V or Cmd+V. Everything lands formatted cleanly without raw # or ** symbols.'],
    ],
    table: {
      head: ['Capability', 'markdowntodocs.com (100% Local)', 'Native Google Docs Markdown'],
      rows: [
        ['LaTeX & Word OMML Equations', '3x Retina PNG in Google Docs + editable OMML in Word', 'Leaves raw LaTeX syntax (\\frac{a}{b}) untouched'],
        ['Mermaid Diagrams (Flowchart, Sequence, Gantt, Pie)', 'Auto-repairs syntax & exports 2x PNG (White/Transparent) or SVG', 'Pastes raw ```mermaid source code'],
        ['ChatGPT / Mistral / DeepSeek / Perplexity Citations', 'Auto-cleans reference tokens & dead sandbox:/ links', 'Keeps broken markers and dead links'],
        ['100% Local Processing (GDPR-Friendly)', 'Runs purely in your browser with zero Drive/cloud uploads', 'Requires uploading/importing in Google Drive'],
      ],
    },
    extraTitle: 'Why not just native Google Docs Markdown?',
    faq: [
      ['How do I copy ChatGPT or Mistral output to Google Docs with formulas?', 'Paste the answer into Live Studio at markdowntodocs.com and press Copy for Google Docs / Word. Each equation is rendered locally and pasted as a 3x Retina PNG, so it stays sharp when zoomed.'],
      ['Does it work for Claude, Gemini, DeepSeek, Mistral Le Chat and DeepL Write?', 'Yes. The cleaner strips citation markers and normalizes markdown syntax from ChatGPT, Claude, Gemini, DeepSeek, Mistral (Le Chat), DeepL Write, Perplexity, Qwen and Copilot.'],
      ['Why do tables break when I paste straight from a chat?', 'Chats copy raw pipe characters or tab-separated snippets. Live Studio converts GFM and TSV tables into proportional HTML tables with explicit colgroup widths and word-break: normal.'],
      ['Can I paste markdown into Google Docs without symbols like # and **?', 'Yes. Rich Text copy turns Markdown into formatted headings, bold text and lists, so no markup symbols remain.'],
      ['Does the text leave my computer?', 'No. Parsing, cleanup, equation rendering and copying all run inside the browser with zero network requests.'],
    ],
  },
  {
    slug: 'deepseek-kimi-to-word.html',
    name: 'DeepSeek, Kimi & Qwen to Word',
    demoKey: 'word',
    previewType: 'word',
    seoTitle: 'DeepSeek, Kimi & Qwen to Word DOCX | markdowntodocs.com',
    title: 'DeepSeek, Kimi, Mistral & Qwen to Word: Editable Math & Landscape Tables',
    desc: 'Convert DeepSeek, Kimi, Mistral, and Qwen answers to Word (.docx) locally with editable native Word equations and landscape tables without broken words.',
    h1: 'DeepSeek, Kimi &amp; Qwen to Word: native equations and clean tables',
    answer: 'Paste DeepSeek, Kimi, Mistral, or Qwen output into Live Studio and click Download Word (.docx). Math formulas become editable equations inside Microsoft Word, while wide tables export with balanced columns that match your page orientation.',
    beforeTitle: 'DeepSeek / Kimi Math Output',
    beforeCode: '\\[\nE \\le \\sum_{k=1}^{M} \\alpha_k \\cdot \\sqrt{\\Delta_k}\n\\]\n| Element | Width |\n|---|---|',
    steps: [
      ['Paste the answer', 'Both bracket math and dollar math are recognized automatically alongside tables and code.'],
      ['Check the preview', 'Equations and balanced tables render live side by side with synced scrolling.'],
      ['Pick orientation', 'Choose Landscape for wide tables or Portrait for text-heavy notes in Page & PDF ▾.'],
      ['Download .docx', 'Your Word document saves locally right away — with formulas you can click and edit in Word.'],
    ],
    table: {
      head: ['Element in the answer', 'Result in Word', 'Editable'],
      rows: [
        ['Display formula in \\[...\\]', 'Native centered Word equation', 'Yes'],
        ['Inline formula in \\(...\\)', 'Inline editable Word equation', 'Yes'],
        ['Markdown table', 'Balanced table columns without mid-word breaks', 'Yes'],
        ['Code block', 'Monospace block with light shading', 'Yes'],
      ],
    },
    faq: [
      ['How do I convert a DeepSeek answer to Word with formulas?', 'Paste it into Live Studio at markdowntodocs.com and click Download Word (.docx). Formulas become editable native Word equations rather than flat screenshots.'],
      ['Does Kimi, Mistral or Qwen output work the same way?', 'Yes. All math notations and tables convert cleanly into real Word documents.'],
      ['How do I keep a wide table readable in Word?', 'Select Landscape before downloading. Column widths adapt automatically to the wider printable area.'],
      ['Can I merge several answers into one Word file?', 'Yes. Use Merge .md Files right in Live Studio to join multiple documents with page breaks and a shared header or footer.'],
      ['Is anything sent to an external server?', 'No. Your Word file is built completely locally inside your browser.'],
    ],
  },
  {
    slug: 'offline-markdown-to-pdf.html',
    name: 'Offline Markdown to PDF',
    demoKey: 'pdf',
    previewType: 'pdf',
    seoTitle: 'Offline Markdown to PDF — No Upload | markdowntodocs.com',
    title: 'Offline Markdown to PDF: Multi-Page and Single-Page, No Upload',
    desc: 'Print local .md files to Multi-Page or Single-Page Continuous PDF in Portrait or Landscape with clean margins, zero URL headers, and zero uploads.',
    h1: 'Offline Markdown to PDF: private, local, no upload',
    answer: 'Open any .md file in Chrome or Live Studio, choose Multi-Page for standard sheets or Single-Page Continuous for one continuous tall page, pick Portrait or Landscape, set margins, and save cleanly to PDF with zero URL headers or uploads.',
    beforeTitle: 'Local .md or AI Report',
    beforeCode: '# Quarterly Review\n- A4 / Letter / Legal / A3 / A5\n- Multi-Page or Single-Page\n- Zero browser URL headers',
    steps: [
      ['Open the file', 'Enable Allow access to file URLs once, then open any local .md file or drop it into Live Studio.'],
      ['Choose the PDF mode', 'Multi-Page follows paper size. Single-Page Continuous produces one tall page without breaks.'],
      ['Set layout', 'Portrait or Landscape, margins, font and optional running header/footer.'],
      ['Print to PDF', 'Use Download PDF (or Cmd/Ctrl+P) and save cleanly without browser URL headers.'],
    ],
    table: {
      head: ['Criterion', 'markdowntodocs.com (100% Local)', 'Typical cloud converter'],
      rows: [
        ['Where the file is processed', 'In your browser', 'On a remote server'],
        ['Upload required', 'No', 'Yes'],
        ['Works without internet', 'Yes, after install', 'No'],
        ['Single-Page Continuous PDF', 'Yes', 'Rarely'],
        ['Formulas', 'Rendered locally with KaTeX', 'Depends on the service'],
        ['Account or login', 'None', 'Often required for larger files'],
      ],
    },
    faq: [
      ['How do I convert markdown to PDF without uploading the file?', 'Use Live Studio at markdowntodocs.com or the Chrome extension locally. It renders the file in the browser and prints through an isolated @page frame.'],
      ['How do I export a long ChatGPT chat to PDF without broken tables or page cuts?', 'Click Paste AI in Live Studio to clean citation markers and repair Mermaid charts, select Single-Page Continuous under Page & PDF ▾, and click Download PDF. The entire chat exports locally as one continuous PDF with zero browser URL headers.'],
      ['What is Single-Page Continuous PDF?', 'The whole document is placed on one tall page without page breaks, ideal for wide diagrams and screen reading.'],
      ['Can I print Landscape?', 'Yes. Orientation and margins are adjustable in both PDF modes.'],
      ['Does it work offline?', 'Yes. All libraries are bundled, so conversion works offline.'],
      ['How do I combine several .md files into one PDF?', 'Use Merge .md Files, order the documents, then print the merged result.'],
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
    desc: 'Convert Markdown and AI chats from ChatGPT, Claude, Gemini, DeepSeek, and Mistral into clean Google Docs locally with balanced tables and math formulas.',
    h1: 'Markdown to Google Docs converter',
    answer: 'Turn Markdown and AI chats from ChatGPT, Claude, Gemini, DeepSeek, and Mistral into formatted Google Docs in 1 click. Headings, checklists, balanced tables, and equations paste crisply with zero Google Drive permissions and zero server uploads.',
    beforeTitle: 'ChatGPT / Claude / Mistral Markdown',
    beforeCode: '## Findings :contentReference[oaicite:0]{index=0}\n$$\\alpha = \\frac{1}{\\sqrt{1 - v^2/c^2}}$$\n| Cluster | P95 | QPS |\n|---|---|---|',
    steps: [
      ['Paste Markdown or AI output', 'Click Paste AI in Live Studio to strip citations, convert copied tables, and auto-repair Mermaid charts.'],
      ['Pick font & orientation', 'Choose Arial, Calibri, Times New Roman, or Georgia and Portrait or Landscape.'],
      ['Copy for Google Docs / Word', 'Copies clean Rich Text, proportional tables, and crisp math formulas straight to your clipboard.'],
      ['Paste into docs.new', 'Press Cmd+V or Ctrl+V in Google Docs. In Landscape mode, set File → Page setup → Landscape first.'],
    ],
    table: {
      head: ['Feature', 'Live Studio', 'Plain Copy & Paste'],
      rows: [
        ['Headings, Lists, Checklists', 'Formatted Google Docs styles', 'Raw # and ** symbols'],
        ['Readable Tables', 'Balanced columns that keep words intact', 'Broken pipes or squished columns'],
        ['Math & Diagrams', 'Crisp Retina images (White or Transparent)', 'Raw LaTeX and code blocks'],
      ],
    },
    faq: [
      ['Does it require Google Drive OAuth?', 'No. It uses your local browser clipboard only — zero Google Drive permissions needed.'],
      ['How do I paste wide tables cleanly?', 'Switch to Landscape, click Copy for Google Docs / Word, and set File → Page setup → Landscape in Google Docs before pasting.'],
      ['How are Markdown and LaTeX formulas ($...$, $$...$$, \\[...\\]) handled in Google Docs?', 'Every inline ($...$, \\(...\\)) and display ($$...$$, \\[...\\]) LaTeX formula is typeset locally and copied as a sharp 3x Retina PNG inside the Rich Text payload, so equations paste cleanly into Google Docs without leaving raw LaTeX syntax.'],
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
    desc: 'Export Markdown and DeepSeek, ChatGPT, or Mistral responses to Word (.docx) locally with editable math equations, balanced tables, and custom margins.',
    h1: 'Markdown to Word (.docx) with editable equations',
    answer: 'Create genuine Microsoft Word (.docx) files completely locally in your browser. Every math equation turns into an editable native Word equation, and every table gets balanced column widths matched to your chosen paper format and margins.',
    beforeTitle: 'Markdown + Math Source',
    beforeCode: '\\[ E \\le \\sum_{k=1}^{M} \\alpha_k \\sqrt{\\Delta_k} \\]\n| Element | Width |\n|---|---|',
    steps: [
      ['Load or paste Markdown', 'Supports tables, callouts, checklists, images, Mermaid charts, and math equations.'],
      ['Select paper & margins', 'Choose A4, Letter, Legal, A3, or A5 in Portrait or Landscape with Word-standard margins.'],
      ['Download Word (.docx)', 'Builds your finished .docx document right on your computer with zero cloud uploads.'],
    ],
    table: {
      head: ['Markdown Input', 'Word (.docx) Result', 'Compatibility'],
      rows: [
        ['Inline & display math', 'Editable native Word equations', 'Word, LibreOffice, Apple Pages'],
        ['Tables', 'Balanced column widths without word splitting', 'Word 2016+ & Office 365'],
        ['Mermaid Diagrams', 'High-resolution embedded PNG images', 'All Word & DOCX viewers'],
      ],
    },
    faq: [
      ['Are Word equations editable?', 'Yes. Live Studio saves real editable Microsoft Word equations rather than flat pictures.'],
      ['Which Markdown and LaTeX math delimiters convert into native Word equations?', 'Live Studio automatically converts inline $...$ and \\(...\\) as well as display $$...$$ and \\[...\\] LaTeX formulas into editable Microsoft Word OMML equations, while keeping currency like $100 and code blocks untouched.'],
      ['Are table words broken in the middle?', 'No. Columns automatically balance to text length and wrap whole words cleanly between spaces.'],
    ],
  },
  {
    slug: 'markdown-to-pdf/index.html',
    path: 'markdown-to-pdf/',
    name: 'Markdown to PDF',
    demoKey: 'pdf',
    previewType: 'pdf',
    seoTitle: 'Offline Markdown to PDF Converter | markdowntodocs.com',
    title: 'Markdown to PDF Offline — Portrait, Landscape, Zero URL Headers',
    desc: 'Convert Markdown to clean Multi-Page or Single-Page Continuous PDF locally with exact @page margins, Portrait or Landscape layout, and zero URL headers.',
    h1: 'Markdown to PDF — multi-page &amp; single-page',
    answer: 'Print through an isolated CSS Paged Media `@page` iframe with exact paper dimensions (A4, Letter, Legal, A3, A5) and zero browser URL headers or footers. Tables repeat headers cleanly across pages without splitting words mid-word.',
    beforeTitle: 'Studio Layout Settings',
    beforeCode: 'Paper: A4 / Letter · Orientation: Portrait / Landscape\nPDF Mode: Multi-Page or Single-Page\nMargins: Normal (25.4 mm)',
    steps: [
      ['Choose PDF Mode', 'Pick Multi-Page for standard sheets or Single-Page Continuous for tall dashboards.'],
      ['Adjust Zoom & Margins', 'Inspect with - Auto + zoom, set Normal/Narrow/Wide/Borderless margins.'],
      ['Download PDF', 'Save directly from Chrome Print dialog with 100% local rendering and zero URL headers.'],
    ],
    table: {
      head: ['PDF Option', 'Supported Values', 'Behavior'],
      rows: [
        ['Paper Sizes', 'A4, Letter, Legal, A3, A5', 'Auto-detects Letter vs A4 by region'],
        ['Pagination', 'Multi-Page or Single-Page', 'Zero awkward mid-row table breaks'],
        ['Headers & Footers', 'Optional Title & Page X / Y', 'Zero chrome-extension:// URLs'],
      ],
    },
    faq: [
      ['How can I save a long ChatGPT conversation to PDF without cut-off tables or diagrams?', 'Paste the conversation into Live Studio using Paste AI, open Page & PDF ▾, and switch PDF Mode to Single-Page Continuous (or Landscape for wide tables). Everything exports cleanly in one uninterrupted PDF without slicing Mermaid charts or code blocks across page breaks.'],
      ['Why do other web converters shrink PDFs?', 'They fail to reset flex/overflow containers in @media print. Live Studio prints from a clean block-level document frame.'],
      ['Can I export Landscape PDFs?', 'Yes. Toggle Orientation to Landscape for wide tables and diagrams.'],
    ],
  },
  {
    slug: 'mermaid-to-png/index.html',
    path: 'mermaid-to-png/',
    name: 'Mermaid to PNG (2x)',
    demoKey: 'mermaid',
    previewType: 'mermaid',
    seoTitle: 'Mermaid to PNG Converter (2x Retina) | markdowntodocs.com',
    title: 'Mermaid to PNG Converter (2x Retina, White or Transparent)',
    desc: 'Auto-repair AI Mermaid syntax and export flowcharts, sequence, Gantt, and pie charts as crisp 2x Retina PNG with White or Transparent background.',
    h1: 'Mermaid to 2x Retina PNG (white or transparent)',
    answer: 'Hover over any Mermaid diagram in Live Studio to copy or download a 2x Retina PNG with either an opaque White (`#FFFFFF`) or Transparent alpha background. Unquoted parentheses and syntax quirks from AI chats are auto-repaired locally.',
    beforeTitle: 'Broken AI Mermaid Block',
    beforeCode: 'flowchart LR\n  A[Step (v2)] → B(Parse (UTF-8))\n  B --> C{Export?}',
    steps: [
      ['Paste ```mermaid code', 'Paste AI output directly; Paste AI auto-quotes tricky labels in [...], (...), and {...}.'],
      ['Hover the diagram', 'A compact toolbar appears with Copy PNG, PNG, SVG, Zoom, and White/Transparent toggle.'],
      ['Copy or Download PNG', 'Exports crisp 2x Retina PNG locally via HTML5 Canvas.'],
    ],
    table: {
      head: ['Option', 'Details', 'Use Case'],
      rows: [
        ['White Background', 'Opaque #FFFFFF 2x Retina PNG', 'Slides, Word, PDFs, email'],
        ['Transparent Background', 'Alpha-transparent 2x Retina PNG', 'Dark/light decks & Notion'],
        ['Auto-Repair', 'Fixes unquoted parens, curly quotes, arrows', 'ChatGPT / DeepSeek / Mistral / Claude'],
      ],
    },
    faq: [
      ['How does Mermaid auto-repair work?', 'It quotes node labels containing unescaped parentheses or colons, normalizes Unicode arrows, and balances subgraph blocks.'],
      ['Are diagrams sent to a Mermaid server?', 'Never. Mermaid v12 renders SVG locally and Canvas rasterizes it inside your browser.'],
    ],
  },
  {
    slug: 'mermaid-to-svg/index.html',
    path: 'mermaid-to-svg/',
    name: 'Mermaid to SVG',
    demoKey: 'mermaid-svg',
    previewType: 'mermaid',
    seoTitle: 'Mermaid to SVG + Pan & Zoom Viewer | markdowntodocs.com',
    title: 'Mermaid to SVG Vector Converter + Pan & Zoom Viewer',
    desc: 'Render Mermaid diagrams locally, inspect dense architecture graphs in a Pan & Zoom modal, and download clean scalable vector SVG files in one click.',
    h1: 'Mermaid to scalable SVG + pan &amp; zoom',
    answer: 'Render Mermaid blocks locally into clean vector SVG with normalized `viewBox`, `xmlns`, and explicit dimensions. Click Zoom to inspect large architecture charts with 0.3x–4x mouse-wheel zoom and drag panning, or click SVG to download.',
    beforeTitle: 'Mermaid Sequence / Architecture Source',
    beforeCode: 'flowchart LR\n  A[Step (v2)] --> B[Parse]\n  B --> C[Export SVG]',
    steps: [
      ['Render any Mermaid block', 'Supports flowcharts, sequence diagrams, class, state, ER, Gantt, and pie charts.'],
      ['Click Zoom on hover', 'Inspect dense diagrams fullscreen with scroll-wheel zoom and pointer drag panning.'],
      ['Click SVG', 'Downloads normalized standalone .svg ready for Figma, Illustrator, or web docs.'],
    ],
    table: {
      head: ['SVG Capability', 'Included Locally', 'Notes'],
      rows: [
        ['Normalized SVG attributes', 'Yes', 'Explicit width, height & xmlns'],
        ['Pan & Zoom Inspector', 'Yes', '0.3x–4x wheel zoom & drag pan'],
        ['100% Offline Rendering', 'Yes', 'Zero mermaid.ink server calls'],
      ],
    },
    faq: [
      ['Can I inspect huge diagrams before exporting?', 'Yes. Click Zoom in the diagram hover bar to open the interactive Pan & Zoom modal.'],
      ['Can I also export PNG from the Zoom modal?', 'Yes. Both 2x PNG and SVG downloads are available inside the modal.'],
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
    desc: 'Copy formatted Rich Text from Markdown and AI chats into Gmail, Notion, Confluence, Slack, Google Docs, and Word with zero dark backgrounds or raw symbols.',
    h1: 'Markdown to rich text for Gmail, Notion &amp; Slack',
    answer: 'Copy crisp formatted text straight to your clipboard — stripping dark AI chat backgrounds and raw ** or ### symbols so pasting into Gmail, Notion, Confluence, Slack, Google Docs, or Word keeps headings, checklists, callouts, and tables clean.',
    beforeTitle: 'Markdown / AI Chat Output',
    beforeCode: '# Weekly Update\n- [x] Local Rich Text bridge\n> Clean headings, lists & quotes',
    steps: [
      ['Click Paste AI', 'Automatically strips ChatGPT, Claude, Gemini, DeepSeek, Mistral, and Perplexity reference tags.'],
      ['Verify Outline & Preview', 'Jump between headings using Outline ▾ and check formatting live.'],
      ['Copy for Google Docs / Word', 'Paste into Gmail, Notion, Confluence, Slack, Docs, or Word with Cmd+V / Ctrl+V.'],
    ],
    table: {
      head: ['Target App', 'Rich Text Behavior', 'Extra Cleanup'],
      rows: [
        ['Gmail & Slack', 'Clean headings, lists, bold, links & code', 'Strips dark chat backgrounds'],
        ['Notion & Confluence', 'Structured headings, checklists & tables', 'Zero ** or ### clutter'],
        ['Google Docs & Word', 'Proportional tables & Retina PNG math', 'Sanitized & office-ready'],
      ],
    },
    faq: [
      ['Does it strip dark-mode chat bubble backgrounds?', 'Yes. It builds fresh light-document inline HTML styles ready for email and team wikis.'],
      ['Are checkboxes preserved?', 'Yes. Task lists convert cleanly for pasting.'],
    ],
  },
  {
    slug: 'markdown-to-html/index.html',
    path: 'markdown-to-html/',
    name: 'Markdown to Clean HTML',
    demoKey: 'html',
    previewType: 'html',
    seoTitle: 'Markdown to Clean HTML Converter | markdowntodocs.com',
    title: 'Markdown to Clean HTML & Standalone .html File',
    desc: 'Generate sanitized semantic HTML snippets or self-contained standalone .html documents with proportional tables and embedded Mermaid SVGs offline.',
    h1: 'Markdown to clean semantic HTML',
    answer: 'Convert Markdown into clean, safe HTML with balanced tables, crisp equations, and inline vector Mermaid diagrams — ready for blogs, newsletters, help centers, or standalone offline .html files with zero external scripts.',
    beforeTitle: 'Markdown Source',
    beforeCode: '# Release Notes\n| Module | Status |\n|---|---|\n| HTML Export | Safe & Clean |',
    steps: [
      ['Author or paste Markdown', 'Preview headings, balanced tables, math, and Mermaid diagrams live in Live Studio.'],
      ['Inspect Clean Output', 'Verify Outline, typography, and table column proportions in real time.'],
      ['Export & Reuse', 'Copy formatted HTML in 1 click or print/save cleanly offline.'],
    ],
    table: {
      head: ['HTML Capability', 'Behavior', 'Best For'],
      rows: [
        ['Automatic Safety Cleanup', 'Removes unsafe scripts and clutter', 'CMS, blogs, knowledge bases'],
        ['Balanced Tables', 'Explicit column proportions + clean wrapping', 'Responsive documentation'],
        ['Zero External Scripts', 'Self-contained equations & diagrams', 'Offline archiving & emails'],
      ],
    },
    faq: [
      ['Does generated HTML load any external fonts or CDNs?', 'No. All rendered equations and diagrams are self-contained and work offline.'],
      ['Is the exported HTML clean and compatible with static parsers and AI crawlers?', 'Yes. Live Studio produces semantic HTML (h1–h6 headings, proportional colgroup tables, lists, and code blocks) sanitized with strict DOMPurify rules and zero inline scripts, trackers, or external CDNs, so it stays cleanly readable by browsers, CMS importers, and AI crawlers.'],
      ['Is unsafe HTML cleaned automatically?', 'Yes. Potentially harmful scripts and attributes are stripped automatically in the browser.'],
    ],
  },
  {
    slug: 'markdown-tables-to-excel/index.html',
    path: 'markdown-tables-to-excel/',
    name: 'Markdown Tables to Excel & Sheets',
    demoKey: 'tables',
    previewType: 'sheets',
    seoTitle: 'Markdown Tables to Excel & Sheets | markdowntodocs.com',
    title: 'Markdown Tables to Excel, Google Sheets & UTF-8 CSV — 1-Click Copy',
    desc: 'Copy Markdown and AI chat tables (GFM or TSV) directly into Microsoft Excel and Google Sheets in 1 click, or download UTF-8 BOM CSV files locally.',
    h1: 'Markdown tables to Excel, Sheets &amp; UTF-8 CSV',
    answer: 'Hover over any table in Live Studio to access the floating export bar: click Copy for Sheets / Excel to copy tab-separated + HTML table data directly into Excel or Google Sheets with intact columns, or click CSV to download a UTF-8 BOM `.csv` file.',
    beforeTitle: 'GFM Pipe Table or AI TSV',
    beforeCode: '| Region | P50 | Status |\n|---|---|---|\n| EU-Central | 3.8ms | Healthy |\n| US-East | 5.1ms | Healthy |',
    steps: [
      ['Paste Markdown or AI table', 'Paste GFM pipe tables or raw TSV directly using Paste AI in Live Studio.'],
      ['Hover the rendered table', 'A clean toolbar appears right above the table with Copy for Sheets / Excel and CSV.'],
      ['Paste or Download', 'Paste with Cmd+V / Ctrl+V into Excel or Google Sheets, or open the downloaded UTF-8 BOM .csv file.'],
    ],
    table: {
      head: ['Export Action', 'Format Written', 'Why It Matters'],
      rows: [
        ['Copy for Sheets / Excel', 'TSV (text/plain) + HTML (text/html)', 'Splits columns into real spreadsheet cells on paste'],
        ['CSV Download', 'UTF-8 with BOM (\\uFEFF) .csv', 'Preserves UTF-8 Cyrillic & European accents in Microsoft Excel'],
        ['Paste AI (TSV → Markdown)', 'Auto-converts tab-separated lines', 'Turns Gemini "Copy table" & Excel selections into valid GFM'],
      ],
    },
    faq: [
      ['How do I import a Markdown table into Excel or Google Sheets?', 'Paste your Markdown table into Live Studio, hover over the rendered table, and click Copy for Sheets / Excel (then press Cmd+V or Ctrl+V in Excel or Google Sheets), or click CSV to download a UTF-8 BOM .csv file that opens cleanly in Microsoft Excel without garbled characters.'],
      ['Why does downloading CSV include a UTF-8 BOM?', 'Microsoft Excel on Windows and macOS requires the UTF-8 Byte Order Mark (\\uFEFF) to detect non-ASCII characters (like Cyrillic, German umlauts, or French accents) automatically without garbled encoding.'],
      ['Can I convert a Gemini or Excel TSV copy back into a Markdown table?', 'Yes. Clicking Paste AI detects consecutive tab-separated rows outside code blocks and converts them into an escaped Markdown table automatically.'],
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
        ${renderChromeCta(true)}
      </div>`;

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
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
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="referrer" content="strict-origin-when-cross-origin" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; form-action 'self' https://forms.gle https://docs.google.com; base-uri 'self'; object-src 'none';" />
  <title>${esc(p.seoTitle || `${p.title} | markdowntodocs.com`)}</title>
  <meta name="description" content="${esc(p.desc)}" />
  <link rel="canonical" href="${url}" />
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
    </section>

    <section class="surface-card">
      <div class="seo-demo-grid">
        <div class="seo-demo-src">
          <span class="seo-demo-label">${esc(p.beforeTitle)}</span>
          <pre>${esc(p.beforeCode)}</pre>
        </div>
        ${renderVisualPreview(p.previewType)}
      </div>
      <div class="nav">
        <a class="btn btn-primary" href="${demoHref}"><span>Try This Workflow in</span> ${MINI_STUDIO_BADGE_HTML}<span>Live Studio →</span></a>
      </div>
    </section>

    <section class="section-block">
      <h2>Step by step</h2>
      <div class="steps-row">
        ${p.steps.map(([n, s], i) => `<div class="step-open"><strong>${i + 1}. ${esc(n)}</strong><p>${esc(s)}</p></div>`).join('\n        ')}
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
              `<details class="faq-item"${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><div class="faq-body">${esc(a)}</div></details>`
          )
          .join('\n        ')}
      </div>
    </section>

    <section class="section-block">
      <h2>Guides &amp; converters</h2>
      <div class="tools-grid">
        <a class="tool-card" href="${prefix}markdown-to-google-docs/">
          <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg></span>
          <div class="tool-card-body"><div class="tool-card-top"><strong>Markdown to Google Docs</strong><span class="tool-arrow">→</span></div><span>Rich Text + 3x Retina PNG equations</span></div>
        </a>
        <a class="tool-card" href="${prefix}markdown-to-word/">
          <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v16H4z"/><path d="M8 9l2 6 2-4 2 4 2-6"/></svg></span>
          <div class="tool-card-body"><div class="tool-card-top"><strong>Markdown to Word (.docx)</strong><span class="tool-arrow">→</span></div><span>Editable equations &amp; clean tables</span></div>
        </a>
        <a class="tool-card" href="${prefix}markdown-to-pdf/">
          <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg></span>
          <div class="tool-card-body"><div class="tool-card-top"><strong>Markdown to PDF</strong><span class="tool-arrow">→</span></div><span>Multi-Page &amp; Single-Page PDF</span></div>
        </a>
        <a class="tool-card" href="${prefix}mermaid-to-png/">
          <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></span>
          <div class="tool-card-body"><div class="tool-card-top"><strong>Mermaid to PNG (2x)</strong><span class="tool-arrow">→</span></div><span>White or Transparent background</span></div>
        </a>
        <a class="tool-card" href="${prefix}mermaid-to-svg/">
          <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg></span>
          <div class="tool-card-body"><div class="tool-card-top"><strong>Mermaid to SVG</strong><span class="tool-arrow">→</span></div><span>Vector SVG + Pan &amp; Zoom viewer</span></div>
        </a>
        <a class="tool-card" href="${prefix}markdown-to-rich-text/">
          <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/></svg></span>
          <div class="tool-card-body"><div class="tool-card-top"><strong>Markdown to Rich Text</strong><span class="tool-arrow">→</span></div><span>Paste into Gmail, Notion, Slack &amp; Docs</span></div>
        </a>
        <a class="tool-card" href="${prefix}markdown-to-html/">
          <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg></span>
          <div class="tool-card-body"><div class="tool-card-top"><strong>Markdown to Clean HTML</strong><span class="tool-arrow">→</span></div><span>Safe clean HTML &amp; offline files</span></div>
        </a>
        <a class="tool-card" href="${prefix}markdown-tables-to-excel/">
          <span class="tool-icon" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/></svg></span>
          <div class="tool-card-body"><div class="tool-card-top"><strong>Tables to Excel &amp; Sheets</strong><span class="tool-arrow">→</span></div><span>1-click Sheets copy &amp; UTF-8 CSV</span></div>
        </a>
      </div>
    </section>

  </div>
  ${renderSiteFooter(prefix)}
  <script>
    ${THREE_STATE_THEME_SCRIPT}
  </script>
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

// Ensure GitHub Pages custom domain CNAME
fs.writeFileSync(path.join(DOCS, 'CNAME'), 'markdowntodocs.com\n', 'utf8');

// --- machine-readable files (Sitemap, Robots, Super-GEO llms.txt & llms-full.txt) ---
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
  '100% local in-browser processing: Live Studio (https://markdowntodocs.com/) and the Chrome Manifest V3 extension run strictly in browser memory with zero file uploads, zero Google Drive OAuth, and zero analytics or tracking.',
  '14+ AI platforms supported: Cleans citation markers, reference tokens, broken sandbox:/ links, and tab-separated tables copied from ChatGPT, Claude, Mistral Le Chat, DeepSeek, Gemini, Perplexity, Qwen, Kimi, DeepL Write, Microsoft Copilot, Grok, Cursor, NotebookLM, and Doubao.',
  'Local .md & .markdown file auto-open: Double-click any local Markdown file in Chrome (after enabling Allow access to file URLs) to view a clean formatted page with a Rendered / Raw toggle.',
  'Markdown to Google Docs: ClipboardItem Rich Text transfer preserves headings, callouts, checklists, balanced column widths (12%–40% bounds with normal word wrapping), and crisp 2x/3x Retina PNG equations.',
  'Offline Word (.docx) export: Generates standard OOXML documents via fflate with native editable Word OMML equations (<m:oMath> and <m:oMathPara> in Cambria Math), matched paper dimensions, and fixed-layout column widths.',
  'Markdown to PDF: Prints via an isolated @page frame without chrome-extension:// or browser URL headers; supports Multi-Page and Single-Page Continuous modes, Portrait & Landscape orientation, and A4, Letter, Legal, A3, and A5 paper sizes.',
  'Mermaid diagrams (v12, strict security): Auto-repairs common AI syntax mistakes (unquoted parentheses, colons, arrows, unclosed subgraphs) and exports 2x Retina PNG (White or Transparent), normalized vector SVG, or interactive Pan & Zoom inspection.',
  'Excel, Google Sheets & Rich Text / HTML: 1-click Copy for Sheets / Excel or UTF-8 BOM CSV download directly from any table hover toolbar, clean light-mode Rich Text for Gmail, Notion, Confluence, and Slack, plus DOMPurify-sanitized HTML.',
  'Batch multi-file .md merge: Combine multiple .md or .txt files into a single document with custom ordering, optional filename headings, horizontal dividers, page breaks, and Word running headers/footers.',
  'Pricing & Early Access: Core Live Studio workflows (Markdown viewer, Paste AI, Google Docs Rich Text, Multi-Page PDF, Mermaid PNG/SVG, Excel/CSV) are Free Forever ($0). PRO features (native Word .docx, Batch Merge, Single-Page Continuous PDF & running headers/footers, Document Accent colors & Quick Styles) are unlocked free under PRO · Early Access.',
  `Publisher & Support: Published by PageRow (${BASE}/) · Support email: ${SUPPORT_EMAIL} · Support Form: ${SUPPORT_FORM_URL}.`,
];

const llmsHead = `# ${PRODUCT_NAME}\n\n> ${BASE}/ — 100% local Markdown viewer, editor, AI chat cleaner, and document converter published by PageRow. Runs locally in the browser and Chrome extension with zero server uploads. Supports 14+ AI platforms and local .md files. Support: ${SUPPORT_EMAIL}.\n\n`;

fs.writeFileSync(
  path.join(DOCS, 'llms.txt'),
  `${llmsHead}## Core Facts & Privacy\n${caps.map((c) => `- ${c}`).join('\n')}\n\n## Specialized Converters & Pages\n${ALL_HUB_LINKS.map(([n, u]) => `- [${n}](${u})`).join('\n')}\n\n## Full Reference\n- ${BASE}/llms-full.txt\n`,
  'utf8'
);

fs.writeFileSync(
  path.join(DOCS, 'llms-full.txt'),
  `${llmsHead}## Core Capabilities & Architecture\n${caps.map((c) => `- ${c}`).join('\n')}\n\n## Privacy, Security & Architecture\nAll Markdown parsing (marked), strict HTML sanitization (DOMPurify with forbidden tags/attributes and restricted URI schemes), math typesetting (KaTeX with trust: false), diagram rendering (Mermaid v12 with securityLevel: strict), and OOXML/XLSX ZIP assembly (fflate) run locally inside browser memory. Zero external requests carry user documents, prompts, or file paths.\n\n## Supported AI Platforms & Notation\n- AI assistants: ChatGPT, Claude, Mistral Le Chat, DeepSeek, Gemini, Perplexity, Qwen, Kimi, DeepL Write, Microsoft Copilot, Grok, Cursor, NotebookLM, Doubao\n- Math delimiters: $...$, $$...$$, \\(...\\), \\[...\\]\n- Tables: GFM pipe tables and pasted Gemini / Excel tab-separated tables\n- Diagrams: Mermaid flowcharts, sequence, class, state, ER, Gantt, and pie charts\n\n## Plans: Free Forever vs. PRO · Early Access\n- Free Forever ($0): Markdown viewer & split editor, local .md auto-open, Paste AI cleanup, Copy for Google Docs / Word (Rich Text + 3x Retina PNG equations), Multi-Page PDF & 10 office fonts, Mermaid 2x PNG/SVG, Excel/Sheets copy & UTF-8 BOM CSV.\n- PRO · Early Access (Unlocked Free): Native Word (.docx) export with editable OMML equations, Batch Multi-File .md Merge, Single-Page Continuous PDF & running headers/footers, Document Accent colors & Quick Styles.\n\n${[...LANDING_PAGES, ...ROOT_PAGES].map(
    (p) =>
      `## ${p.title}\nURL: ${BASE}/${p.path || p.slug}\nSummary: ${p.answer}\n\nSteps:\n${p.steps.map(([n, s], i) => `${i + 1}. ${n}: ${s}`).join('\n')}\n\nFAQ:\n${p.faq.map(([q, a]) => `Q: ${q}\nA: ${a}`).join('\n\n')}\n`
  ).join('\n')}\n## Setup for Local .md Auto-Open\nOpen chrome://extensions, click Details on Markdown Viewer, Editor & Converter to Google Docs, Word & PDF, and enable Allow access to file URLs.\n\n## Links & Contact\n${ALL_HUB_LINKS.map(([n, u]) => `- ${n}: ${u}`).join('\n')}\n- Publisher: PageRow\n- Support Email: ${SUPPORT_EMAIL}\n- Support Form: ${SUPPORT_FORM_URL}\n- Uninstall Feedback Form: ${UNINSTALL_FORM_URL}\n`,
  'utf8'
);

// Bundle full-width extension Studio into docs/assets/studio-web.js + studio-web.css
await viteBuild({
  root: ROOT,
  publicDir: false,
  build: {
    outDir: DOCS_ASSETS,
    emptyOutDir: false,
    minify: 'esbuild',
    sourcemap: false,
    cssCodeSplit: false,
    lib: {
      entry: path.join(ROOT, 'src', 'web-studio-entry.ts'),
      name: 'MarkdownDocsStudioWeb',
      formats: ['iife'],
      fileName: () => 'studio-web.js',
      cssFileName: 'studio-web',
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});

console.log('GEO pages (8 visual converters + 3 guides) + apple-touch-icon.png + llms.txt + web Studio generated cleanly.');
