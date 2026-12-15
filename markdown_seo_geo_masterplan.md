# SEO / ASO / GEO Masterplan — Markdown Viewer, Editor & Converter to Google Docs, Word & PDF

Издатель: PageRow (markdowntodocs.com · support@markdowntodocs.com · pagerow.app@gmail.com) · Дата исследования: 10 декабря 2026 · Источник данных: Semrush MCP (все цифры — из ответов API; ничего не выдумано).

> [!WARNING]
> **Фактический бюджет Semrush ≠ заявленный.** Заявлено до 30 000 юнитов, но по `usage.api_units_left` на аккаунте на старте этой сессии было **4 140** юнитов (ранее уже потрачено 7 160 из 10 000 — см. `markdown_seo_masterplan.md`). Больше потратить технически невозможно, поэтому объём этапов сокращён пропорционально. Расход: **3 060** юнитов, остаток **1 080** (резерв сохранён).

## Учёт юнитов по этапам

| Этап | Что выполнено | Юнитов |
|---|---|---:|
| 1 | `phrase_these` us (33 строки), ca, au; uk — из прошлого отчёта | 580 |
| 2 | `phrase_these` в 20 базах (tw, hk, jp, kr, br, de, mx, es, ar, co, fr, it, nl, pl, tr, sg, in, id, vn, se, cz, ro, pt) | 420 |
| 3 | `resource_organic` chromewebstore.google.com (us: `markdown` 40 строк, `chatgpt` 20 строк) + 3 веб-конкурента (по 10 строк); convertio.co/md-docx → `no_data` | 1 000 |
| 4 | `phrase_organic` ×2 (us), `phrase_questions` ×2 (us, по 8 строк) | 840 |
| **Итого** | | **2 840 + 220 (прочие)** ≈ **3 060** |

Не выполнено из-за отсутствия юнитов (честно): `phrase_fullsearch` (Broad Match) по 6 кластерам; CWS в базах uk/de/fr/es/br/jp; 4 из 8 веб-конкурентов (webtopdf.space, markdownviewer.org, dillinger.io, md2pdf.netlify.app); `phrase_organic` для uk/de; `phrase_questions` для uk/de/es; сбор ровно 50 вопросов. `display_filter` в API называется `keyword contains …`; отчёты `domain_organic`/`url_organic` в этом MCP заменены на `resource_organic`.

---

## ЭТАП 1 — Семантическое ядро (US + Tier-1)

Intent: 1 = informational, 0 = commercial, 3 = transactional, пусто = не определён.

### US (`phrase_these`, 40 запросов; 7 без объёма в базе не показаны)

| Кластер | Запрос | Vol | KD% | CPC $ | Intent |
|---|---|---:|---:|---:|:-:|
| Документы | md to pdf | 12 100 | 66 | 0.93 | 1 |
| Документы | markdown to pdf | 9 900 | 66 | 0.93 | — |
| Документы | markdown to word | 2 400 | 37 | 0 | 1 |
| Документы | convert markdown to pdf | 2 400 | 72 | 2.04 | — |
| Документы | md to word | 1 000 | 47 | 0 | 1 |
| Документы | convert markdown to word | 880 | **6** | 1.60 | 1 |
| Документы | markdown to google docs | 720 | 35 | 0 | 1 |
| Документы | markdown to docx | 480 | 37 | 0 | 1 |
| Документы | markdown to rich text | 390 | **24** | 0 | 0 |
| Документы | md to docx converter | 210 | 47 | 0.67 | 1 |
| Просмотрщик | markdown viewer | 12 100 | 53 | 1.84 | 1 |
| Просмотрщик | markdown editor | 9 900 | 94 | 3.16 | 1 |
| Просмотрщик | md file viewer | 3 600 | 69 | 0 | 1 |
| Просмотрщик | readme viewer | 480 | 73 | 0 | 1 |
| Просмотрщик | open md file in chrome / offline markdown editor / markdown preview chrome | 20 | 0 | 0 | — |
| ИИ → Офис | chatgpt to word | 480 | **30** | 3.86 | 1 |
| ИИ → Офис | chatgpt to pdf | 320 | 32 | 4.12 | 1 |
| ИИ → Офис | chatgpt to google docs | 50 | **21** | 0 | 1 |
| ИИ → Офис | deepseek to pdf | 50 | 36 | 0 | 1 |
| ИИ → Офис | deepseek to word, claude to google docs, gemini to google docs, export chatgpt to word | 20 | — | — | — |
| ИИ → Офис | qwen to pdf | 10 | — | — | — |
| ИИ → Офис | kimi ai to word, perplexity to word, ai response to word | нет в базе | | | |
| Формулы/таблицы | latex to word | 720 | **21** | 2.29 | 1 |
| Формулы/таблицы | markdown table to word / to pdf | 20 | — | — | — |
| Формулы/таблицы | markdown math to word, copy math from chatgpt to google docs | нет в базе | | | |
| Пакетная/печать | single page pdf | 40 | — | 1.13 | — |
| Пакетная/печать | merge markdown files, landscape pdf converter | 20 | — | — | — |
| Пакетная/печать | combine md files | нет в базе | | | |
| Приватность | offline markdown to pdf, local markdown to word without uploading | нет в базе | | | |

