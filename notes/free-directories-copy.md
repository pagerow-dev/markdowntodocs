# Free Directories Launch Copy — Markdown to Docs (`markdowntodocs.com`)

> Internal notes only — stored in `notes/`, **NOT** published in `docs/` or submitted automatically. Copy-paste into each directory when ready.

## Core Facts (Keep Consistent Everywhere)
- **Product Name:** Markdown Viewer, Editor & Converter to Google Docs, Word & PDF (short: **Markdown to Docs**)
- **Publisher:** PageRow
- **Website:** `https://markdowntodocs.com/`
- **Chrome Web Store:** `https://chromewebstore.google.com/detail/markdown-viewer-editor-co/fiabfcimmdnngmdhbgkokbhljffkcffk`
- **Support Email:** `support@markdowntodocs.com`
- **Privacy Policy:** `https://markdowntodocs.com/privacy.html`
- **Pricing:** Core viewer, Paste AI cleanup, Google Docs copy, Multi-Page PDF, Mermaid Standard (2x) PNG & vector SVG, Excel/Sheets copy & CSV are **Free Forever ($0)**. PRO features (Word `.docx` with editable supported equations, Batch Merge, Single-Page Continuous PDF, headers/footers, Quick Styles, Document Accent, High-res 3x PNG) are **free for everyone during Early Access** (no card, no sign-up; pricing announced at least 14 days ahead).
- **Honest technical limits to include:**
  - 100% local in-browser processing; zero document uploads, zero analytics/trackers, zero cookies.
  - Chrome extension requests only `storage`; automatic `file://` `.md` viewing is opt-in (enable *Allow access to file URLs*).
  - In Word (`.docx`), supported equations (fractions, roots, sums, integrals, sub/superscripts) export as editable Word equations; complex formulas (matrices, `cases`, multi-line `align`) stay as source text with a warning.

---

## 1. SaaSHub
- **Name:** Markdown to Docs
- **URL:** `https://markdowntodocs.com/?utm_source=saashub&utm_medium=directory&utm_campaign=launch`
- **Tagline:** Local Markdown viewer, editor, and AI chat converter for Google Docs, Word (.docx), and PDF.
- **Categories:** Markdown Editors, Document Converters, Productivity, Chrome Extensions, PDF Tools
- **Pricing Model:** Freemium (Free core + PRO unlocked free during Early Access)
- **Description:**
  > Markdown to Docs converts local `.md` files and AI responses (ChatGPT, Claude, Gemini, DeepSeek, Mistral, Perplexity, Qwen, Kimi, Copilot, and more) into clean Google Docs, Microsoft Word (`.docx`) with editable supported equations, print-ready PDF, Mermaid PNG/SVG diagrams, and Excel/Sheets tables. Everything runs strictly in browser memory with zero file uploads, no account required, and zero trackers. Extension `file://` auto-open is opt-in and requests only `storage` permission.
- **Alternatives to tag:** StackEdit, Dillinger, Typora, Obsidian (for export), CloudConvert, Pandoc (GUI alternative for browser users)

---

## 2. Launching Next
- **Startup / Product Name:** Markdown to Docs (by PageRow)
- **URL:** `https://markdowntodocs.com/?utm_source=launchingnext&utm_medium=directory&utm_campaign=launch`
- **One-liner:** Turn AI chats and Markdown files into clean Google Docs, editable Word (.docx), and PDF locally in your browser.
- **Pitch (Short):**
  > Copying answers from ChatGPT, Claude, DeepSeek, or Gemini into Google Docs or Word usually leaves raw `**`, broken tables, citation tags, and unrendered LaTeX. Markdown to Docs cleans formatting from 14+ AI platforms, preserves tables and leading zeros (like `007`), builds `.docx` files with editable supported equations locally, exports clean A4/Letter PDFs without corner URLs, and repairs Mermaid diagrams into PNG or vector SVG — all offline in your browser with no sign-up and zero document uploads.
- **Tags:** productivity, markdown, ai-tools, chrome-extension, privacy-first, pdf

---

