import fs from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { PNG } from 'pngjs';

const ROOT = process.cwd();
const ICONS_DIR = path.join(ROOT, 'public', 'icons');
const ASSETS_DIR = path.join(ROOT, 'store-assets');

fs.mkdirSync(ICONS_DIR, { recursive: true });
fs.mkdirSync(ASSETS_DIR, { recursive: true });

const FONT_FILES = [
  '/System/Library/Fonts/SFNS.ttf',
  '/System/Library/Fonts/SFNSMono.ttf',
  '/System/Library/Fonts/Supplemental/Arial.ttf',
  '/System/Library/Fonts/Supplemental/Arial Bold.ttf',
].filter((p) => fs.existsSync(p));

function renderSvgToRgbaPng(svg, width) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: {
      fontFiles: FONT_FILES,
      loadSystemFonts: true,
      defaultFontFamily: 'Arial',
    },
  });
  const rendered = resvg.render();
  return rendered.asPng();
}

function renderSvgToRgb24Png(svg, width, height) {
  const rgbaBuffer = renderSvgToRgbaPng(svg, width);
  const decoded = PNG.sync.read(rgbaBuffer);
  const rgbPng = new PNG({
    width,
    height,
    colorType: 2,
    inputColorType: 2,
    inputHasAlpha: false,
    bitDepth: 8,
  });

  const out = Buffer.alloc(width * height * 3);
  for (let i = 0, j = 0; i < decoded.data.length; i += 4, j += 3) {
    out[j] = decoded.data[i];
    out[j + 1] = decoded.data[i + 1];
    out[j + 2] = decoded.data[i + 2];
  }
  rgbPng.data = out;
  return PNG.sync.write(rgbPng, { colorType: 2, inputColorType: 2, bitDepth: 8 });
}

function buildIconSvg(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 128 128">
    <rect x="2" y="2" width="124" height="124" rx="28" fill="#C62828" />
    <path d="M13 102V26H31L48 56L65 26H83V102H66V57L48 87L30 57V102H13Z" fill="#FFFFFF" />
    <path d="M107 26V72H118L98 103L78 72H89V26H107Z" fill="#FFFFFF" />
  </svg>`;
}

function buildPromoSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="280" viewBox="0 0 440 280">
    <rect width="440" height="280" fill="#F7F8FA" />
    <rect x="20" y="20" width="400" height="240" rx="14" fill="#FFFFFF" stroke="#D5DBE3" stroke-width="1.5" />
    <rect x="38" y="36" width="46" height="46" rx="10" fill="#C62828" />
    <path d="M44 73V45H51L57 56L63 45H70V73H63V56L57 67L51 56V73H44Z" fill="#FFFFFF" />
    <path d="M78 45V62H82L75 74L68 62H72V45H78Z" fill="#FFFFFF" />
    <rect x="98" y="42" width="104" height="26" rx="7" fill="#F1F3F6" stroke="#D5DBE3" stroke-width="1.5" />
    <text x="114" y="60" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#1E293B">100% Local</text>
    <rect x="210" y="42" width="146" height="26" rx="7" fill="#FFEBEE" stroke="#FFCDD2" stroke-width="1.5" />
    <text x="225" y="60" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#C62828">PRO · Early Access</text>
    <text x="38" y="114" font-family="Arial, sans-serif" font-size="18.5" font-weight="700" fill="#0F172A">Markdown Viewer, Editor &amp; Converter</text>
    <text x="38" y="138" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#C62828">to Google Docs, Word &amp; PDF</text>
    <rect x="38" y="168" width="114" height="36" rx="8" fill="#C62828" />
    <text x="56" y="191" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">Google Docs</text>
    <rect x="162" y="168" width="114" height="36" rx="8" fill="#F1F3F6" stroke="#CBD2DC" stroke-width="1.5" />
    <text x="178" y="191" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#0F172A">Word (.docx)</text>
    <rect x="286" y="168" width="114" height="36" rx="8" fill="#F1F3F6" stroke="#CBD2DC" stroke-width="1.5" />
    <text x="309" y="191" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#0F172A">Clean PDF</text>
    <text x="38" y="236" font-family="Arial, sans-serif" font-size="11.5" font-weight="600" fill="#64748B">DeepSeek / Kimi Math · 3x PNG · Word OMML · Single-Page PDF</text>
  </svg>`;
}