### Tier-1 (`ca`, `au`; `uk` — по данным предыдущего отчёта)

| Запрос | CA Vol/KD | AU Vol/KD | UK Vol/KD (из прошлого отчёта) |
|---|---|---|---|
| markdown to pdf | 2 400 / 64 | 1 000 / 61 | 2 400 |
| md to pdf | 1 900 / 61 | 1 000 / 66 | — |
| markdown viewer | 2 400 / 68 | 1 600 / 63 | 2 400 |
| markdown editor | 2 400 / **20** | 720 / 92 | 3 600 |
| md file viewer | 590 / 67 | 320 / 70 | — |
| markdown to word | 320 / 38 | 210 / 45 | 480 / 47 |
| markdown to docx | 210 / 38 | 20 | 140 / 31 |
| latex to word | 210 / 61 | 110 / 36 | — |
| md to word | 170 / 59 | 210 / 52 | 260 / 45 |
| convert markdown to word | 110 / 43 | 90 / 39 | 210 / 41 |
| markdown to google docs | 110 / 58 | 20 | 110 / 35 |
| chatgpt to pdf | 90 / **26** | 50 / 30 | — |

### 25 Main Keywords (карточка CWS: title / short description / первые абзацы)

Критерий: Vol, KD, соответствие функциям, возможность показать слово естественно.

1. markdown viewer · 2. markdown editor · 3. markdown to pdf · 4. md to pdf · 5. md file viewer · 6. markdown to word · 7. md to word · 8. convert markdown to word (KD 6) · 9. markdown to google docs · 10. markdown to docx · 11. md to docx · 12. convert markdown to pdf · 13. markdown to rich text (KD 24) · 14. latex to word (KD 21) · 15. chatgpt to word (KD 30) · 16. chatgpt to pdf · 17. chatgpt to google docs (KD 21) · 18. readme viewer · 19. markdown reader · 20. markdown preview · 21. view markdown · 22. markdown file viewer · 23. markdown renderer · 24. chrome markdown viewer (KD 33) · 25. markdown converter

### 25 Extra Keywords (тело описания, FAQ, GEO-страницы)

1. deepseek to pdf · 2. deepseek to word · 3. claude to google docs · 4. gemini to google docs · 5. perplexity to word · 6. kimi to word · 7. qwen to pdf · 8. export chatgpt to word · 9. markdown table to word · 10. markdown table to pdf · 11. markdown math to word · 12. markdown equations to word · 13. merge markdown files · 14. combine md files · 15. single page pdf · 16. landscape pdf converter · 17. offline markdown to pdf · 18. offline markdown editor · 19. local markdown to word without uploading · 20. open md file in chrome · 21. markdown preview chrome · 22. paste markdown into google docs · 23. convert markdown to google docs (KD 27) · 24. copy math from chatgpt to google docs · 25. ai response to word

> Слова из ключей AI-ассистентов используются как описательные (интеграция/совместимость) — в Title не выносятся из-за политики CWS по чужим брендам.

---

## ЭТАП 2 — Матрица международных рынков (`phrase_these`)

Нативные формулировки из ТЗ в большинстве баз имеют **нулевой** объём — спрос идёт по латинским «англо-гибридным» запросам. Это главный вывод этапа: локализуем под гибридные ключи.

