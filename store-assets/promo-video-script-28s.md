# 30-Second Promo Video Script — HyperFrames Studio (Muted Autoplay Ready)

**Product:** Markdown Viewer, Editor & Converter to Google Docs, Word & PDF (`markdowntodocs.com`)
**Publisher:** PageRow
**Duration:** 28–30 seconds (6 crisp scenes)
**Output Targets:**
- Primary master (both **YouTube** and **Chrome Web Store**): single **1920×1080** (16:9, MP4 H.264, 30 fps) file
- Optional still/crop reference for CWS screenshots: **1280×800** (16:10)

> Copy rule: keep every on-screen caption concise (3–6 words) and avoid promo pricing words in Chrome Web Store copy.

---

## Storyboard (0:00–0:30)

| Scene | Time | Visual / Action | On-Screen Caption |
|---|---|---|---|
| **1. Raw AI Hook (3s)** | `0:00–0:03` | Tight close-up of raw AI output containing `:contentReference[oaicite:0]`, broken `\|` pipe table, bracket LaTeX `\[...\]`, and raw `mermaid` code block — exactly what built-in Google Docs paste fails to clean. Quick subtle ruby highlight pulse over clutter. | `Stop fixing AI text by hand.` |
| **2. Paste AI + Mermaid Render (5s)** | `0:03–0:08` | Cursor clicks **Paste AI** inside Live Studio (`markdowntodocs.com`). Citations and raw syntax disappear instantly; clean split-screen preview renders `Q4 Summary`, aligned table (`Celje / 007`, `München / 042`), sharp KaTeX fraction, and a crisp Mermaid flowchart. | `1 click cleans text, math & diagrams.` |
| **3. Google Docs Live Edit (6s)** | `0:08–0:14` | Cursor clicks ruby **Copy for Google Docs** → switches to `docs.new` → presses `Cmd+V` / `Ctrl+V`. Smooth `1.25×` punch-in zoom on **`007`** and **`München`** → cursor clicks inside the cell and edits text live to prove it is a real table, not an image. | `Real editable cells. Not an image.` |
| **4. Editable Word Math (6s)** | `0:14–0:20` | Full 6 seconds dedicated to the flagship export: click **Word (.docx)** → open `.docx` in desktop Word → click directly inside the fraction numerator and edit **`Q4 → Q5`** live, proving the equation is fully editable. | `Edit math right inside Word.` |
| **5. Clean PDF + SVG + Dark Mode (5s)** | `0:20–0:25` | Quick beat clicking **Samples ▾ → Q4 Business Report** (cleanly bridging from the €1,520K snippet to the longer multi-region €2.93M report), then show clean A4 / Single-Page PDF preview with no website URLs in the corners, intact multi-row table (`€1.42M / €890K / €620K → €2.93M`), crisp Mermaid diagram (PNG & SVG export), plus a crisp `1s` **Light → Dark** theme toggle flash. | `Clean PDFs. Dark mode. Crisp SVG.` |
| **6. Final CTA End Card (5s)** | `0:25–0:30` | Clean editorial backdrop with centered crimson **M↓** icon, bold title **Markdown to Docs, Word & PDF**, trust line **Chrome Extension & Web Studio · Local · No sign-up**, URL **markdowntodocs.com**, and crisp **Add to Chrome** badge. | `Local · No sign-up` + `markdowntodocs.com` |

---

## Subtitle Styling Spec (Muted Autoplay in Chrome Web Store)

- **Backdrop pill:** high-contrast translucent dark bar `rgba(15, 23, 42, 0.86)` with `10px–12px` radius and `10px 22px` padding so white text stays crisp over both Light paper and Dark Mode scenes.
- **Text:** `#FFFFFF`, SemiBold/Bold (`700`), `>= 46px` at `1920×1080` (`>= 34px` at `1280×800`), centered inside the **safe bottom 15% zone** (never covering table rows, equations, or the Google Docs/Word cursor).
- **Pacing:** fade captions in/out in `0.18s`; hold every caption cleanly for the full scene duration.

---

## Demo Input Snippet (Exact Sync with Screenshots 1–2)

```markdown
:contentReference[oaicite:0]{index=0}
### Q4 Summary

**Total:** €1,520K

| City | Code | Sales |
|------|------|-------|
| Celje | 007 | €630K |
| München | 042 | €890K |

\[
G = \frac{Q4 - Q3}{Q3}
\]

flowchart LR
  Draft --> Review --> Share
```

---

## Recording, Privacy & Export Checklist

- [ ] **Primary master resolution:** Export one **1920×1080** (16:9, MP4 H.264, 30 fps or 60 fps, `8–12 Mbps`) master for both YouTube and Chrome Web Store; keep `1280×800` only if exporting optional CWS still frames.
- [ ] **Clean guest / incognito window:** Hide bookmarks bar, account avatars, unrelated tabs, personal extensions, macOS/Windows notification popups, and desktop files.
- [ ] **Privacy sweep before export:** Confirm ZERO personal emails, ZERO `file:///Users/...` or `C:\Users\...` paths, ZERO private document titles, and ZERO third-party API keys or account avatars visible anywhere on screen.
- [ ] **Cursor clarity & holds:** Use smooth `0.35s–0.45s` pointer moves; pause `0.8s` after **Paste AI**, `0.9s` after **Cmd+V / Ctrl+V** in Google Docs, and `1.0s` after changing **`Q4 → Q5`** inside the Word equation.
- [ ] **PDF dialog check:** Turn **Background graphics ON** and **Headers and footers OFF** so zero corner URLs appear in Scene 5.
- [ ] **Optional voiceover & audio:** Keep calm pace (`-14 LUFS`), light background music (`-26 dB`), clean fade out `0:29.2–0:30.0` (video must tell the entire story silently with captions alone!).
- [ ] **Storage hygiene:** Keep raw captures and rendered MP4 files inside `store-assets/` (NEVER inside `docs/` or `release/markdown-docs-pdf-studio.zip`).
