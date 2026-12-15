# Chrome Web Store Submission Checklist — PageRow

1. **Extension Package (`release/markdown-docs-pdf-studio.zip`)**
   - Built via `npm test && npm run build && npm run package`.
   - Confirm ZIP size is `< 5 MB`.
   - Confirm `store-listings/`, `store-assets/`, `docs/`, `*.md`, `node_modules/`, and `.git/` are NOT present inside `dist/` or the ZIP.
   - Confirm `public/manifest.json` uses `"__MSG_extName__"` and `"__MSG_extDescription__"` with `"default_locale": "en"`.
2. **Store Listing Localizations (`store-listings/*.md`)**
   - Upload all 54 locale texts (`Name <= 75`, `Short Description <= 132`, `Full Description 4,100–4,500 chars`).
   - Verified zero forbidden keywords (`free`, `best`, `recommended`, `premium`, `#1`, `Microsoft`, `Tier-1`, `Tier-2`).
3. **Store Graphic Assets (`store-assets/*.png`)**
   - All assets verified as 24-bit RGB PNG (no alpha channel, no gradients, no drop shadows):
     - `promo-440x280.png` (Small Promo Tile 440x280 — Before / After)
     - `screenshot-1-1280x800.png` (No More Broken Formatting — Raw AI Cleanup)
     - `screenshot-2-1280x800.png` (Copy AI Answers to Google Docs)
     - `screenshot-3-1280x800.png` (Equations You Can Edit in Word)
     - `screenshot-4-1280x800.png` (PDFs Without Awkward Page Breaks)
     - `screenshot-5-1280x800.png` (Multiple Files. One Polished Document.)
4. **Privacy & URLs**
   - Publisher: `PageRow`
   - Privacy Policy URL: `https://markdowntodocs.com/privacy.html`
   - Homepage URL: `https://markdowntodocs.com/`
   - Support URL: `https://markdowntodocs.com/support.html`
   - Support Email: `support@markdowntodocs.com`
   - Support Form URL: `https://forms.gle/zqfSjAYLtBGDnu7j8`
   - Uninstall Feedback URL: `https://forms.gle/gJb8syKJEdGC7fV6A`
   - Permission Justification (`storage` only): Persist user theme, preview typography settings, local draft text, dismissed `file://` banner state, and optional local license key. Zero external servers.
5. **Single Purpose Statement**
   - View, edit, merge, and convert Markdown files and AI text locally into Rich Text (Google Docs/Word), DOCX, HTML, and PDF inside Chrome.
