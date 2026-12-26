# Privacy Policy — Markdown Viewer, Editor & Converter to Google Docs, Word & PDF

**Effective & Last Updated:** December 21, 2026 (`2026-12-21`)  
**Publisher:** PageRow ([https://markdowntodocs.com/](https://markdowntodocs.com/))  
**Support:** `support@markdowntodocs.com`

## Processed Locally in Your Browser

Your text is never uploaded. Both the Chrome Manifest V3 extension and [markdowntodocs.com](https://markdowntodocs.com/) process Markdown, AI chats (14+ AI platforms), formulas, diagrams, and exports strictly inside local browser memory (10 office fonts, 10–24 pt / 10 sizes).

- **Zero document uploads:** Documents, pasted AI answers, and `.md` files are never transmitted to any server.
- **Zero Google Drive login:** Copying to Google Docs uses your local browser clipboard only.
- **Zero analytics or trackers (v1.0):** Neither the Chrome extension nor markdowntodocs.com includes telemetry, analytics, cookies, or tracking scripts.
- **Zero external CDNs:** All libraries (`marked`, `DOMPurify`, `KaTeX`, `Mermaid`, `fflate`) are bundled locally.

Aggregated, anonymized storefront statistics for the Chrome Web Store listing itself (such as store listing views and installations) are collected by Google on the Chrome Web Store platform side under Google's own privacy policy — never by the extension or this website.

## Actual Chrome Permissions (`public/manifest.json`)

- **`permissions`:** Strictly `["storage"]` (`chrome.storage.local`) to store your theme, preview font/size, zoom level, draft text, dismissed banners, and optional locally stored PRO activation key.
- **`content_scripts`:** Auto-viewing of raw Markdown files runs **only** on:
  - `file:///*.md`, `file:///*.markdown`, `file:///*.mdown`, `file:///*.mkd` (opt-in — requires enabling *Allow access to file URLs* in `chrome://extensions`)
  - `https://raw.githubusercontent.com/*`
- **No broad site access:** The extension does **not** request permission to run on all websites and does not use `externally_connectable`.

## Voluntary Feedback Forms (No Document Text Sent)

Opening either link below is strictly voluntary and never transmits your document text, file paths, or identifiers:

- Support & Feedback Form: https://forms.gle/zqfSjAYLtBGDnu7j8
- Uninstall Feedback Form: https://forms.gle/gJb8syKJEdGC7fV6A

## Contact & Links

- Publisher: PageRow
- Home: https://markdowntodocs.com/
- Privacy Policy: https://markdowntodocs.com/privacy.html
- Support Center: https://markdowntodocs.com/support.html
- Email: support@markdowntodocs.com
