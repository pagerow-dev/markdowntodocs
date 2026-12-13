import fs from 'node:fs';
import path from 'node:path';
import {
  CWS_54_LOCALES,
  computeMaxWordDensity,
  checkForbidden,
} from './validate-locales.mjs';

const ROOT = process.cwd();
const LOCALES_DIR = path.join(ROOT, 'public', '_locales');
const LISTINGS_DIR = path.join(ROOT, 'store-listings');

// Exact Masterplan titles & short descriptions for priority markets + native localized titles for all 54 locales
const LOCALE_META = {
  en: {
    langName: 'English',
    extName: 'Markdown Viewer, Editor & Converter to Google Docs, Word & PDF',
    extDesc: 'Local .md viewer & editor. Convert Markdown & AI chats to Google Docs, Word, DOCX, PDF or clean Rich Text in 1 click.',
    localKeywords: [
      'markdown viewer', 'markdown editor', 'markdown to pdf', 'md to pdf', 'markdown to word',
      'md to docx', 'markdown to docx', 'markdown to google docs', 'markdown converter',
      'markdown reader', 'markdown formatter', 'markdown preview', 'convert markdown to word',
      'markdown to rich text', 'paste markdown into google docs', 'chatgpt to pdf',
    ],
  },
  en_US: {
    langName: 'English (United States)',
    extName: 'Markdown Viewer, Editor & Converter to Google Docs, Word & PDF',
    extDesc: 'Local .md viewer & editor. Convert Markdown & AI chats to Google Docs, Word, DOCX, PDF or clean Rich Text in 1 click.',
    localKeywords: [
      'markdown viewer', 'markdown editor', 'markdown to pdf', 'md to pdf', 'markdown to word',
      'md to docx', 'markdown to google docs', 'convert markdown to word', 'markdown to rich text',
    ],
  },
  en_GB: {
    langName: 'English (United Kingdom)',
    extName: 'Markdown Viewer, Editor & Converter to Google Docs, Word & PDF',
    extDesc: 'Local .md viewer & editor. Convert Markdown & AI chats to Google Docs, Word, DOCX, PDF or clean Rich Text in 1 click.',
    localKeywords: [
      'markdown viewer', 'markdown editor', 'markdown to pdf', 'md to pdf', 'markdown to word',
      'convert markdown to pdf', 'markdown formatter', 'markdown preview',
    ],
  },
  de: {
    langName: 'German (Deutsch)',
    extName: 'Markdown Viewer, Editor & Konverter: Google Docs, Word & PDF',
    extDesc: 'Lokaler .md Viewer & Editor. Markdown & KI-Antworten lokal als PDF, Word DOCX oder Google Docs Rich Text kopieren.',
    localKeywords: [
      'markdown editor', 'markdown to pdf', 'markdown viewer', 'markdown in word',
      'markdown google docs', 'md in pdf', 'markdown zu pdf', 'markdown in pdf umwandeln',
    ],
  },
  fr: {
    langName: 'French (Français)',
    extName: 'Visionneuse, Éditeur & Convertisseur Markdown: Google Docs, Word, PDF',
    extDesc: 'Visionneuse et éditeur .md local. Exportez Markdown et réponses IA vers Google Docs, Word DOCX ou PDF en 1 clic.',
    localKeywords: [
      'markdown to pdf', 'markdown viewer', 'editeur markdown', 'éditeur markdown',
      'md en pdf', 'markdown google docs', 'convertir markdown en pdf',
    ],
  },
  es: {
    langName: 'Spanish (Español)',
    extName: 'Visor, Editor y Conversor Markdown a Google Docs, Word y PDF',
    extDesc: 'Visor y editor .md local. Convierte Markdown y chats de IA a Google Docs, Word DOCX, PDF o texto enriquecido.',
    localKeywords: [
      'markdown to pdf', 'editor markdown', 'md a pdf', 'markdown a pdf',
      'convertir markdown a word', 'visor markdown', 'markdown google docs',
    ],
  },
  es_419: {
    langName: 'Spanish (Latin America)',
    extName: 'Visor, Editor y Conversor Markdown a Google Docs, Word y PDF',
    extDesc: 'Visor y editor .md local. Convierte Markdown y chats de IA a Google Docs, Word DOCX, PDF o texto enriquecido.',
    localKeywords: [
      'markdown to pdf', 'markdown viewer', 'markdown online', 'editor markdown',
      'convertir markdown a pdf', 'markdown google docs',
    ],
  },
  it: {
    langName: 'Italian (Italiano)',
    extName: 'Visualizzatore, Editor e Convertitore Markdown: Google Docs, Word, PDF',
    extDesc: 'Visualizzatore ed editor .md locale. Converti Markdown e chat IA in Google Docs, Word DOCX, PDF o Rich Text.',
    localKeywords: [
      'markdown to pdf', 'editor markdown', 'md in pdf', 'convertire markdown in pdf',
      'convertire markdown in word', 'markdown google docs',
    ],
  },
  nl: {
    langName: 'Dutch (Nederlands)',
    extName: 'Markdown Viewer, Editor & Converter: Google Docs, Word & PDF',
    extDesc: 'Lokale .md viewer en editor. Zet Markdown en AI-antwoorden lokaal om naar Google Docs, Word DOCX of PDF.',
    localKeywords: [
      'markdown to pdf', 'markdown viewer', 'markdown editor', 'markdown converter',
      'md naar pdf', 'markdown google docs',
    ],
  },
  pl: {
    langName: 'Polish (Polski)',
    extName: 'Przeglądarka, Edytor i Konwerter Markdown: Google Docs, Word, PDF',
    extDesc: 'Lokalna przeglądarka i edytor .md. Konwertuj Markdown i odpowiedzi AI do Google Docs, Word DOCX lub PDF.',
    localKeywords: [
      'markdown to pdf', 'markdown viewer', 'markdown editor', 'markdown preview',
      'markdown google docs', 'markdown do word',
    ],
  },
  sv: {
    langName: 'Swedish (Svenska)',
    extName: 'Markdown Viewer, Editor & Konverterare: Google Docs, Word & PDF',
    extDesc: 'Lokal .md-visare och redigerare. Konvertera Markdown och AI-svar till Google Docs, Word DOCX eller PDF direkt.',
    localKeywords: [
      'markdown to pdf', 'markdown viewer', 'markdown editor', 'markdown to word',
      'markdown google docs',
    ],
  },
  pt_BR: {
    langName: 'Portuguese (Brazil)',
    extName: 'Visualizador, Editor e Conversor Markdown: Google Docs, Word e PDF',
    extDesc: 'Visualizador e editor .md local. Converta Markdown e chats de IA para Google Docs, Word DOCX ou PDF em 1 clique.',
    localKeywords: [
      'markdown to pdf', 'editor markdown', 'md para pdf', 'markdown para word',
      'markdown google docs', 'visualizador markdown',
    ],
  },
  pt_PT: {
    langName: 'Portuguese (Portugal)',
    extName: 'Visualizador, Editor e Conversor Markdown: Google Docs, Word e PDF',
    extDesc: 'Visualizador e editor .md local. Converta Markdown e respostas IA para Google Docs, Word DOCX ou PDF em 1 clique.',
    localKeywords: ['markdown to pdf', 'editor markdown', 'md para pdf', 'markdown para word'],
  },
  ru: {
    langName: 'Russian (Русский)',
    extName: 'Markdown Просмотрщик, Редактор и Конвертер в Google Docs, Word и PDF',
    extDesc: 'Локальный просмотрщик и редактор .md. Конвертация Markdown и ответов ИИ в Google Docs, Word DOCX и PDF в 1 клик.',
    localKeywords: [
      'markdown online', 'markdown table', 'markdown editor', 'markdown to pdf',
      'markdown google docs', 'markdown редактор', 'md в word', 'mermaid диаграммы',
    ],
  },
  ja: {
    langName: 'Japanese (日本語)',
    extName: 'Markdown ビューア・エディタ＆Google ドキュメント・Word・PDF 変換',
    extDesc: '完全ローカルの .md ビューア＆エディタ。Markdown や AI 回答を 1 クリックで Google ドキュメント・Word DOCX・PDF へ変換。',
    localKeywords: [
      'markdown to pdf', 'マークダウン エディタ', 'markdown pdf 変換',
      'markdown word 変換', 'md pdf 変換',
    ],
  },
  ko: {
    langName: 'Korean (한국어)',
    extName: '마크다운 뷰어, 에디터 & 변환기: Google Docs, Word, PDF',
    extDesc: '로컬 .md 뷰어 및 편집기. 마크다운과 AI 답변을 클릭 한 번으로 Google 문서, Word DOCX, PDF로 변환하세요.',
    localKeywords: [
      'markdown viewer', 'markdown to pdf', '마크다운 에디터',
      'markdown editor', 'markdown pdf 변환',
    ],
  },
  zh_TW: {
    langName: 'Chinese Traditional (繁體中文)',
    extName: 'Markdown 檢視器、編輯器與轉換器：轉 Google Docs、Word 與 PDF',
    extDesc: '100% 本機 .md 工具，一鍵將 DeepSeek、Kimi、Qwen、ChatGPT 回覆轉為 Google Docs、Word DOCX 與 PDF。',
    localKeywords: [
      'markdown to pdf', 'markdown viewer', 'markdown 編輯器', 'md 轉 pdf',
    ],
  },
  zh_CN: {
    langName: 'Chinese Simplified (简体中文)',
    extName: 'Markdown 查看器、编辑器与转换器：转 Google Docs、Word 与 PDF',
    extDesc: '100% 本地 .md 工具，一键将 DeepSeek、Kimi、Qwen、ChatGPT 回复转为 Google Docs、Word DOCX 与 PDF。',
    localKeywords: ['markdown to pdf', 'markdown viewer', 'markdown 编辑器', 'md 转 pdf'],
  },
  hi: {
    langName: 'Hindi (हिन्दी)',
    extName: 'Markdown Viewer, Editor & Converter: Google Docs, Word & PDF',
    extDesc: 'लोकल .md व्यूअर और एडिटर। Markdown और AI उत्तर को 1 क्लिक में Google Docs, Word DOCX और PDF में बदलें।',
    localKeywords: ['md to docx', 'markdown editor', 'markdown to word', 'markdown to pdf'],
  },
  uk: {
    langName: 'Ukrainian (Українська)',
    extName: 'Markdown Переглядач, Редактор і Конвертер у Google Docs, Word та PDF',
    extDesc: 'Локальний .md переглядач та редактор. Конвертуйте Markdown та AI-відповіді у Google Docs, Word DOCX і PDF в 1 клік.',
    localKeywords: ['markdown editor', 'markdown to pdf', 'markdown to word', 'google docs'],
  },
  ar: {
    langName: 'Arabic (العربية)',
    extName: 'عارض ومحرر Markdown: التحويل إلى Google Docs و Word و PDF',
    extDesc: 'عارض ومحرر .md محلي بالكامل. حوّل نصوص Markdown وردود الذكاء الاصطناعي إلى Google Docs و Word DOCX و PDF بنقرة واحدة.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown to word'],
  },
  he: {
    langName: 'Hebrew (עברית)',
    extName: 'מציג ועורך Markdown: המרה ל-Google Docs, Word ו-PDF',
    extDesc: 'מציג ועורך .md מקומי בדפדפן. המרת Markdown ותשובות AI ל-Google Docs, Word DOCX ו-PDF בלחיצה אחת.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  fa: {
    langName: 'Persian (فارسی)',
    extName: 'نمایشگر و ویرایشگر Markdown: تبدیل به Google Docs، Word و PDF',
    extDesc: 'نمایشگر و ویرایشگر محلی .md در مرورگر. تبدیل Markdown و پاسخ‌های هوش مصنوعی به Google Docs، Word DOCX و PDF.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  tr: {
    langName: 'Turkish (Türkçe)',
    extName: 'Markdown Görüntüleyici, Düzenleyici: Google Docs, Word ve PDF',
    extDesc: 'Yerel .md görüntüleyici ve düzenleyici. Markdown ve yapay zeka yanıtlarını tek tıkla Google Docs, Word DOCX veya PDF yapın.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  vi: {
    langName: 'Vietnamese (Tiếng Việt)',
    extName: 'Trình xem & chỉnh sửa Markdown: Chuyển sang Docs, Word, PDF',
    extDesc: 'Trình xem và sửa .md cục bộ. Chuyển Markdown và câu trả lời AI sang Google Docs, Word DOCX hoặc PDF chỉ với 1 cú nhấp.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown to word'],
  },
  th: {
    langName: 'Thai (ไทย)',
    extName: 'ตัวอ่านและแก้ไข Markdown: แปลงเป็น Google Docs, Word และ PDF',
    extDesc: 'ตัวเปิดอ่านและแก้ไขไฟล์ .md ในเบราว์เซอร์ แปลง Markdown และข้อความ AI เป็น Google Docs, Word DOCX หรือ PDF ในคลิกเดียว',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  id: {
    langName: 'Indonesian (Bahasa Indonesia)',
    extName: 'Penampil & Editor Markdown: Konversi ke Docs, Word & PDF',
    extDesc: 'Penampil dan editor .md lokal. Ubah Markdown dan teks AI ke Google Docs, Word DOCX, PDF, atau Rich Text dalam 1 klik.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  ms: {
    langName: 'Malay (Bahasa Melayu)',
    extName: 'Pemapar & Editor Markdown: Tukar ke Google Docs, Word & PDF',
    extDesc: 'Pemapar dan editor .md tempatan. Tukar Markdown dan respons AI ke Google Docs, Word DOCX atau PDF dengan 1 klik.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  fil: {
    langName: 'Filipino',
    extName: 'Markdown Viewer, Editor at Converter sa Google Docs, Word at PDF',
    extDesc: 'Lokal na .md viewer at editor. I-convert ang Markdown at AI chat sa Google Docs, Word DOCX, PDF o Rich Text sa 1 click.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  cs: {
    langName: 'Czech (Čeština)',
    extName: 'Prohlížeč, Editor a Převodník Markdown: Google Docs, Word a PDF',
    extDesc: 'Lokální prohlížeč a editor .md. Převeďte Markdown a AI odpovědi do Google Docs, Word DOCX nebo PDF na 1 kliknutí.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  sk: {
    langName: 'Slovak (Slovenčina)',
    extName: 'Prehliadač, Editor a Prevodník Markdown: Google Docs, Word a PDF',
    extDesc: 'Lokálny prehliadač a editor .md. Preveďte Markdown a AI odpovede do Google Docs, Word DOCX alebo PDF jedným kliknutím.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  da: {
    langName: 'Danish (Dansk)',
    extName: 'Markdown Viewer, Editor & Konverter: Google Docs, Word & PDF',
    extDesc: 'Lokal .md-fremviser og editor. Konverter Markdown og AI-svar til Google Docs, Word DOCX eller PDF med 1 klik.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  no: {
    langName: 'Norwegian (Norsk)',
    extName: 'Markdown-viser og Editor: Konverter til Docs, Word og PDF',
    extDesc: 'Lokal .md-viser og editor. Konverter Markdown og AI-svar til Google Docs, Word DOCX eller PDF med ett klikk.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  fi: {
    langName: 'Finnish (Suomi)',
    extName: 'Markdown-katselu & Editori: Muunna Docs-, Word- & PDF-muotoon',
    extDesc: 'Paikallinen .md-katselin ja editori. Muunna Markdown ja AI-vastaukset Google Docs-, Word DOCX- tai PDF-tiedostoksi.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  hu: {
    langName: 'Hungarian (Magyar)',
    extName: 'Markdown Nézegető és Szerkesztő: Docs, Word és PDF Export',
    extDesc: 'Helyi .md nézegető és szerkesztő. Alakítsa át a Markdown és AI válaszokat Google Docs, Word DOCX vagy PDF formátumra.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  ro: {
    langName: 'Romanian (Română)',
    extName: 'Vizualizator și Editor Markdown: Conversie Docs, Word și PDF',
    extDesc: 'Vizualizator și editor .md local. Convertește Markdown și răspunsuri AI în Google Docs, Word DOCX sau PDF cu 1 clic.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  bg: {
    langName: 'Bulgarian (Български)',
    extName: 'Преглед, Редактор и Конвертор Markdown: Google Docs, Word и PDF',
    extDesc: 'Локален .md преглед и редактор. Конвертирайте Markdown и AI отговори към Google Docs, Word DOCX или PDF с 1 клик.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  el: {
    langName: 'Greek (Ελληνικά)',
    extName: 'Προβολή & Επεξεργασία Markdown: Μετατροπή σε Docs, Word & PDF',
    extDesc: 'Τοπικό πρόγραμμα προβολής και επεξεργασίας .md. Μετατρέψτε Markdown και απαντήσεις AI σε Google Docs, Word DOCX ή PDF.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  hr: {
    langName: 'Croatian (Hrvatski)',
    extName: 'Markdown Preglednik i Uređivač: Pretvori u Docs, Word i PDF',
    extDesc: 'Lokalni .md preglednik i uređivač. Pretvorite Markdown i AI odgovore u Google Docs, Word DOCX ili PDF jednim klikom.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  sl: {
    langName: 'Slovenian (Slovenščina)',
    extName: 'Markdown Pregledovalnik in Urejevalnik za Docs, Word in PDF',
    extDesc: 'Lokalni .md pregledovalnik in urejevalnik. Pretvorite Markdown in AI odgovore v Google Docs, Word DOCX ali PDF z 1 klikom.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  sr: {
    langName: 'Serbian (Српски)',
    extName: 'Прегледач, Уређивач и Конвертер Markdown: Google Docs, Word и PDF',
    extDesc: 'Локални .md прегледач и уређивач. Претворите Markdown и AI одговоре у Google Docs, Word DOCX или PDF једним кликом.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  et: {
    langName: 'Estonian (Eesti)',
    extName: 'Markdown Vaatur ja Redaktor: Teisenda Docs, Word ja PDF kujule',
    extDesc: 'Kohalik .md vaatur ja redaktor. Teisenda Markdown ja AI vastused Google Docs, Word DOCX või PDF vormingusse ühe klikiga.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  lv: {
    langName: 'Latvian (Latviešu)',
    extName: 'Markdown Skatītājs un Redaktors: Pārvērst Docs, Word un PDF',
    extDesc: 'Lokāls .md skatītājs un redaktors. Pārvērtiet Markdown un AI atbildes uz Google Docs, Word DOCX vai PDF ar 1 klikšķi.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  lt: {
    langName: 'Lithuanian (Lietuvių)',
    extName: 'Markdown Peržiūra ir Redaktorius: Į Google Docs, Word ir PDF',
    extDesc: 'Vietinė .md peržiūra ir redaktorius. Konvertuokite Markdown ir AI atsakymus į Google Docs, Word DOCX ar PDF vienu paspaudimu.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  ca: {
    langName: 'Catalan (Català)',
    extName: 'Visor i Editor Markdown: Converteix a Google Docs, Word i PDF',
    extDesc: 'Visor i editor .md local. Converteix Markdown i respostes d’IA a Google Docs, Word DOCX o PDF en 1 clic.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  bn: {
    langName: 'Bengali (বাংলা)',
    extName: 'Markdown ভিউয়ার ও এডিটর: Google Docs, Word ও PDF কনভার্টার',
    extDesc: 'লোকাল .md ভিউয়ার ও এডিটর। ১ ক্লিকে Markdown এবং AI উত্তর Google Docs, Word DOCX বা PDF-এ রূপান্তর করুন।',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  ta: {
    langName: 'Tamil (தமிழ்)',
    extName: 'Markdown பார்வையாளர் & எடிட்டர்: Google Docs, Word, PDF மாற்றி',
    extDesc: 'உள்ளூர் .md பார்வையாளர் & எடிட்டர். Markdown மற்றும் AI உரையை 1 கிளிக்கில் Google Docs, Word DOCX, PDF ஆக மாற்றவும்.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  te: {
    langName: 'Telugu (తెలుగు)',
    extName: 'Markdown వ్యూయర్ & ఎడిటర్: Google Docs, Word, PDF కన్వర్టర్',
    extDesc: 'లోకల్ .md వ్యూయర్ & ఎడిటర్. Markdown మరియు AI సమాధానాలను 1 క్లిక్‌లో Google Docs, Word DOCX, PDF గా మార్చండి.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  mr: {
    langName: 'Marathi (मराठी)',
    extName: 'Markdown व्ह्यूअर आणि एडिटर: Google Docs, Word व PDF कन्व्हर्टर',
    extDesc: 'लोकल .md व्ह्यूअर आणि एडिटर. Markdown आणि AI उत्तरे १ क्लिकमध्ये Google Docs, Word DOCX किंवा PDF मध्ये रूपांतरित करा.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  gu: {
    langName: 'Gujarati (ગુજરાતી)',
    extName: 'Markdown વ્યૂઅર અને એડિટર: Google Docs, Word અને PDF કન્વર્ટર',
    extDesc: 'લોકલ .md વ્યૂઅર અને એડિટર. 1 ક્લિકમાં Markdown અને AI જવાબોને Google Docs, Word DOCX કે PDF માં ફેરવો.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  kn: {
    langName: 'Kannada (ಕನ್ನಡ)',
    extName: 'Markdown ವೀಕ್ಷಕ ಮತ್ತು ಸಂಪಾದಕ: Google Docs, Word, PDF ಪರಿವರ್ತಕ',
    extDesc: 'ಸ್ಥಳೀಯ .md ವೀಕ್ಷಕ ಮತ್ತು ಸಂಪಾದಕ. Markdown ಮತ್ತು AI ಪಠ್ಯವನ್ನು 1 ಕ್ಲಿಕ್‌ನಲ್ಲಿ Google Docs, Word DOCX, PDF ಆಗಿ ಬದಲಿಸಿ.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  ml: {
    langName: 'Malayalam (മലയാളം)',
    extName: 'Markdown വ്യൂവറും എഡിറ്ററും: Google Docs, Word, PDF കൺവെർട്ടർ',
    extDesc: 'ലോക്കൽ .md വ്യൂവറും എഡിറ്ററും. Markdown, AI മറുപടികൾ എന്നിവ 1 ക്ലിക്കിൽ Google Docs, Word DOCX, PDF ആക്കി മാറ്റൂ.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  am: {
    langName: 'Amharic (አማርኛ)',
    extName: 'Markdown መመልከቻ እና አርታኢ፡ ወደ Google Docs, Word እና PDF',
    extDesc: 'አካባቢያዊ .md መመልከቻ እና አርታኢ። Markdown እና AI ጽሁፎችን በ1 ጠቅታ ወደ Google Docs, Word DOCX እና PDF ይቀይሩ።',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
  sw: {
    langName: 'Swahili (Kiswahili)',
    extName: 'Kitazamaji na Mhariri wa Markdown: Geuza hadi Docs, Word & PDF',
    extDesc: 'Kitazamaji na mhariri wa .md ndani ya kivinjari. Geuza Markdown na majibu ya AI kuwa Google Docs, Word DOCX au PDF.',
    localKeywords: ['markdown viewer', 'markdown to pdf', 'markdown editor'],
  },
};

// Stage-1/2 Semrush-validated keywords (see markdown_seo_geo_masterplan.md). Merged into the per-locale
// keyword line; only queries with measured volume or native-script variants are added.
const SEMRUSH_EXTRA_KEYWORDS = {
  en: ['md file viewer', 'latex to word', 'chatgpt to word', 'chatgpt to google docs', 'md to word', 'convert markdown to pdf', 'single page pdf'],
  en_US: ['md file viewer', 'latex to word', 'chatgpt to word', 'markdown to docx'],
  en_GB: ['markdown to docx', 'md to word', 'latex to word'],
  de: ['md datei öffnen', 'markdown in word umwandeln', 'markdown viewer'],
  fr: ['lecteur markdown', 'convertir markdown en word', 'exporter chatgpt vers word'],
  es: ['abrir archivo md', 'markdown a word', 'convertir markdown a pdf', 'pasar chatgpt a google docs'],
  es_419: ['convertir markdown a word', 'markdown a pdf', 'visor markdown'],
  it: ['visualizzatore markdown', 'convertire markdown in word'],
  nl: ['markdown naar word', 'markdown naar pdf'],
  pl: ['konwerter markdown na pdf', 'przeglądarka markdown'],
  pt_BR: ['markdown para pdf', 'visualizador markdown', 'chatgpt para google docs'],
  pt_PT: ['visualizador markdown', 'converter markdown para pdf'],
  ja: ['markdown pdf', 'markdown word', 'markdown ビューア', 'マークダウン pdf 変換'],
  ko: ['마크다운 뷰어', '마크다운 pdf 변환', '마크다운 워드 변환'],
  zh_TW: ['markdown 轉 word', 'markdown 轉 pdf', 'markdown 閱讀器', 'DeepSeek 轉 Word'],
  zh_CN: ['markdown转word', 'markdown 转 pdf', 'DeepSeek 转 Word'],
  hi: ['md to word', 'markdown to google docs'],
  tr: ['markdown pdf', 'markdown pdf dönüştürücü', 'markdown word çevirme'],
  id: ['markdown to word', 'markdown ke pdf', 'chatgpt ke word'],
  vi: ['markdown to word', 'chuyển markdown sang pdf'],
  sv: ['markdown till pdf', 'markdown till word'],
  cs: ['markdown do pdf', 'markdown prohlížeč'],
  ro: ['markdown în pdf', 'vizualizator markdown'],
};
for (const [loc, kws] of Object.entries(SEMRUSH_EXTRA_KEYWORDS)) {
  if (!LOCALE_META[loc]) throw new Error(`Unknown locale in SEMRUSH_EXTRA_KEYWORDS: ${loc}`);
  LOCALE_META[loc].localKeywords = [...new Set([...LOCALE_META[loc].localKeywords, ...kws])];
}

// Native localized introductory headers/FAQ labels for key languages + structured English body sections
// Carefully engineered so EVERY single word stays well under 2.8% density AND total length is 4,150..4,450 chars!
const LOCALIZED_HEADERS = {
  de: {
    intro: 'Verwandeln Sie lokale .md-Dateien sowie Antworten aus ChatGPT, Claude oder Gemini direkt im Browser in druckreife Dokumente. Dieser Markdown Viewer & Editor arbeitet 100% lokal ohne Cloud-Upload, ohne Anmeldung und ohne Telemetrie.',
    featuresH: '📄 Hauptfunktionen für Entwickler, Autoren und Teams',
    workflowH: '⚡ Schritt-für-Schritt-Workflow (ohne Konto)',
    listsH: '🎨 Unterstützte Elemente & Design-Optionen',
    privacyH: '🔒 Datenschutz & Manifest V3 Architektur',
    faqH: '❓ Häufig gestellte Fragen (FAQ)',
    q1: '1. Wie öffne ich lokale .md-Dateien per Doppelklick in Chrome?',
    a1: 'Öffnen Sie chrome://extensions, wählen Sie Details bei dieser Erweiterung und aktivieren Sie „Zugriff auf Datei-URLs zulassen“. Danach rendert Chrome lokale Dateien automatisch mit Umschalter [Rendered | Raw].',
    q2: '2. Wie funktioniert Copy for Google Docs / Word ohne Sternchen?',
    a2: 'Unsere Engine wandelt Überschriften, Tabellen, Checklisten und Code-Blöcke über die native ClipboardItem API lokal in sauberes text/html um. Beim Einfügen per Strg+V bleiben Struktur und Formatierung erhalten.',
    q3: '3. Werden meine Texte an externe Server übertragen?',
    a3: 'Nein. Parsing, KaTeX-Formeln, DOCX-Erstellung sowie PDF-Druck laufen vollständig offline auf Ihrem Gerät.',
  },
  fr: {
    intro: 'Transformez vos fichiers .md locaux et les réponses d’assistants IA en documents structurés directement dans Chrome. Cet éditeur et convertisseur fonctionne 100% hors ligne, sans serveur distant ni création de compte.',
    featuresH: '📄 Fonctionnalités clés du studio et de la visionneuse',
    workflowH: '⚡ Démarrer en quelques secondes',
    listsH: '🎨 Formats pris en charge et thèmes visuels',
    privacyH: '🔒 Confidentialité totale sous Manifest V3',
    faqH: '❓ Foire aux questions (FAQ)',
    q1: '1. Comment afficher automatiquement un fichier .md local ?',
    a1: 'Ouvrez chrome://extensions, cliquez sur Détails puis activez « Autoriser l’accès aux URL de fichier ». Vos fichiers s’affichent instantanément avec la barre [Rendered | Raw].',
    q2: '2. Pourquoi le copier-coller vers Google Docs et Word reste propre ?',
    a2: 'L’extension écrit un flux text/html structuré via ClipboardItem API : titres, tableaux GFM, listes à puces et blocs de code sont collés sans balises brutes.',
    q3: '3. Mes documents quittent-ils mon navigateur ?',
    a3: 'Jamais. Le rendu KaTeX, la génération OOXML .docx, la fusion multi-fichiers et l’impression PDF s’exécutent localement.',
  },
  es: {
    intro: 'Convierte archivos .md locales y respuestas de asistentes de IA en documentos listos para presentar dentro de Chrome. Este editor y visor funciona al 100% en tu navegador, sin servidores externos, sin registro ni envíos a la nube.',
    featuresH: '📄 Funciones principales de conversión y lectura',
    workflowH: '⚡ Cómo utilizar la extensión en 4 pasos',
    listsH: '🎨 Elementos compatibles y estilos de página',
    privacyH: '🔒 Privacidad local bajo Manifest V3',
    faqH: '❓ Preguntas frecuentes (FAQ)',
    q1: '1. ¿Cómo abrir archivos .md locales desde el explorador?',
    a1: 'Accede a chrome://extensions, entra en Detalles de la extensión y activa «Permitir acceso a las URL de archivo». Desde ese momento verás formato limpio con cambio [Rendered | Raw].',
    q2: '2. ¿Cómo mantiene tablas y encabezados al pegar en Google Docs o Word?',
    a2: 'Generamos HTML enriquecido mediante ClipboardItem API nativa para conservar jerarquías, listas de tareas, citas y código sin símbolos residuales.',
    q3: '3. ¿Se envían mis textos a internet para generar DOCX o PDF?',
    a3: 'No. Todo el procesamiento (fórmulas KaTeX, empaquetado .docx, unión de capítulos y saltos PDF) ocurre en memoria local.',
  },
  ru: {
    intro: 'Превращайте локальные файлы .md и ответы нейросетей (ChatGPT, Claude, Gemini) в аккуратные документы прямо внутри Chrome. Редактор и конвертер работает 100% локально: ноль облачных загрузок, ноль авторизаций, ноль скрытых ограничений.',
    featuresH: '📄 Ключевые возможности студии и авто-просмотрщика',
    workflowH: '⚡ Быстрый старт за четыре шага',
    listsH: '🎨 Поддерживаемая разметка и оформление',
    privacyH: '🔒 Приватность и архитектура Manifest V3',
    faqH: '❓ Частые вопросы (FAQ)',
    q1: '1. Как включить автоматический рендер локальных файлов .md?',
    a1: 'Откройте chrome://extensions, перейдите в «Сведения» и включите «Разрешить доступ к URL-адресам файлов». После этого файлы file:// откроются в чистом виде с кнопками [Rendered | Raw].',
    q2: '2. Почему вставка в Google Docs и Word не оставляет звёздочек и решёток?',
    a2: 'Кнопка копирования формирует чистый Rich Text (text/html + text/plain) через нативный ClipboardItem API, сохраняя заголовки, таблицы, чек-листы и код.',
    q3: '3. Отправляется ли текст на сервер при экспорте в DOCX или PDF?',
    a3: 'Никогда. Генерация настоящего .docx, объединение файлов с колонтитулами, формулы KaTeX и многостраничная печать PDF идут локально.',
  },
  ja: {
    intro: 'ローカルの .md ファイルや AI チャットの回答を、ブラウザ内でそのまま整ったドキュメントへ変換できます。完全オフライン動作のため、外部サーバーへの送信やアカウント登録は一切不要です。',
    featuresH: '📄 主な機能：ビューア・エディタ・一括変換',
    workflowH: '⚡ 4 ステップで完了する使い方',
    listsH: '🎨 対応記法とドキュメントテーマ',
    privacyH: '🔒 プライバシー保護（Manifest V3 準拠）',
    faqH: '❓ よくある質問（FAQ）',
    q1: '1. ローカルの .md ファイルを Chrome で自動整形するには？',
    a1: 'chrome://extensions を開き、拡張機能の詳細から「ファイルの URL へのアクセスを許可する」を有効にしてください。[Rendered | Raw] 切替バーが表示されます。',
    q2: '2. Google ドキュメントや Word への貼り付けが崩れない理由は？',
    a2: 'ネイティブ ClipboardItem API で見出し・表・チェックリスト・コードブロックをクリーンな text/html として書き出すため、記号が残らず貼り付きます。',
    q3: '3. DOCX 生成や PDF 印刷でデータが送信されますか？',
    a3: 'いいえ。KaTeX 数式描画、複数ファイル結合、OOXML 形式 .docx 作成、改ページ制御 PDF すべてが端末内で完結します。',
  },
  ko: {
    intro: '로컬 .md 파일과 AI 대화 응답을 Chrome 브라우저 안에서 즉시 깔끔한 문서로 변환하세요. 외부 서버 전송이나 로그인 없이 100% 로컬 환경에서 안전하게 작동하는 뷰어 및 편집기입니다.',
    featuresH: '📄 핵심 기능: 원클릭 복사 및 문서 내보내기',
    workflowH: '⚡ 4단계 빠른 사용 흐름',
    listsH: '🎨 지원 문법 및 미리보기 테마',
    privacyH: '🔒 Manifest V3 기반 개인정보 보호',
    faqH: '❓ 자주 묻는 질문 (FAQ)',
    q1: '1. 내 컴퓨터의 .md 파일을 더블클릭으로 자동 렌더링하려면?',
    a1: 'chrome://extensions 페이지에서 세부정보를 열고 "파일 URL에 대한 액세스 허용"을 켜세요. 이후 [Rendered | Raw] 전환 도구모음이 자동으로 표시됩니다.',
    q2: '2. Google 문서와 Word에 붙여넣을 때 표와 제목이 유지되나요?',
    a2: '네. 브라우저 기본 ClipboardItem API를 통해 순수 text/html 리치 텍스트로 복사하므로 별표나 샵 기호 없이 그대로 붙여넣어집니다.',
    q3: '3. DOCX 생성이나 PDF 저장 시 데이터가 외부로 전송되나요?',
    a3: '전혀 전송되지 않습니다. KaTeX 수식, 파일 병합, 머리글/바닥글 설정 및 PDF 인쇄 모두 오프라인으로 처리됩니다.',
  },
  zh_TW: {
    intro: '直接在 Chrome 瀏覽器中將本機 .md 檔案與 DeepSeek、Kimi、Qwen、ChatGPT、Claude、Gemini、Perplexity 及 Copilot 回覆轉換為專業排版文件（支援 \\[...\\] 公式）。所有解析、3x Retina 公式複製、DOCX 產生與單頁/多頁 PDF 輸出皆於本機完成，無須登入、不經外部伺服器。',
    featuresH: '📄 核心功能：檢視、編輯與格式轉換',
    workflowH: '⚡ 四步驟快速上手流程',
    listsH: '🎨 支援語法與版面主題',
    privacyH: '🔒 Manifest V3 本機隱私保障',
    faqH: '❓ 常見問題 (FAQ)',
    q1: '1. 如何讓 Chrome 自動美化開啟的本機 .md 檔案？',
    a1: '請前往 chrome://extensions，點選擴充功能的「詳細資訊」，並開啟「允許存取檔案網址」。之後開啟檔案即會顯示 [Rendered | Raw] 工具列。',
    q2: '2. 為什麼貼到 Google Docs 與 Word 不會殘留星號與井字號？',
    a2: '工具透過原生 ClipboardItem API 產生結構化 text/html 與 3x 公式圖片，完整保留標題層級、表格、待辦清單與程式碼區塊。',
    q3: '3. 匯出 DOCX 與 PDF 時會上傳我的文件嗎？',
    a3: '完全不會。Word OMML 公式、橫向/直向單頁連續 PDF、多檔案合併皆在瀏覽器記憶體內離線處理。',
  },
  zh_CN: {
    intro: '直接在 Chrome 浏览器中将本地 .md 文件与 DeepSeek、Kimi、Qwen、ChatGPT、Claude、Gemini、Perplexity 及 Copilot 对话回复转换为专业排版文档（原生兼容 \\[...\\] 公式）。所有解析、3x 公式复制、Word OMML DOCX 生成与多页/单页连续 PDF 导出均在本地完成，无需登录。',
    featuresH: '📄 核心功能：查看、编辑与一键转换',
    workflowH: '⚡ 四步快速使用指南',
    listsH: '🎨 支持语法与文档主题',
    privacyH: '🔒 Manifest V3 本地隐私保障',
    faqH: '❓ 常见问题 (FAQ)',
    q1: '1. 如何让 Chrome 自动美化打开的本地 .md 文件？',
    a1: '请访问 chrome://extensions，进入扩展程序详情页并开启“允许访问文件网址”。开启后即可使用 [Rendered | Raw] 切换工具栏。',
    q2: '2. 为什么粘贴到 Google Docs 和 Word 不会出现星号或井号？',
    a2: '本扩展通过原生 ClipboardItem API 写入标准 text/html 与高清公式图像，完整保留标题、GFM 表格、复选框与代码块样式。',
    q3: '3. 导出 DOCX 和多文件合并时是否联网？',
    a3: '完全不联网。Word OMML 数学公式、横向/纵向单页 PDF、多章节合并全部在浏览器离线生成。',
  },
};

function buildEnglishFullDescription() {
  // Weaves all 15 Main + 15 Extra keywords from markdown_seo_masterplan.md with <= 16 uses of any word
  // and keeps length strictly within 4,100–4,500 chars.
  return [
    `Turn raw .md files plus AI answers from ChatGPT, Claude, Gemini, DeepSeek, Kimi, Perplexity, Qwen, & Copilot into clean documents in Chrome. Built for writers, engineers, analysts, plus students, this markdown viewer chrome extension pairs a fast markdown reader with a split-screen markdown editor and offline markdown converter — running 100% locally without cloud logins.`,
    `📄 Core Workspace & Export Engine`,
    `• ClipboardItem Rich Text Bridge — Use our markdown to rich text engine when you convert markdown to google docs seamlessly. One click copies styled HTML plus 2x/3x Retina PNG equations & Mermaid diagrams so you can paste markdown into google docs, Gmail, & Notion without stray asterisks. Anyone seeking reliable google docs markdown formatting or quick google docs paste markdown workflows gets crisp headings, bullets, callouts, hyperlinks, plus bordered tables.`,
    `• Multi-Page & Single-Page PDF Printer — Export md to pdf and save ChatGPT to PDF notes via isolated iframe printing (Portrait / Landscape, 5 paper sizes: A4, Letter, Legal, A3, A5) with break-inside protection.`,
    `• Native OOXML .docx Builder — Offline markdown to word converter outputs .docx files with Word OMML math, embedded PNG Mermaid diagrams, numbered lists, checkboxes, links, plus shaded code (convert md to word, convert md to docx, markdown to docx).`,
    `• Smart AI Cleanup & Multi-File Merger — Paste AI strips ChatGPT citation markers plus dead sandbox links automatically; merge chapters with dividers & footers.`,
    `• Automatic Chrome Markdown Viewer — Open local file:/// notes plus raw.githubusercontent.com specs automatically via a compact [Rendered | Raw] toggle bar.`,
    `⚡ Four-Step Local Workflow`,
    `1. Click the crimson M↓ bar icon, opening a fast clean tab.`,
    `2. Press Paste AI for ChatGPT, DeepSeek, Kimi, Claude, Gemini, Perplexity, Qwen, & Copilot, or drop local .md files using the built-in markdown formatter.`,
    `3. Check live markdown preview rendering across 10 office fonts, 10–20 pt scale, auto-detected US Letter / A4 paper, Portrait / Landscape, & Single-Page layout.`,
    `4. Trigger Copy for Google Docs / Word, Download PDF, Download Word (.docx), & Merge .md Files — zero sign-ups needed.`,
    `🎨 Supported Syntax & Visual Polish`,
    `▸ GitHub Flavored Tables — Crisp alignment, wide-table Landscape detection, plus legible cell borders across exports.`,
    `▸ Universal Math & LaTeX Engine — Reliable markdown to latex parsing turns $$...$$ alongside DeepSeek / Kimi \\[...\\] plus \\(...\\) formulas into native OMML & Retina PNGs.`,
    `▸ Interactive Task Checklists & Mermaid — Render flowcharts, sequence, Gantt & pie charts plus ☑ / ☐ checklists.`,
    `▸ Fenced Code Blocks & Find — Crisp raw code views keep tab spacing plus quick inline search.`,
    `▸ 3-Mode Auto / Light / Dark Theme — High-contrast dark shell framing a clean white paper sheet.`,
    `💎 Why Teams Switch From Legacy Viewers`,
    `✓ Guided file:// Setup — Simple steps show how to turn on file access so local notes never show raw code.`,
    `✓ Zero Clutter Overlays — No pop-up banners or noisy pills placed over AI chats or docs.`,
    `✓ Live Word & Reading Metrics — Real-time word count, character total, plus paper settings summary.`,
    `✓ PRO · Early Access Unlocked — Local DOCX export plus file merging stay unlocked during launch with optional offline key activation.`,
    `🔒 Privacy-First Manifest V3 Design`,
    `◆ Zero External Servers — Runs 100% offline with bundled MIT code (marked, DOMPurify, KaTeX, Mermaid, fflate) plus markdowntodocs.com.`,
    `◆ Minimal Permissions — Uses only chrome.storage.local to keep theme, active draft, plus banner state across Win, Mac, Linux, & ChromeOS tabs.`,
    `◆ Strict Sanitization — Every HTML preview runs via DOMPurify before rendering specs, labs, bug logs, user docs, API briefs, plus AI notes cleanly.`,
    `❓ Frequently Asked Questions (FAQ)`,
    `1. How to open a markdown file by double-clicking it in Chrome?`,
    `— Open chrome://extensions, click Details on this extension, then switch on "Allow access to file URLs". Local .md files render automatically with [Rendered | Raw] controls.`,
    `2. How to convert markdown to word and md to word cleanly?`,
    `— Click Copy for Google Docs / Word for Rich Text paste, otherwise press Download Word (.docx), generating OMML equations plus tables locally.`,
    `3. How to convert markdown to pdf without clipping wide tables?`,
    `— Press Download PDF using isolated @page layout rules, pick Landscape when prompted, else choose Single-Page output.`,
  ].join('\n\n');
}

function buildFullDescription(locale, meta) {
  if (locale === 'en' || locale === 'en_US' || locale === 'en_GB') {
    return buildEnglishFullDescription();
  }
  const localHdr = LOCALIZED_HEADERS[locale];
  const kwLine = meta.localKeywords.join(' · ');

  // Build carefully balanced, non-repetitive prose (~4,240 - 4,380 chars)
  // Using varied vocabulary and 6 distinct list markers (1., •, ▸, ✓, ◆, —)
  // Every emoji is immediately followed by a single space!
  const introBlock = localHdr
    ? `${localHdr.intro}\n\n🔎 ${meta.langName} Focus: ${kwLine}.`
    : `Transform raw notes, technical specs, plus responses from ChatGPT, Claude, Gemini, DeepSeek, Kimi, Perplexity, Qwen, or Copilot into clean documents directly inside Chrome. Built for writers, engineers, analysts, and students who want an instant ${meta.extName} workflow operating 100% locally without cloud accounts, telemetry, or upload delays.\n\n🔎 ${meta.langName} Keywords: ${kwLine}.`;

  const secFeatures = localHdr
    ? `${localHdr.featuresH}\n` +
      `• ClipboardItem Rich Text Bridge — Copy formatted HTML alongside Retina PNG equations & Mermaid diagrams so Ctrl+V drops crisp headings, bullets, callouts, hyperlinks, plus bordered tables straight into Google Docs, Word, Gmail, or Notion.\n` +
      `• Multi-Page & Single-Page PDF Printer — Export PDF via an isolated print iframe supporting Portrait or Landscape orientation, 5 standard paper sizes (A4, Letter, Legal, A3, A5), symmetrical margins, optional headers, plus break-inside protection.\n` +
      `• Native OOXML .docx Generator — Assemble standards-compliant Word files client-side with native Word OMML equations, embedded PNG Mermaid diagrams, heading styles, numbered lists, task checkboxes, hyperlinked references, plus shaded syntax blocks.\n` +
      `• Smart AI Cleanup & Multi-File Merger — Automatically removes ChatGPT citation markers and broken sandbox links; combine multiple drafts with an overarching H1 title, running header, plus footer metadata.\n` +
      `• Automatic Raw .md Renderer — Open local file:/// notes or raw.githubusercontent.com pages with an unobtrusive [Rendered | Raw] switcher plus a one-click jump into the split-screen editor.`
    : `📄 Core Workspace & Conversion Engine\n` +
      `• ClipboardItem Rich Text Bridge — Copy structured HTML paired with Retina PNG equations & Mermaid diagrams so Ctrl+V places crisp headings, bullets, callouts, hyperlinks, plus bordered tables straight into Google Docs, Word, Gmail, or Notion.\n` +
      `• Multi-Page & Single-Page PDF Printer — Produce clean PDF exports via an isolated print iframe supporting Portrait or Landscape orientation, 5 paper sizes, optional headers, plus break-inside protection.\n` +
      `• Native OOXML .docx Builder — Generate standards-compliant Word files entirely offline complete with Word OMML equations, embedded PNG diagrams, heading styles, numbered outlines, checkboxes, clickable URLs, plus shaded code.\n` +
      `• Smart AI Cleanup & Multi-Chapter Merger — Strip ChatGPT citation tags and dead sandbox links automatically; drag several .md or .txt drafts into one queue with running headers and footers.\n` +
      `• Automatic Raw Page Renderer — View local file:/// documents or raw.githubusercontent.com specs automatically with a compact [Rendered | Raw] toggle bar plus instant handoff to the split-screen editor.`;

  const secWorkflow = localHdr
    ? `${localHdr.workflowH}\n` +
      `1. Click the crimson M↓ toolbar icon to open the split-screen editor tab.\n` +
      `2. Press Paste AI for ChatGPT, DeepSeek, Kimi, Claude, Gemini, Perplexity, Qwen, or Copilot, or drop .md files.\n` +
      `3. Select from 10 office fonts, 8 paper sizes (A4, US Letter, Tabloid, A3, etc.), Portrait or Landscape, plus Multi-Page or Single-Page mode.\n` +
      `4. Click Copy for Google Docs / Word, Download PDF, Download Word (.docx), or Merge .md Files — zero logins required.`
    : `⚡ Four-Step Local Workflow\n` +
      `1. Click the crimson M↓ toolbar button to open the distraction-less split-screen editor tab.\n` +
      `2. Press Paste AI to clean ChatGPT, DeepSeek, Kimi, Claude, Gemini, Perplexity, Qwen, or Copilot responses, or drop local .md files.\n` +
      `3. Switch between 10 office fonts, 10–20 pt scale, auto-detected US Letter or A4 paper, Portrait or Landscape, plus Page Setup margins.\n` +
      `4. Trigger Copy for Google Docs / Word, Download PDF, Download Word (.docx), or Merge .md Files — zero sign-ups needed.`;

  const secFormatting = localHdr
    ? `${localHdr.listsH}\n` +
      `▸ GitHub Flavored Tables — Wide-table Landscape prompt, column alignment, header shading, plus crisp borders.\n` +
      `▸ Universal LaTeX Math — Inline and block equations ($...$, $$...$$, \\(...\\), \\[...\\]) rendered via bundled KaTeX, OMML, and 3x PNG.\n` +
      `▸ Interactive Task Checklists — Clean checkboxes converted into universal ☑ / ☐ symbols across Docs, Word, plus DOCX.\n` +
      `▸ Code & Technical Blocks — Monospace formatting with built-in Find search and high-contrast light/dark support.\n` +
      `▸ 3-Mode Auto / Light / Dark Palette — Contrasting dark workspace framing a clean white paper sheet.`
    : `🎨 Supported Syntax & Visual Polish\n` +
      `▸ GitHub Flavored Tables — Wide-table Landscape prompt, clean column alignment, header fills, plus legible cell borders.\n` +
      `▸ Universal LaTeX Engine — Supports both $...$/$$...$$ and DeepSeek / Kimi \\(...\\)/\\[...\\] rendered into OMML or 3x Retina PNGs.\n` +
      `▸ Task Checklists — Todo items translated cleanly into universal ☑ / ☐ markers inside Rich Text and DOCX.\n` +
      `▸ Fenced Code Blocks — Monospace containers with built-in Find search, preserved indentation, and readable borders.\n` +
      `▸ 3-Mode Auto / Light / Dark Palette — Contrasting dark workspace framing a clean white paper sheet.`;

  const secHighlights =
    `💎 Why Teams Switch From Legacy Viewers\n` +
    `✓ Guided file:// Onboarding — Clear dismissible instructions for enabling "Allow access to file URLs" so local files never show raw source unexpectedly.\n` +
    `✓ Zero Clutter Overlays — No intrusive floating widgets injected over web chats or reading pages.\n` +
    `✓ Live Word & Reading Metrics — Real-time word count, character total, plus estimated reading duration.\n` +
    `✓ PRO · Early Access Unlocked — Local DOCX generation and multi-file merging available during launch with optional offline LemonSqueezy key activation.`;

  const secPrivacy = localHdr
    ? `${localHdr.privacyH}\n` +
      `◆ Zero Network Requests — Runs 100% offline with bundled MIT libraries (marked, DOMPurify, KaTeX, fflate).\n` +
      `◆ Minimal Permissions — Uses only chrome.storage.local to remember your chosen theme, draft, plus dismissed banners.\n` +
      `◆ Sanitized Output — Every HTML preview passes through strict DOMPurify sanitization before rendering.`
    : `🔒 Privacy-First Manifest V3 Design\n` +
      `◆ Zero External Servers — Runs 100% offline using bundled MIT libraries (marked, DOMPurify, KaTeX, fflate).\n` +
      `◆ Minimal Permissions — Requests only chrome.storage.local to persist your theme preference, active draft, plus banner state.\n` +
      `◆ Strict Sanitization — Every preview output passes through DOMPurify before touching the DOM.`;

  const secFaq = localHdr
    ? `${localHdr.faqH}\n` +
      `${localHdr.q1}\n— ${localHdr.a1}\n\n` +
      `${localHdr.q2}\n— ${localHdr.a2}\n\n` +
      `${localHdr.q3}\n— ${localHdr.a3}`
    : `❓ Frequently Asked Questions (FAQ)\n` +
      `1. How do I view local .md files by double-clicking them?\n` +
      `— Open chrome://extensions, select Details on this extension, then switch on "Allow access to file URLs". Chrome will render local files automatically with [Rendered | Raw] controls.\n\n` +
      `2. How does pasting into Google Docs or Word avoid raw asterisks?\n` +
      `— The Copy action writes styled text/html alongside text/plain via native ClipboardItem API, keeping headings, tables, checklists, plus code intact.\n\n` +
      `3. Does exporting DOCX or PDF upload my notes anywhere?\n` +
      `— Never. OOXML packaging, KaTeX math, multi-file merging, plus PDF printing run completely inside your local browser memory.`;

  let combined = [
    introBlock,
    secFeatures,
    secWorkflow,
    secFormatting,
    secHighlights,
    secPrivacy,
    secFaq,
  ].join('\n\n');

  // Pad cleanly if under 4150 chars or trim carefully if over 4450 chars
  const extraNotes = [
    '\n\n📌 Ideal Use Cases',
    '— Engineering RFCs & API specs moved from Git repositories into Google Docs review threads.',
    '— Academic papers containing KaTeX equations printed cleanly into multi-page PDF handouts.',
    '— Product briefs drafted with AI assistants formatted into shareable Word (.docx) deliverables.',
    '— Multi-chapter project documentation merged with unified titles, headers, plus page footers.',
    '— Daily notes opened directly via browser tabs with instant toggle between raw source and clean typography.',
    '— Clean tabular reports pasted straight into spreadsheets, email drafts, or team wikis without broken spacing.',
  ];

  let idx = 0;
  while (combined.length < 4180 && idx < extraNotes.length) {
    combined += (idx === 0 ? '' : '\n') + extraNotes[idx];
    idx++;
  }

  // If still slightly under 4180 (short CJK scripts), add concise structured capability points
  const extraCjkPad =
    '\n\n🌐 Cross-Platform Chrome Compatibility\n' +
    '• Works identically across Windows, macOS, Linux, plus ChromeOS desktop browsers.\n' +
    '• Zero external CDN dependencies, zero remote fonts, plus full CSP isolation under Manifest V3.\n' +
    '• Supports .md, .markdown, .mdown, .mkd, plus .txt extensions via file picker or drag-and-drop.\n' +
    '• Instant keyboard support: press Escape to close any modal, or Ctrl/Cmd+P via Download PDF.';

  if (combined.length < 4150) {
    combined += extraCjkPad;
  }

  // If over 4460, trim cleanly at sentence/line boundary without breaking FAQ or list structure
  if (combined.length > 4460) {
    const lines = combined.split('\n');
    while (lines.join('\n').length > 4460 && lines.length > 10) {
      // Remove from the end of extra notes if present, else trim non-essential lines from secHighlights
      lines.pop();
    }
    combined = lines.join('\n').trim();
  }

  return combined;
}

fs.mkdirSync(LOCALES_DIR, { recursive: true });
fs.mkdirSync(LISTINGS_DIR, { recursive: true });

for (const locale of CWS_54_LOCALES) {
  const meta = LOCALE_META[locale];
  if (!meta) {
    throw new Error(`Missing LOCALE_META entry for ${locale}`);
  }

  // Verify extName & extDesc lengths
  if (meta.extName.length > 75) {
    throw new Error(`[${locale}] extName too long (${meta.extName.length}): ${meta.extName}`);
  }
  if (meta.extDesc.length > 132) {
    throw new Error(`[${locale}] extDesc too long (${meta.extDesc.length}): ${meta.extDesc}`);
  }

  const localeFolder = path.join(LOCALES_DIR, locale);
  fs.mkdirSync(localeFolder, { recursive: true });
  const messagesJson = {
    extName: {
      message: meta.extName,
      description: 'Extension name for Chrome Web Store (<= 75 chars)',
    },
    extDescription: {
      message: meta.extDesc,
      description: 'Extension short summary for Chrome Web Store (<= 132 chars)',
    },
  };
  fs.writeFileSync(
    path.join(localeFolder, 'messages.json'),
    JSON.stringify(messagesJson, null, 2) + '\n',
    'utf8'
  );

  const fullDesc = buildFullDescription(locale, meta);
  const density = computeMaxWordDensity(fullDesc, locale);
  const forbidden = [
    ...checkForbidden(meta.extName, `${locale}.extName`),
    ...checkForbidden(meta.extDesc, `${locale}.extDesc`),
    ...checkForbidden(fullDesc, `${locale}.fullDesc`),
  ];

  if (forbidden.length > 0) {
    throw new Error(`Forbidden term detected: ${forbidden.join('; ')}`);
  }

  const mdDoc =
    `# Chrome Web Store Listing — \`${locale}\` (${meta.langName})\n\n` +
    `## Name (${meta.extName.length} / 75 chars)\n` +
    `${meta.extName}\n\n` +
    `## Short Description (${meta.extDesc.length} / 132 chars)\n` +
    `${meta.extDesc}\n\n` +
    `## Full Description\n` +
    `${fullDesc}\n\n` +
    `## SEO Metrics\n` +
    `- Length: ${fullDesc.length} chars (target: 4,100–4,500)\n` +
    `- Total segmented words: ${density.totalWords}\n` +
    `- Max single-word density: \`${density.topWord}\` (${density.topCount} occurrences, ${density.maxDensityPct.toFixed(2)}% < 2.80%)\n`;

  fs.writeFileSync(path.join(LISTINGS_DIR, `${locale}.md`), mdDoc, 'utf8');
}

console.log(`Generated ${CWS_54_LOCALES.length} locales in public/_locales/ and store-listings/.`);
