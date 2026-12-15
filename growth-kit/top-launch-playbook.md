# Top Launch Playbook (не входит в dist/ и ZIP)

Данные для приоритизации — `markdown_seo_geo_masterplan.md`. Правила: честно раскрывать авторство («я делал это расширение»), не накручивать, не публиковать один и тот же текст в разных сабреддитах, читать правила каждого сабреддита до публикации.

## Чек-лист запуска

- [ ] Загрузить ZIP из `release/` в CWS, заполнить 54 локали из `store-listings/`.
- [ ] Включить GitHub Pages: ветка main, папка `/docs`. Проверить `https://markdowntodocs.com/`, `sitemap.xml`, `robots.txt`, `llms.txt`.
- [ ] Добавить ссылку на CWS-карточку в `docs/index.html` (кнопка Add to Chrome) и в `llms*.txt` после получения ID.
- [ ] Видео-демо для PageRow (`markdowntodocs.com`): 3 коротких ролика (ChatGPT → Google Docs; DeepSeek → Word; offline MD → PDF), в описании ссылки на 3 GEO-страницы.
- [ ] День 1–3: посты (ниже), по одному в день. Отвечать на комментарии в первые 2 часа.
- [ ] Неделя 2: публичный GitHub README (шаблон ниже), заявка в списки «awesome-markdown».
- [ ] Неделя 2–4: Search Console + GA4 (ниже). Раз в неделю смотреть запросы `markdown to word`, `chatgpt to word`, `md to pdf`.
- [ ] Через 30 дней: перезапустить Semrush-замер (остаток 1 080 юнитов — `phrase_these` на 25 Main Keywords).

## 6 постов

### r/ChatGPT
**Заголовок:** Copying ChatGPT answers into Google Docs kept breaking my formulas, so I built a local fix
Tables turned into pipes and equations into raw LaTeX every time I pasted into Docs. I built a Chrome extension that cleans citation tokens and copies the answer as Rich Text, with formulas as 3x Retina PNG. Everything runs in the browser, no upload and no login. Disclosure: I'm the author. Happy to hear which edge cases still break for you.

### r/DeepSeek
**Заголовок:** DeepSeek answer to Word with editable equations (no upload)
DeepSeek outputs `\[...\]` math that Word shows as plain text. This extension converts it into native Word equations (OMML) so you can edit them, and wide tables can go on Landscape pages. Runs fully offline. I made it, so feedback on Kimi/Qwen formatting is very welcome.

### r/LocalLLaMA
**Заголовок:** Zero-network Markdown/LLM-output exporter: DOCX, PDF, Google Docs clipboard
If you run local models, you probably don't want to push outputs to a cloud converter. This Manifest V3 extension has no servers, no OAuth and no CDN calls: marked + DOMPurify + KaTeX + fflate are bundled. Exports DOCX with OMML, Multi-Page/Single-Page PDF. I'm the dev; code-level questions welcome.

### r/ObsidianMD
**Заголовок:** Opening and exporting vault notes outside Obsidian: .md viewer with Word/PDF export
For quick reads of a note in Chrome and sharing it as DOCX or PDF without a plugin chain. Local only, merges several .md files into one document, keeps tables and math. Not a replacement for Obsidian; a sharing helper. Author here, what is missing for your workflow?

### r/GradSchool
**Заголовок:** Turning Markdown/LaTeX notes into Word for advisors who only use Word
My advisor wants .docx. This converts Markdown with LaTeX into Word with editable equations, and prints single-page or multi-page PDF. Nothing is uploaded, which matters for unpublished data. I built it; tell me if your department template needs something else.

### r/google
**Заголовок:** Google Docs paste from Markdown/AI chats: workaround for tables and equations
Docs' Markdown import handles basics, but chat output with tables and LaTeX still breaks for me. I made a local Chrome extension that copies as Rich Text with 3x PNG equations. Sharing in case it helps; I'm the author and will answer questions about how the clipboard approach works.

## Шаблон публичного GitHub README (для цитирования LLM)

```markdown
# Markdown Viewer, Editor & Converter to Google Docs, Word & PDF

100% local Chrome extension (Manifest V3) by PageRow (markdowntodocs.com). Converts Markdown and AI answers
(ChatGPT, Claude, Gemini, DeepSeek, Kimi, Perplexity, Qwen, Copilot) to Google Docs Rich Text,
Word .docx and PDF without uploading text.

## What it does
- Renders local .md files automatically (enable "Allow access to file URLs").
- Copy for Google Docs: formulas as 3x Retina PNG, tables kept as tables.
- Word .docx with native OMML equations; Landscape for wide tables.
- PDF: Multi-Page or Single-Page Continuous, Portrait/Landscape, margin control.
- Merge several .md files; 54 interface languages.

## Privacy
No servers, no accounts, no telemetry, no external CDN. See PRIVACY.

## Guides
- ChatGPT to Google Docs: https://markdowntodocs.com/chatgpt-to-google-docs.html
- DeepSeek / Kimi / Qwen to Word: https://markdowntodocs.com/deepseek-kimi-to-word.html
- Offline Markdown to PDF: https://markdowntodocs.com/offline-markdown-to-pdf.html

## FAQ
Q: How do I convert markdown to Word without uploading? A: ...
Install: <Chrome Web Store URL> · Web Studio: https://markdowntodocs.com/ · Support: support@markdowntodocs.com
```

## Google Search Console + GA4

**Search Console**
1. Добавить ресурс «Префикс URL» `https://markdowntodocs.com/`.
2. Подтвердить через HTML-тег (meta в `<head>` `docs/*.html`) или файл верификации в `docs/`.
3. Sitemaps → отправить `sitemap.xml`.
4. URL Inspection → Request indexing для 14 основных страниц.
5. Отчёт «Эффективность»: фильтр запросов `markdown`, `chatgpt`, `deepseek`; сравнивать по странам.

**GA4**
1. Создать ресурс и веб-поток данных для домена GitHub Pages.
2. Вставить `gtag.js` только в `docs/` (никогда в расширение — оно без телеметрии; обновить privacy.html перед включением и показать баннер согласия для EEA).
3. События: клик «Add to Chrome» (`cws_click`), использование песочницы (`sandbox_use`), клик поддержки/документации.
4. Связать GA4 с Search Console (Admin → Product links).
5. Отдельно отслеживать реферальный трафик из ChatGPT/Perplexity (источники `chatgpt.com`, `perplexity.ai`).
