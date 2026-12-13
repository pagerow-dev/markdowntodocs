# SEO/GEO-мастерплан для Chrome-расширения (Manifest V3): Markdown Viewer, Editor & Converter

> **Продукт:** 100% локальное Chrome-расширение (Manifest V3, без отправки текста на внешние серверы): авто-просмотр `.md` файлов в браузере, встроенный редактор Markdown, копирование ответов ИИ-чатов и Markdown в 1 клик как чистый Rich Text через Clipboard API (для вставки в Google Docs и Microsoft Word), экспорт в DOCX и умный экспорт в PDF.  
> **Методология:** Chrome Web Store SEO (Captain Builders Bootcamp) + Semrush MCP + живой аудит Chrome Web Store и AppView.io.  
> **Дата исследования:** 8 декабря 2026 г.  
> **Расход API-бюджета Semrush:** **7 160** из 10 000 лимита (**остаток: 2 840 юнитов**).

---

## Резюме для принятия решения (Executive Summary)

1. **Название-победитель (62 / 75 символов):**  
   `Markdown Viewer, Editor & Converter to Google Docs, Word & PDF`
   - Охватывает три крупнейших «голубых кита» спроса в US+UK: `markdown viewer` (12 100 US / 2 400 UK), `markdown editor` (12 100 US / 3 600 UK) и `markdown to pdf` (9 900 US / 2 400 UK), а также конверсионные кластеры `markdown to word` (2 400 US / 480 UK), `markdown converter` (880 US / 210 UK) и `markdown to google docs` (720 US / 110 UK).
   - **Проходит жёсткий фильтр буткемпа:** отличается минимум на 3 самостоятельных слова от каждого оптимизированного конкурента в CWS, не начинается с `Google`/`Microsoft`, не содержит запрещённых слов (`best`, `free`, `recommended`, `premium`, `#1`, `Microsoft`, `Claude`, `Bing`, `Meta`, `ChatGPT`).
2. **Short Description (117 / 132 символов):**  
   `Local .md viewer & editor. Convert Markdown & AI chats to Google Docs, Word, DOCX, PDF or clean Rich Text in 1 click.`
   - Добирает критичные высокочастотные токены, не вошедшие в Title: `DOCX` (`md to docx` 1 600 US / `markdown to docx` 590 US), `Rich Text` (`markdown to rich text` 390 US, KD 24%), `.md` и `AI chats`.
3. **Главная точка отстройки от конкурентов (из 1–3★ отзывов в CWS):**
   - У крупнейших просмотрщиков (`Markdown Viewer` — 600k юзеров, `Markdown Reader` — 200k, `Markdown Preview Plus` — 90k) **описание < 1 500 символов**, локализация **1–8 языков**, а главная причина 1★ отзывов — **непонятная настройка `"Allow access to file URLs"`** (вместо рендера пользователь видит сырой текст), обрезка длинных файлов и утечки памяти.
   - У новых AI-экспортеров (`ChatGPT to PDF, Word, Markdown & Google Docs` — 5k юзеров) пользователи массово ставят 1★ за **скрытый пейволл и принудительный логин при сохранении в Google Drive**, а также навязчивые плавающие кнопки поверх интерфейса.
   - **Наш козырь:** 100% локальная работа без логинов и серверов + **онбординг-подсказка в 1 экран** для `file://` доступа + **чистая вставка в Google Docs / Word через Clipboard API** + **>3 500 символов SEO-описания** и **локализация под 15+ приоритетных рынков** (включая 55 языков интерфейса).

---

## Расшифровка кодов интента Semrush (Intent)

Во всех таблицах сохранены сырые коды Semrush (`0` = Commercial / коммерческий, `1` = Informational / информационный, `2` = Navigational / навигационный, `3` = Transactional / транзакционный; составные коды вроде `1,3` означают смешанный интент).

---

## ЭТАП 1. Глубокая разведка ядра в США и Великобритании (US, UK)

### 1.1. Сводка спроса по 4 кластерам (`phrase_these`, US + UK)

> Запросы с нулевой выдачей в Semrush (не вернувшие строк, например `ai markdown viewer`, `markdown to pdf chrome extension`, `chatgpt markdown to google docs`, `claude markdown to word`) не имеют зафиксированного месячного объёма в базе Semrush US/UK на дату проверки и не выдуманы.

#### Кластер 1: Google Docs
| Ключевой запрос | US Vol | US KD% | US CPC | US Intent | UK Vol | UK KD% | UK Intent |
|---|---:|---:|---:|:---:|---:|---:|:---:|
| `google docs markdown` | 1 000 | 50 | $0.00 | 1 | 140 | 45 | 1,3 |
| `markdown to google docs` | 720 | 35 | $0.00 | 1 | 110 | 35 | 1 |
| `markdown google docs` | 590 | 49 | $0.00 | 1 | 110 | 47 | 1,3 |
| `convert markdown to google docs` | 210 | 27 | $0.00 | 1 | 20 | 0 | — |
| `md to google docs` | 210 | 33 | $0.00 | 1 | 40 | 0 | — |
| `paste markdown into google docs` | 170 | 38 | $0.00 | 1 | 20 | 0 | — |
| `markdown to docs` | 140 | 57 | $0.00 | 1 | 20 | 0 | — |
| `copy markdown to google docs` | 10 | 0 | $0.00 | — | — | — | — |

#### Кластер 2: Word / DOCX
| Ключевой запрос | US Vol | US KD% | US CPC | US Intent | UK Vol | UK KD% | UK Intent |
|---|---:|---:|---:|:---:|---:|---:|:---:|
| `markdown to word` | 2 400 | 37 | $0.00 | 1 | 480 | 47 | 1 |
| `md to docx` | 1 600 | 44 | $1.65 | 1 | 260 | 44 | 0 |
| `md to word` | 1 000 | 47 | $0.00 | 1 | 260 | 45 | 1 |
| `convert markdown to word` | 880 | **6** | $1.60 | 1 | 210 | 41 | 1 |
| `convert md to word` | 880 | 51 | $0.00 | 1 | 170 | 40 | 1 |
| `markdown to docx` | 590 | 33 | $0.00 | 1 | 140 | 31 | 0 |
| `convert md to docx` | 390 | 38 | $1.27 | 1 | 140 | 37 | 1 |
| `markdown to doc` | 140 | 43 | $0.00 | 1 | 20 | 0 | — |
| `copy markdown to word` | 20 | 0 | $0.00 | — | 20 | 0 | — |

