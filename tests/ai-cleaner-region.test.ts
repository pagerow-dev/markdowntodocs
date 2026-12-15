import { describe, it, expect } from 'vitest';
import { cleanAiArtifacts, cleanAiArtifactsWithStats, hasAiArtifacts } from '../src/ai-cleaner';
import { buildRichTextHtml } from '../src/clipboard-html';
import { buildPrintDocumentHtml, computeSinglePageHeightMm } from '../src/print-document';
import { renderMarkdownToHtml } from '../src/markdown-engine';
import { buildShareLinks, getShareUrl, STUDIO_TOOLS } from '../src/share';
import { detectDefaultPageSize, PAGE_SIZES, QUICK_STYLES, type PageSizeOption } from '../src/storage';

describe('AI Artifact Cleaner, Regional Page Auto-Detection & Clean Print Iframe', () => {
  it('removes ChatGPT content-reference markers, dagger citations, cite tokens, and sandbox links in prose', () => {
    const dirty = [
      '# Architecture Summary :chatgpt-content-reference{index="12"}',
      '',
      'See the report:contentReference[oaicite:0]{index=0} and benchmark【4:0†source】 plus citeturn0search1.',
      '',
      'Download [Architecture Spec](sandbox:/mnt/data/spec.pdf) or visit [Docs](https://example.com/docs).',
      '',
      '```ts',
      'const raw = \':chatgpt-content-reference{index="99"}\';',
      'const link = "[Keep Code](sandbox:/tmp/keep.md)";',
      '```',
      '',
      'Inline code `:chatgpt-content-reference{index="1"}` stays intact.',
    ].join('\n');

    expect(hasAiArtifacts(dirty)).toBe(true);
    const cleaned = cleanAiArtifacts(dirty);
    const prosePart = cleaned.split('```ts')[0];

    expect(prosePart).not.toContain(':chatgpt-content-reference');
    expect(prosePart).not.toContain(':contentReference');
    expect(prosePart).not.toContain('【4:0†source】');
    expect(prosePart).not.toContain('citeturn0search1');
    expect(prosePart).not.toContain('sandbox:/mnt/data/spec.pdf');
    expect(prosePart).toContain('Download **Architecture Spec** (`spec.pdf`) or visit [Docs](https://example.com/docs).');

    // Fenced & inline code must remain untouched
    expect(cleaned).toContain('const raw = \':chatgpt-content-reference{index="99"}\';');
    expect(cleaned).toContain('const link = "[Keep Code](sandbox:/tmp/keep.md)";');
    expect(cleaned).toContain('`:chatgpt-content-reference{index="1"}`');

    // Also stripped automatically during markdown rendering
    const html = renderMarkdownToHtml(dirty);
    const htmlBeforeCode = html.split('<pre>')[0];
    expect(htmlBeforeCode).not.toContain('chatgpt-content-reference');
    expect(htmlBeforeCode).not.toContain('sandbox:/mnt/data/spec.pdf');
    expect(htmlBeforeCode).toContain('Architecture Spec');
    expect(htmlBeforeCode).toContain('https://example.com/docs');
  });

  it('preserves clickable source links by default and optionally strips them when stripSourceLinks is enabled', () => {
    const sample = [
      '1\\. Revenue outlook improved:contentReference[oaicite:1]{index=1} per [IEA Report](https://www.iea.org/reports) and [Reuters](https://www.reuters.com).【2:0†source】',
      '',
      '$$E = mc^2$$',
      '',
      '`[Code Link](https://example.com/code)`',
    ].join('\n');

    const preserved = cleanAiArtifactsWithStats(sample);
    expect(preserved.cleaned).toContain('1. Revenue outlook improved per [IEA Report](https://www.iea.org/reports) and [Reuters](https://www.reuters.com).');
    expect(preserved.cleaned).not.toContain(':contentReference');
    expect(preserved.cleaned).not.toContain('【2:0†source】');
    expect(preserved.stats.markersRemoved).toBeGreaterThanOrEqual(3);
    expect(preserved.stats.linksStripped).toBe(0);

    const stripped = cleanAiArtifactsWithStats(sample, { stripSourceLinks: true });
    expect(stripped.cleaned).toContain('per IEA Report and Reuters.');
    expect(stripped.cleaned).not.toContain('https://www.iea.org/reports');
    expect(stripped.cleaned).not.toContain('https://www.reuters.com');
    expect(stripped.cleaned).toContain('$$E = mc^2$$');
    expect(stripped.cleaned).toContain('`[Code Link](https://example.com/code)`');
    expect(stripped.stats.linksStripped).toBe(2);
  });

  it('auto-detects US Letter for US/Canada/Mexico timezones and locales, and A4 for the rest of the world', () => {
    const usLetterZones = [
      'America/New_York',
      'America/Chicago',
      'America/Denver',
      'America/Los_Angeles',
      'America/Toronto',
      'America/Mexico_City',
    ];
    for (const timeZone of usLetterZones) {
      expect(detectDefaultPageSize({ timeZone, language: 'en-GB' })).toBe('letter');
    }

    const a4Zones = [
      'Europe/Berlin',
      'Europe/London',
      'Asia/Tokyo',
      'Australia/Sydney',
      'America/Sao_Paulo',
    ];
    for (const timeZone of a4Zones) {
      expect(detectDefaultPageSize({ timeZone, language: 'en-US' })).toBe('a4');
    }

    expect(detectDefaultPageSize({ timeZone: 'UTC', language: 'en-US' })).toBe('letter');
    expect(detectDefaultPageSize({ timeZone: 'UTC', language: 'en-CA' })).toBe('letter');
    expect(detectDefaultPageSize({ timeZone: 'UTC', language: 'es-MX' })).toBe('letter');
    expect(detectDefaultPageSize({ timeZone: 'UTC', language: 'de-DE' })).toBe('a4');
    expect(detectDefaultPageSize({ timeZone: 'UTC', language: 'ru-RU' })).toBe('a4');
    expect(detectDefaultPageSize({ timeZone: 'UTC', language: 'en-GB' })).toBe('a4');
  });

  it('builds isolated print HTML with 5 formats & direct CSS Paged Media @page margins (None/Narrow/Normal/Wide) and page counter', () => {
    const formatCases: Array<[PageSizeOption, string]> = [
      ['a4', 'A4 portrait'],
      ['letter', 'letter portrait'],
      ['legal', 'legal portrait'],
      ['a3', 'A3 portrait'],
      ['a5', 'A5 portrait'],
    ];

    expect(Object.keys(PAGE_SIZES)).toEqual(['a4', 'letter', 'legal', 'a3', 'a5']);

    for (const [pageSize, expectedCss] of formatCases) {
      expect(PAGE_SIZES[pageSize]).toBeDefined();
      const html = buildPrintDocumentHtml({
        renderedHtml: '<h1>Brief</h1><p><a href="https://example.com">Link</a></p><blockquote>Quote</blockquote><table><tr><td>Cell</td></tr></table><pre><code>code</code></pre>',
        docFont: 'georgia',
        fontSizePt: 12,
        pageSize,
        pageMargin: 'normal',
        lineSpacing: '1.5',
      });

      expect(html).toContain('<title></title>');
      expect(html).toContain(`size: ${expectedCss};`);
      expect(html).toContain('margin: 25.4mm;');
      expect(html).toContain('@top-left { content: none; }');
      expect(html).toContain('@bottom-right { content: none; }');
      expect(html).not.toContain('print-layout-table');
      expect(html).toContain('background: #FFFFFF;');
      expect(html).toContain('color: #111827;');
      expect(html).toContain('font-size: 12pt;');
      expect(html).toContain('line-height: 1.5;');
      expect(html).toContain('Georgia');
      expect(html).toContain('break-inside: auto;');
      expect(html).toContain('display: table-header-group;');
      expect(html).toContain('.document-sheet .katex-display');
      expect(html).toContain('padding: 0;');
      expect(html).toContain('break-inside: avoid;');
      expect(html).toContain('<article class="print-sheet document-sheet">');
      expect(html).not.toContain('<script');
    }

    const borderlessHtml = buildPrintDocumentHtml({
      renderedHtml: '<h1>Corporate Navy</h1>',
      docFont: 'arial',
      fontSizePt: 11,
      pageSize: 'letter',
      pageMargin: 'none',
      lineSpacing: '1.45',
      docAccent: 'navy',
    });
    expect(borderlessHtml).toContain('size: letter portrait;');
    expect(borderlessHtml).toContain('margin: 0mm;');
    expect(borderlessHtml).toContain('#4F46E5');

    const wideMultiHtml = buildPrintDocumentHtml({
      renderedHtml: '<h1>Emerald</h1>',
      docFont: 'arial',
      fontSizePt: 11,
      pageSize: 'a4',
      pageMargin: 'wide',
      lineSpacing: '1.15',
      docAccent: 'emerald',
    });
    expect(wideMultiHtml).toContain('margin: 25.4mm 50.8mm;');
    expect(wideMultiHtml).toContain('#059669');

    const landscapeHtml = buildPrintDocumentHtml({
      renderedHtml: '<table><tr><td>Wide Table</td></tr></table>',
      docFont: 'arial',
      fontSizePt: 10,
      pageSize: 'a4',
      orientation: 'landscape',
      paginationMode: 'multi-page',
      pageMargin: 'narrow',
      lineSpacing: '1.35',
      docAccent: 'crimson',
      title: 'Telemetry "Brief"',
      showDocTitleHeader: true,
      showPageNumbers: true,
    });
    expect(landscapeHtml).toContain('size: A4 landscape;');
    expect(landscapeHtml).toContain('margin: 12.7mm;');
    expect(landscapeHtml).toContain('#C62828');
    expect(landscapeHtml).toContain('@top-center { content: "Telemetry \\"Brief\\""; font-size: 9pt; color: #6B7280; }');
    expect(landscapeHtml).toContain('@bottom-center { content: counter(page) " / " counter(pages); font-size: 9pt; color: #6B7280; }');

    const exactHeight = computeSinglePageHeightMm(2400, 'wide', 297);
    expect(exactHeight).toBeGreaterThan(680);

    const singlePageHtml = buildPrintDocumentHtml({
      renderedHtml: '<p>Continuous</p><div class="md-page-break"></div><p>Part 2</p>',
      docFont: 'arial',
      fontSizePt: 11,
      pageSize: 'a4',
      orientation: 'portrait',
      paginationMode: 'single-page',
      pageMargin: 'wide',
      lineSpacing: '2.0',
      docAccent: 'crimson',
      singlePageHeightMm: exactHeight,
    });
    expect(singlePageHtml).toContain(`size: 210mm ${exactHeight}mm;`);
    expect(singlePageHtml).toContain('margin: 25.4mm 50.8mm 25.4mm 50.8mm;');
    expect(singlePageHtml).toContain('break-after: auto;');
    expect(singlePageHtml).toContain('<article class="print-sheet document-sheet">');
    expect(singlePageHtml).toContain('width: 100%;');
    expect(singlePageHtml).toContain('max-width: 100%;');
    expect(singlePageHtml).toContain('overflow: visible !important;');
    expect(singlePageHtml).toContain('#C62828');

    const singlePageNarrow = buildPrintDocumentHtml({
      renderedHtml: '<p>Narrow Continuous</p>',
      docFont: 'calibri',
      fontSizePt: 11,
      pageSize: 'a4',
      orientation: 'portrait',
      paginationMode: 'single-page',
      pageMargin: 'narrow',
      lineSpacing: '1.15',
      singlePageHeightMm: 350,
    });
    expect(singlePageNarrow).toContain('size: 210mm 350mm;');
    expect(singlePageNarrow).toContain('margin: 12.7mm 12.7mm 12.7mm 12.7mm;');

    expect(Object.keys(QUICK_STYLES)).toEqual(['clean-sans', 'github-tech', 'academic-serif', 'wide-table']);
    expect(QUICK_STYLES['clean-sans']).toMatchObject({
      title: 'Clean Sans (Modern Docs)',
      docFont: 'arial',
      fontSizePt: 11,
      lineSpacing: '1.15',
      orientation: 'portrait',
      pageMargin: 'normal',
    });
    expect(QUICK_STYLES['github-tech']).toMatchObject({
      title: 'Technical Spec & Brief',
      docFont: 'calibri',
      fontSizePt: 11,
      lineSpacing: '1.15',
      orientation: 'portrait',
      pageMargin: 'narrow',
    });
    expect(QUICK_STYLES['academic-serif']).toMatchObject({
      title: 'Academic & Editorial Serif',
      docFont: 'times',
      fontSizePt: 12,
      lineSpacing: '1.5',
      orientation: 'portrait',
      pageMargin: 'normal',
    });
    expect(QUICK_STYLES['wide-table']).toMatchObject({
      title: 'Wide Table (Landscape)',
      docFont: 'arial',
      fontSizePt: 10,
      lineSpacing: '1.0',
      orientation: 'landscape',
      pageMargin: 'narrow',
    });
  });

  it('builds UTM-tagged share links for 5 platforms and lists 3 local PageRow tools', () => {
    const shareUrl = getShareUrl();
    expect(shareUrl).toContain('utm_source=extension_share');
    const links = buildShareLinks(shareUrl);
    expect(links.telegram).toContain('t.me/share/url');
    expect(links.whatsapp).toContain('wa.me/');
    expect(links.x).toContain('twitter.com/intent/tweet');
    expect(links.linkedin).toContain('linkedin.com/sharing');
    expect(links.reddit).toContain('reddit.com/submit');
    expect(STUDIO_TOOLS).toHaveLength(3);
    expect(STUDIO_TOOLS.map((t) => t.name)).toEqual([
      'JSON Formatter, Viewer & CSV Table',
      'Barcode Label Maker',
      'SRT Subtitle Translator',
    ]);
  });

  it('supports DeepSeek and Kimi \\[...\\] and \\(...\\) delimiters cleanly (HTML for simple inline, PNG for complex/block)', () => {
    const md = [
      '# Reasoning Output',
      '',
      'Variable \\(N\\), complexity \\(O(N)\\), and fraction \\(\\frac{a}{b}\\) precede block:',
      '',
      '\\[',
      'T = \\frac{N}{t_{parse} + t_{sanitize}}',
      '\\]',
    ].join('\n');

    const rendered = renderMarkdownToHtml(md);
    expect(rendered).toContain('<math');
    expect(rendered).toContain('md-math-block');
    expect(rendered).not.toContain('\\[');

    const { html, plainText } = buildRichTextHtml(md, {
      docFont: 'calibri',
      fontSizePt: 11,
      formulaPngRenderer: (tex, displayMode, pt) => ({
        dataUrl: `data:image/png;base64,DS_${displayMode ? 'BLOCK' : 'INLINE'}_${pt}`,
        cssWidth: 210,
        cssHeight: 54,
        alt: tex,
      }),
    });

    expect(html).toContain('>N</i>');
    expect(html).toContain('<i>O</i>(<i>N</i>)');
    expect(html).toContain('data:image/png;base64,DS_INLINE_11');
    expect(html).toContain('data:image/png;base64,DS_BLOCK_11');
    expect(html).not.toContain('\\[');
    expect(plainText).toContain('Variable N, complexity O(N)');
    expect(plainText).not.toContain('NN');
  });

  it('normalizes bullet and numbered lists onto separate lines and removes broken local images', () => {
    const raw = [
      'Key highlights: • Fast rendering ◦ Clean exports ▪ Privacy first',
      '',
      '• Leading bullet one',
      '  ◦ Nested bullet two',
      '▪ Third bullet',
      '',
      'Steps: 1. Paste Markdown 2. Pick Font 3. Export PDF',
      '',
      'Version 2.0 takes 1.4 s with 12.7 mm margins.',
      '',
      'Broken images: ![Shot](sandbox:/mnt/data/shot.png) and ![Local](./screen.png) and ![File](file:///tmp/a.png).',
      'Valid images: ![Chart](https://example.com/chart.png) and ![Badge](data:image/png;base64,AAA).',
      '',
      '```md',
      'Keep ![Inside](sandbox:/tmp/keep.png) and • inside code',
      '```',
    ].join('\n');

    const cleaned = cleanAiArtifacts(raw);
    const prose = cleaned.split('```md')[0];

    expect(prose).toContain('Key highlights:\n- Fast rendering\n- Clean exports\n- Privacy first');
    expect(prose).toContain('\n- Leading bullet one\n  - Nested bullet two\n- Third bullet\n');
    expect(prose).toContain('Steps:\n1. Paste Markdown\n2. Pick Font\n3. Export PDF');
    expect(prose).toContain('Version 2.0 takes 1.4 s with 12.7 mm margins.');
    expect(prose).not.toContain('![Shot]');
    expect(prose).not.toContain('![Local]');
    expect(prose).not.toContain('![File]');
    expect(prose).not.toContain('!Shot');
    expect(prose).toContain('![Chart](https://example.com/chart.png)');
    expect(prose).toContain('![Badge](data:image/png;base64,AAA)');
    expect(cleaned).toContain('Keep ![Inside](sandbox:/tmp/keep.png) and • inside code');

    const html = renderMarkdownToHtml(raw);
    expect(html).toContain('<ul>');
    expect(html).toContain('Fast rendering');
    expect(html).toContain('<ol>');
    expect(html).toContain('<li>Paste Markdown</li>');
    expect(html).toContain('Valid images: <img src="https://example.com/chart.png"');
    expect(html).toContain('and <img src="data:image/png;base64,AAA"');
    expect(html).not.toContain('sandbox:/mnt/data/shot.png');
    expect(html).not.toContain('./screen.png');
    expect(html).not.toContain('file:///tmp/a.png');
  });
});

