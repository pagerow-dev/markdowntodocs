// @vitest-environment jsdom
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ATOMIC_WEB_DRAFT_KEY,
  clearFallbackStorageForTests,
  consumeViewerHandoff,
  deleteDraftAndBackup,
  getStorageValue,
  getStorageValues,
  persistStorageValues,
  readAtomicWebDraft,
  saveAtomicDraft,
  saveViewerHandoff,
  VIEWER_HANDOFF_TTL_MS,
} from '../src/storage';
import { triggerViewerHandoffToStudio } from '../src/content';
import { renderViewerMarkdown, stripViewerHelperUi } from '../src/lib/viewerRender';
import { buildRichTextHtml, prepareMarkdownForRichCopy } from '../src/clipboard-html';
import {
  escapeSpreadsheetFormulaCell,
  matrixToCsv,
  matrixToTsv,
} from '../src/lib/tableExport';
import { sanitizeMermaidSvg } from '../src/lib/mediaExport';

const ROOT = path.resolve(__dirname, '..');

function makeQuotaError(): Error {
  const err = new Error('Setting the value exceeded the quota.');
  err.name = 'QuotaExceededError';
  return err;
}

function globToRegExp(glob: string): RegExp {
  const escaped = glob
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*')
    .replace(/\?/g, '.');
  return new RegExp(`^${escaped}$`);
}

