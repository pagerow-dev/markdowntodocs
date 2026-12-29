# Build Instructions — Markdown to Docs (Firefox MV3 v1.0.3)

This source archive reproduces `release/markdown-docs-pdf-studio-firefox-v1.0.3.zip` from TypeScript, HTML, CSS, and local npm dependencies.

## Verified Environment & System Requirements
- **OS:** macOS (Darwin) — build scripts use cross-platform Node.js APIs and standard `zip`/`unzip` CLI tools (no macOS-only tools or hardcoded absolute paths).
- **Node.js:** `v26.13.1` (exact version tested)
- **npm:** `11.20.0` (exact version tested)
- **System utilities:** Standard `zip` and `unzip` CLI utilities are required by `scripts/build-extension.mjs` (for example, `apt install zip unzip` on Debian/Ubuntu Linux).
- **Build tools:** Vite `^6.2.0` (locked in `package-lock.json`), TypeScript `^5.7.3` (locked in `package-lock.json`), esbuild (bundled via Vite).

## Exact Build Commands

```bash
npm ci
npm run build:firefox
```

## Build Output
- Unpacked extension directory: `dist-firefox/`
- Packaged AMO ZIP (`manifest.json` at root): `release/markdown-docs-pdf-studio-firefox-v1.0.3.zip`

## Notes for AMO Reviewers
1. **Desktop-only & local-only processing:** Targets Firefox Desktop (`gecko.id: "markdown-to-docs@markdowntodocs.com"`, `gecko.strict_min_version: "142.0"`, no `gecko_android`). `chrome.windows?.update` is safely guarded in `src/background.ts`. All runtime dependencies are bundled from npm (`marked`, `dompurify`, `katex`, `mermaid`, `fflate`) with zero remote code, external CDNs, analytics, or uploads. `browser_specific_settings.gecko.data_collection_permissions.required` is set to `["none"]`.
2. **Permissions & `content_scripts.include_globs`:** Only `"storage"` is requested (for theme, document formatting preferences, atomic draft persistence `md_studio_draft_v2`, and optional Undo backup). `content_scripts[0].include_globs` restricts `https://raw.githubusercontent.com/*` matching strictly to `.md`, `.markdown`, `.mdown`, and `.mkd` paths (including case variants and query/hash suffixes).
3. **HTML & SVG sanitization (`UNSAFE_VAR_ASSIGNMENT` linter warnings):**
   - Rendered Markdown HTML is sanitized via `DOMPurify.sanitize(...)` inside `src/markdown-engine.ts` (`sanitizeRenderedHtml`) before DOM insertion in `studio.ts`, `content.ts`, and `clipboard-html.ts`. KaTeX MathML `<annotation>` tags are stripped and `<semantics>` unwrapped inside `katexMathRenderer` so Gecko never displays duplicate raw LaTeX text inside `<math>`.
   - Mermaid SVG output (`securityLevel: 'strict'`, `htmlLabels: false`) is additionally passed through `DOMPurify.sanitize(...)` (`sanitizeMermaidSvg` in `src/lib/mediaExport.ts` with `USE_PROFILES: { svg: true, svgFilters: true, html: true }`, `ADD_TAGS: ['style', 'foreignObject']`, and `HTML_INTEGRATION_POINTS: { foreignobject: true }` — while forbidding `<script>`, `<iframe>`, `<object>`, `<embed>`, `<form>`, `<input>`, and `on*` event handlers) before every `innerHTML` assignment in `src/studio.ts`.
   - Remaining `UNSAFE_VAR_ASSIGNMENT` warnings (`19` total in `addons-linter` for `v1.0.3`: `clipboard-html`: 1, `content.js`: 3, `studio`: 9, `mermaid.core`: 6) originate from static SVG icon constants (`THEME_ICONS`, `VIEW_MODE_ICONS`), `DOMPurify`-sanitized HTML/SVG, or third-party `dompurify` / `mermaid` internals.
4. **Third-party `DANGEROUS_EVAL` linter warnings:** The `3` `Function` constructor warnings reported by `addons-linter` originate solely inside unmodified third-party npm packages bundled by `mermaid` (`v12.4.1`: `graph`, `cytoscape.esm`, `cynefin`). None of our first-party source files use `eval` or `new Function`.
5. **Summary of `addons-linter` on `v1.0.3`:** `0` errors, `0` notices, `0` manifest warnings (`include_globs` accepted cleanly), `22` warnings (`3` `DANGEROUS_EVAL` + `19` `UNSAFE_VAR_ASSIGNMENT`).
5. **What changed in v1.0.3:** Editable ECMA-376 OMML matrices and piecewise cases (`pmatrix`, `bmatrix`, `Bmatrix`, `vmatrix`, `Vmatrix`, `matrix`, `cases`) and `\vec` accents (`<m:acc>`) in Word `.docx` export; KaTeX duplicate raw LaTeX fix on Gecko; currency vs. single-number math fix (`$6$`, `$5$`, `$0$`); Viewer → Studio `viewerHandoff` safety (no `sourceUrl`, atomic failure handling); atomic web draft storage (`md_studio_draft_v2`); removal of background clipboard auto-overwrite (`autoCopyTimer`); CSV/TSV formula-injection guard; compact `ⓘ` header/footer compatibility tooltip (`PDF: not supported in Firefox`, `Word (.docx): included when checked`).
6. **ASCII JS post-processing:** `scripts/build-extension.mjs` re-emits built JS files with esbuild `charset: 'ascii'` and converts non-ASCII characters inside regex literals into `\uXXXX` escapes to prevent encoding issues across browsers.
7. **PDF headers/footers & test credentials:** The PDF button caption honestly displays `A4 / Letter · Print PDF` and directs users to Firefox Print → *More settings* → uncheck *Headers and footers* to hide browser URL/date. No login or test credentials are required.
