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
  id: string;
  markdown: string;
  filename: string;
  isFileUrl: boolean;
  timestamp: number;
}

export interface AtomicWebDraft {
  text: string;
  fileName: string;
  isMerged: boolean;
  rev: number;
  updatedAt: number;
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
  draftRev: number;
  draftBackup: DraftBackup | null;
  dismissedFileUrlHint: boolean;
  quickGuideDismissed: boolean;
  exportSuccessCount: number;
  ratingActionKeys: string[];
  ratingWidgetDismissed: boolean;
  ratingGiven: number | null;
  licenseState: LicenseState;
  viewerHandoff: ViewerHandoff | null;
  viewerHandoffs: Record<string, ViewerHandoff>;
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
  draftRev: 0,
  draftBackup: null,
  dismissedFileUrlHint: false,
  quickGuideDismissed: false,
  exportSuccessCount: 0,
  ratingActionKeys: [],
  ratingWidgetDismissed: false,
  ratingGiven: null,
  licenseState: { key: null, activatedAt: null },
  viewerHandoff: null,
  viewerHandoffs: {},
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
export const ATOMIC_WEB_DRAFT_KEY = 'md_studio_draft_v2';
const LEGACY_DRAFT_MARKDOWN_KEY = LOCAL_PREFIX + 'draftMarkdown';
const LEGACY_DRAFT_FILENAME_KEY = LOCAL_PREFIX + 'draftFilename';
const LEGACY_DRAFT_IS_MERGED_KEY = LOCAL_PREFIX + 'draftIsMerged';
const DRAFT_FIELDS = new Set(['draftMarkdown', 'draftFilename', 'draftIsMerged', 'draftRev']);
export const VIEWER_HANDOFF_TTL_MS = 15 * 60 * 1000;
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

function isQuotaError(err: unknown): boolean {
  const name = (err as { name?: string } | null)?.name || '';
  const message = err instanceof Error ? err.message : String(err);
  return (
    name === 'QuotaExceededError' ||
    name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    /quota/i.test(message)
  );
}

function readRawWebItem(key: string): string | null {
  const ws = getWebStorage();
  if (ws) {
    try {
      return ws.getItem(key);
    } catch {
      return null;
    }
  }
  return memoryFallback.get(key) ?? null;
}

function removeRawWebItem(key: string): void {
  const ws = getWebStorage();
  if (ws) {
    try {
      ws.removeItem(key);
    } catch {
      // Ignore storage access errors
    }
  }
  memoryFallback.delete(key);
}

function parseAtomicWebDraft(raw: string | null): AtomicWebDraft | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<AtomicWebDraft> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    if (typeof parsed.text !== 'string') return null;
    if (typeof parsed.fileName !== 'string') return null;
    if (typeof parsed.isMerged !== 'boolean') return null;
    const rev =
      typeof parsed.rev === 'number' && Number.isFinite(parsed.rev) && parsed.rev >= 0
        ? Math.floor(parsed.rev)
        : 0;
    const updatedAt =
      typeof parsed.updatedAt === 'number' && Number.isFinite(parsed.updatedAt)
        ? parsed.updatedAt
        : 0;
    return {
      text: parsed.text,
      fileName: parsed.fileName,
      isMerged: parsed.isMerged,
      rev,
      updatedAt,
    };
  } catch {
    return null;
  }
}

function hasAnyLegacyWebDraftKey(): boolean {
  return (
    readRawWebItem(LEGACY_DRAFT_MARKDOWN_KEY) !== null ||
    readRawWebItem(LEGACY_DRAFT_FILENAME_KEY) !== null ||
    readRawWebItem(LEGACY_DRAFT_IS_MERGED_KEY) !== null
  );
}

function removeLegacyWebDraftKeys(): void {
  removeRawWebItem(LEGACY_DRAFT_MARKDOWN_KEY);
  removeRawWebItem(LEGACY_DRAFT_FILENAME_KEY);
  removeRawWebItem(LEGACY_DRAFT_IS_MERGED_KEY);
}

