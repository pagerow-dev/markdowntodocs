// @vitest-environment jsdom
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ALL_DEMO_KEYS,
  createDraftBackup,
  isKnownLegacySample,
  LEGACY_BRAND_MARKER,
  resolveDemoBoot,
  resolveInitialDraft,
  sanitizeDownloadFilename,
  shouldProtectCurrentDraft,
  stripDemoQueryParam,
} from '../src/lib/draftUtils';
import { SAMPLE_AI_DOC, SAMPLE_PRESETS } from '../src/markdown-engine';
import {
  clearFallbackStorageForTests,
  getStorageValues,
  persistStorageValues,
} from '../src/storage';

const ROOT = path.resolve(__dirname, '..');
const DOCS_DIR = path.join(ROOT, 'docs');

const COMPLEX_USER_DRAFT = [
  '# Проект А — Финансовый отчёт',
  '',
  'Сохранить **каждый** символ, переводы строк и Unicode: München, Celje, 日本語.',
  '',
  '| City | Code | Amount |',
  '|------|------|--------|',
  '| Celje | 007 | €630K |',
  '| München | 042 | €890K |',
  '',
  '$$G = \\frac{Q4 - Q3}{Q3}$$',
].join('\n');

function collectDemoKeysFromDocs(dir: string): string[] {
  const keys = new Set<string>();
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      for (const k of collectDemoKeysFromDocs(full)) keys.add(k);
    } else if (entry.name.endsWith('.html')) {
      const html = fs.readFileSync(full, 'utf8');
      for (const match of html.matchAll(/\?demo=([a-zA-Z0-9_-]+)/g)) {
        keys.add(match[1]);
      }
    }
  }
  return [...keys].sort();
}