describe('External audit 28.12.2026 — P1 & P2 regressions', () => {
  let backingStore: Map<string, string>;
  let quotaLimitBytes: number | null;
  let mockLocalStorage: Storage;

  beforeEach(() => {
    backingStore = new Map<string, string>();
    quotaLimitBytes = null;
    mockLocalStorage = {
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
        if (quotaLimitBytes !== null && v.length > quotaLimitBytes) {
          throw makeQuotaError();
        }
        backingStore.set(k, v);
      },
    };
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: mockLocalStorage,
    });
    clearFallbackStorageForTests();
    vi.restoreAllMocks();
    delete (globalThis as { chrome?: unknown }).chrome;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete (globalThis as { chrome?: unknown }).chrome;
  });

  it('P1 #1: blocks OPEN_IN_STUDIO on handoff write failure, omits sourceUrl, supports concurrent IDs, and prunes expired entries', async () => {
    const sendOpenMessage = vi.fn();
    const onError = vi.fn();

    // 1. Failure path: storage write fails -> message NOT sent, error callback invoked
    const failRes = await triggerViewerHandoffToStudio({
      markdown: '# Big doc',
      filename: 'big.md',
      isFileUrl: true,
      saveHandoff: async () => ({
        ok: false,
        error: 'Quota exceeded',
        quotaExceeded: true,
      }),
      sendOpenMessage,
      onError,
    });
    expect(failRes.ok).toBe(false);
    expect(sendOpenMessage).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledTimes(1);

    // 2. Success path with concurrent IDs + expired pruning + no sourceUrl
    const now = 1_798_500_000_000;
    const oldSave = await saveViewerHandoff(
      { markdown: '# Old', filename: 'old.md', isFileUrl: false, id: 'expired-id' },
      now - VIEWER_HANDOFF_TTL_MS - 5000
    );
    expect(oldSave.ok).toBe(true);

    const h1 = await saveViewerHandoff(
      { markdown: '# First', filename: 'first.md', isFileUrl: true },
      now
    );
    const h2 = await saveViewerHandoff(
      { markdown: '# Second', filename: 'second.md', isFileUrl: false },
      now + 10
    );
    expect(h1.ok && h2.ok).toBe(true);
    expect(h1.id).not.toBe(h2.id);

    const rawStoredMap = await getStorageValue('viewerHandoffs');
    expect(rawStoredMap['expired-id']).toBeUndefined();
    expect(rawStoredMap[h1.id!]).toBeDefined();
    expect(rawStoredMap[h2.id!]).toBeDefined();
    expect('sourceUrl' in rawStoredMap[h1.id!]).toBe(false);
    expect('sourceUrl' in rawStoredMap[h2.id!]).toBe(false);

    // Consuming h1 leaves h2 intact
    const consumed1 = await consumeViewerHandoff(h1.id, now + 20);
    expect(consumed1?.markdown).toBe('# First');
    expect(consumed1?.filename).toBe('first.md');

    const consumed2 = await consumeViewerHandoff(h2.id, now + 30);
    expect(consumed2?.markdown).toBe('# Second');
    expect(consumed2?.filename).toBe('second.md');
  });

  it('P1 #2: saves web drafts atomically on 5.1M quota failure, migrates legacy keys safely, and detects rev conflicts across tabs', async () => {
    // 1. Seed initial atomic draft
    const initial = await saveAtomicDraft({
      text: '# Old project',
      fileName: 'old-project.md',
      isMerged: false,
      expectedRev: 0,
    });
    expect(initial.ok).toBe(true);
    expect(initial.rev).toBe(1);

    // 2. Simulate 5.1M char quota failure -> old text + old filename stay paired atomically
    quotaLimitBytes = 5_000_000;
    const hugeText = 'A'.repeat(5_100_000);
    const failSave = await saveAtomicDraft({
      text: hugeText,
      fileName: 'new-huge-name.md',
      isMerged: true,
      expectedRev: 1,
    });
    expect(failSave.ok).toBe(false);
    expect(failSave.quotaExceeded).toBe(true);

    const afterFail = readAtomicWebDraft();
    expect(afterFail?.text).toBe('# Old project');
    expect(afterFail?.fileName).toBe('old-project.md');
    expect(afterFail?.isMerged).toBe(false);
    expect(afterFail?.rev).toBe(1);

    // Also verify persistStorageValues cannot desync draftText and draftFilename
    const persistFail = await persistStorageValues({
      draftMarkdown: hugeText,
      draftFilename: 'desync-test.md',
    });
    expect(persistFail.ok).toBe(false);
    const afterPersistFail = await getStorageValues(['draftMarkdown', 'draftFilename']);
    expect(afterPersistFail.draftMarkdown).toBe('# Old project');
    expect(afterPersistFail.draftFilename).toBe('old-project.md');

    // 3. Revision conflict between two tabs
    quotaLimitBytes = null;
    const tabBSave = await saveAtomicDraft({
      text: '# Saved by Tab B',
      fileName: 'tab-b.md',
      isMerged: false,
      expectedRev: 1,
    });
    expect(tabBSave.ok).toBe(true);
    expect(tabBSave.rev).toBe(2);

    const tabAStaleSave = await saveAtomicDraft({
      text: '# Stale Tab A edit',
      fileName: 'tab-a.md',
      isMerged: false,
      expectedRev: 1,
    });
    expect(tabAStaleSave.ok).toBe(false);
    expect(tabAStaleSave.conflict).toBe(true);
    expect(tabAStaleSave.currentDraft?.text).toBe('# Saved by Tab B');

    // 4. Legacy migration deletes old keys ONLY after writing & reading new atomic object
    backingStore.clear();
    backingStore.set('md_studio_draftMarkdown', JSON.stringify('# Legacy note'));
    backingStore.set('md_studio_draftFilename', JSON.stringify('legacy.md'));
    backingStore.set('md_studio_draftIsMerged', JSON.stringify(true));

    // If quota blocks migration write, legacy keys MUST remain intact
    quotaLimitBytes = 5;
    const blockedMigration = readAtomicWebDraft();
    expect(blockedMigration?.text).toBe('# Legacy note');
    expect(backingStore.get(ATOMIC_WEB_DRAFT_KEY)).toBeUndefined();
    expect(backingStore.get('md_studio_draftMarkdown')).toBe(JSON.stringify('# Legacy note'));

    // Once writable, migration succeeds and deletes legacy keys
    quotaLimitBytes = null;
    const migrated = readAtomicWebDraft();
    expect(migrated?.text).toBe('# Legacy note');
    expect(migrated?.fileName).toBe('legacy.md');
    expect(migrated?.isMerged).toBe(true);
    expect(backingStore.get(ATOMIC_WEB_DRAFT_KEY)).toBeDefined();
    expect(backingStore.get('md_studio_draftMarkdown')).toBeUndefined();
    expect(backingStore.get('md_studio_draftFilename')).toBeUndefined();
    expect(backingStore.get('md_studio_draftIsMerged')).toBeUndefined();
  });

  it('P1 #3: does not auto-overwrite clipboard after Copy and strips source links via shared helper', () => {
    const studioSrc = fs.readFileSync(path.join(ROOT, 'src', 'studio.ts'), 'utf8');
    // Ensure background clipboard write timer (220ms) is completely removed
    expect(studioSrc).not.toContain('autoCopyTimer');
    expect(studioSrc).toContain('Document changed — copy again');
    expect(studioSrc).toContain('stripSourceLinks: currentStripSourceLinks');

    const raw = 'See [source](https://example.com/ref) and [Spec](sandbox:/mnt/data/spec.pdf).';
    const cleaned = prepareMarkdownForRichCopy(raw, true);
    expect(cleaned).not.toContain('https://example.com/ref');
    expect(cleaned).not.toContain('sandbox:/mnt/data/spec.pdf');

    const built = buildRichTextHtml(raw, { stripSourceLinks: true });
    expect(built.html).not.toContain('href="https://example.com/ref"');
  });

  it('P2 #4: Viewer handles Mermaid without stuck status, explains relative links/local images, and blocks external HTTPS image auto-loading', () => {
    const sample = [
      '# Viewer Check',
      '',
      'Read [Section Two](docs/chapter-two.md) next.',
      '',
      '![Architecture](assets/plot.png)',
      '',
      '![Remote chart](https://example.com/secret-pixel.png)',
      '',
      '```mermaid',
      'flowchart LR',
      '  A[Start] --> B[End]',
      '```',
    ].join('\n');

    const rendered = renderViewerMarkdown(sample);
    expect(rendered.html).not.toContain('Rendering diagram');
    expect(rendered.html).toContain('Open diagram in Studio');
    expect(rendered.mermaidCount).toBe(1);

    // Relative link & local image show clear filename + explanation without unsafe href/src
    expect(rendered.html).toContain('chapter-two.md');
    expect(rendered.html).toContain('relative link');
    expect(rendered.html).not.toContain('href="docs/chapter-two.md"');

    expect(rendered.html).toContain('plot.png');
    expect(rendered.html).toContain('Local image unavailable in Viewer');
    expect(rendered.html).not.toContain('<img src="assets/plot.png"');

    // External HTTPS image must NOT auto-load via <img>
    expect(rendered.html).not.toMatch(/<img[^>]*src="https:\/\/example\.com\/secret-pixel\.png"/i);
    expect(rendered.html).toContain('External image blocked (privacy)');
    expect(rendered.html).toContain('href="https://example.com/secret-pixel.png"');

    // Stripped HTML for copy has zero Viewer helper chrome or stuck statuses
    const stripped = stripViewerHelperUi(rendered.html);
    expect(stripped).not.toContain('Open diagram in Studio');
    expect(stripped).not.toContain('Rendering diagram');
    expect(stripped).not.toContain('External image blocked');

    // Copy builder also removes .mermaid-status even without preRenderedMedia
    const copied = buildRichTextHtml(sample);
    expect(copied.html).not.toContain('Rendering diagram');
  });

  it('P2 #5: Delete draft & backup clears draft + draftBackup while preserving theme and formatting settings', async () => {
    await persistStorageValues({
      theme: 'dark',
      docFont: 'georgia',
      fontSizePt: 14,
      draftBackup: {
        markdown: '# Backed up draft',
        filename: 'backup.md',
        isMerged: false,
        savedAt: Date.now(),
        reason: 'clear',
      },
    });
    await saveAtomicDraft({
      text: '# Current draft',
      fileName: 'current.md',
      isMerged: true,
      force: true,
    });
    // Also seed legacy separate keys to confirm complete cleanup
    window.localStorage.setItem('md_studio_draftMarkdown', JSON.stringify('# Legacy draft'));
    window.localStorage.setItem('md_studio_draftFilename', JSON.stringify('legacy.md'));
    window.localStorage.setItem('md_studio_draftIsMerged', JSON.stringify(true));

    const delRes = await deleteDraftAndBackup();
    expect(delRes.ok).toBe(true);
    expect(window.localStorage.getItem(ATOMIC_WEB_DRAFT_KEY)).toBeNull();
    expect(window.localStorage.getItem('md_studio_draftMarkdown')).toBeNull();
    expect(window.localStorage.getItem('md_studio_draftFilename')).toBeNull();
    expect(window.localStorage.getItem('md_studio_draftIsMerged')).toBeNull();
    expect(window.localStorage.getItem('md_studio_draftBackup')).toBeNull();

    const after = await getStorageValues([
      'theme',
      'docFont',
      'fontSizePt',
      'draftMarkdown',
      'draftFilename',
      'draftBackup',
    ]);
    expect(after.draftMarkdown).toBe('');
    expect(after.draftBackup).toBeNull();
    expect(after.theme).toBe('dark');
    expect(after.docFont).toBe('georgia');
    expect(after.fontSizePt).toBe(14);
  });

  it('P2 #6: CSV/TSV guards formula-injection cells while preserving 007 and normal negative numbers', () => {
    expect(escapeSpreadsheetFormulaCell('=1+1')).toBe("'=1+1");
    expect(escapeSpreadsheetFormulaCell('+1+1')).toBe("'+1+1");
    expect(escapeSpreadsheetFormulaCell('@SUM(1,2)')).toBe("'@SUM(1,2)");
    expect(escapeSpreadsheetFormulaCell('\t=1+1')).toBe("'\t=1+1");
    expect(escapeSpreadsheetFormulaCell('\r=1+1')).toBe("'\r=1+1");
    expect(escapeSpreadsheetFormulaCell('-1+1')).toBe("'-1+1");
    expect(escapeSpreadsheetFormulaCell('007')).toBe('007');
    expect(escapeSpreadsheetFormulaCell('-5')).toBe('-5');
    expect(escapeSpreadsheetFormulaCell('-12.34')).toBe('-12.34');
    expect(escapeSpreadsheetFormulaCell('-1,200.50')).toBe('-1,200.50');

    const matrix = [
      ['Code', 'Formula', 'NegInt', 'NegDec', 'Plus', 'At'],
      ['007', '=1+1', '-5', '-12.34', '+cmd', '@SUM(A1)'],
    ];
    const safeCsv = matrixToCsv(matrix, { bom: false });
    expect(safeCsv).toContain("007,'=1+1,-5,-12.34,'+cmd,'@SUM(A1)");

    const rawCsv = matrixToCsv(matrix, { bom: false, escapeFormulas: false });
    expect(rawCsv).toContain('007,=1+1,-5,-12.34,+cmd,@SUM(A1)');

    const safeTsv = matrixToTsv(matrix);
    expect(safeTsv).toContain("007\t'=1+1\t-5\t-12.34\t'+cmd\t'@SUM(A1)");
  });

  it('P2 #7: sanitizeMermaidSvg preserves foreignObject labels while stripping scripts/handlers, and manifest include_globs match Markdown URLs cleanly', () => {
    const rawSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60">' +
      '<script>alert(1)</script>' +
      '<g onclick="alert(2)"><foreignObject width="80" height="24"><div xmlns="http://www.w3.org/1999/xhtml"><span>Step A</span></div></foreignObject></g>' +
      '</svg>';
    const clean = sanitizeMermaidSvg(rawSvg);
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onclick');
    expect(clean).toContain('Step A');
    expect(clean.toLowerCase()).toContain('foreignobject');

    const manifest = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'public', 'manifest.json'), 'utf8')
    );
    const globs: string[] = manifest.content_scripts[0].include_globs;
    const matchers = globs.map(globToRegExp);
    const matchesAny = (url: string) => matchers.some((re) => re.test(url));

    expect(matchesAny('https://raw.githubusercontent.com/org/repo/main/README.md')).toBe(true);
    expect(matchesAny('https://raw.githubusercontent.com/org/repo/main/README.MD')).toBe(true);
    expect(matchesAny('https://raw.githubusercontent.com/org/repo/main/doc.md?token=abc123')).toBe(true);
    expect(matchesAny('https://raw.githubusercontent.com/org/repo/main/doc.MD?v=1')).toBe(true);
    expect(matchesAny('https://raw.githubusercontent.com/org/repo/main/notes.markdown#intro')).toBe(true);
    expect(matchesAny('file:///Users/demo/notes.md')).toBe(true);
    expect(matchesAny('https://raw.githubusercontent.com/org/repo/main/package.json')).toBe(false);
    expect(matchesAny('https://raw.githubusercontent.com/org/repo/main/app.py')).toBe(false);
  });
});
