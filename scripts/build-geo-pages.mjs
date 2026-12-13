// Generates the multi-page GEO hub in docs/ and bundles the live web converter for markdowntodocs.com.
// Not part of the Chrome extension dist/ build.
// Usage: node scripts/build-geo-pages.mjs
import fs from 'node:fs';
import path from 'node:path';
import { build as viteBuild } from 'vite';

const ROOT = process.cwd();
const DOCS = path.join(ROOT, 'docs');
const BASE = 'https://markdowntodocs.com';
const YT = 'https://www.youtube.com/@webutilitystudio';
const NAME = 'Markdown Viewer, Editor & Converter to Google Docs, Word & PDF';
const TODAY = '2026-12-10';

const indexHtml = fs.readFileSync(path.join(DOCS, 'index.html'), 'utf8');
const css = indexHtml.match(/<style>([\s\S]*?)<\/style>/)[1];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const PAGES = [
  {
    file: 'chatgpt-to-google-docs.html',
    title: 'ChatGPT, Claude, Gemini & Perplexity to Google Docs with Formulas',
    desc: 'Copy ChatGPT, Claude, Gemini and Perplexity answers into Google Docs with tables, headings and 3x Retina PNG formulas. Runs 100% locally in Chrome.',
    h1: 'Move ChatGPT, Claude, Gemini &amp; Perplexity Answers into Google Docs',
    answer: 'Open the answer in the extension editor, remove citation artifacts automatically, then press Copy for Google Docs. Headings, lists, tables and every formula arrive in Docs as clean Rich Text with 3x Retina PNG equations. Nothing is uploaded.',
    steps: [
      ['Open the studio', 'Paste the AI answer (or open a .md file) in the split-screen editor.'],
      ['Auto-clean artifacts', 'Citation tokens, source markers and broken sandbox links are removed locally.'],
      ['Copy for Google Docs', 'One click writes text/html and text/plain to the clipboard through the ClipboardItem API.'],
      ['Paste in Docs', 'Press Ctrl+V or Cmd+V. Formulas appear as sharp 3x Retina PNG images, tables stay tables.'],
    ],
    table: {
      head: ['Capability', 'markdowntodocs.com', 'Native Google Docs Markdown'],
      rows: [
        ['LaTeX & Word OMML Equations', '3x/2x Retina PNG in Google Docs + editable OMML in Word', 'Leaves raw LaTeX syntax (\\frac{a}{b}) untouched'],
        ['Mermaid Diagrams (Flowchart, Sequence, Gantt, Pie)', 'Renders locally & pastes as crisp 2x Retina PNG images', 'Pastes raw ```mermaid source code'],
        ['ChatGPT / DeepSeek / Kimi / Perplexity Citations', 'Auto-cleans reference tokens & dead sandbox:/ links', 'Keeps broken markers and dead links'],
        ['100% Local Processing (No Drive Upload)', 'Runs purely in your browser with zero uploads', 'Requires uploading/importing in Google Drive'],
      ],
    },
    extraTitle: 'Why not just native Google Docs Markdown?',
    faq: [
      ['How do I copy ChatGPT output to Google Docs with formulas?', 'Paste the answer into the editor and press Copy for Google Docs. Each equation is rendered locally and pasted as a 3x Retina PNG, so it stays sharp when zoomed.'],
      ['Does it work for Claude, Gemini and Perplexity?', 'Yes. The cleaner recognises citation and source markers from ChatGPT, Claude, Gemini, DeepSeek, Kimi, Perplexity, Qwen and Copilot.'],
      ['Why do tables break when I paste straight from a chat?', 'Chats copy raw pipe characters. The extension converts GFM tables to real HTML tables before copying, so Google Docs creates a table.'],
      ['Can I paste markdown into Google Docs without symbols like # and **?', 'Yes. The Rich Text copy turns Markdown into formatted headings, bold text and lists, so no markup symbols remain.'],
      ['Does the text leave my computer?', 'No. Parsing, cleanup, equation rendering and copying all run inside the browser with no network requests.'],
    ],
  },
  {
    file: 'deepseek-kimi-to-word.html',
    title: 'DeepSeek, Kimi & Qwen to Word: Formulas to OMML, Wide Tables to Landscape',
    desc: 'Convert DeepSeek, Kimi and Qwen answers to Word DOCX locally. Display math becomes native OMML equations and wide tables export as Landscape pages.',
    h1: 'DeepSeek, Kimi &amp; Qwen to Word: Native Equations and Landscape Tables',
    answer: 'Paste the DeepSeek, Kimi or Qwen answer into the editor and choose Download Word (.docx). Formulas written as \\[...\\] or \\(...\\) become native Word OMML equations you can edit, and wide tables can be exported on Landscape pages. The file is built offline.',
    steps: [
      ['Paste the answer', 'DeepSeek, Kimi and Qwen notation with \\[...\\] and \\(...\\) is recognised alongside dollar notation.'],
      ['Check the preview', 'Equations and tables render live with synchronized scrolling.'],
      ['Pick orientation', 'Choose Landscape for wide tables or Portrait for text-heavy notes.'],
      ['Download .docx', 'The OOXML package is generated in the browser. Equations are editable in Word.'],
    ],
    table: {
      head: ['Element in the answer', 'Result in Word', 'Editable'],
      rows: [
        ['Display formula in \\[...\\]', 'Native OMML equation block', 'Yes'],
        ['Inline formula in \\(...\\)', 'Inline OMML equation', 'Yes'],
        ['Wide GFM table', 'Word table on a Landscape page', 'Yes'],
        ['Code block', 'Monospace paragraph with shading', 'Yes'],
      ],
    },
    faq: [
      ['How do I convert a DeepSeek answer to Word with formulas?', 'Paste it into the editor and download the .docx. Formulas become native Word equations (OMML), not pictures.'],
      ['Does Kimi or Qwen output work the same way?', 'Yes. They use the same bracket notation, and the parser handles it identically.'],
      ['How do I keep a wide table readable in Word?', 'Select Landscape before downloading. The table gets the full page width.'],
      ['Can I merge several answers into one Word file?', 'Yes. Use Merge .md Files to join multiple documents with page breaks and a shared header or footer.'],
      ['Is the conversion done on a server?', 'No. The DOCX package is assembled locally with a bundled zip library.'],
    ],
  },
  {
    file: 'offline-markdown-to-pdf.html',
    title: 'Offline Markdown to PDF: Multi-Page and Single-Page, No Upload',
    desc: 'Print .md files to Multi-Page or Single-Page Continuous PDF in Portrait or Landscape without uploading anything. Compared with cloud converters.',
    h1: 'Offline Markdown to PDF: Private, Local, No Upload',
    answer: 'Open the .md file in Chrome, choose Multi-Page for standard paper or Single-Page Continuous for one tall page, pick Portrait or Landscape, set margins and print to PDF. The whole pipeline runs on your device, so confidential notes never reach a server.',
    steps: [
      ['Open the file', 'Enable Allow access to file URLs once, then open any local .md file.'],
      ['Choose the PDF mode', 'Multi-Page follows paper size. Single-Page Continuous produces one long page.'],
      ['Set layout', 'Portrait or Landscape, margins, font and optional running header.'],
      ['Print to PDF', 'Use the Chrome print dialog and save. No account is needed.'],
    ],
    table: {
      head: ['Criterion', 'This extension', 'Typical cloud converter'],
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
      ['How do I convert markdown to PDF without uploading the file?', 'Use a local tool. This extension renders the file in the browser and prints it with the Chrome engine, so no request is sent.'],
      ['What is Single-Page Continuous PDF?', 'The whole document is placed on one tall page without page breaks, which suits long tables, diagrams and screen reading.'],
      ['Can I print Landscape?', 'Yes. Orientation and margins are adjustable in both PDF modes.'],
      ['Does it work offline?', 'Yes. All libraries are bundled, so conversion works without a connection.'],
      ['How do I combine several .md files into one PDF?', 'Use Merge .md Files, order the documents, then print the merged result.'],
    ],
  },
];

