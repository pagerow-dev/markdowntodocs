import type { DraftBackup } from './lib/draftUtils';

export type ThemeMode = 'light' | 'dark';
export type ThemePreference = 'light' | 'dark' | 'system';

export type DocFont =
  | 'arial'
  | 'calibri'
  | 'times'
  | 'georgia'
  | 'cambria'
  | 'garamond'
  | 'verdana'
  | 'tahoma'
  | 'trebuchet'
  | 'courier';

export type FontSizePt = 10 | 11 | 12 | 13 | 14 | 16 | 18 | 20 | 22 | 24;
export type PageSizeOption = 'a4' | 'letter' | 'legal' | 'a3' | 'a5';
export type PageOrientation = 'portrait' | 'landscape';
export type PaginationMode = 'multi-page' | 'single-page';
export type QuickStyleId = 'clean-sans' | 'github-tech' | 'academic-serif' | 'wide-table';
export type PageMargin = 'none' | 'narrow' | 'normal' | 'wide';
export type LineSpacingOption = '1.0' | '1.15' | '1.35' | '1.45' | '1.5' | '1.6' | '2.0';
export type ViewMode = 'split' | 'editor' | 'preview';
export type DocAccent = 'slate' | 'navy' | 'crimson' | 'emerald';

export interface DocAccentMeta {
  id: DocAccent;
  label: string;
  hex: string;
  darkHex: string;
  docxHex: string;
}

export const DOC_ACCENTS: Record<DocAccent, DocAccentMeta> = {
  crimson: {
    id: 'crimson',
    label: 'Ruby',
    hex: '#C62828',
    darkHex: '#C62828',
    docxHex: 'C62828',
  },
  navy: {
    id: 'navy',
    label: 'Indigo',
    hex: '#4F46E5',
    darkHex: '#A5B4FC',
    docxHex: '4F46E5',
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    hex: '#059669',
    darkHex: '#6EE7B7',
    docxHex: '059669',
  },
  slate: {
    id: 'slate',
    label: 'Slate',
    hex: '#1E293B',
    darkHex: '#F8FAFC',
    docxHex: '1E293B',
  },
};

export interface PageSizeMeta {
  id: PageSizeOption;
  label: string;
  shortLabel: string;
  widthMm: number;
  heightMm: number;
  cssPrintSize: string;
  cssPageKeyword: string;
  previewMaxWidthPx: number;
  docxTwips: { w: number; h: number };
}

export const PAGE_SIZES: Record<PageSizeOption, PageSizeMeta> = {
  a4: {
    id: 'a4',
    label: 'A4 (210 × 297 mm)',
    shortLabel: 'A4',
    widthMm: 210,
    heightMm: 297,
    cssPrintSize: '210mm 297mm',
    cssPageKeyword: 'A4',
    previewMaxWidthPx: 794,
    docxTwips: { w: 11906, h: 16838 },
  },
  letter: {
    id: 'letter',
    label: 'Letter (8.5 × 11 in)',
    shortLabel: 'Letter',
    widthMm: 215.9,
    heightMm: 279.4,
    cssPrintSize: '8.5in 11in',
    cssPageKeyword: 'letter',
    previewMaxWidthPx: 816,
    docxTwips: { w: 12240, h: 15840 },
  },
  legal: {
    id: 'legal',
    label: 'Legal (8.5 × 14 in)',
    shortLabel: 'Legal',
    widthMm: 215.9,
    heightMm: 355.6,
    cssPrintSize: '8.5in 14in',
    cssPageKeyword: 'legal',
    previewMaxWidthPx: 816,
    docxTwips: { w: 12240, h: 20160 },
  },
  a3: {
    id: 'a3',
    label: 'A3 (297 × 420 mm)',
    shortLabel: 'A3',
    widthMm: 297,
    heightMm: 420,
    cssPrintSize: '297mm 420mm',
    cssPageKeyword: 'A3',
    previewMaxWidthPx: 1122,
    docxTwips: { w: 16838, h: 23811 },
  },
  a5: {
    id: 'a5',
    label: 'A5 (148 × 210 mm)',
    shortLabel: 'A5',
    widthMm: 148,
    heightMm: 210,
    cssPrintSize: '148mm 210mm',
    cssPageKeyword: 'A5',
    previewMaxWidthPx: 559,
    docxTwips: { w: 8391, h: 11906 },
  },
};

