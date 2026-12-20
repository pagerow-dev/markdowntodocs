import { describe, it, expect, beforeEach } from 'vitest';
import { clearFallbackStorageForTests } from '../src/storage';
import {
  consumeEarlyAccessNotice,
  EARLY_ACCESS_TOAST,
  ENABLE_PAYWALL,
  getPlanBadgeText,
  isProFeatureUnlocked,
  PLAN_BADGE_EARLY_ACCESS,
  PLAN_BADGE_LICENSED,
  resetEarlyAccessNoticeForTests,
  saveLicenseKey,
  shouldShowEarlyAccessCard,
  clearLicenseKey,
  validateLicenseKeyFormat,
} from '../src/licensing';
import {
  FEEDBACK_FORM_URL,
  getCwsReviewUrl,
  getRatingLinks,
  RATING_TRIGGER_THRESHOLD,
  recordRatingLinkClick,
  recordSuccessfulAction,
} from '../src/rating';

describe('Licensing & Rating Flow', () => {
  beforeEach(() => {
    clearFallbackStorageForTests();
    resetEarlyAccessNoticeForTests();
  });

  it('keeps ENABLE_PAYWALL=false and unlocks PRO features during Early Access', async () => {
    expect(ENABLE_PAYWALL).toBe(false);
    expect(await isProFeatureUnlocked()).toBe(true);
    expect(await getPlanBadgeText()).toBe(PLAN_BADGE_EARLY_ACCESS);
  });

  it('shows Early Access unlock notice at most once per session when unlicensed', async () => {
    expect(EARLY_ACCESS_TOAST).toBe('PRO · Early Access: all Pro features unlocked free during launch!');
    expect(await consumeEarlyAccessNotice()).toBe(EARLY_ACCESS_TOAST);
    expect(await consumeEarlyAccessNotice()).toBeNull();

    resetEarlyAccessNoticeForTests();
    await saveLicenseKey('123E4567-E89B-12D3-A456-426614174000');
    expect(await consumeEarlyAccessNotice()).toBeNull();
  });

  it('shows Early Access comparison card on every click until a license key is saved', async () => {
    expect(await shouldShowEarlyAccessCard()).toBe(true);
    expect(await shouldShowEarlyAccessCard()).toBe(true);

    await saveLicenseKey('123E4567-E89B-12D3-A456-426614174000');
    expect(await shouldShowEarlyAccessCard()).toBe(false);
  });

  it('validates LemonSqueezy license keys locally and updates badge state', async () => {
    expect(validateLicenseKeyFormat('bad-key')).toBe(false);
    expect(validateLicenseKeyFormat('123E4567-E89B-12D3-A456-426614174000')).toBe(true);

    const fail = await saveLicenseKey('not-valid');
    expect(fail.ok).toBe(false);

    const ok = await saveLicenseKey('123E4567-E89B-12D3-A456-426614174000');
    expect(ok.ok).toBe(true);
    expect(await getPlanBadgeText()).toBe(PLAN_BADGE_LICENSED);

    await clearLicenseKey();
    expect(await getPlanBadgeText()).toBe(PLAN_BADGE_EARLY_ACCESS);
  });

  it('triggers neutral rating widget on 3rd successful export with zero review gating', async () => {
    expect(RATING_TRIGGER_THRESHOLD).toBe(3);
    expect(FEEDBACK_FORM_URL).toBe('https://forms.gle/zqfSjAYLtBGDnu7j8');

    const r1 = await recordSuccessfulAction();
    expect(r1.shouldShowWidget).toBe(false);

    const r2 = await recordSuccessfulAction();
    expect(r2.shouldShowWidget).toBe(false);

    const r3 = await recordSuccessfulAction();
    expect(r3.shouldShowWidget).toBe(true);

    // No broken 404 /reviews URL when CWS_EXTENSION_URL is empty
    expect(getCwsReviewUrl('')).toBeNull();
    expect(getRatingLinks('')).toEqual({
      cwsUrl: null,
      feedbackUrl: FEEDBACK_FORM_URL,
    });

    // When configured, returns equal neutral links for every user
    expect(getRatingLinks('https://chromewebstore.google.com/detail/test-id/')).toEqual({
      cwsUrl: 'https://chromewebstore.google.com/detail/test-id/reviews',
      feedbackUrl: FEEDBACK_FORM_URL,
    });

    await recordRatingLinkClick('feedback');

    const r4 = await recordSuccessfulAction();
    expect(r4.shouldShowWidget).toBe(false);
  });
});
