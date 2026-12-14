// Generates the multi-page GEO hub in docs/ (including 7 landing pages) and bundles the live web converter for markdowntodocs.com.
// Not part of the Chrome extension dist/ build.
// Usage: node scripts/build-geo-pages.mjs
import fs from 'node:fs';
import path from 'node:path';
import { build as viteBuild } from 'vite';

const ROOT = process.cwd();
const DOCS = path.join(ROOT, 'docs');
const DOCS_ASSETS = path.join(DOCS, 'assets');
const BASE = 'https://markdowntodocs.com';
const SUPPORT_EMAIL = 'support@markdowntodocs.com';
const PRODUCT_NAME = 'Markdown Viewer, Editor & Converter to Google Docs, Word & PDF';
const CWS_URL = 'https://chromewebstore.google.com';
const TODAY = '2026-12-14';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

fs.mkdirSync(DOCS_ASSETS, { recursive: true });
fs.copyFileSync(path.join(ROOT, 'src', 'styles', 'web-pages.css'), path.join(DOCS_ASSETS, 'web-pages.css'));
const legacyWebConverter = path.join(DOCS_ASSETS, 'web-converter.js');
if (fs.existsSync(legacyWebConverter)) {
  fs.unlinkSync(legacyWebConverter);
}

const ROOT_PAGES = [
  {
    slug: 'chatgpt-to-google-docs.html',
    title: 'ChatGPT, Claude, Gemini & Perplexity to Google Docs with Formulas',
    desc: 'Copy ChatGPT, Claude, Gemini and Perplexity answers into Google Docs with tables, headings and 3x Retina PNG formulas. Runs 100% locally in Chrome.',
    h1: 'Move ChatGPT, Claude, Gemini &amp; Perplexity Answers into Google Docs',
    answer: 'Open the answer at markdowntodocs.com (or in the Chrome extension), strip citation artifacts automatically with Paste AI, then press Copy for Google Docs / Word. Headings, lists, proportional tables and every formula arrive in Docs as clean Rich Text with Retina PNG equations. Nothing is uploaded.',
    steps: [
      ['Open the local studio', 'Paste the AI answer (or open a .md file) in the split-screen editor.'],
      ['Auto-clean artifacts', 'Citation tokens, source markers, Mermaid parentheses, and broken sandbox links are repaired locally.'],
      ['Copy for Google Docs / Word', 'One click writes text/html and text/plain to the clipboard through the ClipboardItem API.'],
      ['Paste in Docs', 'Press Ctrl+V or Cmd+V. Formulas appear as sharp Retina PNG images, tables stay proportional.'],
    ],
    table: {
      head: ['Capability', 'markdowntodocs.com (100% Local)', 'Native Google Docs Markdown'],
      rows: [
        ['LaTeX & Word OMML Equations', 'Retina PNG in Google Docs + editable OMML in Word', 'Leaves raw LaTeX syntax (\\frac{a}{b}) untouched'],
        ['Mermaid Diagrams (Flowchart, Sequence, Gantt, Pie)', 'Auto-repairs syntax & exports 2x PNG (White/Transparent) or SVG', 'Pastes raw ```mermaid source code'],
        ['ChatGPT / DeepSeek / Kimi / Perplexity Citations', 'Auto-cleans reference tokens & dead sandbox:/ links', 'Keeps broken markers and dead links'],
        ['100% Local Processing (No Drive Upload)', 'Runs purely in your browser with zero uploads', 'Requires uploading/importing in Google Drive'],
      ],
    },
    extraTitle: 'Why not just native Google Docs Markdown?',
    faq: [
      ['How do I copy ChatGPT output to Google Docs with formulas?', 'Paste the answer into markdowntodocs.com and press Copy for Google Docs / Word. Each equation is rendered locally and pasted as a Retina PNG, so it stays sharp when zoomed.'],
      ['Does it work for Claude, Gemini and Perplexity?', 'Yes. The cleaner recognises citation and source markers from ChatGPT, Claude, Gemini, DeepSeek, Kimi, Perplexity, Qwen and Copilot.'],
      ['Why do tables break when I paste straight from a chat?', 'Chats copy raw pipe characters. Our converter transforms GFM tables into proportional HTML tables with explicit colgroup widths and word-break: normal before copying.'],
      ['Can I paste markdown into Google Docs without symbols like # and **?', 'Yes. The Rich Text copy turns Markdown into formatted headings, bold text and lists, so no markup symbols remain.'],
      ['Does the text leave my computer?', 'No. Parsing, cleanup, equation rendering and copying all run inside the browser with zero network requests.'],
    ],
  },
  {
    slug: 'deepseek-kimi-to-word.html',
    title: 'DeepSeek, Kimi & Qwen to Word: Formulas to OMML, Wide Tables to Landscape',
    desc: 'Convert DeepSeek, Kimi and Qwen answers to Word DOCX locally. Display math becomes native OMML equations and wide tables export with proportional DXA widths.',
    h1: 'DeepSeek, Kimi &amp; Qwen to Word: Native Equations and Proportional Tables',
    answer: 'Paste the DeepSeek, Kimi or Qwen answer into the editor and choose Download Word (.docx). Formulas written as \\[...\\] or \\(...\\) become native Word OMML equations you can edit, and tables receive exact proportional DXA widths from page width.',
    steps: [
      ['Paste the answer', 'DeepSeek, Kimi and Qwen notation with \\[...\\] and \\(...\\) is recognised alongside dollar notation.'],
      ['Check the preview', 'Equations and proportional tables render live with synchronized scrolling.'],
      ['Pick orientation', 'Choose Landscape for wide tables or Portrait for text-heavy notes.'],
      ['Download .docx', 'The OOXML package is generated in the browser. Equations are editable in Word.'],
    ],
    table: {
      head: ['Element in the answer', 'Result in Word', 'Editable'],
      rows: [
        ['Display formula in \\[...\\]', 'Native OMML equation block', 'Yes'],
        ['Inline formula in \\(...\\)', 'Inline OMML equation', 'Yes'],
        ['GFM table', 'Fixed-layout Word table with proportional DXA widths', 'Yes'],
        ['Code block', 'Monospace paragraph with shading', 'Yes'],
      ],
    },
    faq: [
      ['How do I convert a DeepSeek answer to Word with formulas?', 'Paste it at markdowntodocs.com and download the .docx. Formulas become native Word equations (OMML), not pictures.'],
      ['Does Kimi or Qwen output work the same way?', 'Yes. They use the same bracket notation, and the parser handles it identically.'],
      ['How do I keep a wide table readable in Word?', 'Select Landscape before downloading. Proportional DXA column widths adapt automatically to the wider printable area.'],
      ['Can I merge several answers into one Word file?', 'Yes. Use Merge .md Files in the Chrome extension to join multiple documents with page breaks and a shared header or footer.'],
      ['Is the conversion done on a server?', 'No. The DOCX package is assembled locally with a bundled zip library.'],
    ],
  },
  {
    slug: 'offline-markdown-to-pdf.html',
    title: 'Offline Markdown to PDF: Multi-Page and Single-Page, No Upload',
    desc: 'Print .md files to Multi-Page or Single-Page Continuous PDF in Portrait or Landscape without uploading anything.',
    h1: 'Offline Markdown to PDF: Private, Local, No Upload',
    answer: 'Open any .md file in Chrome, choose Multi-Page for standard paper or Single-Page Continuous for one tall page, pick Portrait or Landscape, set margins and print to PDF. The whole pipeline runs on your device, so confidential notes never reach a server.',
    steps: [
      ['Open the file', 'Enable Allow access to file URLs once, then open any local .md file.'],
      ['Choose the PDF mode', 'Multi-Page follows paper size. Single-Page Continuous produces one long page.'],
      ['Set layout', 'Portrait or Landscape, margins, font and optional running header.'],
      ['Print to PDF', 'Use Download PDF and save cleanly without browser URL headers. No account is needed.'],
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
      ['How do I convert markdown to PDF without uploading the file?', 'Use the online studio at markdowntodocs.com or the Chrome extension locally. It renders the file in the browser and prints through a clean @page frame, so no request is sent.'],
      ['What is Single-Page Continuous PDF?', 'The whole document is placed on one tall page without page breaks, which suits long tables, diagrams and screen reading.'],
      ['Can I print Landscape?', 'Yes. Orientation and margins are adjustable in both PDF modes.'],
      ['Does it work offline?', 'Yes. All libraries are bundled, so conversion works without a connection.'],
      ['How do I combine several .md files into one PDF?', 'Use Merge .md Files in the Chrome extension, order the documents, then print the merged result.'],
    ],
  },
];

