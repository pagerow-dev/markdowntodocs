import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { describe, it, expect } from 'vitest';
import {
  resolveInitialDraft,
  shouldProtectCurrentDraft,
  stripUtf8Bom,
} from '../src/lib/draftUtils';
import { getRatingLinks, FEEDBACK_FORM_URL } from '../src/rating';
import { SAMPLE_AI_DOC, SAMPLE_PRESETS } from '../src/markdown-engine';

const ROOT = path.resolve(__dirname, '..');

describe('Step 2 Polish & Regression Safeguards', () => {
  it('preserves merged user drafts on reload instead of resetting to SAMPLE_AI_DOC', () => {
    const mergedContent = '# Combined Report\n\n## Chapter 1\nBody text.';
    const res1 = resolveInitialDraft(
      {
        draftMarkdown: mergedContent,
        draftFilename: 'merged-report.md',
        draftIsMerged: true,
      },
      SAMPLE_AI_DOC
    );
    expect(res1.usedFallback).toBe(false);
    expect(res1.markdown).toBe(mergedContent);
    expect(res1.filename).toBe('merged-report.md');
    expect(res1.isMerged).toBe(true);

    // Also preserves non-flagged filename starting with merged-
    const res2 = resolveInitialDraft(
      {
        draftMarkdown: '# User notes\n\nHello.',
        draftFilename: 'merged-notes.md',
        draftIsMerged: false,
      },
      SAMPLE_AI_DOC
    );
    expect(res2.usedFallback).toBe(false);
    expect(res2.markdown).toBe('# User notes\n\nHello.');

    // Falls back only for empty draft or exported HTML
    const emptyRes = resolveInitialDraft(
      { draftMarkdown: '   ', draftFilename: 'a.md', draftIsMerged: false },
      SAMPLE_AI_DOC
    );
    expect(emptyRes.usedFallback).toBe(true);
    expect(emptyRes.markdown).toBe(SAMPLE_AI_DOC);
  });

  it('strips leading UTF-8 BOM and protects non-sample drafts with Undo backup', () => {
    expect(stripUtf8Bom('\uFEFF# Title\nBody')).toBe('# Title\nBody');
    expect(stripUtf8Bom('No BOM \uFEFF inside')).toBe('No BOM \uFEFF inside');

    const samples = SAMPLE_PRESETS.map((p) => p.markdown);
    expect(shouldProtectCurrentDraft('', samples)).toBe(false);
    expect(shouldProtectCurrentDraft(SAMPLE_AI_DOC, samples)).toBe(false);
    expect(shouldProtectCurrentDraft('# My custom report', samples)).toBe(true);

    const studioTs = fs.readFileSync(path.join(ROOT, 'src', 'studio.ts'), 'utf8');
    expect(studioTs).toContain('stripUtf8Bom(await file.text())');
    expect(studioTs).toContain("label: 'Undo'");
    expect(studioTs).toContain('lastDraftBackup');
  });

  it('removes review gating from rating.ts and studio.html', () => {
    const ratingTs = fs.readFileSync(path.join(ROOT, 'src', 'rating.ts'), 'utf8');
    expect(ratingTs).not.toMatch(/stars\s*>=\s*4/);
    expect(ratingTs).not.toContain('getRatingTarget');
    expect(getRatingLinks().feedbackUrl).toBe(FEEDBACK_FORM_URL);

    const studioHtml = fs.readFileSync(path.join(ROOT, 'studio.html'), 'utf8');
    expect(studioHtml).toContain('id="btn-rate-cws"');
    expect(studioHtml).toContain('id="btn-rate-feedback"');
    expect(studioHtml).not.toContain('class="star-btn"');
  });

  it('wraps clipboard copy in try/catch inside content.ts without fake Copied state', () => {
    const contentTs = fs.readFileSync(path.join(ROOT, 'src', 'content.ts'), 'utf8');
    expect(contentTs).toMatch(/try\s*\{\s*await copyRichTextToClipboard[\s\S]*?btnCopy\.textContent = 'Copied!';[\s\S]*?\}\s*catch\s*\{[\s\S]*?btnCopy\.textContent = 'Copy failed';/);
  });

  it('keeps manifest.json free of wildcard web matches and release ZIP free of .DS_Store', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'public', 'manifest.json'), 'utf8')
    );
    const matches: string[] = manifest.content_scripts[0].matches;
    expect(matches.some((m) => /^https?:\/\/\*\//.test(m))).toBe(false);
    expect(matches).toContain('file:///*.md');
    expect(matches).toContain('https://raw.githubusercontent.com/*');

    const icon64 = fs.readFileSync(path.join(ROOT, 'public', 'icons', 'icon64.png'));
    expect(icon64.readUInt32BE(16)).toBe(64);
    expect(icon64.readUInt32BE(20)).toBe(64);

    const packageMjs = fs.readFileSync(path.join(ROOT, 'scripts', 'package.mjs'), 'utf8');
    expect(packageMjs).toContain('.DS_Store');
    expect(packageMjs).toContain('__MACOSX');
    expect(packageMjs).toContain('Thumbs.db');

    const zipPath = path.join(ROOT, 'release', 'markdown-docs-pdf-studio.zip');
    if (fs.existsSync(zipPath)) {
      const listing = execSync(`unzip -l "${zipPath}"`, { encoding: 'utf8' });
      expect(listing).not.toContain('.DS_Store');
      expect(listing).not.toContain('__MACOSX');
      expect(listing).not.toContain('Thumbs.db');
    }
  });
});
