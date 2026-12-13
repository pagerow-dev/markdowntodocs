import fs from 'node:fs';
import path from 'node:path';

export const CWS_54_LOCALES = [
  'am', 'ar', 'bg', 'bn', 'ca', 'cs', 'da', 'de', 'el', 'en', 'en_GB', 'en_US',
  'es', 'es_419', 'et', 'fa', 'fi', 'fil', 'fr', 'gu', 'he', 'hi', 'hr', 'hu',
  'id', 'it', 'ja', 'kn', 'ko', 'lt', 'lv', 'ml', 'mr', 'ms', 'nl', 'no',
  'pl', 'pt_BR', 'pt_PT', 'ro', 'ru', 'sk', 'sl', 'sr', 'sv', 'sw', 'ta', 'te',
  'th', 'tr', 'uk', 'vi', 'zh_CN', 'zh_TW',
];

const FORBIDDEN_PATTERNS = [
  /\bfree\b/i,
  /free/i,
  /\bbest\b/i,
  /\brecommended\b/i,
  /\bpremium\b/i,
  /#1/i,
  /microsoft/i,
  /tier-1/i,
  /tier-2/i,
];

export const EN_MAIN_15_KEYWORDS = [
  'md to pdf',
  'markdown viewer',
  'markdown editor',
  'markdown to pdf',
  'markdown reader',
  'markdown formatter',
  'markdown preview',
  'markdown to word',
  'convert markdown to pdf',
  'md to docx',
  'google docs markdown',
  'convert markdown to word',
  'markdown converter',
  'markdown to google docs',
  'markdown to docx',
];

export const EN_EXTRA_15_KEYWORDS = [
  'md to word',
  'convert md to word',
  'how to open a markdown file',
  'chrome markdown viewer',
  'markdown to word converter',
  'markdown to latex',
  'markdown to rich text',
  'chatgpt to pdf',
  'convert md to docx',
  'markdown viewer chrome extension',
  'how to convert markdown to word',
  'google docs paste markdown',
  'how to convert markdown to pdf',
  'convert markdown to google docs',
  'paste markdown into google docs',
];

const EMOJI_RE = /\p{Extended_Pictographic}/gu;

export function countListTypes(text) {
  const checks = [
    { name: 'numbered', re: /^\s*\d+\.\s+/m },
    { name: 'bullet', re: /^\s*•\s+/m },
    { name: 'triangle', re: /^\s*▸\s+/m },
    { name: 'check', re: /^\s*✓\s+/m },
    { name: 'diamond', re: /^\s*◆\s+/m },
    { name: 'dash', re: /^\s*—\s+/m },
  ];
  return checks.filter((c) => c.re.test(text)).map((c) => c.name);
}

export function checkEmojiSpacing(text) {
  const issues = [];
  for (const match of text.matchAll(EMOJI_RE)) {
    const idx = match.index ?? 0;
    const ch = match[0];
    const nextChar = text[idx + ch.length];
    if (nextChar !== ' ') {
      issues.push(`Emoji "${ch}" at index ${idx} not followed by space (got "${nextChar ?? 'EOF'}")`);
    }
  }
  return issues;
}

