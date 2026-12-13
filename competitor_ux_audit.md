# Competitor UX Audit: AI & Markdown → Google Docs, Word & PDF

**Scope:** MassiveMark (BibCit), Typora, StackEdit, Docs to Markdown Pro, MarkDownload, Markdown Viewer, plus Reddit (`r/ChatGPT`, `r/ClaudeAI`, `r/ObsidianMD`, `r/googledocs`) & Chrome Web Store 1–3★ user reviews.

---

## TOP-5 Reasons Users Pay Money in "AI / Markdown → Google Docs, Word & PDF"

1. **Equations & LaTeX Preservation (`$...$` and `$$...$$` → Google Docs & Word):**
   - Google Docs has no native LaTeX parser and its built-in equation toolbar is painfully slow for multi-step calculus, physics, or ML derivations. STEM students, researchers, and engineers happily pay for tools (like MassiveMark / BibCit) that convert LaTeX into native Word OMML (`<m:oMath>`) for `.docx` and clean rendered equations (or crisp high-DPI images) for Google Docs instead of raw `\frac{a}{b}` text or red spellcheck underlines.
2. **Clean Rich Text Paste Without Chat UI Clutter:**
   - Copying directly from ChatGPT, Claude, or Gemini web UIs pulls dark/light chat bubbles, extra line breaks, or raw `**` and `###` markers. Users pay for 1-click `ClipboardItem` (`text/html` + `text/plain`) bridges that keep headings, nested lists, checkboxes, callouts, and GFM tables intact in Google Docs, Word, and Gmail.
3. **Real Office Page Formatting (Fonts, Page Size, Margins, Line Spacing):**
   - Writers and consultants want documents ready to submit in `Arial`, `Calibri`, `Times New Roman`, `Georgia`, `Cambria`, `Garamond`, etc. at `11 pt` with exact `A4` / `US Letter` / `Legal` sizing and `1.0"` (`25.4 mm`) standard Word/Docs margins across Live Preview, PDF, and `.docx`.
4. **Zero Cloud Lock-In & Local Privacy for Sensitive Drafts:**
   - Corporate engineers and researchers refuse extensions that demand Google Drive OAuth, mandatory sign-in, or uploading confidential specs to third-party servers.
5. **Multi-File Bundling & Instant Local `.md` Viewing:**
   - Users moving multi-chapter Obsidian notes or Git specs into client deliverables value merging multiple `.md` files with page breaks alongside seamless rendering of local `file:///*.md` and `raw.githubusercontent.com` pages.

---

## TOP-5 Things Users Hate in Free Half-Baked Tools

1. **Surprise Paywalls & Forced Google Drive OAuth:**
   - Leading 1★ complaints on CWS AI-exporter extensions cite hidden paywalls after pasting long chats and intrusive Google account login popups just to transfer text into Google Docs.
2. **Broken or Duplicated Formulas in Google Docs (`NN`, `O(N)O(N)`, Flat Fractions):**
   - Copying KaTeX DOM directly pastes BOTH the hidden `katex-mathml` accessibility node AND the visual `katex-html` node, creating `NN` or `O(N)O(N)` duplicates in Google Docs/Word—or flattens fractions into awkward plain text flagged by spellcheck.
3. **Shrunken, Clipped PDFs with `chrome-extension://` URL Headers:**
   - Many web-to-PDF extensions forget to reset flex/grid/overflow containers in `@media print`, shrinking the document into a tiny box on page 1, slicing tables/code mid-row, or printing ugly `chrome-extension://.../studio.html` URLs and mismatched top/bottom margins.
4. **Silent `file://` Failures (`Allow access to file URLs` Confusion):**
   - Legacy Markdown viewers with 200k–600k users get flooded with 1★ reviews because Chrome disables `file:///` access by default and users see raw text with no clear dismissible onboarding guide.
5. **Cluttered Toolbars, Unaligned Columns & Pitch-Black Dark Modes:**
   - Free utilities often stack uneven toolbars (misaligned editor vs preview), duplicate `Copy`/zoom buttons, truncate extension names, or ship `#000000` dark modes with unreadable low-contrast controls.

---

## Direct Stage 2 Architecture Mapping

| Audit Finding | Stage 2 Implementation |
|---|---|
| Broken/duplicated math in Google Docs | `src/math-png.ts` renders complex/display equations at **3x DPI transparent Retina PNG** (`<img>` in `ClipboardItem` `text/html`), while simple variables (`$N$`, `$T$`) render as crisp `<i>N</i>`. |
| Word equations | `src/omml.ts` + `src/docx-export.ts` emit native Word OMML (`<m:oMath>` / `<m:oMathPara>` with `Cambria Math`). |
| Shrunken/asymmetric PDFs & URL headers | Full `@media print` reset (`display: block`, `height: auto`, `overflow: visible`, `pre-wrap`) + dynamic `@page { size; margin: 25.4mm/12.7mm/38mm; }` + zero margin boxes. |
| Office typography expectations | Exact 10 Word/Docs fonts (`Arial`..`Courier New`) with macOS/Windows fallbacks, `10–20 pt`, `A4/Letter/Legal`, `25.4/12.7/38 mm`, `1.15/1.5/2.0` spacing synced across Preview, PDF, Clipboard & DOCX. |
| Toolbar clutter & dark mode fatigue | Symmetrical 2-row (`36px + 36px`) aligned toolbars, `Paste AI` 1-click clipboard import, `34px` status bars, no `Outline` bloat, and airy 3-mode theme (`☀` \| `☾` \| `Auto`). |