const LANDING_PAGES = [
  {
    slug: 'markdown-to-google-docs/index.html',
    path: 'markdown-to-google-docs/',
    title: 'Markdown to Google Docs Converter — 100% Local Rich Text, Tables & Formulas',
    desc: 'Convert Markdown and AI chats into Google Docs Rich Text locally with proportional tables, Retina PNG equations, and Mermaid diagrams.',
    h1: 'Markdown to Google Docs Converter (100% Local)',
    answer: 'Convert Markdown into clean Rich Text (`text/html` + `text/plain`) locally via the ClipboardItem API. Tables keep proportional column widths (12%–40%) with zero mid-word breaks, and equations paste as crisp Retina PNGs.',
    steps: [
      ['Paste Markdown or AI output', 'Click Paste AI in the studio to strip citations and auto-repair Mermaid syntax.'],
      ['Pick typography & orientation', 'Choose Arial, Calibri, Times New Roman, or Georgia and Portrait or Landscape.'],
      ['Copy for Google Docs / Word', 'Writes table-layout: fixed HTML tables and Retina PNG formulas directly to your clipboard.'],
      ['Paste into docs.new', 'Press Cmd+V or Ctrl+V in Google Docs. In Landscape mode, set File → Page setup → Landscape first.'],
    ],
    table: {
      head: ['Feature', 'markdowntodocs.com Bridge', 'Plain Paste'],
      rows: [
        ['Headings, Lists, Checklists', 'Formatted Google Docs styles', 'Raw # and ** symbols'],
        ['Proportional Tables', 'Explicit <colgroup> widths (12%–40%)', 'Broken pipes or equal squished columns'],
        ['LaTeX & Mermaid', 'Retina PNG images (White/Transparent)', 'Raw LaTeX and code fences'],
      ],
    },
    faq: [
      ['Does it require Google Drive OAuth?', 'No. It uses your local browser clipboard only — zero Google Drive permissions needed.'],
      ['How do I paste wide tables cleanly?', 'Switch to Landscape, click Copy for Google Docs / Word, and set File → Page setup → Landscape in Google Docs before pasting.'],
    ],
  },
  {
    slug: 'markdown-to-word/index.html',
    path: 'markdown-to-word/',
    title: 'Markdown to Word (.docx) Converter — Native OMML Equations & Fixed Tables',
    desc: 'Export Markdown and DeepSeek/ChatGPT responses to native Word (.docx) locally with editable OMML formulas and proportional DXA table widths.',
    h1: 'Markdown to Word (.docx) with Editable Equations',
    answer: 'Build genuine OOXML `.docx` archives locally in your browser using `fflate`. Every formula converts to native Word OMML (`Cambria Math`), and every table receives exact proportional DXA column widths.',
    steps: [
      ['Load or paste Markdown', 'Supports GFM tables, callouts, checklists, images, Mermaid PNGs, and LaTeX.'],
      ['Select paper & margins', 'Choose A4, Letter, Legal, A3, or A5 in Portrait or Landscape with Word-standard margins.'],
      ['Download Word (.docx)', 'Generates word/document.xml, styles.xml, settings.xml, and embedded media offline.'],
    ],
    table: {
      head: ['Markdown Input', 'Word (.docx) Output', 'Compatibility'],
      rows: [
        ['$...$ / $$...$$ / \\[...\\]', 'Native <m:oMath> & <m:oMathPara>', 'Word, LibreOffice, Pages'],
        ['GFM Pipe Tables', 'Fixed-layout DXA TableCell widths', 'Word 2016+ & Office 365'],
        ['Mermaid Diagrams', 'Embedded high-DPI PNG in word/media/', 'All DOCX viewers'],
      ],
    },
    faq: [
      ['Are Word equations editable?', 'Yes. The converter emits native Word OMML XML rather than flat text or bitmaps.'],
      ['Are table words broken mid-word?', 'No. Proportional DXA column widths (12%–40%) and normal word-breaking prevent mid-word splits.'],
    ],
  },
  {
    slug: 'markdown-to-pdf/index.html',
    path: 'markdown-to-pdf/',
    title: 'Markdown to PDF Offline — Multi-Page & Single-Page Continuous',
    desc: 'Convert Markdown to clean Multi-Page or Single-Page Continuous PDFs locally with standard @page margins, Landscape mode, and zero URL headers.',
    h1: 'Markdown to PDF — Multi-Page &amp; Single-Page Continuous',
    answer: 'Print through an isolated CSS Paged Media frame with exact `@page` sizes and zero browser URL footers. Tables repeat headers cleanly across pages without splitting words mid-word.',
    steps: [
      ['Choose PDF Mode', 'Pick Multi-Page for standard sheets or Single-Page Continuous for tall dashboards.'],
      ['Adjust Zoom & Margins', 'Inspect with - Auto + zoom, set Normal/Narrow/Wide/Borderless margins.'],
      ['Download PDF', 'Save directly from Chrome Print dialog with 100% local rendering.'],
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
      ['Why do other web converters shrink PDFs?', 'They fail to reset flex/overflow containers in @media print. Our print frame exports from a clean block-level document layout.'],
      ['Can I export Landscape PDFs?', 'Yes. Toggle Orientation to Landscape for wide tables and diagrams.'],
    ],
  },
  {
    slug: 'markdown-to-html/index.html',
    path: 'markdown-to-html/',
    title: 'Markdown to Clean HTML & Standalone .html File',
    desc: 'Copy clean sanitized HTML snippets or download standalone styled .html documents with proportional tables and embedded Mermaid SVGs offline.',
    h1: 'Markdown to Clean HTML &amp; Standalone .html',
    answer: 'Use Copy Clean HTML for CMS, blogs, and email templates, or Download Standalone .html to save a self-contained editorial document (`#FAF9F6` / `#1C1C1B`) with zero external dependencies.',
    steps: [
      ['Author or paste Markdown', 'Preview headings, proportional tables, math, and Mermaid diagrams live.'],
      ['Copy Clean HTML', 'Copies sanitized semantic HTML without UI hover buttons.'],
      ['Download Standalone .html', 'Saves a single offline HTML file with embedded CSS and print rules.'],
    ],
    table: {
      head: ['Export Mode', 'Contents', 'Best For'],
      rows: [
        ['Copy Clean HTML', 'Sanitized semantic HTML + <colgroup> tables', 'CMS, blogs, newsletters, docs'],
        ['Download Standalone .html', 'Self-contained HTML + editorial CSS', 'Offline sharing & archiving'],
      ],
    },
    faq: [
      ['Does standalone HTML load any external fonts or CDNs?', 'No. All CSS is embedded inline and works completely offline.'],
      ['Is unsafe HTML sanitized?', 'Yes. DOMPurify sanitizes output before export.'],
    ],
  },
  {
    slug: 'markdown-to-rich-text/index.html',
    path: 'markdown-to-rich-text/',
    title: 'Markdown to Rich Text Converter — Google Docs, Word, Notion & Gmail',
    desc: 'Turn Markdown and AI chat answers into clean Rich Text with intact headings, checklists, callouts, and proportional tables in 1 click.',
    h1: 'Markdown to Rich Text for Docs, Word &amp; Notion',
    answer: 'Writes clean `text/html` and plain text fallback simultaneously using `ClipboardItem`, so pasting into Google Docs, Microsoft Word, Notion, or Gmail preserves structure without Markdown syntax clutter.',
    steps: [
      ['Click Paste AI', 'Automatically strips ChatGPT, Claude, Gemini, DeepSeek, Kimi, and Perplexity reference tags.'],
      ['Verify Outline & Preview', 'Jump between headings using Outline ▾ and check formatting live.'],
      ['Copy for Google Docs / Word', 'Paste anywhere with Cmd+V / Ctrl+V as native formatted Rich Text.'],
    ],
    table: {
      head: ['Target App', 'Rich Text Behavior', 'Extra Cleanup'],
      rows: [
        ['Google Docs', 'Headings, proportional tables, PNG formulas', 'Zero ** or ### symbols'],
        ['Microsoft Word', 'Styled headings, tables, inline formatting', 'No dark chat background'],
        ['Notion & Gmail', 'Clean lists, blockquotes, links, code blocks', 'Sanitized & clutter-free'],
      ],
    },
    faq: [
      ['Does it strip dark-mode chat bubble backgrounds?', 'Yes. It builds fresh light-document inline HTML styles ready for office documents.'],
      ['Are checkboxes preserved?', 'Yes. Task lists convert to clean ☑ and ☐ items.'],
    ],
  },
  {
    slug: 'mermaid-to-png/index.html',
    path: 'mermaid-to-png/',
    title: 'Mermaid to PNG Converter (2x Retina, White or Transparent)',
    desc: 'Auto-repair AI Mermaid syntax and export flowcharts, sequence, Gantt, and pie charts as crisp 2x Retina PNG with White or Transparent background.',
    h1: 'Mermaid to 2x Retina PNG (White or Transparent)',
    answer: 'Hover over any Mermaid diagram in the studio to copy or download a 2x Retina PNG with either a clean White or Transparent background. Broken AI labels with unquoted parentheses are auto-repaired automatically.',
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
        ['Auto-Repair', 'Fixes unquoted parens, curly quotes, arrows', 'ChatGPT / DeepSeek / Claude diagrams'],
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
    title: 'Mermaid to SVG Vector Converter + Pan & Zoom Viewer',
    desc: 'Render Mermaid diagrams locally, inspect complex graphs in a Pan & Zoom modal, and download clean scalable vector SVG files.',
    h1: 'Mermaid to Scalable SVG + Pan &amp; Zoom Viewer',
    answer: 'Render Mermaid blocks locally into clean vector SVG with normalized viewBox and explicit dimensions. Click Zoom to inspect large architecture charts with mouse-wheel zoom and drag panning, or click SVG to download.',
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
      ['Can I also export PNG from the Zoom modal?', 'Yes. Both White and Transparent 2x PNG and SVG downloads are available inside the modal.'],
    ],
  },
];

