import { getStorageValues, setStorageValues } from './storage';

export const FEEDBACK_FORM_URL = 'https://forms.gle/5cNPYt1mq9QMNvqy5';
export const RATING_TRIGGER_THRESHOLD = 3;
export const FALLBACK_CWS_URL = 'https://chromewebstore.google.com/';

export function getCwsReviewUrl(): string {
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
    return `https://chromewebstore.google.com/detail/${chrome.runtime.id}/reviews`;
  }
  return FALLBACK_CWS_URL;
}

export function getRatingTarget(stars: number): { kind: 'cws' | 'feedback'; url: string } {
  if (stars >= 4) {
    return { kind: 'cws', url: getCwsReviewUrl() };
  }
  return { kind: 'feedback', url: FEEDBACK_FORM_URL };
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

export async function submitRating(stars: number): Promise<{ kind: 'cws' | 'feedback'; url: string }> {
  await setStorageValues({
    ratingGiven: stars,
    ratingWidgetDismissed: true,
  });
  return getRatingTarget(stars);
}

export async function dismissRatingWidget(): Promise<void> {
  await setStorageValues({ ratingWidgetDismissed: true });
}