function parseLegacyJsonField<T>(raw: string | null, fallback: T): T {
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/**
 * Reads the atomic single-key web draft (`md_studio_draft_v2`).
 * Safely migrates legacy separate keys ONLY after writing and verifying the new object.
 */
export function readAtomicWebDraft(): AtomicWebDraft | null {
  const existing = parseAtomicWebDraft(readRawWebItem(ATOMIC_WEB_DRAFT_KEY));
  if (existing) {
    // Only remove legacy keys after we successfully parsed the new atomic object.
    if (hasAnyLegacyWebDraftKey()) {
      removeLegacyWebDraftKeys();
    }
    return existing;
  }

  if (!hasAnyLegacyWebDraftKey()) {
    return null;
  }

  const migrated: AtomicWebDraft = {
    text: parseLegacyJsonField<string>(
      readRawWebItem(LEGACY_DRAFT_MARKDOWN_KEY),
      DEFAULT_STORAGE.draftMarkdown
    ),
    fileName: parseLegacyJsonField<string>(
      readRawWebItem(LEGACY_DRAFT_FILENAME_KEY),
      DEFAULT_STORAGE.draftFilename
    ),
    isMerged: parseLegacyJsonField<boolean>(
      readRawWebItem(LEGACY_DRAFT_IS_MERGED_KEY),
      DEFAULT_STORAGE.draftIsMerged
    ),
    rev: 1,
    updatedAt: Date.now(),
  };

  const serialized = JSON.stringify(migrated);
  const ws = getWebStorage();
  if (ws) {
    try {
      ws.setItem(ATOMIC_WEB_DRAFT_KEY, serialized);
      const verified = parseAtomicWebDraft(ws.getItem(ATOMIC_WEB_DRAFT_KEY));
      if (
        verified &&
        verified.text === migrated.text &&
        verified.fileName === migrated.fileName &&
        verified.isMerged === migrated.isMerged
      ) {
        removeLegacyWebDraftKeys();
        return verified;
      }
    } catch {
      // Keep legacy keys intact when migration write fails (e.g., quota exceeded).
      return migrated;
    }
  } else {
    memoryFallback.set(ATOMIC_WEB_DRAFT_KEY, serialized);
    removeLegacyWebDraftKeys();
  }
  return migrated;
}

export interface DraftWriteInput {
  text: string;
  fileName: string;
  isMerged: boolean;
  expectedRev?: number;
  force?: boolean;
  updatedAt?: number;
}

export interface DraftWriteResult extends StorageWriteResult {
  rev?: number;
  conflict?: boolean;
  currentDraft?: AtomicWebDraft | null;
}

export function saveAtomicDraftSync(input: DraftWriteInput): DraftWriteResult {
  const current = readAtomicWebDraft();
  if (
    input.expectedRev !== undefined &&
    !input.force &&
    current &&
    current.rev !== input.expectedRev
  ) {
    return {
      ok: false,
      conflict: true,
      currentDraft: current,
      error: 'Draft was modified in another tab.',
    };
  }

  const nextRev = Math.max(current?.rev ?? 0, input.expectedRev ?? 0) + 1;
  const payload: AtomicWebDraft = {
    text: input.text,
    fileName: input.fileName,
    isMerged: Boolean(input.isMerged),
    rev: nextRev,
    updatedAt: input.updatedAt ?? Date.now(),
  };
  const serialized = JSON.stringify(payload);
  const ws = getWebStorage();

  if (ws) {
    try {
      ws.setItem(ATOMIC_WEB_DRAFT_KEY, serialized);
      removeLegacyWebDraftKeys();
      return { ok: true, rev: nextRev };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        ok: false,
        error: message,
        quotaExceeded: isQuotaError(err),
        currentDraft: current,
      };
    }
  }

  memoryFallback.set(ATOMIC_WEB_DRAFT_KEY, serialized);
  removeLegacyWebDraftKeys();
  return {
    ok: false,
    rev: nextRev,
    error: 'Browser storage is unavailable',
    quotaExceeded: false,
  };
}

