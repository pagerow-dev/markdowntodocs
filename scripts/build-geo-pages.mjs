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
const CWS_URL = 'https://chromewebstore.google.com';
const TODAY = '2026-12-14';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

fs.mkdirSync(DOCS_ASSETS, { recursive: true });
fs.copyFileSync(path.join(ROOT, 'src', 'styles', 'web-pages.css'), path.join(DOCS_ASSETS, 'web-pages.css'));
const legacyWebConverter = path.join(DOCS_ASSETS, 'web-converter.js');
if (fs.existsSync(legacyWebConverter)) {
  fs.unlinkSync(legacyWebConverter);
}

// Render docs/apple-touch-icon.png (180x180) from docs/favicon.svg
const faviconSvg = fs.readFileSync(path.join(DOCS, 'favicon.svg'), 'utf8');
const appleIconPng = new Resvg(faviconSvg, {
  fitTo: { mode: 'width', value: 180 },
})
  .render()
  .asPng();
fs.writeFileSync(path.join(DOCS, 'apple-touch-icon.png'), appleIconPng);

const ROOT_PAGES = [
  {
    slug: 'chatgpt-to-google-docs.html',
    name: 'ChatGPT & AI Chats to Google Docs',
    demoKey: 'google-docs',
    title: 'ChatGPT, Claude, Gemini, Mistral & Perplexity to Google Docs with Formulas',
    desc: 'Copy ChatGPT, Claude, Gemini, DeepSeek, Mistral (Le Chat), DeepL Write and Perplexity answers into Google Docs with tables, headings and 3x Retina PNG formulas. Runs 100% locally in Chrome.',
    h1: 'Move ChatGPT, Claude, Gemini, Mistral &amp; Perplexity Answers into Google Docs',
    answer: 'Paste the AI answer into Live Studio at markdowntodocs.com, click Paste AI to remove citation artifacts automatically, then press Copy for Google Docs / Word. Headings, lists, proportional tables (12%–40%) and every LaTeX equation arrive in Docs as clean Rich Text with 3x Retina PNG equations. Zero server uploads.',
    visualDemo: {
      beforeTitle: 'Raw AI Clipboard (ChatGPT / Mistral / Gemini)',
      beforeCode: 'Summary :chatgpt-content-reference{index="1"}\nDownload [Spec](sandbox:/mnt/data/spec.pdf)\n$$T = \\frac{N}{t_{parse}}$$',
      afterTitle: 'Clean Google Docs Paste',
      afterItems: [
        'Citation markers and dead sandbox:/ links stripped cleanly',
        'LaTeX formulas converted to crisp 3x Retina PNG images',
        'Tables formatted with explicit <colgroup> widths and word-break: normal',
      ],
    },
    steps: [
      ['Open Live Studio', 'Paste the AI answer (or open a .md file) in the split-screen editor.'],
      ['Auto-clean artifacts', 'Citation tokens, source markers, TSV tables, Mermaid parentheses, and broken sandbox links are repaired locally.'],
      ['Copy for Google Docs / Word', 'One click writes text/html and text/plain to the clipboard through the ClipboardItem API.'],
      ['Paste in Docs', 'Press Ctrl+V or Cmd+V. Formulas appear as sharp 3x Retina PNG images, tables stay proportional.'],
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
    title: 'DeepSeek, Kimi, Mistral & Qwen to Word: Formulas to OMML, Wide Tables to Landscape',
    desc: 'Convert DeepSeek, Kimi, Mistral and Qwen answers to Word DOCX locally. Display math becomes native OMML equations and wide tables export with proportional DXA widths.',
    h1: 'DeepSeek, Kimi &amp; Qwen to Word: Native Equations and Proportional Tables',
    answer: 'Paste the DeepSeek, Kimi, Mistral or Qwen answer into Live Studio and choose Download Word (.docx). Formulas written as \\[...\\] or \\(...\\) become native editable Word OMML equations, and tables receive exact proportional DXA widths calculated from page width.',
    visualDemo: {
      beforeTitle: 'DeepSeek / Kimi Math Output',
      beforeCode: '\\[\nE \\le \\sum_{k=1}^{M} \\alpha_k \\cdot \\sqrt{\\Delta_k}\n\\]\n| Metric | Result |\n|---|---|',
      afterTitle: 'Native Word (.docx) OOXML',
      afterItems: [
        'Editable <m:oMathPara> equation in Cambria Math',
        'Fixed DXA table columns (12%–40%) matching Portrait or Landscape margins',
        '100% offline fflate packaging — zero server uploads',
      ],
    },
    steps: [
      ['Paste the answer', 'Bracket notation \\[...\\] and \\(...\\) is recognised alongside dollar notation.'],
      ['Check the preview', 'Equations and proportional tables render live with synchronized scrolling.'],
      ['Pick orientation', 'Choose Landscape for wide tables or Portrait for text-heavy notes in Page & PDF ▾.'],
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
      ['How do I convert a DeepSeek answer to Word with formulas?', 'Paste it into Live Studio at markdowntodocs.com and download the .docx. Formulas become native Word equations (OMML), not flat bitmaps.'],
      ['Does Kimi, Mistral or Qwen output work the same way?', 'Yes. Bracket math and GFM tables are parsed identically into OOXML.'],
      ['How do I keep a wide table readable in Word?', 'Select Landscape before downloading. Proportional DXA column widths adapt automatically to the wider printable area.'],
      ['Can I merge several answers into one Word file?', 'Yes. Use Merge .md Files right in Live Studio to join multiple documents with page breaks and a shared header or footer.'],
      ['Is the conversion done on a server?', 'No. The DOCX package is assembled locally with bundled fflate.'],
    ],
  },
  {
    slug: 'offline-markdown-to-pdf.html',
    name: 'Offline Markdown to PDF',
    demoKey: 'pdf',
    title: 'Offline Markdown to PDF: Multi-Page and Single-Page, No Upload',
    desc: 'Print .md files to Multi-Page or Single-Page Continuous PDF in Portrait or Landscape without browser URL headers or server uploads.',
    h1: 'Offline Markdown to PDF: Private, Local, No Upload',
    answer: 'Open any .md file in Chrome or Live Studio, choose Multi-Page for standard paper or Single-Page Continuous for one tall page, pick Portrait or Landscape, set margins and print to PDF. The entire pipeline runs on your device with zero URL footers or cloud uploads.',
    visualDemo: {
      beforeTitle: 'Local .md or AI Report',
      beforeCode: '# Spec Draft\n- A4 / Letter / Legal / A3 / A5\n- Multi-Page or Single-Page\n- Zero browser URL headers',
      afterTitle: 'Isolated @page Print Output',
      afterItems: [
        'Exact @page size and Word-standard margins',
        'Clean header/footer page numbers without chrome-extension:// URLs',
        'Repeating table headers across page breaks',
      ],
    },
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
    title: 'Markdown to Google Docs Converter — ChatGPT, Claude, Gemini, DeepSeek & Mistral',
    desc: 'Convert Markdown and AI chats (ChatGPT, Claude, Gemini, DeepSeek, Mistral Le Chat) into Google Docs Rich Text locally with proportional tables and 3x Retina PNG formulas.',
    h1: 'Markdown to Google Docs Converter (100% Local)',
    answer: 'Live Studio converts Markdown and AI responses from ChatGPT, Claude, Gemini, DeepSeek, and Mistral into clean Rich Text (`text/html` + `text/plain`) via the browser ClipboardItem API. Tables keep bounded column widths (12%–40%) with `word-break: normal`, and equations paste as 3x Retina PNGs — with zero Google Drive OAuth.',
    visualDemo: {
      beforeTitle: 'ChatGPT / Claude / Mistral Markdown',
      beforeCode: '## Findings\n- **Zero OAuth** :contentReference[oaicite:0]{index=0}\n$$\\alpha = \\frac{1}{\\sqrt{1 - v^2/c^2}}$$\n| Region | Latency |',
      afterTitle: 'Google Docs Rich Text Paste',
      afterItems: [
        'Headings, checklists, and bold styles formatted natively',
        '3x Retina PNG math equations crisp at any zoom level',
        'Proportional <colgroup> tables without mid-word breaks',
      ],
    },
    steps: [
      ['Paste Markdown or AI output', 'Click Paste AI in Live Studio to strip citations, convert TSV tables, and auto-repair Mermaid syntax.'],
      ['Pick typography & orientation', 'Choose Arial, Calibri, Times New Roman, or Georgia and Portrait or Landscape.'],
      ['Copy for Google Docs / Word', 'Writes table-layout: fixed HTML tables and 3x Retina PNG formulas directly to your clipboard.'],
      ['Paste into docs.new', 'Press Cmd+V or Ctrl+V in Google Docs. In Landscape mode, set File → Page setup → Landscape first.'],
    ],
    table: {
      head: ['Feature', 'Live Studio Bridge', 'Plain Paste'],
      rows: [
        ['Headings, Lists, Checklists', 'Formatted Google Docs styles', 'Raw # and ** symbols'],
        ['Proportional Tables', 'Explicit <colgroup> widths (12%–40%)', 'Broken pipes or equal squished columns'],
        ['LaTeX & Mermaid', '2x/3x Retina PNG images (White/Transparent)', 'Raw LaTeX and code fences'],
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
    name: 'Markdown to Word (.docx)',
    demoKey: 'word',
    title: 'Markdown to Word (.docx) Converter — Native OMML Equations & Fixed Tables',
    desc: 'Export Markdown and DeepSeek/ChatGPT/Mistral responses to native Word (.docx) locally with editable OMML formulas and proportional DXA table widths.',
    h1: 'Markdown to Word (.docx) with Editable Equations',
    answer: 'Live Studio builds genuine OOXML `.docx` archives locally in your browser using `fflate`. Every `$...$`, `$$...$$`, `\\(...\\)`, and `\\[...\\]` formula converts to native editable Word OMML (`<m:oMath>` / `<m:oMathPara>`), and every table receives exact proportional DXA column widths (12%–40%).',
    visualDemo: {
      beforeTitle: 'Markdown + Math Input',
      beforeCode: '\\[ \\sigma = \\sqrt{\\frac{1}{N}\\sum_{i=1}^N (x_i - \\mu)^2} \\]\n| Metric | Description |',
      afterTitle: 'Native Word (.docx) Archive',
      afterItems: [
        'Editable Cambria Math OMML XML inside word/document.xml',
        'Fixed DXA twip column widths computed from page margins',
        'Embedded high-DPI Mermaid PNGs inside word/media/',
      ],
    },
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
      ['Are Word equations editable?', 'Yes. Live Studio emits native Word OMML XML rather than flat text or bitmaps.'],
      ['Are table words broken mid-word?', 'No. Proportional DXA column widths (12%–40%) and normal word-breaking prevent mid-word splits.'],
    ],
  },
  {
    slug: 'markdown-to-pdf/index.html',
    path: 'markdown-to-pdf/',
    name: 'Markdown to PDF',
    demoKey: 'pdf',
    title: 'Markdown to PDF Offline — Portrait, Landscape, Zero URL Headers',
    desc: 'Convert Markdown to clean Multi-Page or Single-Page Continuous PDFs locally with exact @page margins, Portrait/Landscape orientation, and zero browser URL headers.',
    h1: 'Markdown to PDF — Multi-Page &amp; Single-Page Continuous',
    answer: 'Live Studio prints through an isolated CSS Paged Media `@page` iframe with exact paper dimensions (A4, Letter, Legal, A3, A5) and zero browser URL headers or footers. Tables repeat headers cleanly across pages without splitting words mid-word.',
    visualDemo: {
      beforeTitle: 'Studio Layout Settings',
      beforeCode: 'Paper: A4 / Letter · Orientation: Portrait / Landscape\nPDF Mode: Multi-Page or Single-Page\nMargins: Normal (25.4 mm) · Zero URLs',
      afterTitle: 'Clean Printable PDF',
      afterItems: [
        '100% full-scale @media print layout without flex clipping',
        'Optional running Document Title header & Page X / Y footer',
        'Cmd/Ctrl+P intercepted cleanly inside Live Studio',
      ],
    },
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
      ['Why do other web converters shrink PDFs?', 'They fail to reset flex/overflow containers in @media print. Live Studio prints from a clean block-level document frame.'],
      ['Can I export Landscape PDFs?', 'Yes. Toggle Orientation to Landscape for wide tables and diagrams.'],
    ],
  },
  {
    slug: 'mermaid-to-png/index.html',
    path: 'mermaid-to-png/',
    name: 'Mermaid to PNG (2x)',
    demoKey: 'mermaid',
    title: 'Mermaid to PNG Converter (2x Retina, White or Transparent)',
    desc: 'Auto-repair AI Mermaid syntax and export flowcharts, sequence, Gantt, and pie charts as crisp 2x Retina PNG with White or Transparent background.',
    h1: 'Mermaid to 2x Retina PNG (White or Transparent)',
    answer: 'Hover over any Mermaid diagram in Live Studio to copy or download a 2x Retina PNG with either an opaque White (`#FFFFFF`) or Transparent alpha background. Broken AI node labels containing unquoted parentheses or colons are auto-repaired locally.',
    visualDemo: {
      beforeTitle: 'Broken AI Mermaid Block',
      beforeCode: 'flowchart\n  A[Step (v2)] → B(Validate (UTF-8))\n  B --> C{OK?}',
      afterTitle: '2x Retina PNG Output',
      afterItems: [
        'Auto-quoted labels and normalized arrows render cleanly',
        '1-click switch between White (#FFFFFF) and Transparent background',
        'Copy PNG directly to clipboard or download .png offline',
      ],
    },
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
    title: 'Mermaid to SVG Vector Converter + Pan & Zoom Viewer',
    desc: 'Render Mermaid diagrams locally, inspect complex graphs in a Pan & Zoom modal, and download clean scalable vector SVG files.',
    h1: 'Mermaid to Scalable SVG + Pan &amp; Zoom Viewer',
    answer: 'Live Studio renders Mermaid blocks locally into clean vector SVG with normalized `viewBox`, `xmlns`, and explicit dimensions. Click Zoom to inspect large architecture charts with 0.3x–4x mouse-wheel zoom and drag panning, or click SVG to download.',
    visualDemo: {
      beforeTitle: 'Mermaid Sequence / Architecture Source',
      beforeCode: 'sequenceDiagram\n  User->>Studio: Paste AI\n  Studio->>Clip: Export SVG',
      afterTitle: 'Scalable Vector SVG + Zoom',
      afterItems: [
        'Normalized standalone .svg for Figma, Illustrator, and web docs',
        'Interactive 0.3x–4x Pan & Zoom modal for dense flowcharts',
        'Zero mermaid.ink server calls — 100% browser rendering',
      ],
    },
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
    title: 'Markdown to Rich Text Converter — Gmail, Notion, Confluence & Slack',
    desc: 'Copy formatted Rich Text from Markdown and AI chats into Gmail, Notion, Confluence, Slack, Google Docs, and Word with zero dark backgrounds or raw symbols.',
    h1: 'Markdown to Rich Text for Gmail, Notion, Confluence &amp; Slack',
    answer: 'Live Studio writes clean `text/html` and `text/plain` simultaneously via `ClipboardItem`, stripping dark chat bubble backgrounds and raw `**` / `###` syntax so pasting into Gmail, Notion, Confluence, Slack, Google Docs, or Word preserves clean headings, checklists, callouts, and tables.',
    visualDemo: {
      beforeTitle: 'Markdown / AI Chat Output',
      beforeCode: '# Weekly Update\n- [x] Shipped local export\n> [!NOTE]\n> Zero server uploads',
      afterTitle: 'Clean Office & App Paste',
      afterItems: [
        'Gmail & Slack receive crisp light inline HTML styles',
        'Notion & Confluence preserve headings, lists, and callouts',
        'Task lists render cleanly with ☑ and ☐ markers',
      ],
    },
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
    title: 'Markdown to Clean HTML & Standalone .html File',
    desc: 'Generate sanitized semantic HTML snippets or self-contained standalone .html documents with proportional tables and embedded Mermaid SVGs offline.',
    h1: 'Markdown to Clean HTML &amp; Standalone .html',
    answer: 'Live Studio renders Markdown through `marked` + `DOMPurify` into clean semantic HTML with proportional `<colgroup>` tables, MathML equations, and inline Mermaid SVGs — ready for CMS publishing, newsletters, or offline `.html` archiving with zero external CDNs.',
    visualDemo: {
      beforeTitle: 'Markdown Source',
      beforeCode: '# Release Notes\n| Module | Status |\n|---|---|\n| Sanitizer | DOMPurify |',
      afterTitle: 'Sanitized Semantic HTML',
      afterItems: [
        'Clean <h1>, <table> with <colgroup>, and inline <svg> diagrams',
        'DOMPurify removes unsafe scripts and broken sandbox attributes',
        'Zero external stylesheets or remote script dependencies',
      ],
    },
    steps: [
      ['Author or paste Markdown', 'Preview headings, proportional tables, math, and Mermaid diagrams live in Live Studio.'],
      ['Inspect Clean Output', 'Verify Outline, typography, and table column proportions in real time.'],
      ['Export & Reuse', 'Copy formatted HTML via Rich Text clipboard or print/save cleanly offline.'],
    ],
    table: {
      head: ['HTML Capability', 'Behavior', 'Best For'],
      rows: [
        ['DOMPurify Sanitization', 'Strips unsafe scripts & attributes', 'CMS, blogs, knowledge bases'],
        ['Proportional Tables', 'Explicit <colgroup> + word-break: normal', 'Responsive documentation'],
        ['Zero External CDNs', '100% inline MathML & SVG', 'Offline archiving & emails'],
      ],
    },
    faq: [
      ['Does generated HTML load any external fonts or CDNs?', 'No. All rendered MathML and SVG elements are self-contained and work offline.'],
      ['Is unsafe HTML sanitized?', 'Yes. DOMPurify sanitizes output automatically.'],
    ],
  },
  {
    slug: 'markdown-tables-to-excel/index.html',
    path: 'markdown-tables-to-excel/',
    name: 'Markdown Tables to Excel & Sheets',
    demoKey: 'tables',
    title: 'Markdown Tables to Excel, Google Sheets & UTF-8 CSV — 1-Click Copy',
    desc: 'Copy Markdown and AI chat tables (GFM or TSV) directly into Microsoft Excel and Google Sheets in 1 click, or download UTF-8 BOM CSV files locally.',
    h1: 'Markdown Tables to Excel, Google Sheets &amp; UTF-8 CSV',
    answer: 'Hover over any table in Live Studio to access the floating export bar: click **Copy for Sheets / Excel** to copy tab-separated + HTML table data directly into Excel or Google Sheets with intact columns, or click **CSV** to download a UTF-8 BOM `.csv` file (supporting Cyrillic, umlauts, and accents in Excel cleanly).',
    visualDemo: {
      beforeTitle: 'GFM Pipe Table or AI TSV',
      beforeCode: '| Region | P50 | P99 | Status |\n|---|---|---|---|\n| EU-Central | 3.8ms | 11.2ms | Healthy |\n| US-East | 5.1ms | 14.9ms | Healthy |',
      afterTitle: 'Excel / Google Sheets / CSV',
      afterItems: [
        '1-click Copy for Sheets / Excel preserves every row & column cell',
        'UTF-8 BOM CSV download opens cleanly in Excel without garbled characters',
        'Paste AI auto-converts raw Gemini/Excel TSV selections into Markdown tables',
      ],
    },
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
  const demoHref = `${prefix}index.html?demo=${encodeURIComponent(p.demoKey || 'google-docs')}#live-studio`;

  const nav = `<nav class="nav" aria-label="Primary navigation">
        <a class="btn btn-sm btn-key-action" href="${prefix}index.html#live-studio">← Live Studio</a>
        <a class="btn btn-sm btn-utility" href="${prefix}index.html#how-it-works">How It Works</a>
        <a class="btn btn-sm btn-utility" href="${prefix}index.html#guides-converters">Guides &amp; Converters</a>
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
  const vd = p.visualDemo;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(p.title)} | markdowntodocs.com</title>
  <meta name="description" content="${esc(p.desc)}" />
  <link rel="canonical" href="${url}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
  <link rel="stylesheet" href="${prefix}assets/web-pages.css" />
  <script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
  <div class="web-header-wrap">
    <header class="site-header">
      <a class="brand" href="${prefix}index.html" title="Markdown Viewer, Editor &amp; Converter — Live Studio">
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
    <section class="card">
      <h1>${p.h1}</h1>
      <div class="tldr"><strong>Direct technical answer:</strong> ${esc(p.answer)}</div>
      <div class="nav">
        <a class="btn btn-primary" href="${demoHref}">Launch Template in Live Studio →</a>
        <a class="btn btn-key-action" href="${prefix}index.html#live-studio">← Live Studio</a>
        <a class="btn btn-utility" href="${prefix}support.html">Support (${SUPPORT_EMAIL})</a>
      </div>
    </section>

    <section class="card">
      <h2>Visual Before → After Demonstration</h2>
      <div class="seo-demo-grid">
        <div class="seo-demo-pane">
          <span class="seo-demo-label">${esc(vd.beforeTitle)}</span>
          <pre>${esc(vd.beforeCode)}</pre>
        </div>
        <div class="seo-demo-arrow" aria-hidden="true">→</div>
        <div class="seo-demo-pane seo-demo-pane-out">
          <span class="seo-demo-label">${esc(vd.afterTitle)}</span>
          <ul class="seo-demo-list">
            ${vd.afterItems.map((item) => `<li>${esc(item)}</li>`).join('\n            ')}
          </ul>
        </div>
      </div>
      <div class="nav">
        <a class="btn btn-key-action" href="${demoHref}">Try This Workflow in Live Studio →</a>
        <a class="btn btn-utility" href="${CWS_URL}" target="_blank" rel="noopener noreferrer">Get Chrome Extension</a>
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
      <h2>Guides &amp; Converters</h2>
      <div class="routes-grid">
        <a class="route-card" href="${prefix}markdown-to-google-docs/"><strong>Markdown to Google Docs</strong><span>Rich Text + 3x Retina PNG equations</span></a>
        <a class="route-card" href="${prefix}markdown-to-word/"><strong>Markdown to Word (.docx)</strong><span>Native OMML math &amp; DXA tables</span></a>
        <a class="route-card" href="${prefix}markdown-to-pdf/"><strong>Markdown to PDF</strong><span>Multi-Page &amp; Single-Page PDF</span></a>
        <a class="route-card" href="${prefix}mermaid-to-png/"><strong>Mermaid to PNG (2x)</strong><span>White or Transparent background</span></a>
        <a class="route-card" href="${prefix}mermaid-to-svg/"><strong>Mermaid to SVG</strong><span>Vector SVG + Pan &amp; Zoom viewer</span></a>
        <a class="route-card" href="${prefix}markdown-to-rich-text/"><strong>Markdown to Rich Text</strong><span>Paste into Gmail, Notion, Slack &amp; Docs</span></a>
        <a class="route-card" href="${prefix}markdown-to-html/"><strong>Markdown to Clean HTML</strong><span>Sanitized HTML &amp; standalone .html</span></a>
        <a class="route-card" href="${prefix}markdown-tables-to-excel/"><strong>Markdown Tables to Excel &amp; Sheets</strong><span>1-click Sheets copy &amp; UTF-8 CSV</span></a>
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

// --- machine-readable files (Sitemap, Robots, Super-GEO llms.txt & llms-full.txt) ---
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
  'Live Studio (https://markdowntodocs.com/) & Chrome Manifest V3 extension running 100% locally in browser memory — GDPR-friendly with zero server uploads, zero Google Drive OAuth, and zero telemetry.',
  'Supported AI assistants (global & European): ChatGPT, Claude, Gemini, DeepSeek, Mistral (Le Chat), DeepL Write, Perplexity, Qwen, and Copilot — strips citation markers, reference tokens, and broken sandbox:/ links while auto-converting TSV tables.',
  'Auto-renders local .md and .markdown files in Chrome on double-click (after enabling Allow access to file URLs) with a Rendered / Raw toggle.',
  'Markdown to Google Docs: Rich Text via ClipboardItem API with proportional tables (12%–40% bounded column widths, overflow-wrap: break-word; word-break: normal) and crisp 2x/3x Retina PNG equations.',
  'Markdown to Word (.docx): Offline OOXML assembly via fflate with native editable Word OMML equations (<m:oMath> and <m:oMathPara> in Cambria Math) and fixed-layout proportional DXA column widths.',
  'Markdown to PDF: Isolated @page print iframe with zero chrome-extension:// or browser URL headers; Multi-Page and Single-Page Continuous modes; Portrait & Landscape; A4, Letter, Legal, A3, A5.',
  'Mermaid to PNG (2x) & SVG: Local Mermaid v12 rendering with automatic AI syntax repair, Pan & Zoom inspector (0.3x–4x), 2x Retina PNG (White or Transparent background), and normalized vector SVG export.',
  'Markdown Tables to Excel & Google Sheets + Rich Text / Clean HTML: Hover any table for 1-click Copy for Sheets / Excel or UTF-8 BOM CSV export; paste clean light-mode Rich Text into Gmail, Notion, Confluence, and Slack; DOMPurify-sanitized HTML.',
  'Batch multi-file .md merge with optional page breaks, running headers/footers, Document Accent colors, Quick Styles, Outline jump menu, and synchronized scrolling.',
  `Publisher: PageRow (${BASE}/) · Support: ${SUPPORT_EMAIL} · Support Form: ${SUPPORT_FORM_URL} · Uninstall Form: ${UNINSTALL_FORM_URL}.`,
];

const llmsHead = `# ${PRODUCT_NAME}\n\n> ${BASE}/ — 100% local GDPR-friendly Live Studio & Chrome Manifest V3 extension published by PageRow. Supports ChatGPT, Claude, Gemini, DeepSeek, Mistral (Le Chat), DeepL Write, Perplexity, Qwen, Copilot, and local .md files. Zero server uploads. Support: ${SUPPORT_EMAIL}.\n\n`;

fs.writeFileSync(
  path.join(DOCS, 'llms.txt'),
  `${llmsHead}## Core Capabilities & Local Privacy Guarantees\n${caps.map((c) => `- ${c}`).join('\n')}\n\n## 8 Specialized Converters & Guides\n${ALL_HUB_LINKS.map(([n, u]) => `- [${n}](${u})`).join('\n')}\n\n## Full Technical Documentation\n- ${BASE}/llms-full.txt\n`,
  'utf8'
);

fs.writeFileSync(
  path.join(DOCS, 'llms-full.txt'),
  `${llmsHead}## Core Capabilities & Architecture\n${caps.map((c) => `- ${c}`).join('\n')}\n\n## Privacy & GDPR Model\nAll Markdown parsing (marked), HTML sanitization (DOMPurify), math typesetting (KaTeX), diagram rendering (Mermaid v12), and OOXML/XLSX ZIP assembly (fflate) are bundled locally inside the browser. Zero network requests carry user text, documents, or file paths.\n\n## Supported AI Models & Notation\n- ChatGPT, Claude, Gemini, DeepSeek, Mistral (Le Chat), DeepL Write, Perplexity, Qwen, Copilot\n- Math delimiters: $...$, $$...$$, \\(...\\), \\[...\\]\n- Tables: GFM pipe tables and pasted Gemini/Excel TSV tables\n- Diagrams: Mermaid flowcharts, sequence, class, state, ER, Gantt, pie\n\n${[...LANDING_PAGES, ...ROOT_PAGES].map(
    (p) =>
      `## ${p.title}\nURL: ${BASE}/${p.path || p.slug}\nDirect answer: ${p.answer}\n\nSteps:\n${p.steps.map(([n, s], i) => `${i + 1}. ${n}: ${s}`).join('\n')}\n\nFAQ:\n${p.faq.map(([q, a]) => `Q: ${q}\nA: ${a}`).join('\n\n')}\n`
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

console.log('GEO pages (8 converters + 3 guides) + apple-touch-icon.png + llms.txt + web Studio generated cleanly.');
