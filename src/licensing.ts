import { getStorageValue, setStorageValue, type LicenseState } from './storage';

export const ENABLE_PAYWALL = false;

export const EARLY_ACCESS_BANNER =
  'PRO · Early Access: All Pro features unlocked during launch';
export const EARLY_ACCESS_TOAST =
  'PRO · Early Access: all Pro features unlocked free during launch!';

export const PLAN_BADGE_EARLY_ACCESS = 'PRO · Early Access';
export const PLAN_BADGE_LICENSED = 'PRO · Licensed';
export const PLAN_BADGE_STANDARD = 'Standard';

let earlyAccessToastShown = false;

export async function consumeEarlyAccessNotice(): Promise<string | null> {
  if (ENABLE_PAYWALL || earlyAccessToastShown) {
    return null;
  }
  const state = await getLicenseState();
  if (state.key && validateLicenseKeyFormat(state.key)) {
    return null;
  }
  earlyAccessToastShown = true;
  return EARLY_ACCESS_TOAST;
}

export async function shouldShowEarlyAccessCard(): Promise<boolean> {
  if (ENABLE_PAYWALL) {
    return false;
  }
  const state = await getLicenseState();
  return !(state.key && validateLicenseKeyFormat(state.key));
}

export function resetEarlyAccessNoticeForTests(): void {
  earlyAccessToastShown = false;
}

const UUID_REGEX =
  /^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}$/;
const SEGMENTED_KEY_REGEX = /^[A-Z0-9]{4,8}(-[A-Z0-9]{4,8}){3,6}$/;

export function validateLicenseKeyFormat(rawKey: string): boolean {
  const trimmed = rawKey.trim();
  if (!trimmed) return false;
  return UUID_REGEX.test(trimmed) || SEGMENTED_KEY_REGEX.test(trimmed.toUpperCase());
}

export async function getLicenseState(): Promise<LicenseState> {
  return getStorageValue('licenseState');
}

export async function isProFeatureUnlocked(): Promise<boolean> {
  if (!ENABLE_PAYWALL) {
    return true;
  }
  const state = await getLicenseState();
  return Boolean(state.key && validateLicenseKeyFormat(state.key));
}

export async function getPlanBadgeText(): Promise<string> {
  const state = await getLicenseState();
  if (state.key && validateLicenseKeyFormat(state.key)) {
    return PLAN_BADGE_LICENSED;
  }
  if (!ENABLE_PAYWALL) {
    return PLAN_BADGE_EARLY_ACCESS;
  }
  return PLAN_BADGE_STANDARD;
}

export async function saveLicenseKey(rawKey: string): Promise<{ ok: boolean; error?: string; state?: LicenseState }> {
  const normalized = rawKey.trim();
  if (!validateLicenseKeyFormat(normalized)) {
    return {
      ok: false,
      error: 'Enter a valid LemonSqueezy license key (e.g. XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX).',
    };
  }
  const state: LicenseState = {
    key: normalized,
    activatedAt: Date.now(),
  };
  await setStorageValue('licenseState', state);
  return { ok: true, state };
}

export async function clearLicenseKey(): Promise<void> {
  await setStorageValue('licenseState', { key: null, activatedAt: null });
}
