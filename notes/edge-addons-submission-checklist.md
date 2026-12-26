# Microsoft Edge Add-ons Submission Checklist — PageRow (v1.0.2 Verification Build)

> **Scope note:** Built strictly from the existing CWS v1.0.2 `dist/` output without modifying `public/manifest.json`, `public/_locales/`, `store-listings/`, `release/markdown-docs-pdf-studio.zip`, or any CWS release branch.

## 1. Verification Package (`release/markdown-docs-pdf-studio-edge-v1.0.2.zip`)
- Built and verified via: `node scripts/package-edge.mjs`
- **ZIP path:** `release/markdown-docs-pdf-studio-edge-v1.0.2.zip`
- **Size:** `1,924,122 bytes` (`1,879.03 KB`, strictly `< 5 MB`)
- **Files:** `193` files, `manifest.json` strictly at the ZIP root
- **Purity checks passed:**
  - `70` pure-ASCII JS bundles checked
  - Zero external CDN URLs (`cdn.jsdelivr.net`, `unpkg.com`, `cdnjs.cloudflare.com`, `https://cdn.`)
  - Zero forbidden entries (`store-listings/`, `store-assets/`, `video-sources/`, `docs/`, `growth-kit/`, `*.map`, `.DS_Store`, `__MACOSX`, `Thumbs.db`)

## 2. `manifest.json` & Permissions Audit
- **`manifest_version`:** `3` (Manifest V3)
- **`version`:** `1.0.2`
- **`default_locale`:** `en` (`54` locale directories included in `_locales/`)
- **`name`:** `__MSG_extName__` (`en`: 62 chars — `Markdown Viewer, Editor & Converter to Google Docs, Word & PDF`)
- **`description`:** `__MSG_extDescription__` (`en`: 121 chars — `Open local .md files in Chrome and turn Markdown or AI answers into clean Google Docs, Word and PDF. Private, no uploads.`)
- **Chrome-only / forbidden keys absent:** no `update_url`, no `key`, no `oauth2`
- **CSP (`content_security_policy.extension_pages`):**
  `script-src 'self'; object-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:;`
- **Requested `permissions`:** `["storage"]` only
- **`content_scripts[0].matches`:**
  - `file:///*.md`
  - `file:///*.markdown`
  - `file:///*.mdown`
  - `file:///*.mkd`
  - `https://raw.githubusercontent.com/*`

### Ready-to-Paste Partner Center Permission Justifications
- **`storage`:** Saves user preferences locally via `chrome.storage.local` (Light/Dark/System theme, preview font and size, zoom level, local draft text, dismissed onboarding banner state, and an optional locally stored PRO activation key). No data is transmitted to any external server.
- **`file:///*.{md,markdown,mdown,mkd}` (opt-in):** Formats local Markdown files automatically when the user manually enables **Allow access to file URLs** on the extension Details page in `edge://extensions`.
- **`https://raw.githubusercontent.com/*`:** Formats raw Markdown files hosted on GitHub raw URLs with a Rendered/Raw toggle and quick export toolbar. No other website hosts are requested.
- **Remote code:** None. All libraries (`marked`, `DOMPurify`, `KaTeX`, `Mermaid`, `fflate`) are bundled locally inside the package.

## 3. Local `file://` Access Testing in Microsoft Edge
1. Open `edge://extensions` in Microsoft Edge.
2. Enable **Developer mode** (left sidebar toggle).
3. Click **Load unpacked** and select `dist/` (or drag `release/markdown-docs-pdf-studio-edge-v1.0.2.zip` onto the extensions page).
4. Click **Details** on **Markdown Viewer, Editor & Converter to Google Docs, Word & PDF**.
5. Toggle **Allow access to file URLs** ON.
6. Open a local `.md` file (`file:///.../test.md`) and verify:
   - [ ] Automatic rendering triggers with the sticky toolbar (Rendered / Raw toggle, theme switch, Open in Studio).
   - [ ] Tables, KaTeX math formulas, and raw GitHub `.md` URLs (`https://raw.githubusercontent.com/...`) render cleanly.
   - [ ] Studio opens via toolbar icon click and handles **Copy for Google Docs**, **Word (.docx)** download with editable equations, **PDF** print preview, and **Mermaid** PNG/SVG export.
   - [ ] No console errors in the service worker or Studio tab.
7. **Copy note:** `welcome.html` currently instructs users to open `chrome://extensions`; Microsoft Edge automatically redirects `chrome://extensions` to `edge://extensions`. In a future Edge-specific release branch, consider changing that text to `edge://extensions` (and updating `en` description wording `"in Chrome"` → `"in Edge"`).

## 4. Icons & Partner Center Graphic Assets
### In-Package Icons (Verified)
- `icons[16]` / `action.default_icon[16]`: `icons/icon16.png` (`16×16` PNG, 470 B)
- `icons[32]` / `action.default_icon[32]`: `icons/icon32.png` (`32×32` PNG, 815 B)
- `icons[48]` / `action.default_icon[48]`: `icons/icon48.png` (`48×48` PNG, 1,086 B)
- `icons[128]` / `action.default_icon[128]`: `icons/icon128.png` (`128×128` PNG, 2,851 B)

### Store Listing Assets Required for Edge Partner Center
- [ ] **Store logo (`300×300` PNG):** **Action item** — generate a crisp `300×300` PNG logo before final submission (Chrome Web Store uses `128×128`, whereas Edge Partner Center requires `300×300`).
- [x] **Small promotional tile (`440×280` PNG):** `store-assets/promo-440x280.png`
- [x] **Large promotional tile (`1400×560` PNG):** `store-assets/promo-marquee-1400x560.png`
- [x] **Screenshots (`1280×800` PNG, 5 available):** `store-assets/screenshot-1-1280x800.png` through `store-assets/screenshot-5-1280x800.png`

## 5. Edge-Specific Pre-Submission & Post-Publish Checks
- [ ] Upload `release/markdown-docs-pdf-studio-edge-v1.0.2.zip` in Partner Center and confirm all `54` `_locales/` directories pass Edge package validation (if Partner Center flags any unsupported locale code, trim only in a separate Edge branch — do not edit `public/_locales/` on `main`).
- [ ] **Review URL note:** Inside `src/config/extension.ts`, `CWS_EXTENSION_URL` currently points to the Chrome Web Store listing (`fiabfcimmdnngmdhbgkokbhljffkcffk`), so the in-extension rating widget links to Chrome Web Store reviews. Note this in Partner Center certification notes for v1.0.2, and switch it to the Edge Add-ons listing URL in a dedicated Edge branch/build once the Edge ID is assigned.
- [ ] **Store listing metadata:**
  - **Publisher:** `PageRow`
  - **Homepage URL:** `https://markdowntodocs.com/`
  - **Support URL:** `https://markdowntodocs.com/support.html`
  - **Privacy Policy URL:** `https://markdowntodocs.com/privacy.html`
  - **Support Email:** `support@markdowntodocs.com`