function buildScreenshot1Svg() {
  // Light Mode Single-Row Split-Screen Workspace: full official name, #C62828 M↓ logo, 42px single-row bars, Page & PDF ▾, Split
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800">
    <rect width="1280" height="800" fill="#F7F8FA" />
    <rect x="0" y="0" width="1280" height="58" fill="#FFFFFF" />
    <line x1="0" y1="58" x2="1280" y2="58" stroke="#E2E6EC" stroke-width="1" />
    <rect x="14" y="11" width="36" height="36" rx="9" fill="#C62828" />
    <path d="M19 39V19H24L29 27L34 19H39V39H34V27L29 35L24 27V39H19Z" fill="#FFFFFF" />
    <path d="M45 19V31H48L43 39L38 31H41V19H45Z" fill="#FFFFFF" />
    <text x="58" y="34" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#0F172A">Markdown Viewer, Editor &amp; Converter to Google Docs, Word &amp; PDF</text>

    <rect x="616" y="11" width="178" height="36" rx="8" fill="#C62828" />
    <text x="626" y="34" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">Copy for Google Docs / Word</text>
    <rect x="800" y="11" width="128" height="36" rx="8" fill="#FFFFFF" stroke="#CBD2DC" stroke-width="1" />
    <text x="808" y="34" font-family="Arial, sans-serif" font-size="11.5" font-weight="600" fill="#0F172A">Download Word</text>
    <rect x="934" y="11" width="90" height="36" rx="8" fill="#FFFFFF" stroke="#CBD2DC" stroke-width="1" />
    <text x="943" y="34" font-family="Arial, sans-serif" font-size="11.5" font-weight="600" fill="#0F172A">Download PDF</text>
    <rect x="1030" y="11" width="54" height="36" rx="8" fill="#FFFFFF" stroke="#CBD2DC" stroke-width="1" />
    <text x="1044" y="34" font-family="Arial, sans-serif" font-size="11.5" font-weight="600" fill="#0F172A">Split</text>
    <rect x="1090" y="11" width="56" height="36" rx="8" fill="#FFFFFF" stroke="#CBD2DC" stroke-width="1" />
    <text x="1104" y="34" font-family="Arial, sans-serif" font-size="11.5" font-weight="600" fill="#0F172A">Auto</text>
    <rect x="1152" y="11" width="110" height="36" rx="8" fill="#FFFFFF" stroke="#CBD2DC" stroke-width="1" />
    <text x="1174" y="34" font-family="Arial, sans-serif" font-size="11.5" font-weight="600" fill="#0F172A">More ▾ (PRO)</text>

    <!-- Prominent Copy Notice Bar -->
    <rect x="18" y="66" width="1244" height="36" rx="8" fill="#FFEBEE" stroke="#FFCDD2" stroke-width="1" />
    <text x="34" y="89" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#0F172A">✓ Document copied with 3x Retina PNG equations! Open Google Docs and press Cmd+V / Ctrl+V</text>
    <rect x="1108" y="71" width="142" height="26" rx="6" fill="#C62828" />
    <text x="1120" y="88" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">Open Google Docs ↗</text>

    <!-- Left Editor Pane (Single 42px Toolbar) -->
    <rect x="18" y="110" width="614" height="674" rx="10" fill="#FFFFFF" stroke="#E2E6EC" stroke-width="1" />
    <rect x="18" y="110" width="614" height="42" fill="#F1F3F6" />
    <line x1="18" y1="152" x2="632" y2="152" stroke="#E2E6EC" stroke-width="1" />
    <text x="34" y="136" font-family="Arial, sans-serif" font-size="13.5" font-weight="700" fill="#0F172A">Markdown Input</text>
    <rect x="242" y="117" width="66" height="28" rx="7" fill="#C62828" />
    <text x="252" y="135" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">Paste AI</text>
    <rect x="314" y="117" width="68" height="28" rx="7" fill="#FFFFFF" stroke="#CBD2DC" stroke-width="1" />
    <text x="323" y="135" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#0F172A">Open .md</text>
    <rect x="388" y="117" width="58" height="28" rx="7" fill="#FFFFFF" stroke="#CBD2DC" stroke-width="1" />
    <text x="396" y="135" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#0F172A">Sample</text>
    <rect x="452" y="117" width="74" height="28" rx="7" fill="#FFFFFF" stroke="#CBD2DC" stroke-width="1" />
    <text x="461" y="135" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#0F172A">Format ▾</text>
    <rect x="532" y="117" width="28" height="28" rx="7" fill="#FFFFFF" stroke="#CBD2DC" stroke-width="1" />
    <text x="541" y="136" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#0F172A">⌕</text>
    <rect x="566" y="117" width="52" height="28" rx="7" fill="#FFFFFF" stroke="#CBD2DC" stroke-width="1" />
    <text x="577" y="135" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#0F172A">Clear</text>

    <text x="40" y="196" font-family="monospace" font-size="14" fill="#C62828"># Quarterly Architecture Brief</text>
    <text x="40" y="228" font-family="monospace" font-size="14" fill="#0F172A">ChatGPT, Claude, Gemini, DeepSeek, Kimi &amp; Perplexity.</text>
    <text x="40" y="266" font-family="monospace" font-size="14" fill="#C62828">## Export Format Matrix</text>
    <text x="40" y="298" font-family="monospace" font-size="14" fill="#334155">| № | Target | Method | Network |</text>
    <text x="40" y="322" font-family="monospace" font-size="14" fill="#0F172A">| 10 | Google Docs | ClipboardItem + 3x PNG | 0 bytes |</text>
    <text x="40" y="346" font-family="monospace" font-size="14" fill="#0F172A">| 11 | Word (.docx) | Native OMML + OOXML | 0 bytes |</text>
    <text x="40" y="386" font-family="monospace" font-size="14" fill="#C62828">\\[ T = \\frac{N}{t_{parse} + t_{sanitize}} \\]</text>

    <!-- Symmetrical 36px Left Footer -->
    <rect x="18" y="748" width="614" height="36" fill="#F1F3F6" />
    <line x1="18" y1="748" x2="632" y2="748" stroke="#E2E6EC" stroke-width="1" />
    <text x="34" y="771" font-family="Arial, sans-serif" font-size="12" fill="#475569">100% Local · sample-ai-brief.md · 257 words · 2 min read</text>
    <rect x="550" y="753" width="70" height="26" rx="6" fill="#FFFFFF" stroke="#CBD2DC" stroke-width="1" />
    <text x="561" y="770" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#0F172A">Save .md</text>

    <!-- Right Preview Pane (Single 42px Toolbar, 5 Controls) -->
    <rect x="648" y="110" width="614" height="674" rx="10" fill="#FFFFFF" stroke="#E2E6EC" stroke-width="1" />
    <rect x="648" y="110" width="614" height="42" fill="#F1F3F6" />
    <line x1="648" y1="152" x2="1262" y2="152" stroke="#E2E6EC" stroke-width="1" />
    <text x="664" y="136" font-family="Arial, sans-serif" font-size="13.5" font-weight="700" fill="#0F172A">Document Preview</text>
    <rect x="810" y="117" width="102" height="28" rx="7" fill="#FFFFFF" stroke="#CBD2DC" stroke-width="1" />
    <text x="819" y="135" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#0F172A">Quick Styles ▾</text>
    <rect x="918" y="117" width="84" height="28" rx="7" fill="#FFFFFF" stroke="#CBD2DC" stroke-width="1" />
    <text x="928" y="135" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#0F172A">Arial</text>
    <rect x="1008" y="117" width="58" height="28" rx="7" fill="#FFFFFF" stroke="#CBD2DC" stroke-width="1" />
    <text x="1020" y="135" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#0F172A">11 pt</text>
    <rect x="1072" y="117" width="102" height="28" rx="7" fill="#FFFFFF" stroke="#CBD2DC" stroke-width="1" />
    <text x="1082" y="135" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#0F172A">Page &amp; PDF ▾</text>
    <rect x="1180" y="117" width="66" height="28" rx="7" fill="#FFEBEE" stroke="#C62828" stroke-width="1" />
    <text x="1198" y="135" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#0F172A">Sync</text>

    <rect x="676" y="170" width="558" height="562" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1" />
    <text x="712" y="218" font-family="Arial, sans-serif" font-size="24" font-weight="700" fill="#111827">Quarterly Architecture Brief</text>
    <line x1="712" y1="234" x2="1198" y2="234" stroke="#CBD5E1" stroke-width="1" />
    <text x="712" y="266" font-family="Arial, sans-serif" font-size="14" fill="#334155">ChatGPT, Claude, Gemini, DeepSeek, Kimi &amp; Perplexity.</text>
    <text x="712" y="308" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="#111827">Export Format Matrix</text>
    <rect x="712" y="328" width="486" height="114" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1" />
    <rect x="712" y="328" width="486" height="36" fill="#F1F5F9" />
    <text x="728" y="351" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#111827">№</text>
    <text x="772" y="351" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#111827">Target</text>
    <text x="900" y="351" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#111827">Method</text>
    <text x="1084" y="351" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#111827">Network</text>
    <text x="728" y="388" font-family="Arial, sans-serif" font-size="13" fill="#111827">10</text>
    <text x="772" y="388" font-family="Arial, sans-serif" font-size="13" fill="#111827">Google Docs</text>
    <text x="900" y="388" font-family="Arial, sans-serif" font-size="13" fill="#111827">HTML + 3x PNG Math</text>
    <text x="1084" y="388" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#C62828">0 bytes</text>
    <text x="728" y="424" font-family="Arial, sans-serif" font-size="13" fill="#111827">11</text>
    <text x="772" y="424" font-family="Arial, sans-serif" font-size="13" fill="#111827">Word (.docx)</text>
    <text x="900" y="424" font-family="Arial, sans-serif" font-size="13" fill="#111827">Native OMML + OOXML</text>
    <text x="1084" y="424" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#C62828">0 bytes</text>

    <rect x="712" y="468" width="486" height="68" rx="6" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1" />
    <text x="840" y="508" font-family="Georgia, serif" font-size="18" fill="#111827">T = N / (t_parse + t_sanitize)</text>

    <!-- Symmetrical 36px Right Footer (Clickable Page & PDF Summary) -->
    <rect x="648" y="748" width="614" height="36" fill="#F1F3F6" />
    <line x1="648" y1="748" x2="1262" y2="748" stroke="#E2E6EC" stroke-width="1" />
    <text x="664" y="771" font-family="Arial, sans-serif" font-size="12" fill="#475569">A4 (210 × 297 mm) · Portrait · Multi-Page · Normal Margins · 11 pt · Arial</text>
  </svg>`;
}

function buildScreenshot2Svg() {
  // Two-Tone High-Contrast Dark Mode + Single-Row 42px Panes: Menu (#252A34 / #333A48 controls) vs Text Pages (#1A1E26) + #C62828 accent
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800">
    <rect width="1280" height="800" fill="#14171E" />
    <rect x="0" y="0" width="1280" height="58" fill="#252A34" />
    <line x1="0" y1="58" x2="1280" y2="58" stroke="#384152" stroke-width="1" />
    <rect x="14" y="11" width="36" height="36" rx="9" fill="#C62828" />
    <path d="M19 39V19H24L29 27L34 19H39V39H34V27L29 35L24 27V39H19Z" fill="#FFFFFF" />
    <path d="M45 19V31H48L43 39L38 31H41V19H45Z" fill="#FFFFFF" />
    <text x="58" y="34" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#F8FAFC">Markdown Viewer, Editor &amp; Converter to Google Docs, Word &amp; PDF</text>

    <rect x="616" y="11" width="178" height="36" rx="8" fill="#C62828" />
    <text x="626" y="34" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">Copy for Google Docs / Word</text>
    <rect x="800" y="11" width="128" height="36" rx="8" fill="#333A48" stroke="#4B5568" stroke-width="1" />
    <text x="808" y="34" font-family="Arial, sans-serif" font-size="11.5" font-weight="600" fill="#F8FAFC">Download Word</text>
    <rect x="934" y="11" width="90" height="36" rx="8" fill="#333A48" stroke="#4B5568" stroke-width="1" />
    <text x="943" y="34" font-family="Arial, sans-serif" font-size="11.5" font-weight="600" fill="#F8FAFC">Download PDF</text>
    <rect x="1030" y="11" width="54" height="36" rx="8" fill="#333A48" stroke="#4B5568" stroke-width="1" />
    <text x="1044" y="34" font-family="Arial, sans-serif" font-size="11.5" font-weight="600" fill="#F8FAFC">Split</text>
    <rect x="1090" y="11" width="56" height="36" rx="8" fill="#333A48" stroke="#4B5568" stroke-width="1" />
    <text x="1104" y="34" font-family="Arial, sans-serif" font-size="11.5" font-weight="600" fill="#F8FAFC">Dark</text>
    <rect x="1152" y="11" width="110" height="36" rx="8" fill="#333A48" stroke="#4B5568" stroke-width="1" />
    <text x="1174" y="34" font-family="Arial, sans-serif" font-size="11.5" font-weight="600" fill="#F8FAFC">More ▾ (PRO)</text>

    <!-- Left Editor Card: Menu #252A34 + Controls #333A48 + Editor Surface #1A1E26 -->
    <rect x="18" y="72" width="614" height="712" rx="10" fill="#1A1E26" stroke="#363E4D" stroke-width="1" />
    <rect x="18" y="72" width="614" height="42" fill="#252A34" />
    <line x1="18" y1="114" x2="632" y2="114" stroke="#384152" stroke-width="1" />
    <text x="34" y="98" font-family="Arial, sans-serif" font-size="13.5" font-weight="700" fill="#F8FAFC">Markdown Input</text>
    <rect x="242" y="79" width="66" height="28" rx="7" fill="#C62828" />
    <text x="252" y="97" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">Paste AI</text>
    <rect x="314" y="79" width="68" height="28" rx="7" fill="#333A48" stroke="#4B5568" stroke-width="1" />
    <text x="323" y="97" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#F8FAFC">Open .md</text>
    <rect x="388" y="79" width="58" height="28" rx="7" fill="#333A48" stroke="#4B5568" stroke-width="1" />
    <text x="396" y="97" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#F8FAFC">Sample</text>
    <rect x="452" y="79" width="74" height="28" rx="7" fill="#333A48" stroke="#4B5568" stroke-width="1" />
    <text x="461" y="97" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#F8FAFC">Format ▾</text>
    <rect x="532" y="79" width="28" height="28" rx="7" fill="#333A48" stroke="#4B5568" stroke-width="1" />
    <text x="541" y="98" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#F8FAFC">⌕</text>
    <rect x="566" y="79" width="52" height="28" rx="7" fill="#333A48" stroke="#4B5568" stroke-width="1" />
    <text x="577" y="97" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#F8FAFC">Clear</text>

    <text x="42" y="160" font-family="monospace" font-size="14" fill="#FF8A80"># DeepSeek / Kimi Reasoning Brief</text>
    <text x="42" y="196" font-family="monospace" font-size="14" fill="#F1F5F9">\\[ T = \\frac{N}{t_{parse} + t_{sanitize}} \\]</text>
    <text x="42" y="240" font-family="monospace" font-size="14" fill="#FF8A80">\`\`\`typescript</text>
    <text x="42" y="268" font-family="monospace" font-size="14" fill="#CBD5E1">const item = new ClipboardItem({</text>
    <text x="42" y="294" font-family="monospace" font-size="14" fill="#CBD5E1">  'text/html': new Blob([html], { type: 'text/html' }),</text>
    <text x="42" y="320" font-family="monospace" font-size="14" fill="#CBD5E1">  'text/plain': new Blob([md], { type: 'text/plain' })</text>
    <text x="42" y="346" font-family="monospace" font-size="14" fill="#CBD5E1">});</text>
    <text x="42" y="372" font-family="monospace" font-size="14" fill="#FF8A80">\`\`\`</text>

    <rect x="18" y="748" width="614" height="36" fill="#252A34" />
    <line x1="18" y1="748" x2="632" y2="748" stroke="#384152" stroke-width="1" />
    <text x="34" y="771" font-family="Arial, sans-serif" font-size="12" fill="#CBD5E1">100% Local · deepseek-notes.md · 254 words · 2 min read</text>
    <rect x="550" y="753" width="70" height="26" rx="6" fill="#333A48" stroke="#4B5568" stroke-width="1" />
    <text x="561" y="770" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#F8FAFC">Save .md</text>

    <!-- Right Preview Card: Single-Row 42px Toolbar + Paper Sheet #1A1E26 -->
    <rect x="648" y="72" width="614" height="712" rx="10" fill="#14171E" stroke="#363E4D" stroke-width="1" />
    <rect x="648" y="72" width="614" height="42" fill="#252A34" />
    <line x1="648" y1="114" x2="1262" y2="114" stroke="#384152" stroke-width="1" />
    <text x="664" y="98" font-family="Arial, sans-serif" font-size="13.5" font-weight="700" fill="#F8FAFC">Document Preview</text>
    <rect x="810" y="79" width="102" height="28" rx="7" fill="#333A48" stroke="#4B5568" stroke-width="1" />
    <text x="819" y="97" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#F8FAFC">Quick Styles ▾</text>
    <rect x="918" y="79" width="84" height="28" rx="7" fill="#333A48" stroke="#4B5568" stroke-width="1" />
    <text x="928" y="97" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#F8FAFC">Georgia</text>
    <rect x="1008" y="79" width="58" height="28" rx="7" fill="#333A48" stroke="#4B5568" stroke-width="1" />
    <text x="1020" y="97" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#F8FAFC">12 pt</text>
    <rect x="1072" y="79" width="102" height="28" rx="7" fill="#333A48" stroke="#4B5568" stroke-width="1" />
    <text x="1082" y="97" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#F8FAFC">Page &amp; PDF ▾</text>
    <rect x="1180" y="79" width="66" height="28" rx="7" fill="#3D1F23" stroke="#C62828" stroke-width="1" />
    <text x="1198" y="97" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#F8FAFC">Sync</text>

    <rect x="676" y="132" width="558" height="598" rx="6" fill="#1A1E26" stroke="#363E4D" stroke-width="1" />
    <text x="712" y="182" font-family="Georgia, serif" font-size="24" font-weight="700" fill="#F8FAFC">DeepSeek / Kimi Reasoning Brief</text>
    <line x1="712" y1="198" x2="1198" y2="198" stroke="#384152" stroke-width="1" />
    <rect x="712" y="222" width="486" height="72" rx="6" fill="#222732" stroke="#384152" stroke-width="1" />
    <text x="832" y="264" font-family="Georgia, serif" font-size="19" fill="#F1F5F9">T = N / (t_parse + t_sanitize)</text>
    <rect x="712" y="320" width="486" height="144" rx="6" fill="#222732" stroke="#384152" stroke-width="1" />
    <text x="732" y="352" font-family="monospace" font-size="13.5" fill="#F1F5F9">const item = new ClipboardItem({</text>
    <text x="732" y="378" font-family="monospace" font-size="13.5" fill="#CBD5E1">  'text/html': new Blob([html]),</text>
    <text x="732" y="404" font-family="monospace" font-size="13.5" fill="#CBD5E1">  'text/plain': new Blob([md])</text>
    <text x="732" y="430" font-family="monospace" font-size="13.5" fill="#F1F5F9">});</text>

    <rect x="648" y="748" width="614" height="36" fill="#252A34" />
    <line x1="648" y1="748" x2="1262" y2="748" stroke="#384152" stroke-width="1" />
    <text x="664" y="771" font-family="Arial, sans-serif" font-size="12" fill="#CBD5E1">210 mm × Auto Height · Single-Page · Continuous · 12 pt · Georgia</text>
  </svg>`;
}