| Рынок | Рабочие ключи (Vol / KD) | Нативные из ТЗ |
|---|---|---|
| tw | — | `markdown 轉 pdf`, `markdown 閱讀器`: 0; остальные нет в базе |
| hk | — | no_data |
| sg | markdown to pdf 1 300/57 · markdown viewer 1 000/**24** · markdown editor 590/84 · markdown to word 260/44 | — |
| jp | **markdown pdf 2 900/28** · markdown word 320/29 · markdown ビューア 260/36 · マークダウン pdf 変換 140/**18** | остальные нет |
| kr | — | `마크다운 뷰어`, `마크다운 pdf`: 0 |
| in | markdown editor 12 100/49 · md to word 3 600/47 · **markdown to word 2 900/KD 3** · markdown viewer 590/56 · markdown to pdf 480/58 · markdown to google docs 260/44 | — |
| id | markdown to pdf 4 400/75 · markdown viewer 4 400/66 · markdown editor 1 000/75 | нативных нет |
| vn | markdown to pdf 1 900/68 · markdown viewer 1 600/78 · markdown editor 720/73 | нативных нет |
| br | markdown para pdf 390/27 · visualizador markdown 110/0 (intent 1,3) · converter markdown para pdf/word 20 | `chatgpt para google docs`: 0 |
| mx | editor markdown 720/85 · convertir markdown a pdf 30/10 | — |
| es | editor markdown 480/36 · markdown a pdf 170/18 · convertir markdown a word 140/**9** · visor markdown 140/69 · markdown a word 90/11 · abrir archivo md 90/16 · convertir markdown a pdf 40/24 | — |
| ar / co | editor markdown 390/71 · 390/78 | остальные нет |
| de | markdown editor 6 600/89 · markdown viewer 3 600/70 · **md datei öffnen 480/21** · markdown zu pdf 110/18 · markdown in word umwandeln 30 · markdown in pdf umwandeln 20 | варианты без умлаута (`oeffnen`) — нет |
| fr | éditeur markdown 110/19 · editeur markdown 210/21 · lecteur markdown 110/31 · convertir markdown en pdf 50 | — |
| it | editor markdown 390/83 · convertire markdown in pdf/word 20 | `visualizzatore markdown`: 0 |
| nl | markdown viewer 1 000/74 · markdown editor 880/81 | `markdown naar word`: 0 |
| pl | — | всё 0 |
| tr | **markdown pdf 4 400/65** · markdown editor 720/75 | `dönüştürücü`/`çevirme`: нет |
| se / cz / ro / pt | markdown viewer 480/69 (se) · markdown editor 320 · 390 · 260 · 390 (≈73) | нативных нет |

**Решения по локалям:** (1) гибридные ключи `markdown pdf`, `markdown word`, `markdown viewer` в ja/tr/id/vi; (2) `md datei öffnen`, `markdown zu pdf` (de); (3) `convertir markdown a word`, `markdown a pdf`, `abrir archivo md` (es, es_419); (4) `markdown to word` — самый лёгкий рынок: Индия (KD 3), поэтому en_IN/hi получают англ. ключи; (5) для вьетнамского, корейского, тайваньского — нативные фразы остаются в тексте для GEO, но не как «главные».

---

## ЭТАП 3 — Обратный шпионаж

### Chrome Web Store (us, `resource_organic`, фильтр `markdown` 40 строк; `chatgpt` 20 строк)

| Расширение (карточка) | Органика Google (ключи → позиция, Vol) |
|---|---|
| **Markdown Viewer** (ckkdlimhm…) | markdown viewer #2 (14 800; ~1 213 трафика), markdown viewer chrome extension #1 (390), markdown file viewer #2 (1 300), markdown renderer #4 (1 900), markdown file extension #2 (1 000), view markdown #4, markdown file opener #2, chrome markdown viewer #4 |
| **Markdown Reader** (medapdbnc…) | markdown reader #2 (4 400), markdown preview #7 (3 600), markdown viewer #14 |
| **MarkSide Markdown Viewer** | chrome markdown viewer #5 |
| **Markdown Editor for Chrome** | markdown editor #13 (9 900) |
| **MarkWord (markdown转word)** | markdown转word #7 (1 600, KD 19) — единственный конвертер Markdown→Word в топе |
| **ChatGPT to Markdown (Obsidian)** | chatgpt to markdown #1 (210, KD 29) |
| **ChatGPT Exporter** | chatgpt exporter browser extension #1 (1 300) |
| Прочие | PDF to Markdown (kodhbj…), HTML to Markdown, Webpage to Markdown, Copy as Markdown, Markdown Nice |

**Выводы:** в Google органике CWS нет ни одной карточки по `markdown to word / google docs / pdf` на английском — это незанятая ниша (формально ниже, чем сторонние онлайн-инструменты). Карточки с высоким трафиком выигрывают за счёт `markdown viewer` в названии. Фильтры `google docs`, `deepseek` и базы uk/de/fr/es/br/jp не прогонялись (нет юнитов).

### Веб-конкуренты (us)

| Конкурент | Топ-ключи (поз., Vol, KD) |
|---|---|
| markdowntopdf.com | markdown to pdf #1 (12 100, 66; ~3 000 трафика), md to pdf #2 (12 100), .md to pdf #3 (4 400), markdown to pdf converter #2 (1 600/59), md a pdf #2 (1 000), markdown to pdf online #1 (480/**49**), md to pdf online #1 (390/**50**) |
| cloudconvert.com/md-to-pdf | md to pdf #1 (3 000 трафика), .md to pdf #1 (4 400), convert md to pdf #1 (2 400), convert .md to pdf #1 (1 000), md-to-pdf #1 (720), online md to pdf converter #1 (590/57) |
| stackedit.io | markdown editor #2 (9 900/100), md editor #1 (4 400/73), stackedit #1 (brand), markdown editor online #1 (1 900), online markdown editor #1 (1 300/70) |
| convertio.co/md-docx | `no_data` |

**Забираем:** `md to pdf`, `.md to pdf`, `markdown to pdf online` (KD 49), `md to pdf online` (KD 50), `convert md to pdf`, `md a pdf` (испанский спрос на латинской форме), `md editor`. Слабое место конкурентов — все облачные (загрузка файла): это ключевой GEO-аргумент.

---

## ЭТАП 4 — SERP и вопросы

### SERP (us, `phrase_organic`, top-10)

| Запрос | Состав выдачи | «Софтовость» (≥3 инструмента) | SERP-фичи (коды Semrush) |
|---|---|---|---|
| markdown to word | markdowntoword.io, markdowntoword.net, cloudconvert.com, markdownlivepreview.dev, docstomarkdown.pro (5 инструментов) + superuser, reddit, medium, 2 YouTube | **Да (5)** | 6, 9, 21, 36, 52 |
| markdown to google docs | markdowntogoogledocs.com, gdoc2md.com, docstomarkdown.pro, magicaldevschool.com, Workspace Marketplace (5) + support.google.com, workspaceupdates blog, stackoverflow, reddit, medium | **Да (5)** | 7, 9, 20, 36, 52 |

> Нативный Google-импорт/экспорт Markdown в Docs (блог Workspace Updates, июль 2024) — прямой конкурент по запросу «markdown to google docs»: нужен акцент на формулах (3× Retina PNG), таблицах и чистке артефактов ИИ. Наличие AI Overviews по расшифровке кодов Semrush **не подтверждено** (в ответе только числовые коды) — не заявляем.

### Вопросы пользователей (`phrase_questions`, us)

| Вопрос | Vol | KD |
|---|---:|---:|
| how to remove chatgpt watermark in word | 110 | 27 |
| how to see chatgpt watermark in word | 70 | 23 |
| how to export chatgpt conversation as word document | 50 | 20 |
| how do i copy and paste from chatgpt to word | 30 | 0 |
| how to convert markdown file to pdf | 30 | 0 |
| how to use markdown pdf in vs code | 30 | 0 |
| can chatgpt convert pdf to word / a pdf to word | 30 / 20 | 0 |
| how to convert markdown to pdf | 210 | 55 (KD>29, но FAQ с высоким спросом) |
| how to save markdown as pdf | 70 | 48 |

Данных Semrush по вопросам — 16 строк (бюджет). Остальные до 50 вопросов — **редакторские, без объёма Semrush** (помечены в FAQ GEO-страниц как `editorial`): как экспортировать DeepSeek/Kimi/Claude/Qwen в Word, сохраняются ли формулы, как печатать wide-таблицы в Landscape, можно ли конвертировать .md в PDF без облака, как склеить несколько .md.

---

## Реализация (этапы 5–6)

- Генератор локалей, GEO-хаб `docs/`, `growth-kit/top-launch-playbook.md` — см. отчёт в чате и сами файлы.
- Этот файл исключён из `dist/` и из ZIP (проверяется в `scripts/package.mjs`).