export async function saveAtomicDraft(input: DraftWriteInput): Promise<DraftWriteResult> {
  if (!hasChromeStorage()) {
    return saveAtomicDraftSync(input);
  }

  try {
    const stored = await getStorageValues([
      'draftMarkdown',
      'draftFilename',
      'draftIsMerged',
      'draftRev',
    ]);
    const currentRev = stored.draftRev ?? 0;
    const currentDraft: AtomicWebDraft = {
      text: stored.draftMarkdown,
      fileName: stored.draftFilename,
      isMerged: stored.draftIsMerged,
      rev: currentRev,
      updatedAt: Date.now(),
    };
    if (
      input.expectedRev !== undefined &&
      !input.force &&
      currentRev > 0 &&
      currentRev !== input.expectedRev
    ) {
      return {
        ok: false,
        conflict: true,
        currentDraft,
        error: 'Draft was modified in another tab.',
      };
    }

    const nextRev = Math.max(currentRev, input.expectedRev ?? 0) + 1;
    const res = await persistStorageValues({
      draftMarkdown: input.text,
      draftFilename: input.fileName,
      draftIsMerged: Boolean(input.isMerged),
      draftRev: nextRev,
    });
    if (!res.ok) {
      return { ...res, currentDraft };
    }
    return { ok: true, rev: nextRev };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: message, quotaExceeded: isQuotaError(err) };
  }
}

export async function deleteDraftAndBackup(): Promise<DraftWriteResult> {
  if (hasChromeStorage()) {
    try {
      await chrome.storage.local.remove([
        'draftMarkdown',
        'draftFilename',
        'draftIsMerged',
        'draftRev',
        'draftBackup',
      ]);
      const lastErr = getChromeLastErrorMessage();
      if (lastErr) {
        return {
          ok: false,
          error: lastErr,
          quotaExceeded: /quota/i.test(lastErr),
        };
      }
      return { ok: true, rev: 0 };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { ok: false, error: message, quotaExceeded: isQuotaError(err) };
    }
  }

  removeRawWebItem(ATOMIC_WEB_DRAFT_KEY);
  removeLegacyWebDraftKeys();
  removeRawWebItem(LOCAL_PREFIX + 'draftBackup');
  return { ok: true, rev: 0 };
}