function buildScreenshot3Svg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800">
    <rect width="1280" height="800" fill="#F7F8FA" />
    <rect x="0" y="0" width="1280" height="48" fill="#E5E8EE" />
    <rect x="140" y="9" width="1000" height="30" rx="15" fill="#FFFFFF" />
    <text x="164" y="29" font-family="monospace" font-size="13" fill="#475569">file:///Users/alex/Notes/architecture-spec.md</text>

    <rect x="0" y="48" width="1280" height="60" fill="#FFFFFF" />
    <line x1="0" y1="108" x2="1280" y2="108" stroke="#E2E6EC" stroke-width="1" />
    <rect x="24" y="61" width="34" height="34" rx="8" fill="#C62828" />
    <text x="31" y="83" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#FFFFFF">M↓</text>
    <text x="70" y="83" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="#0F172A">architecture-spec.md</text>

    <rect x="572" y="60" width="176" height="36" rx="8" fill="#F1F3F6" stroke="#CBD2DC" stroke-width="1" />
    <rect x="574" y="62" width="90" height="32" rx="6" fill="#FFFFFF" />
    <text x="588" y="83" font-family="Arial, sans-serif" font-size="13.5" font-weight="700" fill="#0F172A">Rendered</text>
    <text x="688" y="83" font-family="Arial, sans-serif" font-size="13.5" font-weight="600" fill="#64748B">Raw</text>

    <rect x="762" y="60" width="222" height="36" rx="8" fill="#F1F3F6" stroke="#CBD2DC" stroke-width="1" />
    <text x="779" y="83" font-family="Arial, sans-serif" font-size="13.5" font-weight="600" fill="#0F172A">Copy for Google Docs / Word</text>
    <rect x="994" y="60" width="262" height="36" rx="8" fill="#C62828" />
    <text x="1032" y="83" font-family="Arial, sans-serif" font-size="13.5" font-weight="700" fill="#FFFFFF">Open in Editor &amp; Converter</text>

    <rect x="190" y="130" width="900" height="52" rx="8" fill="#FFEBEE" stroke="#FFCDD2" stroke-width="1" />
    <text x="212" y="161" font-family="Arial, sans-serif" font-size="13.5" fill="#0F172A">Local file:// access enabled. Manage "Allow access to file URLs" anytime in Chrome Extension Details.</text>
    <rect x="976" y="140" width="96" height="32" rx="7" fill="#FFFFFF" stroke="#FFCDD2" stroke-width="1" />
    <text x="994" y="161" font-family="Arial, sans-serif" font-size="13" font-weight="600" fill="#0F172A">✕ Dismiss</text>

    <rect x="190" y="204" width="900" height="560" rx="10" fill="#FFFFFF" stroke="#E2E6EC" stroke-width="1" />
    <text x="240" y="264" font-family="Arial, sans-serif" font-size="28" font-weight="700" fill="#0F172A">Architecture Specification</text>
    <line x1="240" y1="282" x2="1040" y2="282" stroke="#E2E6EC" stroke-width="1" />
    <text x="240" y="320" font-family="Arial, sans-serif" font-size="15.5" fill="#334155">Auto-formatted locally from file:// or raw.githubusercontent.com with zero external requests.</text>
    <rect x="240" y="352" width="800" height="64" rx="6" fill="#F1F3F6" stroke="#E2E6EC" stroke-width="1" />
    <rect x="240" y="352" width="4" height="64" fill="#C62828" />
    <text x="262" y="389" font-family="Arial, sans-serif" font-size="14.5" fill="#475569">Switch between Rendered and Raw views in 1 click, or send directly to Editor &amp; Converter.</text>
    <rect x="240" y="446" width="800" height="160" rx="6" fill="#F1F3F6" stroke="#E2E6EC" stroke-width="1" />
    <text x="262" y="482" font-family="monospace" font-size="14" fill="#0F172A">## Supported Formats</text>
    <text x="262" y="512" font-family="monospace" font-size="14" fill="#0F172A">1. Google Docs &amp; Word Rich Text (3x DPI Retina Math PNG)</text>
    <text x="262" y="542" font-family="monospace" font-size="14" fill="#0F172A">2. Symmetrical 100%-Scale PDF Export (@page margins)</text>
    <text x="262" y="572" font-family="monospace" font-size="14" fill="#0F172A">3. Native OOXML .docx with Word OMML Equations</text>
  </svg>`;
}

function buildScreenshot4Svg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800">
    <rect width="1280" height="800" fill="#F7F8FA" />
    <rect x="0" y="0" width="1280" height="58" fill="#FFFFFF" />
    <line x1="0" y1="58" x2="1280" y2="58" stroke="#E2E6EC" stroke-width="1" />
    <rect x="24" y="11" width="36" height="36" rx="9" fill="#C62828" />
    <text x="31" y="34" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="#FFFFFF">M↓</text>
    <text x="72" y="34" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="#0F172A">Markdown Viewer, Editor &amp; Converter to Google Docs, Word &amp; PDF</text>
    <rect x="598" y="11" width="98" height="36" rx="8" fill="#F1F3F6" stroke="#D5DBE3" stroke-width="1" />
    <text x="613" y="34" font-family="Arial, sans-serif" font-size="13" font-weight="600" fill="#1E293B">100% Local</text>
    <rect x="704" y="11" width="140" height="36" rx="8" fill="#F1F3F6" stroke="#D5DBE3" stroke-width="1" />
    <text x="717" y="34" font-family="Arial, sans-serif" font-size="13" font-weight="600" fill="#1E293B">PRO · Early Access</text>

    <!-- Left Card: Merge .md Files -->
    <rect x="80" y="112" width="540" height="608" rx="12" fill="#FFFFFF" stroke="#CBD2DC" stroke-width="1" />
    <text x="114" y="156" font-family="Arial, sans-serif" font-size="20" font-weight="700" fill="#0F172A">Merge .md Files</text>
    <text x="114" y="182" font-family="Arial, sans-serif" font-size="13.5" fill="#475569">Combine multiple .md or .txt files with optional page breaks &amp; headers.</text>
    <rect x="114" y="198" width="132" height="30" rx="7" fill="#C62828" />
    <text x="128" y="218" font-family="Arial, sans-serif" font-size="12.5" font-weight="700" fill="#FFFFFF">+ Add .md Files</text>
    <rect x="254" y="198" width="160" height="30" rx="7" fill="#F1F3F6" stroke="#CBD2DC" stroke-width="1" />
    <text x="266" y="218" font-family="Arial, sans-serif" font-size="12.5" font-weight="600" fill="#0F172A">Load 2 Demo Chapters</text>

    <rect x="114" y="244" width="472" height="44" rx="8" fill="#F1F3F6" stroke="#E2E6EC" stroke-width="1" />
    <text x="132" y="271" font-family="Arial, sans-serif" font-size="14" font-weight="600" fill="#0F172A">1. 01-executive-summary.md</text>
    <rect x="114" y="298" width="472" height="44" rx="8" fill="#F1F3F6" stroke="#E2E6EC" stroke-width="1" />
    <text x="132" y="325" font-family="Arial, sans-serif" font-size="14" font-weight="600" fill="#0F172A">2. 02-architecture-specs.md</text>

    <text x="114" y="382" font-family="Arial, sans-serif" font-size="13.5" font-weight="600" fill="#475569">Document Title</text>
    <rect x="114" y="392" width="472" height="38" rx="8" fill="#F7F8FA" stroke="#CBD2DC" stroke-width="1" />
    <text x="130" y="416" font-family="Arial, sans-serif" font-size="14" fill="#0F172A">Combined Architecture Brief</text>

    <rect x="114" y="452" width="16" height="16" rx="4" fill="#C62828" />
    <text x="140" y="465" font-family="Arial, sans-serif" font-size="13.5" fill="#0F172A">Page break between files (PDF &amp; DOCX)</text>

    <rect x="386" y="644" width="200" height="40" rx="8" fill="#C62828" />
    <text x="414" y="669" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#FFFFFF">Merge into Editor</text>

    <!-- Right Card: Native OMML Word DOCX & Symmetrical PDF -->
    <rect x="660" y="112" width="540" height="608" rx="12" fill="#FFFFFF" stroke="#CBD2DC" stroke-width="1" />
    <rect x="694" y="148" width="214" height="32" rx="7" fill="#FFEBEE" stroke="#FFCDD2" stroke-width="1" />
    <text x="712" y="169" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#C62828">PRO · EARLY ACCESS UNLOCKED</text>
    <text x="694" y="216" font-family="Arial, sans-serif" font-size="22" font-weight="700" fill="#0F172A">10 Fonts, OMML &amp; Clean PDF</text>
    <text x="694" y="246" font-family="Arial, sans-serif" font-size="14.5" fill="#475569">Zero accounts, zero watermarks, zero server uploads.</text>

    <rect x="694" y="284" width="472" height="114" rx="10" fill="#F7F8FA" stroke="#E2E6EC" stroke-width="1" />
    <text x="716" y="320" font-family="Arial, sans-serif" font-size="16" font-weight="700" fill="#0F172A">Word (.docx) + 3x Math PNG for Docs</text>
    <text x="716" y="348" font-family="Arial, sans-serif" font-size="14" fill="#475569">Converts LaTeX into native Word &lt;m:oMath&gt; and sharp</text>
    <text x="716" y="370" font-family="Arial, sans-serif" font-size="14" fill="#475569">Retina PNG formulas in Google Docs with 10 office fonts.</text>

    <rect x="694" y="418" width="472" height="114" rx="10" fill="#F7F8FA" stroke="#E2E6EC" stroke-width="1" />
    <text x="716" y="454" font-family="Arial, sans-serif" font-size="16" font-weight="700" fill="#0F172A">Download PDF (100% Scale @page)</text>
    <text x="716" y="482" font-family="Arial, sans-serif" font-size="14" fill="#475569">Symmetrical top/bottom margins on A4, Letter &amp; Legal</text>
    <text x="716" y="504" font-family="Arial, sans-serif" font-size="14" fill="#475569">with zero browser URL headers or clipped code blocks.</text>

    <rect x="694" y="562" width="472" height="96" rx="10" fill="#FFEBEE" stroke="#FFCDD2" stroke-width="1" />
    <text x="716" y="598" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="#C62828">100% Privacy Guarantee</text>
    <text x="716" y="626" font-family="Arial, sans-serif" font-size="14" fill="#0F172A">Manifest V3 · Only storage permission · No external CDNs</text>
  </svg>`;
}

