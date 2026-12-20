import { CWS_EXTENSION_URL } from './config/extension';
import { getStorageValues, setStorageValues } from './storage';

export const FEEDBACK_FORM_URL = 'https://forms.gle/zqfSjAYLtBGDnu7j8';
export const RATING_TRIGGER_THRESHOLD = 3;

export interface RatingLinks {
  cwsUrl: string | null;
  feedbackUrl: string;
}

/**
 * Returns the Chrome Web Store review URL when CWS_EXTENSION_URL is configured,
 * or null before publication so users are never sent to a broken 404 /reviews URL.
 */
export function getCwsReviewUrl(overrideBaseUrl?: string): string | null {
  const base = (overrideBaseUrl ?? CWS_EXTENSION_URL ?? '').trim();
  if (!base) return null;
  return `${base.replace(/\/+$/, '')}/reviews`;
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

export async function recordSuccessfulAction(): Promise<{ count: number; shouldShowWidget: boolean }> {
  const state = await getStorageValues([
    'exportSuccessCount',
    'ratingWidgetDismissed',
    'ratingGiven',
  ]);
  const nextCount = state.exportSuccessCount + 1;
  await setStorageValues({ exportSuccessCount: nextCount });
  const shouldShowWidget =
    nextCount >= RATING_TRIGGER_THRESHOLD &&
    !state.ratingWidgetDismissed &&
    state.ratingGiven === null;
  return { count: nextCount, shouldShowWidget };
}

export async function recordRatingLinkClick(
  _kind: 'cws' | 'feedback'
): Promise<void> {
  await setStorageValues({
    ratingWidgetDismissed: true,
  });
}

export async function dismissRatingWidget(): Promise<void> {
  await setStorageValues({ ratingWidgetDismissed: true });
}