#### Кластер 3: PDF & Rich Text
| Ключевой запрос | US Vol | US KD% | US CPC | US Intent | UK Vol | UK KD% | UK Intent |
|---|---:|---:|---:|:---:|---:|---:|:---:|
| `md to pdf` | 12 100 | 70 | $1.34 | 1 | 2 400 | 62 | 0 |
| `markdown to pdf` | 9 900 | 56 | $1.34 | 1 | 2 400 | 64 | 0 |
| `markdown formatter` | 2 900 | 64 | $0.93 | 1 | 590 | 70 | 1 |
| `convert markdown to pdf` | 2 400 | 68 | $1.43 | 1 | 480 | **12** | 1 |
| `markdown converter` | 880 | 66 | $2.75 | 1 | 210 | 53 | 1 |
| `markdown to rich text` | 390 | **24** | $0.00 | **0** | 110 | 0 | — |
| `md converter` | 390 | 51 | $2.99 | 1 | 30 | 0 | — |
| `markdown to rtf` | 70 | 13 | $0.00 | 1 | 20 | 0 | — |
| `convert markdown to rich text` | 20 | 0 | $0.00 | — | 20 | 0 | — |

#### Кластер 4: Viewer / Editor / Chrome / AI
| Ключевой запрос | US Vol | US KD% | US CPC | US Intent | UK Vol | UK KD% | UK Intent |
|---|---:|---:|---:|:---:|---:|---:|:---:|
| `markdown viewer` | **12 100** | 53 | $1.84 | 1 | 2 400 | 74 | 1 |
| `markdown editor` | **12 100** | 52 | $3.93 | 1 | **3 600** | 89 | 1 |
| `markdown reader` | 3 600 | 68 | $0.95 | 1 | 480 | 59 | 0 |
| `markdown preview` | 2 900 | 74 | $3.97 | 1 | 720 | 66 | 1 |
| `chatgpt to pdf` | 390 | **29** | $1.35 | 1 | 70 | 0 | — |
| `markdown viewer chrome` | 140 | 39 | $0.00 | 1 | 20 | 0 | — |
| `chatgpt markdown to word` | 20 | 0 | $0.00 | — | — | — | — |
| `markdown editor chrome` | 20 | 0 | $0.00 | — | — | — | — |

### 1.2. Дополнительные высокочастотные находки из `phrase_fullsearch` (US)

- **Ветка `markdown to`:** `markdown to html` (1 900, KD 62), `markdown to pdf converter` (1 600, KD 59), `markdown convert to pdf` (1 300, KD 62), `google docs to markdown` (880, KD 51), `google doc to markdown` (720, KD 29), `word to markdown` (720, KD 23), `how to open a markdown file` (590, KD 40), `markdown to latex` (480, KD 20).
- **Ветка `markdown google docs`:** `markdown mobile google docs` (1 300, KD 42), `markdown to google docs converter` (390, KD 56), `google docs paste markdown` (260, KD 36), `markdown in google docs` (260, KD 41), `google docs import markdown` (210, KD 46), `import markdown to google docs` (210, KD 37), `markdown to google doc` (210, KD 47).
- **Ветка `markdown word`:** `markdown for word` (880, KD 37), `markdown to word converter` (480, KD 42), `markdown word` (480, KD 39), `how to convert markdown to word` (390, KD 44).
- **Ветка `markdown viewer`:** `markdown view` (1 600, KD 20), `markdown file viewer` (1 300, KD 76), `markdown viewer free` (1 000, KD 26 — *`free` запрещено в CWS, использовать только на сайте!*), `markdown viewer online` (1 000, KD 65), `online markdown viewer` (1 000, KD 58), `markdown viewer mac` (880, KD 22).
- **Ветка `markdown chrome`:** `chrome markdown viewer` (480, KD 63), `markdown viewer chrome extension` (390, KD 71), `view markdown in chrome` (170), `chrome markdown extension` (140, KD 69), `chrome extension markdown` (110, KD 53), `markdown chrome extension` (110, KD 68), `markdown plugin chrome` (110, KD 62), `chatgpt to markdown chrome extension` (90, KD 39).

### 1.3. Сравнение 6 вариантов названия (≤ 75 символов)

