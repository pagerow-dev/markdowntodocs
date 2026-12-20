import { isExportedHtmlPayload } from '../ai-cleaner';

export interface DraftSnapshot {
  markdown: string;
  filename: string;
  isMerged: boolean;
}

export interface StoredDraftInput {
  draftMarkdown: string;
  draftFilename: string;
  draftIsMerged: boolean;
}

export interface ResolvedInitialDraft extends DraftSnapshot {
  usedFallback: boolean;
}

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
 * Returns true when replacing the current editor text should be protected with
 * an Undo backup (i.e., it is non-empty and not one of the untouched sample presets).
 */
export function shouldProtectCurrentDraft(
  currentMarkdown: string,
  sampleMarkdowns: string[]
): boolean {
  const trimmed = currentMarkdown.trim();
  if (!trimmed) return false;
  return !sampleMarkdowns.some((sample) => sample.trim() === trimmed);
}