const nav = `<nav class="nav">
        <a class="btn" href="./index.html">Home</a>
        <a class="btn" href="./chatgpt-to-google-docs.html">Google Docs</a>
        <a class="btn" href="./deepseek-kimi-to-word.html">Word</a>
        <a class="btn" href="./offline-markdown-to-pdf.html">PDF</a>
        <a class="btn" href="${YT}" target="_blank" rel="noopener noreferrer">YouTube</a>
      </nav>`;

const org = { '@type': 'Organization', name: 'DataDoc Lab', url: `${BASE}/`, sameAs: [YT] };

function render(p) {
  const url = `${BASE}/${p.file}`;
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
  <title>${esc(p.title)}</title>
  <meta name="description" content="${esc(p.desc)}" />
  <link rel="canonical" href="${url}" />
  <style>${css}</style>
  <script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
  <div class="wrap">
    <header>
      <div class="brand"><span>${esc(NAME)}</span></div>
      ${nav}
    </header>
    <section class="card">
      <h1>${p.h1}</h1>
      <div class="tldr"><strong>Short answer:</strong> ${esc(p.answer)}</div>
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
      <h2>Frequently Asked Questions</h2>
      ${p.faq.map(([q, a], i) => `<p><strong>${i + 1}. ${esc(q)}</strong><br />${esc(a)}</p>`).join('\n      ')}
    </section>
    <footer>
      Built by <a href="${YT}" target="_blank" rel="noopener noreferrer">DataDoc Lab</a> ·
      <a href="./privacy.html">Privacy Policy</a> · <a href="./index.html">All guides</a>
    </footer>
  </div>
</body>
</html>
`;
}

for (const p of PAGES) fs.writeFileSync(path.join(DOCS, p.file), render(p), 'utf8');

// --- machine-readable files ---
const pageList = ['index.html', ...PAGES.map((p) => p.file), 'privacy.html', 'uninstall.html'];
const prio = (f) => (f === 'index.html' ? '1.0' : f.endsWith('.html') && PAGES.some((p) => p.file === f) ? '0.9' : '0.4');
fs.writeFileSync(
  path.join(DOCS, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pageList
  .map((f) => `  <url>\n    <loc>${BASE}/${f === 'index.html' ? '' : f}</loc>\n    <lastmod>${TODAY}</lastmod>\n    <priority>${prio(f)}</priority>\n  </url>`)
  .join('\n')}
  <url>
    <loc>${BASE}/llms.txt</loc>
    <lastmod>${TODAY}</lastmod>
    <priority>0.5</priority>
  </url>
  <url>
    <loc>${BASE}/llms-full.txt</loc>
    <lastmod>${TODAY}</lastmod>
    <priority>0.5</priority>
  </url>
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
  'Split-screen editor with live preview, Mermaid diagrams (flowchart, sequence, class, state, gantt, pie), and synchronized scrolling.',
  'Copy for Google Docs / Word: Rich Text through the ClipboardItem API; equations and Mermaid diagrams pasted as 2x/3x Retina PNG images.',
  'Word .docx export generated offline with native OMML equations (m:oMath / m:oMathPara) and embedded PNG diagrams capped at 155 mm width.',
  'PDF printing: Multi-Page and Single-Page Continuous, Portrait and Landscape, margin control, 5 standard paper sizes (A4, Letter, Legal, A3, A5) with automatic US Letter / A4 detection.',
  'Batch merge of several .md files with page breaks and custom header / footer.',
  'Automatic cleanup of artifacts from ChatGPT, Claude, Gemini, DeepSeek, Kimi, Perplexity, Qwen and Copilot.',
  'Interface in 54 languages. Manifest V3. No servers, no OAuth, no external CDN, no telemetry.',
];
const llmsHead = `# ${NAME}\n\n> 100% local Chrome Manifest V3 extension by DataDoc Lab. Markdown and AI answers to Google Docs, Word DOCX and PDF without uploading text.\n\n`;
const links = [
  ['Home', `${BASE}/`],
  ['ChatGPT, Claude, Gemini, Perplexity to Google Docs', `${BASE}/chatgpt-to-google-docs.html`],
  ['DeepSeek, Kimi, Qwen to Word', `${BASE}/deepseek-kimi-to-word.html`],
  ['Offline Markdown to PDF', `${BASE}/offline-markdown-to-pdf.html`],
  ['Privacy Policy', `${BASE}/privacy.html`],
  ['YouTube', YT],
];
fs.writeFileSync(
  path.join(DOCS, 'llms.txt'),
  `${llmsHead}## Capabilities\n${caps.map((c) => `- ${c}`).join('\n')}\n\n## Pages\n${links.map(([n, u]) => `- [${n}](${u})`).join('\n')}\n\n## Full documentation\n- ${BASE}/llms-full.txt\n`,
  'utf8'
);
fs.writeFileSync(
  path.join(DOCS, 'llms-full.txt'),
  `${llmsHead}## Capabilities\n${caps.map((c) => `- ${c}`).join('\n')}\n\n## Privacy model\nAll parsing (marked), sanitising (DOMPurify), math (KaTeX), diagrams (Mermaid) and DOCX packaging (fflate) are bundled locally. Zero network requests with user text.\n\n${PAGES.map(
    (p) =>
      `## ${p.title}\n${p.answer}\n\nSteps:\n${p.steps.map(([n, s], i) => `${i + 1}. ${n}: ${s}`).join('\n')}\n\nFAQ:\n${p.faq.map(([q, a]) => `Q: ${q}\nA: ${a}`).join('\n\n')}\n`
  ).join('\n')}\n## Setup for local files\nOpen chrome://extensions, choose Details on the extension and enable Allow access to file URLs.\n\n## Links\n${links.map(([n, u]) => `- ${n}: ${u}`).join('\n')}\n`,
  'utf8'
);

// Bundle standalone 100% local live web converter into docs/assets/web-converter.js
await viteBuild({
  root: ROOT,
  publicDir: false,
  build: {
    outDir: path.join(DOCS, 'assets'),
    emptyOutDir: false,
    minify: 'esbuild',
    sourcemap: false,
    lib: {
      entry: path.join(ROOT, 'src', 'web-converter.ts'),
      name: 'MarkdownToDocsWeb',
      formats: ['iife'],
      fileName: () => 'web-converter.js',
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});

console.log('GEO pages + live web converter generated:', PAGES.length, 'pages + sitemap, robots, llms files');