| # | Вариант названия | Длина | Охватываемые ключевые корни | Суммарный прямой US+UK спрос по точным ядрам (оценка)* | Риск конфликта в CWS |
|---|---|---:|---|---:|---|
| 1 | `Markdown to Google Docs, Word & PDF` | 35 | `markdown to google docs`, `markdown to word`, `markdown to pdf`, `md to pdf` | ~16 010/мес (без `Viewer`/`Editor`/`Converter`) | **Высокий** — подмножество слов конкурента `ChatGPT to PDF, Word, Markdown & Google Docs...` |
| 2 | `Markdown to Google Docs, DOCX & PDF` | 35 | `markdown to google docs`, `markdown to docx`, `md to docx`, `markdown to pdf` | ~15 720/мес (теряет прямой токен `Word`) | **Средний** — +1 новое слово к AI-экспортеру, теряет `Word` (2 880 US+UK) |
| 3 | `Markdown Editor & Converter to Google Docs, Word, PDF` | 53 | `markdown editor`, `markdown converter`, `markdown to google docs`, `markdown to word`, `markdown to pdf` | ~32 800/мес | **Низкий** — ≥2 уникальных слова vs всех конкурентов |
| 4 | `Markdown to Rich Text, Google Docs & PDF` | 40 | `markdown to rich text`, `markdown to google docs`, `markdown to pdf` | ~13 630/мес (узкая ниша Rich Text, теряет `Word`/`Editor`) | **Низкий** — нишевый `Rich Text` свободен |
| **5** | **`Markdown Viewer, Editor & Converter to Google Docs, Word & PDF`** *(data-driven)* | **62** | `markdown viewer` + `markdown editor` + `markdown converter` + `to google docs` + `word` + `pdf` | **~47 300/мес** (+`Viewer` 14 500 US+UK, где CWS уже #2 в Google!) | **Низкий** — ≥3 новых слова vs любого оптимизированного конкурента |
| **6** | `Markdown Editor & Rich Text Converter: Google Docs, DOCX & PDF` *(data-driven)* | 62 | `markdown editor` + `rich text` + `converter` + `google docs` + `docx` + `pdf` | ~31 850/мес (делает упор на `Rich Text` + `DOCX` вместо `Viewer` + `Word`) | **Низкий** — максимальная отстройка от `Markdown Viewer` |

*\*Примечание: суммарный спрос рассчитан как сумма US+UK Monthly Volume по прямым целевым фразам, покрываемым токенами названия (без двойного учёта синонимичных вариантов одной фразы, например только по базовым `markdown viewer`, `markdown editor`, `markdown to pdf`, `markdown to word`/`docx`, `markdown converter`, `markdown to google docs`, `markdown to rich text`).*

---

## ЭТАП 2. Аудит конкурентов в Google и Chrome Web Store

### 2.1. Какие карточки `chromewebstore.google.com` уже ранжируются в Google US и UK (`resource_organic`)

Semrush подтверждает, что Google активно ставит страницы Chrome Web Store в Топ-10 по целевым запросам:

- **Кластер `markdown` (US):**
  - `markdown viewer` (Vol 14 800) → **Поз. #2** — [Markdown Viewer](https://chromewebstore.google.com/detail/markdown-viewer/ckkdlimhmcjmikdlpkmbgfkaikojcbjk) (трафик 1 213/мес), а также Поз. #14 — `Markdown Reader`.
  - `markdown viewer chrome extension` (Vol 390) → **Поз. #1** (`Markdown Viewer`).
  - `markdown reader` (Vol 4 400) → **Поз. #2** (`Markdown Reader`, трафик 360/мес), Поз. #11 (`Markdown Viewer`).
  - `pdf to markdown` (Vol 3 600) → **Поз. #6** (`kodhbjmmdeofaecpblbfeoceglmedfmd`).
  - `html to markdown` (Vol 2 900) → **Поз. #5** (`HTML to Markdown`).
  - `markdown editor` (Vol 9 900) → **Поз. #13** (`Markdown Editor for Chrome`).
  - `markdown转word` (Vol 1 600) → **Поз. #7** (`MarkWord - Markdown转Word神器`).
  - `chatgpt to markdown` (Vol 210) → **Поз. #1** (`ChatGPT to Markdown / Obsidian`).
- **Кластер `markdown` (UK):**
  - `markdown viewer` (Vol 2 400) → **Поз. #2** (`Markdown Viewer`).
  - `markdown formatter` (Vol 590) → **Поз. #2** (`MD Formatter — Markdown...`).
  - `markdown reader` (Vol 720) → **Поз. #3** (`Markdown Viewer`).
  - `markdown editor` (Vol 4 400) → **Поз. #16** (`Markdown Editor for Chrome`).
- **Кластер `google docs` (US/UK):**
  - Карточки CWS занимают **Поз. #1** по `google docs dark mode` (US 22 200, UK 2 400), `google docs offline extension chrome`, `google docs word count`, а по чистому `google docs` — Поз. #19 (`Office Editing for Docs, Sheets & Slides`). **Ни одно расширение для Markdown to Google Docs не стоит в Топ-15 Google по запросам с `google docs`!**
- **Кластер `docx` (US/UK):**
  - `docx viewer` (US 2 900) → Поз. #8 (`Docs Viewer`).
  - `convert docx to markdown` (US 140) → **Поз. #1** (`Word to Markdown Converter`).
  - `docx to md` (UK 140) → **Поз. #1** (`Word to Markdown Converter`).
  - **Обратного запроса (`markdown to docx` / `markdown to word`) нет среди ранжируемых карточек CWS в US/UK** — ниша в Google и CWS не закрыта сильным оптимизированным лидером!
- **Кластер `rich text` (US/UK):**
  - Только `RTF File Viewer` (`mjbmfbhblkemncpbmeepkccpjfakamkd`, Поз. #1–2 по `rich text viewer` / `rich text format viewer`) и `Design Mode / Rich Text Editor`. **По `markdown to rich text` в CWS вообще нет доминирующей карточки в выдаче Google.**

### 2.2. Живой аудит карточек в Chrome Web Store и AppView.io

Проверка выполнена 8 декабря 2026 г. в `chromewebstore.google.com` и `appview.io` (маршруты `/cws/apps/<id>?tab=overview` и `/cws/find?q=markdown`, где числится `1 391+` расширений по запросу `markdown`).

| Расширение (Точное название в CWS) | ID | Юзеры | Рейтинг (отзывы) | Описание >3 000 симв.? | Языков >30? | Главные жалобы из 1–3★ отзывов |
|---|---|---:|---:|:---:|:---:|---|
| **Markdown Viewer & Editor – Files, Web & Translate** *(проверяемый эталон)* | `fbllpcgkepmigkomelpihlhcelcchcfi` | **68** *(AppView: 39)* | 0.0★ (0) | Нет (2 086 симв.) | **Да (55)** | Отзывов пока 0; слабая текстовая оптимизация (2 086 симв., нет `Google Docs`, `Word`, `DOCX`, `Rich Text`, `AI`). |
| **Markdown Viewer** | `ckkdlimhmcjmikdlpkmbgfkaikojcbjk` | **600 000** | 4.1★ (439) | Нет (725) | Нет (1) | Сложная настройка `"Allow access to file URLs"` (сырой текст вместо рендера), тревожное разрешение «на все сайты», нет UX-подсказок, резкие ответы разработчика. |
| **Markdown Reader** | `medapdbncneneejhbgcjceippjlfkmkg` | **200 000** | 4.6★ (140) | Нет (1 490) | Нет (8) | Та же проблема с `file://`, повторные запросы разрешений при каждом рестарте Chrome, обрезка длинных `.md` файлов пополам, бунт юзеров из-за ошибки `"couldn't fetch"` и попытки ввести регистрацию/монетизацию, не рендерит Unicode `→` и Google Drive `.md`. |
| **Markdown Here** | `elifhakcjgalahccnjkneoccemfahfoa` | **100 000** | 4.2★ (372) | Нет (1 787) | Нет (13) | Постоянно ломается в новом редакторе Gmail (`"stopped working in gmail"`), утечки памяти и нагрузка на CPU в фоне. |
| **Markdown Preview Plus** | `febilkbfcbhebfnokafefeacimjdckgl` | **90 000** | 3.9★ (236) | Нет (1 073) | Нет (1) | Сильные утечки памяти (1★), не открывает локальные `.md` даже после включения доступа к файлам, сбои кодировки, ломается на macOS (пропадают картинки/ссылки), ломает блоки кода. |
| **MarkView: Markdown Viewer with Mermaid Diagrams, Math & Export** | `cfopbpknalachedpcddhgbgjoigklien` | **30 000** | 5.0★ (97) | **Да (4 693)** | Нет (19) | Почти безупречен; единичный 3★ отзыв о зависании сканирования папок в v2.6.2 (исправлено в 2.6.3). **Нет прямого акцента на 1-клик вставке в Google Docs и Rich Text.** |
| **docu.md Markdown Viewer** | `jekhhoflgcfoikceikgeenibinpojaoi` | **10 000** | 4.8★ (39) | Нет (2 561) | Нет (27) | Запрос на тёмную тему (`"Dark theme PLEASE!!"`). |
| **HTML to Markdown** | `kofbbilhmnkcmibjbioafflgmpkbnmme` | **6 000** | 4.7★ (11) | Нет (1 932) | Нет (20) | Кэширование старого URL на одном домене (`/news-2` отдаёт Markdown от `/news`). |
| **Local Markdown Viewer** | `coemflddgpdgkagckcodafnpfjaclobh` | **6 000** | 4.6★ (16) | **Да (4 632)** | Нет (3) | Сломанное оглавление (ToC) на масштабах 90%/100%/125%. |
| **ChatGPT to PDF, Word, Markdown & Google Docs: Export & Save Chats** | `pofdphmniaodalhjcjoojnapenjdicoj` | **5 000** | 4.7★ (73) | Нет (2 607) | Нет (8) | **Скрытый пейволл и принудительный вход в аккаунт** при сохранении в Google Drive (`"It's not free"`), ломка парсера после апдейтов UI ChatGPT, навязчивая плавающая кнопка, перекрывающая UI. |
| **Markdown To Word** | `apbanenncmaainaofohllmhpogoejnki` | **989** | 4.5★ (8) | **Да (4 825)** | **Да (52)** | 1★ отзыв: не конвертирует формулы/разметку в читаемый текст Word (оставляет сырые маркеры). |
| **Markdown Converter for the web, Word, and Google Docs** | `bnfjgeonjiooklgimcmobnkeibiiaamp` | **903** | 5.0★ (4) | Нет (1 402) | Нет (1) | Мало языков (1), короткое описание (<1.5k симв.), нет авто-просмотра `.md` и PDF-экспорта. |
| **Markdown to PDF** | `hdkggfcgkmpmmofoakccddlhplddkhfj` | **795** | 2.0★ (4) | Нет (1 285) | Нет (1) | Жёсткая обрезка контента (`"only 1/4 of the content in my .MD file"`), 1★ жалобы «не работает вообще». |
| **MarkWord - Markdown to Word Converter** | `nfcbgjehfbamkkgloincpebmmdfhnoje` | **696** | 4.5★ (2) | Нет (1 211) | Нет (2) | Узкий фокус только на Word, почти нет локализации (2 языка). |
| **Markdown to PDF converter** | `mcajoeddbjfiaddbklgndfgidjghmgel` | **638** | 3.7★ (3) | **Да (4 564)** | **Да (52)** | Не работает в Chromium на Arch Linux (1★). |
| **Google Docs Markdown Viewer** | `peddafnhelgheaikhpjmhaogmdhcjmak` | **722** | 5.0★ (2) | — | Нет (1) | Начинается со слова `Google` (риск модерации CWS!), нет Word/DOCX/PDF. |

**Главный вывод этапа 2.2:** из 14 изученных конкурентов только **4** имеют описание длиннее 3 000 символов и лишь **2** переведены на >30 языков (`Markdown To Word` и `Markdown to PDF converter`, по 52 языка — но у них слабый продукт и <1 000 юзеров). Крупнейшие игроки (`Markdown Viewer` 600k, `Markdown Reader` 200k) вообще **не используют SEO-описание и локализацию**, а их пользователи страдают от плохого UX при открытии локальных `.md` файлов и обрезанных экспортов.

### 2.3. Фильтр названий по правилам буткемпа (ТОП-5 кандидатов → отбор ТОП-3)

Правила фильтра:
1. Длина ≤ 75 символов.
2. Минимум **2 самостоятельных слова отличия** от любого оптимизированного конкурента в CWS.
3. Не начинается с `Google` или `Microsoft`.
4. Нет запрещённых слов: `best`, `free`, `recommended`, `premium`, `#1`, `Microsoft`, `Claude`, `Bing`, `Meta` (и исключены торговые марки вроде `ChatGPT`/`OpenAI` из Title).

| Кандидат | Симв. | Новых самостоятельных слов vs ближайших конкурентов CWS | Модерация CWS | Итог фильтра |
|---|---:|---|---|---|
| 1. `Markdown to Google Docs, Word & PDF` | 35 | Против `ChatGPT to PDF, Word, Markdown & Google Docs...` — **0** новых слов (полное подмножество); против `Markdown Converter for the web, Word, and Google Docs` — **1** слово (`PDF`) | Чисто | **ОТКЛОНЁН** (риск 2-словного фильтра + теряет `Viewer`/`Editor`) |
| 2. `Markdown to Google Docs, DOCX & PDF` | 35 | Против `ChatGPT to PDF, Word, Markdown & Google Docs...` — **1** слово (`DOCX`) | Чисто | **ОТКЛОНЁН** (риск <2 слов отличия + нет `Word`/`Editor`) |
| **3. `Markdown Editor & Converter to Google Docs, Word, PDF`** | **53** | Против `Markdown Converter for the web, Word, and Google Docs`: **+Editor, +PDF** (2); против `ChatGPT to PDF, Word, Markdown & Google Docs...`: **+Editor, +Converter** (2); против `Markdown Viewer & Editor...`: **+Converter, +Google, +Docs, +Word, +PDF** (5) | **Чисто** | **ПРОШЁЛ (ТОП-3 #2)** |
| 4. `Markdown to Rich Text, Google Docs & PDF` | 40 | Против всех конкурентов: **+Rich, +Text** (+2–3 слова) | **Чисто** | Прошёл фильтр, но уступает по охвату спроса (нет `Word`/`Editor`) |
| **5. `Markdown Viewer, Editor & Converter to Google Docs, Word & PDF`** | **62** | Против `Markdown Converter for the web...`: **+Viewer, +Editor, +PDF** (3); против `ChatGPT to PDF, Word, Markdown & Google Docs...`: **+Viewer, +Editor, +Converter** (3); против `MarkView...`: **+Editor, +Converter, +Google, +Docs, +Word, +PDF** (6) | **Чисто** | **ПРОШЁЛ (ТОП-3 #1, Лидер)** |
| **6. `Markdown Editor & Rich Text Converter: Google Docs, DOCX & PDF`** | **62** | Против всех конкурентов: **+Rich, +Text, +DOCX, +Editor, +Converter** (3–5 слов отличия) | **Чисто** | **ПРОШЁЛ (ТОП-3 #3)** |

---

## ЭТАП 3. Проверка «софтовости» выдачи SERP (Google US Top 10)

Для всех базовых ключей, составляющих ядра **ТОП-3 свободных названий**, проверена органическая выдача Google US (`phrase_organic`, `display_limit: 10`, `positions_type: organic`, без дублирования URL). Порог буткемпа: **минимум 3 из 10 результатов — софт, веб-сервисы или расширения**.

| Запрос (Google US) | Позиции софта / веб-сервисов / расширений в Топ-10 | Доля софта | Вердикт |
|---|---|---:|:---|
| `markdown to google docs` *(Vol 720, KD 35)* | #3 `workspace.google.com/marketplace/app/docs_to_markdown`, #4 `docstomarkdown.pro`, #5 `markdowntogoogledocs.com`, #7 `gdoc2md.com`, #10 `magicaldevschool.com/tools/markdown-to-google-doc/` | **5 / 10** | **ПРОШЁЛ** (доминируют тулзы + Google Workspace Marketplace) |
| `markdown to word` *(Vol 2 400, KD 37)* | #1 `markdowntoword.io`, #3 `markdowntoword.net`, #7 `cloudconvert.com/md-to-docx`, #8 `markdownlivepreview.dev/tools/markdown-to-word`, #10 `docstomarkdown.pro/convert-markdown-to-word/` | **5 / 10** | **ПРОШЁЛ** (Топ-1 и Топ-3 — специализированные веб-тулзы) |
| `markdown to docx` *(Vol 590, KD 33)* | #1 `markdowntoword.io`, #3 `cloudconvert.com`, #4 `github.com/vace/markdown-docx`, #5 `marketplace.visualstudio.com`, #6 `mconverter.eu`, #8 `npmjs.com`, #10 `markdownlivepreview.dev` | **7 / 10** | **ПРОШЁЛ** |
| `markdown to pdf` *(Vol 9 900, KD 56)* | #1 `markdowntopdf.com`, #2 `pdfforge.org`, #3 `marketplace.visualstudio.com` (`yzane.markdown-pdf`), #5 `md2file.com`, #6 `pypi.org/project/markdown-pdf/`, #8 `apitemplate.io`, #10 `github.com/simonhaenisch/md-to-pdf` | **7 / 10** | **ПРОШЁЛ** |
| `markdown to rich text` *(Vol 390, KD 24)* | #1 `markdowntotext.com`, #2 `markdowntorichtext.com`, #3 `switchlabs.dev/markdown-to-richtext`, #4 `vasilkoff.com`, #5 `rich-text-to-markdown.com`, #7 `euangoddard.github.io/clipboard2markdown/` | **6 / 10** | **ПРОШЁЛ** |
| `markdown editor` *(Vol 12 100, KD 52)* | #1 `markdownlivepreview.com`, #2 `stackedit.io`, #3 `apps.apple.com`, #4 `marketplace.visualstudio.com`, #5 `dillinger.io`, #6/#10 `typora.io`, #7 `github.com/marktext`, #8 `apps.microsoft.com` | **8 / 9 уник. доменов** | **ПРОШЁЛ** |
| `markdown viewer` *(Vol 12 100, KD 53)* | #1 `markdownlivepreview.com`, **#2 `chromewebstore.google.com/detail/markdown-viewer/...`**, #3 `markdownviewer.org`, #4 `apps.apple.com`, #5 `apps.microsoft.com`, #7 `github.com/simov/markdown-viewer`, #8 `dillinger.io`, #9 `mdview.io`, #10 `md-reader.github.io` | **9 / 10** | **ПРОШЁЛ (CWS на Поз. #2!)** |

### Итоговый выбор названия-победителя

**Победитель:** **`Markdown Viewer, Editor & Converter to Google Docs, Word & PDF`** (62 / 75 символов).

**Почему именно этот вариант выигрывает у альтернатив:**
1. Включает точный высокочастотный корень `Markdown Viewer`, по которому страница `chromewebstore.google.com` **уже занимает #2 место в Google US и #2 в Google UK** (`9/10` софтовости в SERP), и добавляет к нему `Editor` (12 100 US + 3 600 UK) и `Converter` — то, чего нет в названии лидера `Markdown Viewer` (`ckkdlimhmcjmikdlpkmbgfkaikojcbjk`, у которого описание всего 725 симв. и 1 язык).
2. Закрывает все три конечные точки, которые пользователь ищет в CWS и Google: `Google Docs`, `Word`, `PDF`, сохраняя `100%` соблюдение всех фильтров буткемпа (≥3 новых слова от каждого конкурента, без запрещённых токенов).
3. Оставшиеся важные ключи (`DOCX`, `Rich Text`, `AI chats`, `.md`) органично закрываются через **Short Description** (117/132 симв.) и первые два абзаца **Full Description**.

*(Резервный вариант #2, если вы сознательно не хотите конкурировать в лоб по `Viewer` и хотите сделать максимальный упор на `Rich Text` + `DOCX`: `Markdown Editor & Rich Text Converter: Google Docs, DOCX & PDF` — 62 симв.)*

---

## ЭТАП 4. Глобальная семантика по 15 рынкам и таблица локализации

### 4.1. Ключевые инсайты международной семантики

1. **Критический тех. нюанс кодов Semrush vs CWS:** для Швеции база Semrush называется `se` (код `sv` в Semrush — это Сальвадор!), но файл локали CWS называется `sv`. Для Бразилии Semrush `br` → CWS `pt_BR`, для Мексики `mx` → `es_419`, для Японии `jp` → `ja`, для Кореи `kr` → `ko`.
2. **Англоязычные гибриды побеждают в половине стран:** во Франции, Германии, Испании, Италии, Нидерландах, Польше, Мексике, России, Бразилии, на Тайване и в Гонконге запросы `markdown to pdf`, `markdown editor` и `markdown viewer` часто в **5–20 раз частотнее** прямых переводов на местный язык (например: `de` `markdown to pdf` 4 400 vs `markdown in pdf umwandeln` 20; `br` `markdown to pdf` 5 400 vs `converter markdown para pdf` 20; `fr` `markdown to pdf` 4 400 vs `convertir markdown en pdf` 50).
3. **Низкий KD на родном языке — это быстрый трафик:** там, где местные фразы имеют спрос (например, `kr`: `마크다운 에디터` 1 600 с **KD 11%**; `jp`: `マークダウン エディタ` 1 600 с **KD 30%**, `markdown pdf 変換` 390 с **KD 22%**; `es`: `convertir markdown a word` 140 с **KD 11%**; `fr`: `editeur markdown` 210 с **KD 21%**; `br`: `md para pdf` 480 с **KD 18%**; `tw`: `md 轉 pdf` 320 с **KD 18%**), сочетание английского `Markdown` + местных глаголов и существительных даёт **двойной охват** в CWS и локальном Google.

### 4.2. Готовая таблица локализации для `store-listings/*.md`

> Все 15 локализованных `Name` проверены программно: длина строго **≤ 75 символов**, отсутствуют запрещённые слова (`best`, `free`, `recommended`, `premium`, `#1`, `Microsoft`, `Claude`, `Bing`, `Meta`, `ChatGPT`) и ни один не начинается с `Google` или `Microsoft`.

| Локаль (`store-listings/*.md`) | База Semrush | Локализованный Name (≤ 75 симв.) | Симв. | ТОП-5 местных ключей Semrush (Volume, KD%) |
|---|---|---|---:|---|
| `de.md` (Германия) | `de` | `Markdown Viewer & Editor: in PDF, Word & Google Docs umwandeln` | 62 | 1. `markdown editor` (5 400, KD 48%)<br>2. `markdown to pdf` (4 400, KD 71%)<br>3. `markdown viewer` (2 900, KD 33%)<br>4. `markdown in word` (110, KD 27%) / `markdown google docs` (110, KD 47%)<br>5. `md in pdf` / `markdown zu pdf` (по 110, KD 18%) + `markdown in pdf umwandeln` (20) |
| `fr.md` (Франция) | `fr` | `Éditeur & Convertisseur Markdown en PDF, Word et Google Docs` | 60 | 1. `markdown to pdf` (4 400, KD 69%)<br>2. `markdown viewer` (2 900, KD 81%)<br>3. `editeur markdown` (210, KD 21%) + `éditeur markdown` (110, KD 19%)<br>4. `md en pdf` (140, KD 19%)<br>5. `markdown google docs` (70, KD 36%) + `convertir markdown en pdf` (50) |
| `es.md` (Испания) | `es` | `Editor y Visor Markdown: Convertir a PDF, Word y Google Docs` | 60 | 1. `markdown to pdf` (2 900, KD 66%)<br>2. `editor markdown` (390, KD 75%)<br>3. `md a pdf` (320, KD 25%)<br>4. `markdown a pdf` (170, KD 18%)<br>5. `convertir markdown a word` (140, KD 11%) + `visor markdown` (140, KD 69%) |
| `it.md` (Италия) | `it` | `Editor e Convertitore Markdown in PDF, Word e Google Docs` | 57 | 1. `markdown to pdf` (2 900, KD 66%)<br>2. `editor markdown` (390, KD 83%)<br>3. `md in pdf` (30)<br>4. `convertire markdown in pdf` / `convertire markdown in word` (по 20)<br>5. `markdown google docs` / `markdown in pdf` / `markdown in word` (по 20) |
| `nl.md` (Нидерланды) | `nl` | `Markdown Viewer & Editor: naar PDF, Word & Google Docs` | 54 | 1. `markdown to pdf` (1 600, KD 67%)<br>2. `markdown viewer` (1 000, KD 74%)<br>3. `markdown editor` (880, KD 81%)<br>4. `markdown converter` (70, KD 58%)<br>5. `md naar pdf` / `markdown google docs` (по 20) |
| `pl.md` (Польша) | `pl` | `Edytor i Przeglądarka Markdown do PDF, Word i Google Docs` | 57 | 1. `markdown to pdf` (2 900, KD 62%)<br>2. `markdown viewer` (1 300, KD 69%)<br>3. `markdown editor` (880, KD 69%)<br>4. `markdown online` (880, KD 84%)<br>5. `markdown preview` (590, KD 59%) + `markdown google docs` (110, KD 47%) |
| `sv.md` (Швеция) | `se` | `Markdown Viewer & Editor: till PDF, Word & Google Docs` | 54 | 1. `markdown to pdf` (720, KD 57%)<br>2. `markdown viewer` (480, KD 69%)<br>3. `markdown editor` (320, KD 73%)<br>4. `markdown to word` (90, KD 44%)<br>5. `markdown google docs` (30) |
| `pt_BR.md` (Бразилия) | `br` | `Editor e Conversor Markdown para PDF, Word e Google Docs` | 56 | 1. `markdown to pdf` (5 400, KD 62%)<br>2. `editor markdown` (720, KD 93%)<br>3. `md para pdf` (480, KD 18%)<br>4. `markdown para word` (140, KD 33%)<br>5. `markdown google docs` (110, KD 48%) + `visualizador markdown` (110) |
| `es_419.md` (Мексика / LATAM) | `mx` | `Editor y Visor Markdown: Convertir a PDF, Word y Google Docs` | 60 | 1. `markdown to pdf` (1 600, KD 70%)<br>2. `markdown viewer` (1 000, KD 76%)<br>3. `markdown online` (1 000, KD 88%)<br>4. `editor markdown` / `markdown editor` (720, KD 85%)<br>5. `convertir markdown a pdf` (30, KD 28%) |
| `ru.md` (Россия / СНГ) | `ru` | `Markdown Редактор и Конвертер в PDF, Word и Google Docs` | 55 | 1. `markdown online` (1 600, KD 70%)<br>2. `markdown table` (1 300, KD 59%)<br>3. `markdown editor` (720, KD 81%)<br>4. `markdown to pdf` (260, KD 72%)<br>5. `markdown google docs` (30) + `markdown редактор` (10) |
| `en.md` / Индия (`en` / `hi`) | `in` | `Markdown Viewer, Editor & Converter to Google Docs, DOCX, PDF` | 61 | 1. `markdown editor` (12 100, KD 79%)<br>2. `md to docx` (**3 600**, KD 45%)<br>3. `markdown to word` (2 400, KD 46%)<br>4. `markdown to docx` (720, KD 46%) + `markdown converter` (720, KD 47%)<br>5. `markdown viewer` (590, KD 56%) + `markdown to pdf` (480, KD 58%) + `markdown to google docs` (260, KD 44%) |
| `ja.md` (Япония) | `jp` | `Markdown エディタ＆PDF・Word・Google ドキュメント変換` | 38 | 1. `markdown to pdf` (2 900, KD 28%)<br>2. `マークダウン エディタ` (1 600, KD 30%)<br>3. `markdown pdf 変換` (390, KD 22%)<br>4. `markdown word 変換` (320, KD 30%)<br>5. `md pdf 変換` (260, KD 27%) + `マークダウン pdf 変換` (140, KD 18%) |
| `ko.md` (Южная Корея) | `kr` | `마크다운 에디터 & 뷰어: PDF, Word, 구글 문서 변환` | 34 | 1. `markdown viewer` (4 400, KD 31%)<br>2. `markdown to pdf` (1 900, KD 19%)<br>3. `마크다운 에디터` (1 600, **KD 11%**) <br>4. `markdown editor` (880, KD 44%)<br>5. `pdf to markdown` (590, KD 36%) + `markdown pdf 변환` (30) |
| `zh_TW.md` (Тайвань) | `tw` | `Markdown 編輯器與檢視器：轉 PDF、Word 與 Google Docs` | 41 | 1. `markdown to pdf` (1 600, KD 58%)<br>2. `markdown viewer` (1 300, KD 64%)<br>3. `markdown 编辑 器` (1 000, KD 41%) + `markdown 編輯 器` (880, KD 31%)<br>4. `markdown online` (1 600, KD 70%)<br>5. `md 轉 pdf` (320, **KD 18%**) |
| `zh_HK.md` (Гонконг) | `hk` | `Markdown 編輯器與檢視器：轉 PDF、Word 及 Google Docs` | 41 | 1. `markdown 编辑 器` (1 600, KD 43%)<br>2. `markdown to pdf` (1 300, KD 52%)<br>3. `markdown viewer` (590, KD 45%) + `markdown online` (590, KD 61%)<br>4. `markdown editor` (480, KD 69%)<br>5. `md to pdf` (30) |

> **Совет по `store-listings/*.md`:** в английском основном листинге (`en` / `en_US` / `en_GB`) используйте победителя `Markdown Viewer, Editor & Converter to Google Docs, Word & PDF` (62 симв.), а в варианте для Индии (или в Short Description всех англоязычных локалей) обязательно держите `DOCX`, так как в Индии `md to docx` (3 600) в **7.5 раз** популярнее `md to pdf` (480)!

---

## ЭТАП 5. Семантическое ядро для карточки CWS, GitHub Pages (`WebUtilityStudio`) и ИИ-поиска

### 5.1. Готовые метаданные карточки CWS (US/EN)

- **Title (62 / 75 симв.):**  
  `Markdown Viewer, Editor & Converter to Google Docs, Word & PDF`
- **Short Description (117 / 132 симв.):**  
  `Local .md viewer & editor. Convert Markdown & AI chats to Google Docs, Word, DOCX, PDF or clean Rich Text in 1 click.`
- **Целевая длина Full Description:** **3 600 – 4 800 символов** (выше порога 3 000 симв., который преодолели только 4 из 14 конкурентов).

### 5.2. ТОП-15 Main Keywords (US Broad/Exact) и их размещение в карточке

| # | Main Keyword (US) | Volume (US) | KD% | Intent | CPC | Куда встроить в карточке CWS |
|---:|---|---:|---:|:---:|---:|---|
| 1 | `md to pdf` | 12 100 | 70 | 1 | $1.34 | Short Description (`.md` + `PDF`) + H1/первый абзац Full Description |
| 2 | `markdown viewer` | 12 100 | 53 | 1 | $1.84 | **Title** + первый абзац Full Description |
| 3 | `markdown editor` | 12 100 | 52 | 1 | $3.93 | **Title** + первый абзац Full Description |
| 4 | `markdown to pdf` | 9 900 | 56 | 1 | $1.34 | **Title** + Short Description + верхняя часть Full Description |
| 5 | `markdown reader` | 3 600 | 68 | 1 | $0.95 | Верхняя часть Full Description (блок `.md` file reader) |
| 6 | `markdown formatter` | 2 900 | 64 | 1 | $0.93 | Верхняя часть Full Description (чистое форматирование таблиц/кода) |
| 7 | `markdown preview` | 2 900 | 74 | 1 | $3.97 | Верхняя часть Full Description (live split-screen preview) |
| 8 | `markdown to word` | 2 400 | 37 | 1 | $0.00 | **Title** + Short Description + верхняя часть Full Description |
| 9 | `convert markdown to pdf` | 2 400 | 68 | 1 | $1.43 | Верхний блок фич (Smart PDF Export) |
| 10 | `md to docx` | 1 600 | 44 | 1 | $1.65 | Short Description (`DOCX`) + верхняя часть Full Description |
| 11 | `google docs markdown` | 1 000 | 50 | 1 | $0.00 | **Title** (`Google Docs`) + верхний абзац |
| 12 | `convert markdown to word` | 880 | **6** | 1 | $1.60 | Верхняя часть Full Description (дословно фразой!) |
| 13 | `markdown converter` | 880 | 66 | 1 | $2.75 | **Title** + верхний абзац |
| 14 | `markdown to google docs` | 720 | 35 | 1 | $0.00 | **Title** + Short Description + первый абзац Full Description |
| 15 | `markdown to docx` | 590 | 33 | 1 | $0.00 | Верхняя часть Full Description (блок DOCX export) |

### 5.3. ТОП-15 Extra Keywords (длинные хвосты, форматы, сценарии для ИИ-ответов и `.md`)

| # | Extra Keyword (US) | Volume (US) | KD% | Intent | Сценарий и раздел Full Description / FAQ |
|---:|---|---:|---:|:---:|---|
| 1 | `md to word` | 1 000 | 47 | 1 | Блок экспорта `.md` файлов в Microsoft Word |
| 2 | `convert md to word` | 880 | 51 | 1 | Пошаговая инструкция конвертации локального `.md` |
| 3 | `how to open a markdown file` | 590 | 40 | 1 | Блок авто-просмотра локальных `.md` файлов (плюс подсказка про `file://`) |
| 4 | `chrome markdown viewer` | 480 | 63 | 1 | Раздел совместимости с браузером Chrome (Manifest V3) |
| 5 | `markdown to word converter` | 480 | 42 | 1 | Заголовок фичи локального генератора `.docx` |
| 6 | `markdown to latex` | 480 | 20 | 1 | Раздел поддержки формул LaTeX / KaTeX и таблиц |
| 7 | `markdown to rich text` | 390 | **24** | **0** | **Ключ в Short Description!** Блок 1-Click Copy Rich Text (Clipboard API) |
| 8 | `chatgpt to pdf` | 390 | **29** | 1 | Сценарий «Save AI chat responses as clean PDF / Docs / Word» *(упоминать как совместимость в тексте, не в Title!)* |
| 9 | `convert md to docx` | 390 | 38 | 1 | Раздел «100% Local .md to .docx Export» |
| 10 | `markdown viewer chrome extension` | 390 | 71 | 1 | Финальный абзац / Privacy & Manifest V3 summary |
| 11 | `how to convert markdown to word` | 390 | 44 | 1 | FAQ внутри описания карточки |
| 12 | `google docs paste markdown` | 260 | 36 | 1 | Блок «Copy & Paste Markdown into Google Docs without raw `#` or `*`» |
| 13 | `how to convert markdown to pdf` | 210 | 55 | 1 | FAQ внутри описания (Smart PDF page breaks & margins) |
| 14 | `convert markdown to google docs` | 210 | **27** | 1 | Подзаголовок фичи вставки в Google Docs |
| 15 | `paste markdown into google docs` | 170 | 38 | 1 | Объяснение работы через локальный Clipboard API (`text/html`) |

### 5.4. 12 низкоконкурентных вопросов и тем (`KD ≤ 29`) для GitHub Pages (`WebUtilityStudio`), AI Overviews / Perplexity / ChatGPT и Reddit

Все 12 ключевых фраз ниже имеют подтверждённый в Semrush US показатель **`KD ≤ 29`**:

| # | Тема / Вопрос (`KD ≤ 29`) | US Vol | KD% | Формат для GitHub Pages (`WebUtilityStudio`) и GEO-цитирования | Площадка / Сабреддит |
|---:|---|---:|---:|---|---|
| 1 | `convert markdown to word` | 880 | **6** | **Интерактивный гайд + сравнение:** почему копипаст ломает таблицы/код и как 1-клик Rich Text через Clipboard API (и локальный `.docx`) решает проблему без облачных конвертеров | `WebUtilityStudio` + `r/googledocs` / `r/Markdown` |
| 2 | `do ai crawlers like gptbot support content negotiation for markdown` | 590 | **27** | **GEO-статья:** технический разбор `Accept: text/markdown`, как ИИ отдают и читают Markdown и как переносить ответы ИИ в документы без потери структуры | `WebUtilityStudio` (AI Overviews / Perplexity bait) |
| 3 | `markdown to latex` | 480 | **20** | **Туториал:** как переносить формулы и научный Markdown из ИИ-чатов в PDF и документы без потери нотации | `WebUtilityStudio` + `r/ClaudeAI` |
| 4 | `markdown viewer free` *(запрещено в CWS Title, отлично для блога!)* | 1 000 | **26** | **Статья-обзор без пейволлов:** честный обзор 100% бесплатных локальных просмотрщиков `.md` для Chrome без телеметрии | `WebUtilityStudio` (быстрый органический трафик) |
| 5 | `markdown to rich text` | 390 | **24** | **Гайд по буферу обмена:** что такое `text/html` в Clipboard API и как вставлять Markdown как Rich Text в Google Docs, Word, Gmail и Notion | `WebUtilityStudio` + `r/ObsidianMD` |
| 6 | `chatgpt to pdf` | 390 | **29** | **Гайд:** как сохранить длинный ответ ИИ в аккуратный PDF без «обрезанных» таблиц кода и без платных расширений с логином | `WebUtilityStudio` + `r/ChatGPT` |
| 7 | `how to import markdown format to excel` | 320 | **16** | **Практическая статья:** конвертация Markdown-таблиц (включая таблицы из ответов ИИ) для вставки в Excel, Word и Google Docs | `WebUtilityStudio` + `r/ChatGPT` |
| 8 | `markdown view` / `markdown viewer mac` | 1 600 / 880 | **20 / 22** | **Посадочная страница:** «Как открыть и прочитать `.md` файлы на Mac и Windows прямо в Chrome без установки тяжелых редакторов» | `WebUtilityStudio` + AI Search |
| 9 | `convert markdown to google docs` | 210 | **27** | **Пошаговая инструкция:** 3 способа перенести Markdown в Google Docs (нативный импорт vs Apps Script vs 1-клик Rich Text вставка) | `WebUtilityStudio` + `r/googledocs` |
| 10 | `can libreoffice open markdown` | 170 | **24** | **FAQ-статья для AI Overviews:** короткий прямой ответ + путь через локальный `.docx` или Rich Text для вставки в LibreOffice Writer и Word | `WebUtilityStudio` |
| 11 | `does ai know that i am using markdown` | 170 | **15** | **Экспертная заметка:** почему LLM мыслят в Markdown и как превратить сырой ответ ИИ со звёздочками и `#` в готовый отчёт за 1 клик | `WebUtilityStudio` + `r/ChatGPT` / `r/ClaudeAI` |
| 12 | `does confluence support markdown` | 140 | **21** | **Рабочий сценарий:** как переносить заметки из Obsidian/AI в Confluence, Google Docs и Word через чистый Rich Text | `WebUtilityStudio` + `r/ObsidianMD` |

#### Правила GEO-структуры (для цитирования в AI Overviews / Perplexity / ChatGPT) и нативного Reddit-посева:
- **На GitHub Pages (`WebUtilityStudio`):** начинайте каждую статью с блока **TL;DR (40–60 слов)** с прямым ответом на вопрос из H1, затем давайте таблицу сравнения методов («Облачные конвертеры vs Встроенный импорт vs 100% локальный Manifest V3 в браузере») и FAQPage JSON-LD разметку. Подчёркивайте приватность (`zero network requests`, `Manifest V3`, `client-side Clipboard API` и локальный `.docx`) — ИИ-ассистенты активно цитируют инструменты с чётким объяснением безопасности данных.
- **На Reddit (`r/ChatGPT`, `r/ClaudeAI`, `r/ObsidianMD`, `r/googledocs`):** делитесь не рекламной ссылкой, а **решением боли конкурентов** из Этапа 2:
  - В `r/ChatGPT` и `r/ClaudeAI`: пост про то, как надоели расширения с внезапными пейволлами и сломанными таблицами при переносе длинных ответов в Google Docs/Word — и бесплатный 100% локальный способ через Clipboard API (`text/html`) + локальный экспорт в DOCX/PDF.
  - В `r/ObsidianMD` и `r/googledocs`: разбор кейса «экспорт заметок и таблиц из Obsidian в Google Docs/Word без потери заголовков, списков и блоков кода».

---

## Приложение: Учёт расхода API-юнитов Semrush (Audit Ledger)

Жёсткий лимит исследования: **10 000 API-юнитов Semrush**. Все вызовы выполнены без дублирования с точным выбором нужных колонок (`export_columns`).

| Этап | Инструмент / Отчёт | Запросы и базы | Кол-во вызовов | Расход (юниты) |
|---|---|---|---:|---:|
| **Этап 1** | `phrase_these` (`us`, `uk`) + 5 × `phrase_fullsearch` (`us`) | Ядро по 4 кластерам + `markdown to`, `markdown google docs`, `markdown word`, `markdown viewer`, `markdown chrome` | 7 | **2 150** *(340 + 310 + 500 + 300 + 300 + 200 + 200)* |
| **Этап 2** | `resource_organic` (`chromewebstore.google.com`, `us` & `uk`) | Фильтры `markdown`, `google docs`, `docx`, `rich text` | 8 | **1 470** *(500 + 300 + 150 + 150 + 150 + 100 + 100 + 20)* |
| **Этап 3** | `phrase_organic` (`us`, Top 10) | 7 ключевых фраз ТОП-3 кандидатов (`markdown to google docs`, `markdown to word`, `markdown to docx`, `markdown to pdf`, `markdown to rich text`, `markdown editor`, `markdown viewer`) | 7 | **700** *(7 × 100)* |
| **Этап 4** | 15 × `phrase_these` + 6 × `phrase_fullsearch` (`display_limit: 8`) | 15 рынков (`de`, `fr`, `es`, `it`, `nl`, `pl`, `se`, `br`, `mx`, `ru`, `in`, `jp`, `kr`, `tw`, `hk`) + расширение `markdown` для рынков с <5 ответами (`mx`, `ru`, `kr`, `pl`, `tw`, `hk`) | 21 | **2 080** *(1 120 + 960)* |
| **Этап 5** | `phrase_questions` (`us`, KD<30) + `phrase_these` (`us`) + `phrase_fullsearch` (`us`, `markdown to`, KD<30) | Длинные хвосты, ИИ-запросы и темы с `KD ≤ 29` для GitHub Pages и Reddit | 3 | **760** *(400 + 120 + 240)* |
| **ИТОГО** | **Все 5 этапов** | **46 уникальных отчётов Semrush** | **46** | **7 160 / 10 000** |

- **Выделенный бюджет:** `10 000` юнитов  
- **Фактический расход:** **`7 160` юнитов** *(баланс аккаунта Semrush до исследования: `37 300`, после: `30 140`; разница `37 300 − 30 140 = 7 160`)*  
- **Остаток бюджета:** **`2 840` юнитов**