export function createViewerHandoffId(now = Date.now()): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // Fallback below
  }
  return `vh_${now.toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function pruneExpiredViewerHandoffs(
  handoffs: Record<string, ViewerHandoff> | null | undefined,
  now = Date.now(),
  ttlMs = VIEWER_HANDOFF_TTL_MS
): Record<string, ViewerHandoff> {
  const next: Record<string, ViewerHandoff> = {};
  if (!handoffs || typeof handoffs !== 'object') return next;
  for (const [id, entry] of Object.entries(handoffs)) {
    if (!entry || typeof entry !== 'object') continue;
    if (typeof entry.timestamp !== 'number' || !Number.isFinite(entry.timestamp)) continue;
    if (now - entry.timestamp > ttlMs) continue;
    next[id] = {
      id: typeof entry.id === 'string' && entry.id ? entry.id : id,
      markdown: typeof entry.markdown === 'string' ? entry.markdown : '',
      filename: typeof entry.filename === 'string' ? entry.filename : 'document.md',
      isFileUrl: Boolean(entry.isFileUrl),
      timestamp: entry.timestamp,
    };
  }
  return next;
}

export interface SaveViewerHandoffResult extends StorageWriteResult {
  id?: string;
}

export async function saveViewerHandoff(
  input: { markdown: string; filename: string; isFileUrl: boolean; id?: string },
  now = Date.now()
): Promise<SaveViewerHandoffResult> {
  const id = input.id || createViewerHandoffId(now);
  const existing = await getStorageValue('viewerHandoffs');
  const next = pruneExpiredViewerHandoffs(existing, now);
  // Explicitly omit sourceUrl for privacy.
  next[id] = {
    id,
    markdown: input.markdown,
    filename: input.filename || 'document.md',
    isFileUrl: Boolean(input.isFileUrl),
    timestamp: now,
  };
  const writeRes = await persistStorageValues({ viewerHandoffs: next });
  if (!writeRes.ok) {
    return { ...writeRes };
  }
  return { ok: true, id };
}

export async function consumeViewerHandoff(
  handoffId?: string | null,
  now = Date.now()
): Promise<ViewerHandoff | null> {
  const stored = await getStorageValues(['viewerHandoffs', 'viewerHandoff']);
  const pruned = pruneExpiredViewerHandoffs(stored.viewerHandoffs, now);
  let selected: ViewerHandoff | null = null;
  let dirty = Object.keys(pruned).length !== Object.keys(stored.viewerHandoffs || {}).length;

  if (handoffId && handoffId in pruned) {
    selected = pruned[handoffId];
    delete pruned[handoffId];
    dirty = true;
  } else if (!handoffId) {
    const entries = Object.values(pruned).sort((a, b) => b.timestamp - a.timestamp);
    if (entries.length > 0) {
      selected = entries[0];
      delete pruned[selected.id];
      dirty = true;
    }
  }

  let clearLegacy = false;
  if (!selected && stored.viewerHandoff && typeof stored.viewerHandoff === 'object') {
    const legacy = stored.viewerHandoff;
    if (typeof legacy.timestamp === 'number' && now - legacy.timestamp <= VIEWER_HANDOFF_TTL_MS) {
      selected = {
        id: legacy.id || 'legacy',
        markdown: typeof legacy.markdown === 'string' ? legacy.markdown : '',
        filename: typeof legacy.filename === 'string' ? legacy.filename : 'document.md',
        isFileUrl: Boolean(legacy.isFileUrl),
        timestamp: legacy.timestamp,
      };
    }
    clearLegacy = true;
  }

  if (dirty || clearLegacy) {
    const patch: Partial<StorageSchema> = { viewerHandoffs: pruned };
    if (clearLegacy) patch.viewerHandoff = null;
    await persistStorageValues(patch);
  }

  return selected;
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

  const wantsDraft = keys.some((k) => DRAFT_FIELDS.has(k));
  const atomicDraft = wantsDraft ? readAtomicWebDraft() : null;
  const ws = getWebStorage();
  for (const k of keys) {
    if (atomicDraft && k === 'draftMarkdown') {
      result[k] = atomicDraft.text as StorageSchema[K];
      continue;
    }
    if (atomicDraft && k === 'draftFilename') {
      result[k] = atomicDraft.fileName as StorageSchema[K];
      continue;
    }
    if (atomicDraft && k === 'draftIsMerged') {
      result[k] = atomicDraft.isMerged as StorageSchema[K];
      continue;
    }
    if (atomicDraft && k === 'draftRev') {
      result[k] = atomicDraft.rev as StorageSchema[K];
      continue;
    }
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
  const draftTouches =
    'draftMarkdown' in partial ||
    'draftFilename' in partial ||
    'draftIsMerged' in partial ||
    'draftRev' in partial;

  if (draftTouches) {
    const current = readAtomicWebDraft();
    const draftRes = saveAtomicDraftSync({
      text: partial.draftMarkdown ?? current?.text ?? DEFAULT_STORAGE.draftMarkdown,
      fileName: partial.draftFilename ?? current?.fileName ?? DEFAULT_STORAGE.draftFilename,
      isMerged: partial.draftIsMerged ?? current?.isMerged ?? DEFAULT_STORAGE.draftIsMerged,
      force: true,
    });
    if (!draftRes.ok) {
      firstError = {
        ok: false,
        error: draftRes.error,
        quotaExceeded: draftRes.quotaExceeded,
      };
    }
  }

  for (const [k, v] of Object.entries(partial)) {
    if (DRAFT_FIELDS.has(k)) continue;
    const serialized = JSON.stringify(v);
    if (ws) {
      try {
        ws.setItem(LOCAL_PREFIX + k, serialized);
        continue;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (!firstError) {
          firstError = {
            ok: false,
            error: message,
            quotaExceeded: isQuotaError(err),
          };
        }
        continue;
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
