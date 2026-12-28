import { isExportedHtmlPayload } from '../ai-cleaner';

export type DraftBackupReason =
  | 'demo-edit'
  | 'sample'
  | 'open-file'
  | 'merge'
  | 'clear'
  | 'legacy-migration'
  | 'paste-ai'
  | 'replace';

export interface DraftSnapshot {
  markdown: string;
  filename: string;
  isMerged: boolean;
}

export interface DraftBackup extends DraftSnapshot {
  savedAt: number;
  reason: DraftBackupReason;
}

export interface StoredDraftInput {
  draftMarkdown: string;
  draftFilename: string;
  draftIsMerged: boolean;
}

export interface ResolvedInitialDraft extends DraftSnapshot {
  usedFallback: boolean;
}

export interface DemoTemplateInput {
  markdown: string;
  filename: string;
}

export type DemoBootResolution =
  | {
      mode: 'ephemeral';
      savedDraft: DraftSnapshot;
      display: DraftSnapshot;
    }
  | {
      mode: 'direct';
      savedDraft: null;
      display: DraftSnapshot;
    };

export const ALL_DEMO_KEYS = [
  'google-docs',
  'word',
  'word-benchmark',
  'pdf',
  'mermaid',
  'mermaid-svg',
  'rich-text',
  'html',
  'tables',
] as const;

export const LEGACY_BRAND_MARKER =
  '**PageRow** ([markdowntodocs.com](https://markdowntodocs.com/))';
export const UPDATED_BRAND_MARKER =
  '**Markdown Viewer, Editor & Converter** ([markdowntodocs.com](https://markdowntodocs.com/))';

const SAMPLE_FILENAMES = new Set([
  '',
  'sample-ai-brief.md',
  'quarterly-engineering-summary.md',
  'q4-business-report.md',
]);

/** Strips a leading UTF-8 BOM (U+FEFF) if present. */
export function stripUtf8Bom(text: string): string {
  return text.startsWith('\uFEFF') ? text.slice(1) : text;
}

/**
 * Resolves which draft to display when Studio opens/reloads.
 * User drafts — including merged drafts (`draftIsMerged: true` or `merged-*.md`) —
 * are always preserved. The demo sample is only used when the draft is empty or
 * accidentally holds exported HTML.
 */
export function resolveInitialDraft(
  stored: StoredDraftInput,
  fallbackSample: string,
  defaultFilename = 'q4-business-report.md'
): ResolvedInitialDraft {
  const raw = stripUtf8Bom(stored.draftMarkdown ?? '');
  if (!raw.trim() || isExportedHtmlPayload(raw)) {
    return {
      markdown: fallbackSample,
      filename: defaultFilename,
      isMerged: false,
      usedFallback: true,
    };
  }

  return {
    markdown: raw,
    filename: stored.draftFilename || defaultFilename,
    isMerged: Boolean(stored.draftIsMerged),
    usedFallback: false,
  };
}

/**
 * Decides whether opening a `?demo=...` URL must keep the demo ephemeral so an
 * existing user draft (including merged drafts) is never overwritten in storage.
 */
export function resolveDemoBoot(
  stored: StoredDraftInput,
  demoTemplate: DemoTemplateInput,
  defaultFilename = 'q4-business-report.md'
): DemoBootResolution {
  const raw = stripUtf8Bom(stored.draftMarkdown ?? '');
  const display: DraftSnapshot = {
    markdown: demoTemplate.markdown,
    filename: demoTemplate.filename,
    isMerged: false,
  };

  if (!raw.trim() || isExportedHtmlPayload(raw)) {
    return {
      mode: 'direct',
      savedDraft: null,
      display,
    };
  }

  return {
    mode: 'ephemeral',
    savedDraft: {
      markdown: raw,
      filename: stored.draftFilename || defaultFilename,
      isMerged: Boolean(stored.draftIsMerged),
    },
    display,
  };
}

/**
 * Removes only the `demo` query parameter while keeping all other query params
 * and the exact URL hash (e.g., `#live-studio`).
 */
export function stripDemoQueryParam(urlOrPath: string): string {
  const fallbackBase = 'https://markdowntodocs.com';
  const parsed = new URL(urlOrPath, fallbackBase);
  parsed.searchParams.delete('demo');
  const query = parsed.searchParams.toString();
  return `${parsed.pathname}${query ? `?${query}` : ''}${parsed.hash}`;
}

/** Creates an immutable character-for-character backup snapshot of a draft. */
export function createDraftBackup(
  snapshot: DraftSnapshot,
  reason: DraftBackupReason,
  savedAt = Date.now()
): DraftBackup {
  return {
    markdown: snapshot.markdown,
    filename: snapshot.filename,
    isMerged: Boolean(snapshot.isMerged),
    savedAt,
    reason,
  };
}

/**
 * Matches only strictly recognizable untouched legacy built-in samples.
 * Never matches merged drafts (`isMerged` or `merged-*.md`), custom filenames,
 * or ordinary user text.
 */
export function isKnownLegacySample(
  markdown: string,
  filename: string,
  isMerged: boolean
): boolean {
  if (isMerged) return false;
  const safeName = (filename || '').trim();
  if (/^merged-/i.test(safeName)) return false;
  if (!SAMPLE_FILENAMES.has(safeName)) return false;

  const text = markdown || '';
  if (text.includes('data:image/svg+xml;base64,PHN2ZyB4bWxucz0')) {
    return true;
  }
  if (text.includes(LEGACY_BRAND_MARKER)) {
    return true;
  }
  const hasLegacyHeading =
    /^#\s+Quarterly (?:Product Brief|Engineering Summary)\b/m.test(text);
  const hasLegacyMarker =
    text.includes('3x Retina PNG') ||
    text.includes('Native OOXML') ||
    text.includes('P95 Latency');
  return hasLegacyHeading && hasLegacyMarker;
}

/** Sanitizes a filename for safe UTF-8 `.md` download. */
export function sanitizeDownloadFilename(filename: string): string {
  const base = (filename || '')
    .split(/[\\/]/)
    .pop()
    ?.replace(/[\u0000-\u001F\u007F<>:"|?*]+/g, '')
    .trim();
  if (!base) return 'document.md';
  if (/\.(md|markdown|mdown|mkd)$/i.test(base)) return base;
  return `${base.replace(/\.+$/, '') || 'document'}.md`;
}

/**
 * Returns true when replacing the current editor text should be protected with
 * a backup (i.e., it is non-empty and not one of the untouched built-in presets).
 */
export function shouldProtectCurrentDraft(
  currentMarkdown: string,
  builtInMarkdowns: string[]
): boolean {
  const trimmed = currentMarkdown.trim();
  if (!trimmed) return false;
  return !builtInMarkdowns.some((sample) => sample.trim() === trimmed);
}
