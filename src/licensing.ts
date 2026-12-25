import { getStorageValue, setStorageValue, type LicenseState } from './storage';

export const ENABLE_PAYWALL = false;

export const EARLY_ACCESS_BANNER =
  'PRO · Early Access: All Pro features unlocked during launch';
export const EARLY_ACCESS_TOAST =
  'PRO · Early Access: all Pro features unlocked free during launch!';
export const EARLY_ACCESS_POLICY_COPY =
  "PRO is free for everyone during Early Access. No card, no sign-up. We'll announce pricing at least 14 days ahead.";

export type EntitlementTier = 'free' | 'pro';

export interface EntitlementFeature {
  id: string;
  label: string;
  tier: EntitlementTier;
}

/**
 * Single source of truth for Free vs PRO feature entitlements.
 * Vector SVG (with Pan & Zoom) and Mermaid Standard (2x) PNG are Free forever.
 */
export const ENTITLEMENT_MATRIX: readonly EntitlementFeature[] = [
  { id: 'viewer-editor', label: 'Markdown viewer & split editor', tier: 'free' },
  { id: 'paste-ai', label: 'Paste AI cleanup', tier: 'free' },
  { id: 'google-docs-copy', label: 'Copy for Google Docs', tier: 'free' },
  { id: 'pdf-multipage', label: 'Standard Multi-Page PDF', tier: 'free' },
  { id: 'fonts-typography', label: '10 office fonts (10–24 pt)', tier: 'free' },
  { id: 'tables-csv', label: 'Tables to Excel / Sheets / CSV', tier: 'free' },
  { id: 'mermaid-png-2x', label: 'Mermaid Standard (2x) PNG', tier: 'free' },
  { id: 'mermaid-svg', label: 'Mermaid vector SVG (with Pan & Zoom)', tier: 'free' },
  { id: 'docx-export', label: 'Word (.docx) with editable supported equations', tier: 'pro' },
  { id: 'batch-merge', label: 'Batch Multi-File .md Merge', tier: 'pro' },
  { id: 'pdf-continuous', label: 'Single-Page Continuous PDF', tier: 'pro' },
  { id: 'headers-footers', label: 'Running Headers & Footers', tier: 'pro' },
  { id: 'quick-styles', label: 'Quick Styles', tier: 'pro' },
  { id: 'doc-accent', label: 'Document Accent color', tier: 'pro' },
  { id: 'mermaid-png-3x', label: 'Mermaid High-res (3x) PNG', tier: 'pro' },
] as const;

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
      error: 'Enter a valid license key (e.g. XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX).',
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