export interface MarginBox {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface PageMarginMeta {
  id: PageMargin;
  label: string;
  shortLabel: string;
  mm: MarginBox;
  twips: MarginBox;
}

export const PAGE_MARGINS: Record<PageMargin, PageMarginMeta> = {
  none: {
    id: 'none',
    label: 'None / Borderless (0 mm)',
    shortLabel: 'Borderless (0 mm)',
    mm: { top: 0, right: 0, bottom: 0, left: 0 },
    twips: { top: 0, right: 0, bottom: 0, left: 0 },
  },
  narrow: {
    id: 'narrow',
    label: 'Narrow — 12.7 mm (0.5")',
    shortLabel: 'Narrow Margins',
    mm: { top: 12.7, right: 12.7, bottom: 12.7, left: 12.7 },
    twips: { top: 720, right: 720, bottom: 720, left: 720 },
  },
  normal: {
    id: 'normal',
    label: 'Normal — 25.4 mm (1.0")',
    shortLabel: 'Normal Margins',
    mm: { top: 25.4, right: 25.4, bottom: 25.4, left: 25.4 },
    twips: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
  },
  wide: {
    id: 'wide',
    label: 'Wide — 25.4 / 50.8 mm (1" × 2")',
    shortLabel: 'Wide Margins',
    mm: { top: 25.4, right: 50.8, bottom: 25.4, left: 50.8 },
    twips: { top: 1440, right: 2880, bottom: 1440, left: 2880 },
  },
};

export function getMarginBoxMm(pageMargin: PageMargin): MarginBox {
  return PAGE_MARGINS[pageMargin]?.mm ?? PAGE_MARGINS.normal.mm;
}

export interface QuickStylePreset {
  id: QuickStyleId;
  title: string;
  subtitle: string;
  docFont: DocFont;
  fontSizePt: FontSizePt;
  lineSpacing: LineSpacingOption;
  orientation: PageOrientation;
  paginationMode: PaginationMode;
  pageMargin: PageMargin;
}

export const QUICK_STYLES: Record<QuickStyleId, QuickStylePreset> = {
  'clean-sans': {
    id: 'clean-sans',
    title: 'Clean Sans (Modern Docs)',
    subtitle: 'Arial · 11 pt · 1.15 Spacing · Portrait · Normal Margins',
    docFont: 'arial',
    fontSizePt: 11,
    lineSpacing: '1.15',
    orientation: 'portrait',
    paginationMode: 'multi-page',
    pageMargin: 'normal',
  },
  'github-tech': {
    id: 'github-tech',
    title: 'Technical Spec & Brief',
    subtitle: 'Calibri · 11 pt · 1.15 Spacing · Portrait · Narrow Margins',
    docFont: 'calibri',
    fontSizePt: 11,
    lineSpacing: '1.15',
    orientation: 'portrait',
    paginationMode: 'multi-page',
    pageMargin: 'narrow',
  },
  'academic-serif': {
    id: 'academic-serif',
    title: 'Academic & Editorial Serif',
    subtitle: 'Times New Roman · 12 pt · 1.5 Spacing · Portrait · Normal Margins',
    docFont: 'times',
    fontSizePt: 12,
    lineSpacing: '1.5',
    orientation: 'portrait',
    paginationMode: 'multi-page',
    pageMargin: 'normal',
  },
  'wide-table': {
    id: 'wide-table',
    title: 'Wide Table (Landscape)',
    subtitle: 'Arial · 10 pt · 1.0 Spacing · Landscape · Narrow Margins',
    docFont: 'arial',
    fontSizePt: 10,
    lineSpacing: '1.0',
    orientation: 'landscape',
    paginationMode: 'multi-page',
    pageMargin: 'narrow',
  },
};

export function getEffectivePageMm(
  pageSize: PageSizeOption,
  orientation: PageOrientation
): { widthMm: number; heightMm: number } {
  const meta = PAGE_SIZES[pageSize] ?? PAGE_SIZES.a4;
  if (orientation === 'landscape') {
    return { widthMm: meta.heightMm, heightMm: meta.widthMm };
  }
  return { widthMm: meta.widthMm, heightMm: meta.heightMm };
}

export interface OfficeFontMeta {
  id: DocFont;
  label: string;
  cssStack: string;
  docxName: string;
}

export const OFFICE_FONTS: Record<DocFont, OfficeFontMeta> = {
  arial: {
    id: 'arial',
    label: 'Arial',
    cssStack: "'Arial', 'Helvetica Neue', sans-serif",
    docxName: 'Arial',
  },
  calibri: {
    id: 'calibri',
    label: 'Calibri',
    cssStack: "'Calibri', 'Carlito', 'Segoe UI', 'Optima', sans-serif",
    docxName: 'Calibri',
  },
  times: {
    id: 'times',
    label: 'Times New Roman',
    cssStack: "'Times New Roman', 'Times', serif",
    docxName: 'Times New Roman',
  },
  georgia: {
    id: 'georgia',
    label: 'Georgia',
    cssStack: "'Georgia', 'Bitstream Charter', serif",
    docxName: 'Georgia',
  },
  cambria: {
    id: 'cambria',
    label: 'Cambria',
    cssStack: "'Cambria', 'Caladea', 'Palatino', 'Book Antiqua', serif",
    docxName: 'Cambria',
  },
  garamond: {
    id: 'garamond',
    label: 'Garamond',
    cssStack: "'Garamond', 'EB Garamond', 'Baskerville', serif",
    docxName: 'Garamond',
  },
  verdana: {
    id: 'verdana',
    label: 'Verdana',
    cssStack: "'Verdana', 'Geneva', sans-serif",
    docxName: 'Verdana',
  },
  tahoma: {
    id: 'tahoma',
    label: 'Tahoma',
    cssStack: "'Tahoma', 'Geneva', sans-serif",
    docxName: 'Tahoma',
  },
  trebuchet: {
    id: 'trebuchet',
    label: 'Trebuchet MS',
    cssStack: "'Trebuchet MS', 'Lucida Grande', sans-serif",
    docxName: 'Trebuchet MS',
  },
  courier: {
    id: 'courier',
    label: 'Courier New',
    cssStack: "'Courier New', 'Courier', monospace",
    docxName: 'Courier New',
  },
};

export interface LicenseState {
  key: string | null;
  activatedAt: number | null;
}

export interface ViewerHandoff {
  markdown: string;
  filename: string;
  sourceUrl: string;
  isFileUrl: boolean;
  timestamp: number;
}

export interface StorageSchema {
  theme: ThemePreference;
  docFont: DocFont;
  fontSizePt: FontSizePt;
  pageSize: PageSizeOption;
  pageSizeManual: boolean;
  orientation: PageOrientation;
  paginationMode: PaginationMode;
  pageMargin: PageMargin;
  lineSpacing: LineSpacingOption;
  quickStyle: QuickStyleId;
  docAccent: DocAccent;
  previewZoom: 'auto' | number;
  viewMode: ViewMode;
  showDocTitleHeader: boolean;
  showPageNumbers: boolean;
  syncScroll: boolean;
  stripSourceLinks: boolean;
  draftMarkdown: string;
  draftFilename: string;
  draftIsMerged: boolean;
  draftBackup: DraftBackup | null;
  dismissedFileUrlHint: boolean;
  quickGuideDismissed: boolean;
  exportSuccessCount: number;
  ratingWidgetDismissed: boolean;
  ratingGiven: number | null;
  licenseState: LicenseState;
  viewerHandoff: ViewerHandoff | null;
}

export const DEFAULT_STORAGE: StorageSchema = {
  theme: 'system',
  docFont: 'arial',
  fontSizePt: 11,
  pageSize: 'a4',
  pageSizeManual: false,
  orientation: 'portrait',
  paginationMode: 'multi-page',
  pageMargin: 'normal',
  lineSpacing: '1.15',
  quickStyle: 'clean-sans',
  docAccent: 'slate',
  previewZoom: 'auto',
  viewMode: 'split',
  showDocTitleHeader: false,
  showPageNumbers: false,
  syncScroll: true,
  stripSourceLinks: false,
  draftMarkdown: '',
  draftFilename: 'q4-business-report.md',
  draftIsMerged: false,
  draftBackup: null,
  dismissedFileUrlHint: false,
  quickGuideDismissed: false,
  exportSuccessCount: 0,
  ratingWidgetDismissed: false,
  ratingGiven: null,
  licenseState: { key: null, activatedAt: null },
  viewerHandoff: null,
};

export function resolveEffectiveTheme(pref: ThemePreference): ThemeMode {
  if (pref === 'light' || pref === 'dark') {
    return pref;
  }
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

const US_LETTER_EXACT_ZONES = new Set([
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Phoenix',
  'America/Anchorage',
  'Pacific/Honolulu',
  'America/Detroit',
  'America/Toronto',
  'America/Vancouver',
  'America/Edmonton',
  'America/Winnipeg',
  'America/Halifax',
  'America/Montreal',
  'America/St_Johns',
  'America/Mexico_City',
  'America/Monterrey',
  'America/Cancun',
  'America/Tijuana',
  'America/Chihuahua',
  'America/Merida',
  'America/Hermosillo',
  'America/Mazatlan',
]);

const US_LETTER_PREFIXES = [
  'America/Indiana/',
  'America/Kentucky/',
  'America/North_Dakota/',
  'US/',
  'Canada/',
  'Mexico/',
];

function isUsLetterTimeZone(timeZone: string): boolean {
  if (US_LETTER_EXACT_ZONES.has(timeZone)) return true;
  return US_LETTER_PREFIXES.some((prefix) => timeZone.startsWith(prefix));
}

export function detectDefaultPageSize(options?: {
  timeZone?: string;
  language?: string;
}): PageSizeOption {
  let timeZone = '';
  if (options !== undefined) {
    timeZone = options.timeZone ?? '';
  } else {
    try {
      timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch {
      timeZone = '';
    }
  }

  let language = '';
  if (options !== undefined) {
    language = options.language ?? '';
  } else if (typeof navigator !== 'undefined') {
    language = navigator.language || '';
  }

  const tzNormalized = timeZone.trim();
  if (
    tzNormalized &&
    tzNormalized !== 'UTC' &&
    tzNormalized !== 'Etc/UTC' &&
    tzNormalized !== 'Etc/GMT'
  ) {
    return isUsLetterTimeZone(tzNormalized) ? 'letter' : 'a4';
  }

  if (
    /^(en-us|en-ca|fr-ca|es-mx|es-us)$/i.test(language.trim()) ||
    /-(US|CA|MX)(?:-|$)/i.test(language.trim())
  ) {
    return 'letter';
  }

  return 'a4';
}

function hasChromeStorage(): boolean {
  return (
    typeof chrome !== 'undefined' &&
    typeof chrome.storage !== 'undefined' &&
    typeof chrome.storage.local !== 'undefined'
  );
}

const LOCAL_PREFIX = 'md_studio_';
const memoryFallback = new Map<string, string>();

function getWebStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    if (typeof localStorage !== 'undefined' && localStorage) {
      return localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function clearFallbackStorageForTests(): void {
  const ws = getWebStorage();
  if (ws) {
    try {
      ws.clear();
    } catch {
      // Ignore storage access errors
    }
  }
  memoryFallback.clear();
}

export interface StorageWriteResult {
  ok: boolean;
  error?: string;
  quotaExceeded?: boolean;
}

function getChromeLastErrorMessage(): string | null {
  try {
    const rt = (typeof chrome !== 'undefined' ? chrome.runtime : undefined) as
      | { lastError?: { message?: string } }
      | undefined;
    return rt?.lastError?.message || null;
  } catch {
    return null;
  }
}

export async function getStorageValues<K extends keyof StorageSchema>(
  keys: K[]
): Promise<Pick<StorageSchema, K>> {
  const result = {} as Pick<StorageSchema, K>;
  if (hasChromeStorage()) {
    const defaults = {} as Record<string, unknown>;
    for (const k of keys) {
      defaults[k] = DEFAULT_STORAGE[k];
    }
    try {
      const stored = await chrome.storage.local.get(defaults);
      const lastErr = getChromeLastErrorMessage();
      if (lastErr) {
        for (const k of keys) {
          result[k] = DEFAULT_STORAGE[k];
        }
        return result;
      }
      for (const k of keys) {
        result[k] = (stored?.[k] !== undefined ? stored[k] : DEFAULT_STORAGE[k]) as StorageSchema[K];
      }
      return result;
    } catch {
      for (const k of keys) {
        result[k] = DEFAULT_STORAGE[k];
      }
      return result;
    }
  }

  const ws = getWebStorage();
  for (const k of keys) {
    try {
      const raw = ws ? ws.getItem(LOCAL_PREFIX + k) : (memoryFallback.get(LOCAL_PREFIX + k) ?? null);
      result[k] = raw !== null ? (JSON.parse(raw) as StorageSchema[K]) : DEFAULT_STORAGE[k];
    } catch {
      result[k] = DEFAULT_STORAGE[k];
    }
  }
  return result;
}

export async function getStorageValue<K extends keyof StorageSchema>(key: K): Promise<StorageSchema[K]> {
  const res = await getStorageValues([key]);
  return res[key];
}

export async function persistStorageValues(
  partial: Partial<StorageSchema>
): Promise<StorageWriteResult> {
  if (hasChromeStorage()) {
    try {
      await chrome.storage.local.set(partial);
      const lastErr = getChromeLastErrorMessage();
      if (lastErr) {
        return {
          ok: false,
          error: lastErr,
          quotaExceeded: /quota/i.test(lastErr),
        };
      }
      return { ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        ok: false,
        error: message,
        quotaExceeded: /quota/i.test(message),
      };
    }
  }

  const ws = getWebStorage();
  let firstError: StorageWriteResult | null = null;
  for (const [k, v] of Object.entries(partial)) {
    const serialized = JSON.stringify(v);
    if (ws) {
      try {
        ws.setItem(LOCAL_PREFIX + k, serialized);
        continue;
      } catch (err) {
        const name = (err as { name?: string } | null)?.name || '';
        const message = err instanceof Error ? err.message : String(err);
        if (!firstError) {
          firstError = {
            ok: false,
            error: message,
            quotaExceeded:
              name === 'QuotaExceededError' ||
              name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
              /quota/i.test(message),
          };
        }
      }
    } else if (!firstError) {
      firstError = {
        ok: false,
        error: 'Browser storage is unavailable',
        quotaExceeded: false,
      };
    }
    memoryFallback.set(LOCAL_PREFIX + k, serialized);
  }
  return firstError ?? { ok: true };
}

export async function setStorageValues(partial: Partial<StorageSchema>): Promise<void> {
  await persistStorageValues(partial);
}

export async function setStorageValue<K extends keyof StorageSchema>(
  key: K,
  value: StorageSchema[K]
): Promise<void> {
  await setStorageValues({ [key]: value } as Partial<StorageSchema>);
}