describe('Gemini/Excel TSV tables and ChatGPT sandbox attachments', () => {
  it('converts TSV to a Markdown table with escaped pipes', () => {
    const out = cleanAiArtifacts('Intro\n\nName\tNotes\nA|B\tx\nC\ty\n\nEnd');
    expect(out).toContain('| Name | Notes |\n| --- | --- |\n| A\\|B | x |\n| C | y |');
    expect(out).toContain('Intro');
    expect(out).toContain('End');
  });

  it('does not convert tabs inside fenced code or single lines', () => {
    const code = '```\na\tb\nc\td\n```';
    expect(cleanAiArtifacts(code)).toBe(code);
    expect(cleanAiArtifacts('one\ttwo')).toBe('one\ttwo');
  });

  it('separates sandbox links from filenames', () => {
    expect(cleanAiArtifacts('[Report](sandbox:/mnt/data/report.pdf)')).toBe('**Report** (`report.pdf`)');
    expect(cleanAiArtifacts('[report.pdf](sandbox:/mnt/data/report.pdf)')).toBe('`report.pdf`');
  });
});

describe('ChatGPT glued file chips', () => {
  it('splits glued filename + description into a clean attachment', () => {
    const out = cleanAiArtifacts(
      '- [**Artem_Utrjevanje_04-12-2026.pdf**Для записи в тетрадь](sandbox:/mnt/data/Artem_Utrjevanje_04-12-2026.pdf)'
    );
    expect(out).toBe('- **Для записи в тетрадь** (`Artem_Utrjevanje_04-12-2026.pdf`)');
    expect(out).not.toContain('****');
  });

  it('strips separators after duplicated filename and handles empty labels', () => {
    expect(cleanAiArtifacts('[a.pdf — Notes](sandbox:/mnt/data/a.pdf)')).toBe('**Notes** (`a.pdf`)');
    expect(cleanAiArtifacts('[**a.pdf**](sandbox:/mnt/data/a.pdf)')).toBe('`a.pdf`');
  });
});

