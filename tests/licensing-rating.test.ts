// @vitest-environment jsdom
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  clearFallbackStorageForTests,
  deleteDraftAndBackup,
  getStorageValues,
  persistStorageValues,
  saveAtomicDraft,
} from '../src/storage';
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
  dismissRatingWidget,
  FEEDBACK_FORM_URL,
  getCwsReviewUrl,
  getRatingLinks,
  getRatingWidgetCopy,
  hashDocumentText,
  MAX_TRACKED_ACTION_KEYS,
  RATING_SHOW_DELAY_MS,
  RATING_TRIGGER_THRESHOLD,
  recordRatingLinkClick,
  recordSuccessfulAction,
} from '../src/rating';
import { escapeSpreadsheetFormulaCell, matrixToCsv } from '../src/lib/tableExport';

const ROOT = path.resolve(__dirname, '..');

describe('Licensing & Rating Flow', () => {
  let backingStore: Map<string, string>;

  beforeEach(() => {
    backingStore = new Map<string, string>();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        get length() {
          return backingStore.size;
        },
        clear: () => backingStore.clear(),
        getItem: (k: string) => backingStore.get(k) ?? null,
        key: (i: number) => [...backingStore.keys()][i] ?? null,
        removeItem: (k: string) => {
          backingStore.delete(k);
        },
        setItem: (k: string, v: string) => {
          backingStore.set(k, v);
        },
      } as Storage,
    });
    clearFallbackStorageForTests();
    resetEarlyAccessNoticeForTests();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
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

  it('deduplicates (docHash, actionGroup) and triggers on 3 distinct useful exports', async () => {
    expect(RATING_TRIGGER_THRESHOLD).toBe(3);
    expect(RATING_SHOW_DELAY_MS).toBe(1500);
    expect(FEEDBACK_FORM_URL).toBe('https://forms.gle/zqfSjAYLtBGDnu7j8');

    const docA = '# My Real Doc A\nHello world';
    expect(hashDocumentText(docA)).toBe(hashDocumentText(`  ${docA}\n  `));

    // 3 Mermaid clicks (PNG copy, PNG download, SVG download) share group 'mermaid' -> 1 count
    const m1 = await recordSuccessfulAction({ actionGroup: 'mermaid', docText: docA });
    const m2 = await recordSuccessfulAction({ actionGroup: 'mermaid', docText: docA });
    const m3 = await recordSuccessfulAction({ actionGroup: 'mermaid', docText: docA });
    expect(m1).toEqual({ count: 1, shouldShowWidget: false, counted: true });
    expect(m2).toEqual({ count: 1, shouldShowWidget: false, counted: false });
    expect(m3).toEqual({ count: 1, shouldShowWidget: false, counted: false });

    // Repeating Copy for Google Docs twice on same doc -> still counts once (total 2)
    const g1 = await recordSuccessfulAction({ actionGroup: 'gdocs', docText: docA });
    const g2 = await recordSuccessfulAction({ actionGroup: 'gdocs', docText: docA });
    expect(g1).toEqual({ count: 2, shouldShowWidget: false, counted: true });
    expect(g2).toEqual({ count: 2, shouldShowWidget: false, counted: false });

    // 3rd distinct action group (pdf) on same doc -> triggers widget!
    const p1 = await recordSuccessfulAction({ actionGroup: 'pdf', docText: docA });
    expect(p1).toEqual({ count: 3, shouldShowWidget: true, counted: true });

    // Clicking Feedback permanently dismisses
    await recordRatingLinkClick('feedback');
    const afterDismiss = await recordSuccessfulAction({ actionGroup: 'docx', docText: docA });
    expect(afterDismiss.shouldShowWidget).toBe(false);
    expect(afterDismiss.counted).toBe(false);
  });

  it('triggers on the same export group across 3 different real documents and supports html/table_copy/csv', async () => {
    const r1 = await recordSuccessfulAction({ actionGroup: 'table_copy', docText: '# Doc 1' });
    const r2 = await recordSuccessfulAction({ actionGroup: 'html', docText: '# Doc 2' });
    const r3 = await recordSuccessfulAction({ actionGroup: 'csv', docText: '# Doc 3' });
    expect(r1.count).toBe(1);
    expect(r2.count).toBe(2);
    expect(r3).toEqual({ count: 3, shouldShowWidget: true, counted: true });
  });

  it('caps tracked ratingActionKeys to MAX_TRACKED_ACTION_KEYS (30)', async () => {
    for (let i = 0; i < 35; i++) {
      await recordSuccessfulAction({ actionGroup: 'gdocs', docText: `# Unique Doc ${i}` });
    }
    const stored = await getStorageValues(['ratingActionKeys', 'exportSuccessCount']);
    expect(stored.exportSuccessCount).toBe(35);
    expect(stored.ratingActionKeys.length).toBe(MAX_TRACKED_ACTION_KEYS);
  });

  it('returns honest feedback-only copy without "Share a review" when REVIEW_URL is empty', () => {
    expect(getCwsReviewUrl('')).toBeNull();
    expect(getRatingLinks('')).toEqual({
      cwsUrl: null,
      feedbackUrl: FEEDBACK_FORM_URL,
    });
    const emptyCopy = getRatingWidgetCopy('');
    expect(emptyCopy.reviewUrl).toBeNull();
    expect(emptyCopy.title).toBe('How is it working so far?');
    expect(emptyCopy.body).not.toMatch(/share a review/i);
    expect(emptyCopy.feedbackLabel).toBe('Send Feedback / Report Issue');

    const liveCopy = getRatingWidgetCopy('https://chromewebstore.google.com/detail/test-id/');
    expect(liveCopy.reviewUrl).toBe('https://chromewebstore.google.com/detail/test-id/reviews');
    expect(liveCopy.title).toBe('Enjoying this extension?');
    expect(liveCopy.body).toBe('A quick review helps others find this free local tool (100% optional).');
    expect(liveCopy.feedbackLabel).toBe('Report an issue / Feedback');
  });

  it('preserves ratingWidgetDismissed and theme in deleteDraftAndBackup() and swallows storage errors', async () => {
    await persistStorageValues({
      theme: 'dark',
      ratingWidgetDismissed: true,
    });
    await saveAtomicDraft({
      text: '# User draft',
      fileName: 'user.md',
      isMerged: false,
      force: true,
    });
    const delRes = await deleteDraftAndBackup();
    expect(delRes.ok).toBe(true);

    const after = await getStorageValues(['theme', 'ratingWidgetDismissed', 'draftMarkdown']);
    expect(after.theme).toBe('dark');
    expect(after.ratingWidgetDismissed).toBe(true);
    expect(after.draftMarkdown).toBe('');

    // Simulate throwing localStorage.setItem -> rating helpers must never throw
    const origSetItem = window.localStorage.setItem.bind(window.localStorage);
    window.localStorage.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    try {
      const failAction = await recordSuccessfulAction({ actionGroup: 'docx', docText: '# Test' });
      expect(failAction.shouldShowWidget).toBe(false);
      await expect(dismissRatingWidget()).resolves.toBeUndefined();
      await expect(recordRatingLinkClick('cws')).resolves.toBeUndefined();
    } finally {
      window.localStorage.setItem = origSetItem;
    }
  });

  it('wires isUserDocument, web-mode guard, and all Studio export groups in src/studio.ts', () => {
    const src = fs.readFileSync(path.join(ROOT, 'src', 'studio.ts'), 'utf8');
    expect(src).toContain('if (isWebHub || !ratingWidget) return;');
    expect(src).toContain('if (isEphemeralDemoActive || isDemoSessionActive || !isUserDocument || !textarea.value.trim())');
    expect(src).toContain('isUserDocument = Boolean(loaded[0].content.trim());');
    expect(src).toContain('isUserDocument = Boolean(cleaned.trim());');
    expect(src).toContain('const isTemplateDraft = isBuiltInTemplateText(restoredMarkdown);');
    for (const group of ["'gdocs'", "'docx'", "'pdf'", "'merge'", "'table_copy'", "'csv'", "'mermaid'"]) {
      expect(src, `studio.ts tracks ${group}`).toContain(`trackExportSuccess(${group})`);
    }
    expect(src).toContain('RATING_SHOW_DELAY_MS');

    // Sanity check CSV formula escaping: safe "+26.4%" stays unescaped while "=1+1" is guarded
    expect(escapeSpreadsheetFormulaCell('+26.4%')).toBe('+26.4%');
    expect(matrixToCsv([['=1+1', '+26.4%', '007', '-5', '-12.34']], { bom: false })).toBe(
      "'=1+1,+26.4%,007,-5,-12.34"
    );
  });
});