export function computeMaxWordDensity(text, locale) {
  const bcp47 = locale.replace('_', '-');
  let words = [];
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    const seg = new Intl.Segmenter(bcp47, { granularity: 'word' });
    for (const part of seg.segment(text)) {
      if (part.isWordLike) {
        words.push(part.segment.toLowerCase());
      }
    }
  } else {
    words = text
      .toLowerCase()
      .split(/[\s.,!?;:()\[\]{}"'«»„“”/\\|<>+=*&^%$#@~`—–-]+/)
      .filter(Boolean);
  }
  const counts = new Map();
  for (const w of words) {
    counts.set(w, (counts.get(w) || 0) + 1);
  }
  let topWord = '';
  let topCount = 0;
  for (const [w, c] of counts.entries()) {
    if (c > topCount) {
      topCount = c;
      topWord = w;
    }
  }
  const totalWords = words.length || 1;
  return {
    totalWords,
    topWord,
    topCount,
    maxDensityPct: (topCount / totalWords) * 100,
  };
}

export function checkForbidden(text, context) {
  const hits = [];
  for (const rx of FORBIDDEN_PATTERNS) {
    if (rx.test(text)) {
      hits.push(`${context}: forbidden pattern ${rx}`);
    }
  }
  return hits;
}

export function extractFullDescriptionFromMd(mdContent) {
  const marker = '## Full Description';
  const idx = mdContent.indexOf(marker);
  if (idx === -1) return '';
  let rest = mdContent.slice(idx + marker.length).trim();
  const nextH2 = rest.search(/\n##\s+/);
  if (nextH2 !== -1) {
    rest = rest.slice(0, nextH2).trim();
  }
  return rest;
}

export function validateAllLocales(rootDir = process.cwd()) {
  const errors = [];
  const localesDir = path.join(rootDir, 'public', '_locales');
  const listingsDir = path.join(rootDir, 'store-listings');

  if (!fs.existsSync(localesDir)) {
    throw new Error(`Missing ${localesDir}`);
  }
  if (!fs.existsSync(listingsDir)) {
    throw new Error(`Missing ${listingsDir}`);
  }

  const actualLocales = fs
    .readdirSync(localesDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  const expectedSorted = [...CWS_54_LOCALES].sort();
  if (JSON.stringify(actualLocales) !== JSON.stringify(expectedSorted)) {
    errors.push(
      `Locale directory mismatch: expected ${expectedSorted.length} locales, got ${actualLocales.length}`
    );
  }

  for (const locale of CWS_54_LOCALES) {
    const msgPath = path.join(localesDir, locale, 'messages.json');
    const mdPath = path.join(listingsDir, `${locale}.md`);

    if (!fs.existsSync(msgPath)) {
      errors.push(`[${locale}] Missing messages.json`);
      continue;
    }
    if (!fs.existsSync(mdPath)) {
      errors.push(`[${locale}] Missing store-listings/${locale}.md`);
      continue;
    }

    const msgJson = JSON.parse(fs.readFileSync(msgPath, 'utf8'));
    const extName = msgJson.extName?.message ?? '';
    const extDesc = msgJson.extDescription?.message ?? '';

    if (!extName || extName.length > 75) {
      errors.push(`[${locale}] extName length ${extName.length} (must be 1..75)`);
    }
    if (/^(google|microsoft)\b/i.test(extName)) {
      errors.push(`[${locale}] extName starts with Google/Microsoft`);
    }
    if (!extDesc || extDesc.length > 132) {
      errors.push(`[${locale}] extDescription length ${extDesc.length} (must be 1..132)`);
    }

    errors.push(...checkForbidden(extName, `${locale}.extName`));
    errors.push(...checkForbidden(extDesc, `${locale}.extDescription`));

    const mdContent = fs.readFileSync(mdPath, 'utf8');
    const fullDesc = extractFullDescriptionFromMd(mdContent);
    if (fullDesc.length < 4100 || fullDesc.length > 4500) {
      errors.push(
        `[${locale}] Full Description length ${fullDesc.length} (must be 4100..4500)`
      );
    }

    const listTypes = countListTypes(fullDesc);
    if (listTypes.length < 5) {
      errors.push(
        `[${locale}] Found only ${listTypes.length} list types (${listTypes.join(', ')}), need >= 5`
      );
    }

    const emojiIssues = checkEmojiSpacing(fullDesc);
    if (emojiIssues.length > 0) {
      errors.push(`[${locale}] Emoji spacing: ${emojiIssues[0]}`);
    }

    if (!/(FAQ|❓)/i.test(fullDesc)) {
      errors.push(`[${locale}] Missing FAQ block`);
    }

    const density = computeMaxWordDensity(fullDesc, locale);
    if (density.maxDensityPct >= 2.8) {
      errors.push(
        `[${locale}] Word density too high: "${density.topWord}" appears ${density.topCount}/${density.totalWords} (${density.maxDensityPct.toFixed(2)}% >= 2.80%)`
      );
    }

    errors.push(...checkForbidden(fullDesc, `${locale}.fullDescription`));

    if (locale === 'en' || locale === 'en_US' || locale === 'en_GB') {
      const lowerFull = fullDesc.toLowerCase();
      for (const kw of [...EN_MAIN_15_KEYWORDS, ...EN_EXTRA_15_KEYWORDS]) {
        if (!lowerFull.includes(kw)) {
          errors.push(`[${locale}] Missing required masterplan keyword: "${kw}"`);
        }
      }
    }
  }

  return errors;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const errs = validateAllLocales();
  if (errs.length > 0) {
    console.error(`Locale validation failed with ${errs.length} error(s):`);
    for (const e of errs.slice(0, 30)) {
      console.error(` - ${e}`);
    }
    process.exit(1);
  }
  console.log(`Validated all ${CWS_54_LOCALES.length} CWS locales successfully (0 errors).`);
}