describe('ChatGPT copy: filename outside sandbox link', () => {
  it('removes duplicated bare filename before the link', () => {
    expect(
      cleanAiArtifacts('Postojnska_jama_Perevod_RU.pdf[Postojnska_jama_Perevod_RU.pdf](sandbox:/mnt/data/Postojnska_jama_Perevod_RU.pdf)')
    ).toBe('`Postojnska_jama_Perevod_RU.pdf`');
  });

  it('removes bold filename prefix and keeps clean label', () => {
    expect(
      cleanAiArtifacts('**Artem_Utrjevanje_04-12-2026.pdf**[Для записи в тетрадь](sandbox:/mnt/data/Artem_Utrjevanje_04-12-2026.pdf)')
    ).toBe('**Для записи в тетрадь** (`Artem_Utrjevanje_04-12-2026.pdf`)');
  });
});

describe('Trailing bold after sandbox link and unsafe HTML tags', () => {
  it('drops trailing ** after a wrapped filename+link', () => {
    expect(
      cleanAiArtifacts('**Artem_Utrjevanje_04-12-2026.pdf[Для записи в тетрадь](sandbox:/mnt/data/Artem_Utrjevanje_04-12-2026.pdf)**')
    ).toBe('**Для записи в тетрадь** (`Artem_Utrjevanje_04-12-2026.pdf`)');
  });

  it('escapes unclosed <a>/<span> and href-less <a>, keeps valid tags and code', () => {
    const out = cleanAiArtifacts(
      'Text <a>broken and <span>open\n\nOK <a href="https://x.com">link</a> H<sub>2</sub>O<br> <mark>m</mark>\n\n`<a>` kept'
    );
    expect(out).toContain('&lt;a&gt;broken');
    expect(out).toContain('&lt;span&gt;open');
    expect(out).toContain('<a href="https://x.com">link</a>');
    expect(out).toContain('<sub>2</sub>');
    expect(out).toContain('<br>');
    expect(out).toContain('<mark>m</mark>');
    expect(out).toContain('`<a>`');
    expect(renderMarkdownToHtml(out)).not.toMatch(/<a>/);
  });
});

describe('Bare ChatGPT file/folder chips', () => {
  it('dedupes bare filename chips in list items', () => {
    expect(
      cleanAiArtifacts('- Artem_Ponovimo_ulomke_resitve.pdf[Artem_Ponovimo_ulomke_resitve.pdf](sandbox:/mnt/data/Artem_Ponovimo_ulomke_resitve.pdf)')
    ).toBe('- `Artem_Ponovimo_ulomke_resitve.pdf`');
  });

  it('dedupes folder chips without extension and html files', () => {
    expect(
      cleanAiArtifacts('Captain_Builders_Bootcamp[Captain_Builders_Bootcamp](sandbox:/mnt/data/Captain_Builders_Bootcamp)')
    ).toBe('`Captain_Builders_Bootcamp`');
    expect(cleanAiArtifacts('index.html`index.html`')).toBe('`index.html`');
  });
});