describe('Day 1 v1.0.1: Draft protection & storage safety', () => {
  let backingStore: Map<string, string>;
  let mockLocalStorage: Storage;

  beforeEach(() => {
    backingStore = new Map<string, string>();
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

  it('keeps EVERY ?demo= key found in docs/ ephemeral without overwriting Project A or complex Cyrillic/table/math drafts', async () => {
    const discoveredKeys = collectDemoKeysFromDocs(DOCS_DIR);
    expect(discoveredKeys).toEqual([...ALL_DEMO_KEYS].sort());

    for (const draft of ['Project A', COMPLEX_USER_DRAFT]) {
      const saveRes = await persistStorageValues({
        draftMarkdown: draft,
        draftFilename: 'project-a.md',
        draftIsMerged: false,
      });
      expect(saveRes.ok).toBe(true);

      for (const demoKey of discoveredKeys) {
        const stored = await getStorageValues(['draftMarkdown', 'draftFilename', 'draftIsMerged']);
        const boot = resolveDemoBoot(stored, {
          markdown: `# Demo ${demoKey}`,
          filename: `demo-${demoKey}.md`,
        });

        expect(boot.mode, `?demo=${demoKey}`).toBe('ephemeral');
        expect(boot.savedDraft?.markdown, `?demo=${demoKey}`).toBe(draft);
        expect(boot.savedDraft?.filename, `?demo=${demoKey}`).toBe('project-a.md');
        expect(boot.display.markdown).toBe(`# Demo ${demoKey}`);

        // Primary draft in storage remains completely untouched
        const after = await getStorageValues(['draftMarkdown', 'draftFilename', 'draftIsMerged']);
        expect(after.draftMarkdown).toBe(draft);
        expect(after.draftFilename).toBe('project-a.md');
      }
    }
  });

  it('creates an exact backup when editing over an ephemeral demo and restores character-for-character', async () => {
    await persistStorageValues({
      draftMarkdown: COMPLEX_USER_DRAFT,
      draftFilename: 'проект-а.md',
      draftIsMerged: false,
    });
    const stored = await getStorageValues(['draftMarkdown', 'draftFilename', 'draftIsMerged']);
    const boot = resolveDemoBoot(stored, {
      markdown: '# Word Demo',
      filename: 'word-demo.md',
    });
    expect(boot.mode).toBe('ephemeral');
    if (boot.mode !== 'ephemeral') return;

    // Simulate user starting to edit demo text: backup saved draft BEFORE writing edited demo
    const backup = createDraftBackup(boot.savedDraft, 'demo-edit', 1735130000000);
    await persistStorageValues({
      draftBackup: backup,
      draftMarkdown: '# Word Demo (edited)',
      draftFilename: 'word-demo.md',
      draftIsMerged: false,
    });

    const loaded = await getStorageValues(['draftMarkdown', 'draftBackup']);
    expect(loaded.draftMarkdown).toBe('# Word Demo (edited)');
    expect(loaded.draftBackup?.reason).toBe('demo-edit');
    expect(loaded.draftBackup?.markdown).toBe(COMPLEX_USER_DRAFT);
    expect(loaded.draftBackup?.filename).toBe('проект-а.md');
  });

  it('strips only the demo query parameter while keeping hash and other params intact', () => {
    expect(stripDemoQueryParam('https://markdowntodocs.com/?demo=word')).toBe('/');
    expect(stripDemoQueryParam('https://markdowntodocs.com/?demo=pdf#live-studio')).toBe('/#live-studio');
    expect(stripDemoQueryParam('/?foo=1&demo=mermaid&bar=2#live-studio')).toBe('/?foo=1&bar=2#live-studio');
    expect(stripDemoQueryParam('/markdown-to-word/?demo=word#preview')).toBe('/markdown-to-word/#preview');
  });

  it('protects user drafts before replacing with any of the 5 Samples presets and restores verbatim', async () => {
    expect(SAMPLE_PRESETS.length).toBe(5);
    const builtIns = SAMPLE_PRESETS.map((p) => p.markdown);

    for (const preset of SAMPLE_PRESETS) {
      expect(shouldProtectCurrentDraft(preset.markdown, builtIns)).toBe(false);
      expect(shouldProtectCurrentDraft(COMPLEX_USER_DRAFT, builtIns)).toBe(true);

      const backup = createDraftBackup(
        { markdown: COMPLEX_USER_DRAFT, filename: 'my-draft.md', isMerged: false },
        'sample'
      );
      await persistStorageValues({
        draftBackup: backup,
        draftMarkdown: preset.markdown,
        draftFilename: preset.filename,
        draftIsMerged: false,
      });
      const reloaded = await getStorageValues(['draftBackup', 'draftMarkdown']);
      expect(reloaded.draftMarkdown).toBe(preset.markdown);
      expect(reloaded.draftBackup?.markdown).toBe(COMPLEX_USER_DRAFT);
      expect(reloaded.draftBackup?.filename).toBe('my-draft.md');
    }
  });

  it('never migrates user text and strictly recognizes only untouched legacy samples', () => {
    expect(isKnownLegacySample('Project A', 'q4-business-report.md', false)).toBe(false);
    expect(isKnownLegacySample(COMPLEX_USER_DRAFT, 'q4-business-report.md', false)).toBe(false);
    expect(isKnownLegacySample(SAMPLE_AI_DOC, 'q4-business-report.md', false)).toBe(false);
    expect(
      isKnownLegacySample(`# Quarterly Product Brief\n\n3x Retina PNG`, 'my-notes.md', false)
    ).toBe(false);
    expect(
      isKnownLegacySample(`# Quarterly Product Brief\n\n3x Retina PNG`, 'merged-q4.md', false)
    ).toBe(false);
    expect(
      isKnownLegacySample(`# Quarterly Product Brief\n\n3x Retina PNG`, 'q4-business-report.md', true)
    ).toBe(false);

    // True legacy built-in samples match so migration creates backup cleanly
    expect(
      isKnownLegacySample(`# Quarterly Product Brief\n\n3x Retina PNG`, 'q4-business-report.md', false)
    ).toBe(true);
    expect(
      isKnownLegacySample(`Hello ${LEGACY_BRAND_MARKER}`, 'sample-ai-brief.md', false)
    ).toBe(true);
    expect(
      isKnownLegacySample('![x](data:image/svg+xml;base64,PHN2ZyB4bWxucz0AAA)', '', false)
    ).toBe(true);
  });

  it('preserves merged drafts (draftIsMerged: true and merged-*.md) across studio reopen', () => {
    const mergedText = '# Combined Report\n\n## Chapter 1\n\nAlpha\n\n## Chapter 2\n\nBeta';
    const res1 = resolveInitialDraft(
      { draftMarkdown: mergedText, draftFilename: 'combined-report.md', draftIsMerged: true },
      SAMPLE_AI_DOC
    );
    expect(res1.usedFallback).toBe(false);
    expect(res1.markdown).toBe(mergedText);
    expect(res1.isMerged).toBe(true);

    const res2 = resolveInitialDraft(
      { draftMarkdown: mergedText, draftFilename: 'merged-chapters.md', draftIsMerged: false },
      SAMPLE_AI_DOC
    );
    expect(res2.usedFallback).toBe(false);
    expect(res2.markdown).toBe(mergedText);
    expect(res2.filename).toBe('merged-chapters.md');
  });

  it('backs up drafts on single .md open and Clear, and sanitizes Save .md fallback filenames', async () => {
    const backupOpen = createDraftBackup(
      { markdown: COMPLEX_USER_DRAFT, filename: 'original.md', isMerged: true },
      'open-file'
    );
    await persistStorageValues({
      draftBackup: backupOpen,
      draftMarkdown: '# Opened File',
      draftFilename: 'opened.md',
      draftIsMerged: false,
    });
    const afterOpen = await getStorageValues(['draftBackup']);
    expect(afterOpen.draftBackup?.markdown).toBe(COMPLEX_USER_DRAFT);
    expect(afterOpen.draftBackup?.isMerged).toBe(true);

    const backupClear = createDraftBackup(
      { markdown: 'Project A', filename: 'notes.md', isMerged: false },
      'clear'
    );
    await persistStorageValues({
      draftBackup: backupClear,
      draftMarkdown: '',
      draftFilename: 'untitled.md',
      draftIsMerged: false,
    });
    const afterClear = await getStorageValues(['draftBackup']);
    expect(afterClear.draftBackup?.markdown).toBe('Project A');
    expect(afterClear.draftBackup?.reason).toBe('clear');

    expect(sanitizeDownloadFilename('notes/sub/my:report?.txt')).toBe('myreport.txt.md');
    expect(sanitizeDownloadFilename('clean-draft.md')).toBe('clean-draft.md');
    expect(sanitizeDownloadFilename('')).toBe('document.md');
  });

  it('handles localStorage QuotaExceededError gracefully without throwing', async () => {
    const err = new Error('The quota has been exceeded.');
    err.name = 'QuotaExceededError';
    vi.spyOn(mockLocalStorage, 'setItem').mockImplementation(() => {
      throw err;
    });

    const res = await persistStorageValues({
      draftMarkdown: 'Project A — huge doc',
      draftFilename: 'project-a.md',
      draftIsMerged: false,
    });
    expect(res.ok).toBe(false);
    expect(res.quotaExceeded).toBe(true);
    expect(res.error).toContain('quota');
  });

  it('matches extension chrome.storage.local parity including lastError and rejected promise handling', async () => {
    const bag = new Map<string, unknown>();
    let runtimeLastError: { message?: string } | undefined;

    const mockChrome = {
      runtime: {
        get lastError() {
          return runtimeLastError;
        },
      },
      storage: {
        local: {
          get: vi.fn(async (defaults: Record<string, unknown>) => {
            const out: Record<string, unknown> = { ...defaults };
            for (const k of Object.keys(defaults)) {
              if (bag.has(k)) out[k] = bag.get(k);
            }
            return out;
          }),
          set: vi.fn(async (partial: Record<string, unknown>) => {
            for (const [k, v] of Object.entries(partial)) bag.set(k, v);
          }),
        },
      },
    };
    (globalThis as { chrome?: unknown }).chrome = mockChrome;

    // 1. Normal save + backup + restore parity
    const okWrite = await persistStorageValues({
      draftMarkdown: COMPLEX_USER_DRAFT,
      draftFilename: 'ext-project.md',
      draftIsMerged: false,
    });
    expect(okWrite.ok).toBe(true);

    const backup = createDraftBackup(
      { markdown: COMPLEX_USER_DRAFT, filename: 'ext-project.md', isMerged: false },
      'sample'
    );
    await persistStorageValues({ draftBackup: backup });
    const stored = await getStorageValues(['draftMarkdown', 'draftFilename', 'draftBackup']);
    expect(stored.draftMarkdown).toBe(COMPLEX_USER_DRAFT);
    expect(stored.draftBackup?.markdown).toBe(COMPLEX_USER_DRAFT);

    // 2. chrome.runtime.lastError during set
    runtimeLastError = { message: 'QUOTA_BYTES quota exceeded' };
    const lastErrRes = await persistStorageValues({ draftMarkdown: 'too big' });
    expect(lastErrRes.ok).toBe(false);
    expect(lastErrRes.quotaExceeded).toBe(true);
    runtimeLastError = undefined;

    // 3. Rejected promise during set
    mockChrome.storage.local.set.mockRejectedValueOnce(new Error('Storage failed'));
    const rejRes = await persistStorageValues({ draftMarkdown: 'fail' });
    expect(rejRes.ok).toBe(false);
    expect(rejRes.error).toBe('Storage failed');
  });
});
