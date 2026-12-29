import { REVIEW_URL, STORE_TARGET } from './config/extension';
import { getStorageValues, persistStorageValues } from './storage';

export const FEEDBACK_FORM_URL = 'https://forms.gle/zqfSjAYLtBGDnu7j8';
export const RATING_TRIGGER_THRESHOLD = 3;
export const MAX_TRACKED_ACTION_KEYS = 30;
export const RATING_SHOW_DELAY_MS = 1500;

export type RatingActionGroup =
  | 'gdocs'
  | 'docx'
  | 'pdf'
  | 'merge'
  | 'table_copy'
  | 'csv'
  | 'html'
  | 'mermaid';

export interface RatingLinks {
  cwsUrl: string | null;
  feedbackUrl: string;
}

export interface RatingWidgetCopy {
  reviewUrl: string | null;
  feedbackUrl: string;
  title: string;
  body: string;
  reviewLabel: string;
  feedbackLabel: string;
}

export interface RecordActionInput {
  actionGroup?: RatingActionGroup;
  docText?: string;
}

export interface RecordActionResult {
  count: number;
  shouldShowWidget: boolean;
  counted: boolean;
}

/**
 * Deterministic 32-bit FNV-1a hash of normalized document text for deduplicating
 * `(docHash, actionGroup)` export events without storing document contents.
 */
export function hashDocumentText(text: string): string {
  const normalized = (text || '').trim();
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

/**
 * Returns the store review URL when REVIEW_URL is configured (or from an explicit override),
 * or null before publication so users are never sent to a broken 404 /reviews URL.
 */
export function getCwsReviewUrl(overrideBaseUrl?: string): string | null {
  if (overrideBaseUrl !== undefined) {
    const base = overrideBaseUrl.trim();
    if (!base) return null;
    const clean = base.replace(/\/+$/, '');
    return clean.endsWith('/reviews') ? clean : `${clean}/reviews`;
  }
  const configured = REVIEW_URL.trim();
  return configured || null;
}

/**
 * Returns identical, neutral action links for every user (no review gating).
 */
export function getRatingLinks(overrideBaseUrl?: string): RatingLinks {
  return {
    cwsUrl: getCwsReviewUrl(overrideBaseUrl),
    feedbackUrl: FEEDBACK_FORM_URL,
  };
}

/**
 * Returns honest copy for the rating / feedback card based on whether a live review URL exists.
 * Never asks for a "review" when the store listing is not yet approved.
 */
export function getRatingWidgetCopy(overrideBaseUrl?: string): RatingWidgetCopy {
  const reviewUrl = getCwsReviewUrl(overrideBaseUrl);
  if (reviewUrl) {
    const reviewLabel =
      STORE_TARGET === 'chrome' ? 'Rate on Chrome Web Store' : 'Rate this extension';
    return {
      reviewUrl,
      feedbackUrl: FEEDBACK_FORM_URL,
      title: 'Enjoying this extension?',
      body: 'A quick review helps others find this free local tool (100% optional).',
      reviewLabel,
      feedbackLabel: 'Report an issue / Feedback',
    };
  }
  return {
    reviewUrl: null,
    feedbackUrl: FEEDBACK_FORM_URL,
    title: 'How is it working so far?',
    body: 'Share a quick note or report an issue so we can keep improving it (100% optional).',
    reviewLabel: '',
    feedbackLabel: 'Send Feedback / Report Issue',
  };
}

export async function recordSuccessfulAction(
  action?: RecordActionInput
): Promise<RecordActionResult> {
  try {
    const state = await getStorageValues([
      'exportSuccessCount',
      'ratingWidgetDismissed',
      'ratingGiven',
      'ratingActionKeys',
    ]);
    const currentCount = Number.isFinite(state.exportSuccessCount) ? state.exportSuccessCount : 0;
    if (state.ratingWidgetDismissed || state.ratingGiven !== null) {
      return { count: currentCount, shouldShowWidget: false, counted: false };
    }

    const existingKeys = Array.isArray(state.ratingActionKeys)
      ? state.ratingActionKeys.filter((k): k is string => typeof k === 'string' && k.length > 0)
      : [];

    let nextKeys = existingKeys;
    if (action?.actionGroup) {
      const dedupeKey = `${hashDocumentText(action.docText ?? '')}:${action.actionGroup}`;
      if (existingKeys.includes(dedupeKey)) {
        return { count: currentCount, shouldShowWidget: false, counted: false };
      }
      nextKeys = [...existingKeys, dedupeKey].slice(-MAX_TRACKED_ACTION_KEYS);
    }

    const nextCount = currentCount + 1;
    const res = await persistStorageValues({
      exportSuccessCount: nextCount,
      ratingActionKeys: nextKeys,
    });
    if (!res.ok) {
      return { count: currentCount, shouldShowWidget: false, counted: false };
    }

    return {
      count: nextCount,
      shouldShowWidget: nextCount >= RATING_TRIGGER_THRESHOLD,
      counted: true,
    };
  } catch {
    return { count: 0, shouldShowWidget: false, counted: false };
  }
}

export async function recordRatingLinkClick(
  _kind: 'cws' | 'feedback'
): Promise<void> {
  try {
    await persistStorageValues({
      ratingWidgetDismissed: true,
    });
  } catch {
    // Non-fatal: UI already hides the widget for the current session
  }
}

export async function dismissRatingWidget(): Promise<void> {
  try {
    await persistStorageValues({ ratingWidgetDismissed: true });
  } catch {
    // Non-fatal: UI already hides the widget for the current session
  }
}