## 3. DevHunt
- **Product Name:** Markdown to Docs
- **URL:** `https://markdowntodocs.com/?utm_source=devhunt&utm_medium=directory&utm_campaign=launch`
- **Chrome Extension URL:** `https://chromewebstore.google.com/detail/markdown-viewer-editor-co/fiabfcimmdnngmdhbgkokbhljffkcffk?utm_source=devhunt&utm_medium=directory&utm_campaign=launch`
- **Tagline:** Local-first `.md` viewer & AI chat converter to Docs, editable Word math, Mermaid SVG & clean PDF.
- **Maker Comment / Description:**
  > Built to solve an everyday annoyance: moving technical answers from ChatGPT, Claude, DeepSeek, and local `.md` docs into Google Docs, Word, or PDF without fighting raw markdown, broken Mermaid labels, or cut-off tables.
  >
  > Key details for devs:
  > - 100% client-side (bundled `marked`, `DOMPurify`, `KaTeX`, `Mermaid`, `fflate`) — zero CDNs, zero uploads, zero trackers.
  > - Minimal MV3 manifest: only `["storage"]` permission; `file:///*.{md,markdown,mdown,mkd}` is opt-in and raw GitHub is limited to `https://raw.githubusercontent.com/*`.
  > - Honest math export: fractions, roots, sums, integrals, and sub/superscripts convert into editable Word OMML equations; complex environments (`pmatrix`, `cases`, `align`) stay as source text with a warning instead of failing silently.
  > - Exports crisp 2x PNG and vector SVG diagrams with Pan & Zoom, plus Excel/Sheets copy & UTF-8 CSV.
- **Categories:** Developer Tools, Productivity, Browser Extensions, Documentation

---

## 4. SourceForge
- **Project Name:** Markdown Viewer, Editor & Converter to Google Docs, Word & PDF
- **Homepage URL:** `https://markdowntodocs.com/?utm_source=sourceforge&utm_medium=directory&utm_campaign=launch`
- **Summary (short):** Client-side Markdown viewer, editor, and converter for Google Docs, Word (.docx) with editable supported equations, PDF, Mermaid diagrams, and Excel/CSV.
- **Full Description:**
  > Markdown Viewer, Editor & Converter (by PageRow) is a browser-based workspace and Chrome extension for viewing, editing, merging, and exporting Markdown documents and AI chat outputs (14+ AI platforms including ChatGPT, Claude, Gemini, DeepSeek, Mistral, Perplexity, Qwen, and Kimi).
  >
  > Features:
  > - Copy for Google Docs: formatted headings, checklists, editable tables sized to the page, and sharp equation images with no Google Drive login.
  > - Word (`.docx`) export: creates genuine DOCX files locally; supported equations (fractions, roots, sums, integrals, sub/superscripts) export as editable Word equations, while complex formulas such as matrices or `cases` remain source text with a warning.
  > - Clean PDF output: A4, Letter, Legal, A3, and A5 paper sizes, Portrait/Landscape, Multi-Page or Single-Page Continuous mode, custom margins, 10 office fonts (10–24 pt, 10 sizes), and no corner website URLs.
  > - Mermaid auto-repair: renders locally and exports Standard (2x) PNG (white or transparent), vector SVG with Pan & Zoom, and High-res (3x) PNG (Early Access).
  > - Tables to Excel / Google Sheets & CSV: 1-click copy or UTF-8 CSV download keeping Cyrillic and accented characters intact.
  > - Multi-file `.md` merge: combine multiple files with optional filename headings, dividers, page breaks, and Word headers/footers.
  > - Privacy by design: all processing stays inside browser memory with zero uploads, zero cookies, and zero tracking scripts. Local `file://` auto-viewing in Chrome is opt-in.
- **Platforms:** Web Browser, Chrome, Windows, macOS, Linux, ChromeOS
- **Categories:** Text Editors, Document Management, Conversion Tools

---

## 5. AlternativeTo
- **Application Name:** Markdown to Docs
- **Official Website:** `https://markdowntodocs.com/?utm_source=alternativeto&utm_medium=directory&utm_campaign=launch`
- **License / Cost:** Freemium (Proprietary; free core forever, PRO unlocked free during Early Access)
- **Platforms:** Online, Google Chrome
- **Short Description:** Privacy-first local Markdown editor and AI chat converter exporting to Google Docs, editable Word (.docx), PDF, Mermaid PNG/SVG, and Excel/CSV without uploads.
- **Full Description:**
  > Markdown to Docs lets you paste answers from ChatGPT, Claude, Gemini, DeepSeek, Mistral, or Perplexity (or open local `.md` files) and export clean Google Docs, editable Microsoft Word (`.docx`), print-ready PDF, Mermaid PNG/SVG diagrams, or Excel/Google Sheets tables — directly in your browser. All parsing, math rendering, diagramming, and file creation run locally with zero uploads, no sign-up, and no trackers. In Word `.docx` export, supported equations (fractions, roots, sums, integrals, sub/superscripts) become editable equations, while complex matrices remain source text with a warning. Auto-opening local `file://` files in Chrome is opt-in via *Allow access to file URLs*.
- **Alternatives To:** StackEdit, Dillinger, Typora, CloudConvert, HackMD, Markdown Preview Enhanced
- **Tags:** markdown, markdown-editor, markdown-to-pdf, markdown-to-word, google-docs, mermaid, latex, privacy-focused, offline, chrome-extension
