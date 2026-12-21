# Chrome Web Store Submission Checklist — PageRow (Updated 2026-12-21)

1. **Extension Package (`release/markdown-docs-pdf-studio.zip`)**
   - Built via `npm test && npm run build && npm run package`.
   - Confirm ZIP size is `< 5 MB` (expected ~1.8–2.0 MB with bundled local Mermaid, KaTeX, fflate, marked, DOMPurify).
   - Confirm `manifest.json` is strictly at the root of the ZIP.
   - Confirm `store-listings/`, `store-assets/`, `docs/`, `docs/assets/img/`, `docs/assets/og-*.png`, `docs/404.html`, `*.md`, `node_modules/`, `.map`, `.DS_Store`, and `.git/` are NOT inside `dist/` or the ZIP.
   - Confirm `public/manifest.json` uses `"__MSG_extName__"` and `"__MSG_extDescription__"` with `"default_locale": "en"`.
   - Confirm all JS files in `dist/` are pure ASCII (UTF-8 safe).

2. **Store Listing Localizations (`store-listings/*.md`)**
   - Upload all 54 locale texts (`Name <= 75`, `Short Description <= 132`, `Full Description 4,100–4,500 chars`).
   - Confirm accurate specs: `14+ AI platforms` and `10–24 pt (10 sizes)` across 10 office fonts.
   - Zero forbidden keywords (`free`, `best`, `recommended`, `premium`, `#1`, `Microsoft`, `Tier-1`, `Tier-2`).
   - Neutral rating UI confirmed (no review gating): equal links to Chrome Web Store reviews and support form.

3. **Store Graphic Assets (`store-assets/*.png`)**
   - All assets verified as 24-bit RGB PNG (no alpha channel, no gradients, no drop shadows):
     - `promo-440x280.png` (Small Promo Tile 440x280 — Before / After)
     - `screenshot-1-1280x800.png` (No More Broken Formatting — Raw AI Cleanup)
     - `screenshot-2-1280x800.png` (Copy AI Answers to Google Docs)
     - `screenshot-3-1280x800.png` (Equations You Can Edit in Word)
     - `screenshot-4-1280x800.png` (PDFs Without Awkward Page Breaks)
     - `screenshot-5-1280x800.png` (Multiple Files. One Polished Document.)

4. **Ready-to-Paste CWS Privacy Tab Answers (English)**
   - **Publisher:** `PageRow`
   - **Homepage URL:** `https://markdowntodocs.com/`
   - **Support URL:** `https://markdowntodocs.com/support.html`
   - **Privacy Policy URL:** `https://markdowntodocs.com/privacy.html`
   - **Support Email:** `support@markdowntodocs.com`
   - **Support Form URL:** `https://forms.gle/zqfSjAYLtBGDnu7j8`
   - **Uninstall Feedback Form URL:** `https://forms.gle/gJb8syKJEdGC7fV6A`

   - **Single Purpose Description:**
     > View, edit, merge, and convert local Markdown files and pasted AI text (14+ AI platforms) into clean Google Docs Rich Text, editable Word (.docx) files, HTML, CSV, PNG/SVG diagrams, and PDF directly inside Chrome using 10 office fonts and 10–24 pt (10 sizes).

   - **Permission Justification — `storage`:**
     > Saves user preferences locally via chrome.storage.local: Light/Dark/System theme, preview font and size, zoom level, local draft text, dismissed onboarding banner state, and an optional locally stored PRO activation key. No data is transmitted to any external server.

   - **Content Script Scope Justification — `file:///*.md`, `file:///*.markdown`, `file:///*.mdown`, `file:///*.mkd` (opt-in):**
     > Formats local Markdown files when the user manually turns on "Allow access to file URLs" in chrome://extensions, providing a readable view with a Rendered/Raw toggle.

   - **Content Script Scope Justification — `https://raw.githubusercontent.com/*`:**
     > Formats raw Markdown files hosted on GitHub raw URLs with a Rendered/Raw toggle and quick export toolbar. No other website hosts are requested.

   - **Remote Code:** `No, I am not using remote code.` (All libraries — `marked`, `DOMPurify`, `KaTeX`, `Mermaid`, `fflate` — are bundled locally inside the extension package.)
   - **Data Usage Certification:** `0` categories collected or transmitted (no personal info, health, financial, authentication, communications, location, web history, user activity, or website content sent anywhere; zero analytics or trackers in v1.0).
   - **Voluntary Feedback Note:** Clicking the support or uninstall form opens a separate Google Form chosen by the user; no document text, file paths, or identifiers are attached automatically.
   - **CWS Card Copy Reminder:** Avoid the word `free` inside Chrome Web Store listing copy.

5. **Post-Publish Follow-Up**
   - Once the Chrome Web Store listing URL is assigned, paste it into `CWS_EXTENSION_URL` in `src/config/extension.ts`, rebuild (`npm run build && npm run package`), and confirm the header button and rating links switch automatically.