// 1. Extension icons (16, 32, 48, 64, 128)
for (const size of [16, 32, 48, 64, 128]) {
  const pngBuffer = renderSvgToRgbaPng(buildIconSvg(size), size);
  const outPath = path.join(ICONS_DIR, `icon${size}.png`);
  fs.writeFileSync(outPath, pngBuffer);
  console.log(`Generated ${path.relative(ROOT, outPath)} (${pngBuffer.length} bytes)`);
}

// 2. Store assets (strictly 24-bit RGB PNG, colorType 2, bitDepth 8, no alpha)
const storeSpecs = [
  { name: 'promo-440x280.png', width: 440, height: 280, svg: buildPromoSvg() },
  { name: 'screenshot-1-1280x800.png', width: 1280, height: 800, svg: buildScreenshot1Svg() },
  { name: 'screenshot-2-1280x800.png', width: 1280, height: 800, svg: buildScreenshot2Svg() },
  { name: 'screenshot-3-1280x800.png', width: 1280, height: 800, svg: buildScreenshot3Svg() },
  { name: 'screenshot-4-1280x800.png', width: 1280, height: 800, svg: buildScreenshot4Svg() },
];

for (const spec of storeSpecs) {
  const outPath = path.join(ASSETS_DIR, spec.name);
  const rgbBuffer = renderSvgToRgb24Png(spec.svg, spec.width, spec.height);
  fs.writeFileSync(outPath, rgbBuffer);

  const bitDepth = rgbBuffer[24];
  const colorType = rgbBuffer[25];
  if (bitDepth !== 8 || colorType !== 2) {
    throw new Error(`${spec.name} is not 24-bit RGB PNG (bitDepth=${bitDepth}, colorType=${colorType})`);
  }
  console.log(
    `Generated ${path.relative(ROOT, outPath)} (${spec.width}x${spec.height}, 24-bit RGB, ${rgbBuffer.length} bytes)`
  );
}
