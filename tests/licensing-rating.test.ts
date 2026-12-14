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
  getRatingTarget,
  RATING_TRIGGER_THRESHOLD,
  recordSuccessfulAction,
  submitRating,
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

  it('triggers rating widget on 3rd successful export and routes 1-3 vs 4-5 stars correctly', async () => {
    expect(RATING_TRIGGER_THRESHOLD).toBe(3);
    expect(FEEDBACK_FORM_URL).toBe('https://forms.gle/zqfSjAYLtBGDnu7j8');

    const r1 = await recordSuccessfulAction();
    expect(r1.shouldShowWidget).toBe(false);

    const r2 = await recordSuccessfulAction();
    expect(r2.shouldShowWidget).toBe(false);

    const r3 = await recordSuccessfulAction();
    expect(r3.shouldShowWidget).toBe(true);

    expect(getRatingTarget(4).kind).toBe('cws');
    expect(getRatingTarget(5).kind).toBe('cws');
    expect(getRatingTarget(3)).toEqual({ kind: 'feedback', url: FEEDBACK_FORM_URL });
    expect(getRatingTarget(1)).toEqual({ kind: 'feedback', url: FEEDBACK_FORM_URL });

    const submitted = await submitRating(2);
    expect(submitted.url).toBe(FEEDBACK_FORM_URL);

    const r4 = await recordSuccessfulAction();
    expect(r4.shouldShowWidget).toBe(false);
  });
});