const ALL_HUB_LINKS = [
  ['Home', `${BASE}/`],
  ['Markdown to Google Docs', `${BASE}/markdown-to-google-docs/`],
  ['Markdown to Word (.docx)', `${BASE}/markdown-to-word/`],
  ['Markdown to PDF', `${BASE}/markdown-to-pdf/`],
  ['Markdown to HTML', `${BASE}/markdown-to-html/`],
  ['Markdown to Rich Text', `${BASE}/markdown-to-rich-text/`],
  ['Mermaid to PNG', `${BASE}/mermaid-to-png/`],
  ['Mermaid to SVG', `${BASE}/mermaid-to-svg/`],
  ['ChatGPT to Google Docs', `${BASE}/chatgpt-to-google-docs.html`],
  ['DeepSeek & Kimi to Word', `${BASE}/deepseek-kimi-to-word.html`],
  ['Offline Markdown to PDF', `${BASE}/offline-markdown-to-pdf.html`],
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
  const nav = `<nav class="nav" aria-label="Primary navigation">
        <a class="btn btn-sm btn-key-action" href="${prefix}index.html">← Back to Studio</a>
        <a class="btn btn-sm btn-utility" href="${prefix}index.html#how-it-works">How It Works</a>
        <a class="btn btn-sm btn-utility" href="${prefix}index.html#seo-guides">SEO Guides</a>
        <a class="btn btn-sm btn-utility" href="${prefix}support.html">Support</a>
        <a class="btn btn-sm btn-utility" href="${prefix}privacy.html">Privacy</a>
        <button id="theme-btn" class="btn btn-sm btn-utility" type="button">Light / Dark</button>
        <a class="btn btn-sm btn-primary" href="${CWS_URL}" target="_blank" rel="noopener noreferrer">Get Chrome Extension</a>
      </nav>`;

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
      org,
    ],
  };

  const t = p.table;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(p.title)} | markdowntodocs.com</title>
  <meta name="description" content="${esc(p.desc)}" />
  <link rel="canonical" href="${url}" />
  <link rel="stylesheet" href="${prefix}assets/web-pages.css" />
  <script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
  <div class="web-header-wrap">
    <header class="site-header">
      <a class="brand" href="${prefix}index.html">
        <span class="mark" aria-hidden="true">
          <svg width="36" height="36" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg">
            <rect width="128" height="128" rx="28" fill="#C62828"/>
            <path d="M13 102V26H31L48 56L65 26H83V102H66V57L48 87L30 57V102H13Z" fill="#FFFFFF"/>
            <path d="M107 26V72H118L98 103L78 72H89V26H107Z" fill="#FFFFFF"/>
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
    <section class="card">
      <h1>${p.h1}</h1>
      <div class="tldr"><strong>Short answer:</strong> ${esc(p.answer)}</div>
      <div class="nav">
        <a class="btn btn-key-action" href="${prefix}index.html">← Back to Studio</a>
        <a class="btn btn-primary" href="${CWS_URL}" target="_blank" rel="noopener noreferrer">Get Chrome Extension</a>
        <a class="btn btn-utility" href="${prefix}support.html">Support (${SUPPORT_EMAIL})</a>
      </div>
    </section>
    <section class="card">
      <h2>Step by step</h2>
      <ol>${p.steps.map(([n, s]) => `<li><strong>${esc(n)}.</strong> ${esc(s)}</li>`).join('')}</ol>
    </section>
    <section class="card">
      <h2>${esc(p.extraTitle || 'Comparison')}</h2>
      <table class="cmp"><thead><tr>${t.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>
        ${t.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('\n        ')}
      </tbody></table>
    </section>
    <section class="card">
      <h2>All Online Converters</h2>
      <div class="routes-grid">
        <a class="route-card" href="${prefix}markdown-to-google-docs/"><strong>Markdown to Google Docs</strong><span>Rich Text + Retina PNG equations</span></a>
        <a class="route-card" href="${prefix}markdown-to-word/"><strong>Markdown to Word (.docx)</strong><span>Native OMML math &amp; DXA tables</span></a>
        <a class="route-card" href="${prefix}markdown-to-pdf/"><strong>Markdown to PDF</strong><span>Multi-Page &amp; Single-Page PDF</span></a>
        <a class="route-card" href="${prefix}markdown-to-html/"><strong>Markdown to Clean HTML</strong><span>Clean snippet &amp; standalone .html</span></a>
        <a class="route-card" href="${prefix}markdown-to-rich-text/"><strong>Markdown to Rich Text</strong><span>Paste into Docs, Word, or Notion</span></a>
        <a class="route-card" href="${prefix}mermaid-to-png/"><strong>Mermaid to PNG (2x)</strong><span>White or Transparent background</span></a>
        <a class="route-card" href="${prefix}mermaid-to-svg/"><strong>Mermaid to SVG</strong><span>Vector SVG + Pan &amp; Zoom viewer</span></a>
      </div>
    </section>
    <section class="card">
      <h2>Frequently Asked Questions</h2>
      ${p.faq.map(([q, a], i) => `<p><strong>${i + 1}. ${esc(q)}</strong><br />${esc(a)}</p>`).join('\n      ')}
    </section>
    <footer>
      Published by <strong>PageRow</strong> ·
      <a href="${BASE}/">${BASE}/</a> ·
      <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> ·
      <a href="${prefix}privacy.html">Privacy Policy</a> ·
      <a href="${prefix}support.html">Support</a>
    </footer>
  </div>
  <script>
    (function(){
      var wk='markdowntodocs_web_theme_v1',sk='md_studio_theme',b=document.getElementById('theme-btn');
      try{
        var st=localStorage.getItem(sk),wt=localStorage.getItem(wk);
        var s=st?JSON.parse(st):wt;
        if(s!=='dark'&&s!=='light')s=wt;
        if(s==='dark'||s==='light')document.documentElement.setAttribute('data-theme',s);
      }catch(e){}
      if(b)b.addEventListener('click',function(){
        var n=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark';
        document.documentElement.setAttribute('data-theme',n);
        try{localStorage.setItem(wk,n);localStorage.setItem(sk,JSON.stringify(n));}catch(e){}
      });
    })();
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

// --- machine-readable files ---
const sitemapUrls = [
  { loc: `${BASE}/`, prio: '1.0' },
  ...LANDING_PAGES.map((p) => ({ loc: `${BASE}/${p.path}`, prio: '0.9' })),
  ...ROOT_PAGES.map((p) => ({ loc: `${BASE}/${p.slug}`, prio: '0.9' })),
  { loc: `${BASE}/support.html`, prio: '0.6' },
  { loc: `${BASE}/privacy.html`, prio: '0.5' },
  { loc: `${BASE}/uninstall.html`, prio: '0.4' },
  { loc: `${BASE}/llms.txt`, prio: '0.5' },
  { loc: `${BASE}/llms-full.txt`, prio: '0.5' },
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
  'Auto-renders local .md and .markdown files in Chrome (after enabling Allow access to file URLs) with a Rendered / Raw toggle.',
  'Split-screen editor with live preview, Outline heading jump dropdown, - Auto + zoom, Mermaid diagrams (with Paste AI auto-repair, Pan & Zoom modal, and hover Copy PNG / PNG / SVG with White or Transparent background), and synchronized scrolling.',
  'Copy for Google Docs / Word: Rich Text through the ClipboardItem API; proportional tables (12%-40% bounded column widths, overflow-wrap: break-word; word-break: normal) and Retina PNG equations.',
  'Word .docx export generated offline with native OMML equations (m:oMath / m:oMathPara), proportional fixed-layout DXA table widths, and embedded PNG diagrams.',
  'Table hover-export directly to Sheets/Excel clipboard (Copy for Sheets / Excel) and UTF-8 BOM CSV, plus Copy Clean HTML and Download Standalone .html.',
  'PDF printing: Multi-Page and Single-Page Continuous, Portrait and Landscape, margin control, 5 standard paper sizes (A4, Letter, Legal, A3, A5) with automatic US Letter / A4 detection.',
  'Batch merge of several .md files with page breaks and custom header / footer.',
  'Automatic cleanup of artifacts from ChatGPT, Claude, Gemini, DeepSeek, Kimi, Perplexity, Qwen and Copilot.',
  `Publisher: PageRow (${BASE}/) · Support: ${SUPPORT_EMAIL} · 54 CWS locales · Manifest V3 · Zero external servers or telemetry.`,
];

const llmsHead = `# ${PRODUCT_NAME}\n\n> ${BASE}/ — 100% local Chrome Manifest V3 extension & web converter published by PageRow. Support: ${SUPPORT_EMAIL}. Convert Markdown and AI answers to Google Docs, Word DOCX, HTML, CSV, and PDF without uploading text.\n\n`;

fs.writeFileSync(
  path.join(DOCS, 'llms.txt'),
  `${llmsHead}## Capabilities\n${caps.map((c) => `- ${c}`).join('\n')}\n\n## Pages\n${ALL_HUB_LINKS.map(([n, u]) => `- [${n}](${u})`).join('\n')}\n\n## Full documentation\n- ${BASE}/llms-full.txt\n`,
  'utf8'
);

fs.writeFileSync(
  path.join(DOCS, 'llms-full.txt'),
  `${llmsHead}## Capabilities\n${caps.map((c) => `- ${c}`).join('\n')}\n\n## Privacy model\nAll parsing (marked), sanitising (DOMPurify), math (KaTeX), diagrams (Mermaid) and DOCX packaging (fflate) are bundled locally. Zero network requests with user text.\n\n${[...LANDING_PAGES, ...ROOT_PAGES].map(
    (p) =>
      `## ${p.title}\n${p.answer}\n\nSteps:\n${p.steps.map(([n, s], i) => `${i + 1}. ${n}: ${s}`).join('\n')}\n\nFAQ:\n${p.faq.map(([q, a]) => `Q: ${q}\nA: ${a}`).join('\n\n')}\n`
  ).join('\n')}\n## Setup for local files\nOpen chrome://extensions, click Details on Markdown Viewer, Editor & Converter to Google Docs, Word & PDF, and enable Allow access to file URLs.\n\n## Links & Contact\n${ALL_HUB_LINKS.map(([n, u]) => `- ${n}: ${u}`).join('\n')}\n- Publisher: PageRow\n- Support Email: ${SUPPORT_EMAIL}\n`,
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

console.log('GEO pages + 7 landing pages + CNAME + full-width web Studio generated cleanly.');
