import { describe, expect, it } from 'vitest';
import { unzipSync, strFromU8 } from 'fflate';
import {
  computeDocStructure,
  renderMarkdownToHtml,
  SAMPLE_PRESETS,
} from '../src/markdown-engine';
import { buildRichTextHtml } from '../src/clipboard-html';
import { generateDocxBytes } from '../src/docx-export';
import { isSimpleInlineFormula, latexToOmml, latexToRichHtml } from '../src/omml';

function getPreset(id: string): string {
  const found = SAMPLE_PRESETS.find((p) => p.id === id);
  if (!found) throw new Error(`Missing preset ${id}`);
  return found.markdown;
}

describe('Cross-browser math, currency, OMML vector, and Google Docs fixes', () => {
  it('strips KaTeX <annotation> and <semantics> so Gecko never renders duplicate raw LaTeX', () => {
    for (const id of ['business-report', 'university-paper', 'math-homework']) {
      const html = renderMarkdownToHtml(getPreset(id));
      expect(html, `${id} should not contain <annotation`).not.toMatch(/<annotation\b/i);
      expect(html, `${id} should not contain <semantics`).not.toMatch(/<\/?semantics\b/i);
      expect(html, `${id} should not leak raw TeX commands`).not.toMatch(
        /\\(?:text\{Margin\}|frac\{|begin\{pmatrix\}|det\(A\)|infty)/
      );
    }
  });

  it('parses math numbers ($6$, $5$, $0$, $-5$) while preserving currency amounts', () => {
    const sample =
      'Price is $100 and $200. Also $1,420,000, $100,$200, $100/$200, and $2.93M. Math: $6$, $5$, $0$, $-5$.';
    const html = renderMarkdownToHtml(sample);
    expect(html).toContain('$100');
    expect(html).toContain('$200');
    expect(html).toContain('$1,420,000');
    expect(html).toContain('$100,$200');
    expect(html).toContain('$100/$200');
    expect(html).toContain('$2.93M');
    expect(html).not.toContain('$6$');
    expect(html).not.toContain('$5$');
    expect(html).not.toContain('$0$');
    expect(html).not.toContain('$-5$');
    expect((html.match(/class="md-math-inline"/g) || []).length).toBe(4);

    const mathHomework = getPreset('math-homework');
    expect(computeDocStructure(mathHomework).equations).toBe(13);
  });

  it('exports A\\vec{v} as valid OOXML <m:acc> (never Avecv) and pmatrix cleanly in .docx', () => {
    const omml = latexToOmml('A\\vec{v}', false);
    expect(omml).toContain('<m:acc>');
    expect(omml).toContain('&#x20D7;');
    expect(omml).not.toContain('Avecv');

    const mathHomework = getPreset('math-homework');
    const docxBytes = generateDocxBytes(mathHomework, {
      title: 'Math Homework',
      docFont: 'arial',
      fontSizePt: 11,
      pageSize: 'a4',
      pageMargin: 'normal',
      lineSpacing: '1.15',
    });
    const files = unzipSync(docxBytes);
    const docXml = strFromU8(files['word/document.xml']);
    expect(docXml).toContain('<m:acc>');
    expect(docXml).toContain('&#x20D7;');
    expect(docXml).not.toContain('Avecv');
    expect(docXml).not.toContain('beginpmatrix');
    expect(docXml).not.toContain('\\qquad');
    expect(docXml).not.toContain('$6$');
    expect(docXml).not.toContain('$5$');
    // Matrices now emit native editable ECMA-376 OMML (<m:d><m:dPr>...<m:m>...)
    expect(docXml).toContain('<m:d><m:dPr><m:begChr m:val="("/><m:endChr m:val=")"/><m:grow m:val="1"/></m:dPr><m:e><m:m>');
    expect(docXml).toContain('<m:mcPr><m:count m:val="2"/><m:mcJc m:val="center"/></m:mcPr>');
    expect(docXml).not.toContain('\\begin{pmatrix}');
  });

  it('handles A\\vec{v}, pmatrix, numeric math, and inline vertical-align in Google Docs HTML', () => {
    expect(isSimpleInlineFormula('A\\vec{v}')).toBe(false);
    expect(isSimpleInlineFormula('A = \\begin{pmatrix} 3 & 1 \\\\ 0 & 2 \\end{pmatrix}')).toBe(false);
    expect(latexToRichHtml('A\\vec{v}', false).plain).toBe('Av\u20D7');
    expect(latexToRichHtml('A = \\begin{pmatrix} 3 & 1 \\\\ 0 & 2 \\end{pmatrix}', true).plain).toBe(
      'A = (3, 1; 0, 2)'
    );

    const { html, plainText } = buildRichTextHtml(getPreset('math-homework'), {
      docFont: 'arial',
      fontSizePt: 11,
      formulaPngRenderer: (tex, displayMode) => ({
        dataUrl:
          'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7Z0xQAAAAASUVORK5CYII=',
        cssWidth: displayMode ? 220 : 24,
        cssHeight: displayMode ? 58 : 22,
        baselineOffsetPx: 5,
        alt: tex.trim(),
      }),
    });
    expect(plainText).not.toContain('Avecv');
    expect(plainText).not.toContain('beginpmatrix');
    expect(html).not.toContain('Avecv');
    expect(html).not.toContain('beginpmatrix');
    expect(html).not.toContain('$6$');
    expect(html).not.toContain('$5$');
    expect(html).toContain('vertical-align: -5px;');
  });
});
