import { describe, it, expect } from 'vitest';
import { unzipSync, strFromU8 } from 'fflate';
import { generateDocxBytes, latexToOmml } from '../src/docx-export';
import { OFFICE_FONTS, type DocFont } from '../src/storage';
import { DEMO_MERGE_CHAPTERS, mergeMarkdownFiles } from '../src/merge';
import {
  computeDocxImageDimensions,
  dataUrlToUint8Array,
  extractMermaidBlocks,
} from '../src/lib/mediaExport';

describe('DOCX OOXML Export, Word OMML Math & Multi-File Merge', () => {
  it('converts LaTeX formulas into native Word OMML (<m:oMath> and <m:oMathPara>) with Cambria Math', () => {
    const inlineOmml = latexToOmml('\\alpha_i + x^2 \\approx \\sqrt{y} \\times \\pi', false);
    expect(inlineOmml).toContain('<m:oMath>');
    expect(inlineOmml).not.toContain('<m:oMathPara>');
    expect(inlineOmml).toContain('Cambria Math');
    expect(inlineOmml).toContain('<m:sSub>');
    expect(inlineOmml).toContain('<m:sSup>');
    expect(inlineOmml).toContain('<m:rad>');
    expect(inlineOmml).toContain('α');
    expect(inlineOmml).toContain('≈');
    expect(inlineOmml).toContain('×');
    expect(inlineOmml).toContain('π');

    const blockOmml = latexToOmml(
      'T = \\frac{N}{t_{\\text{parse}} + t_{\\text{sanitize}}} \\le \\sum_{k=1}^{\\infty} \\Delta_k \\text{ tokens/s}',
      true
    );
    expect(blockOmml).toContain('<m:oMathPara><m:oMathParaPr><m:jc m:val="centerGroup"/></m:oMathParaPr><m:oMath>');
    expect(blockOmml).toContain('<m:f><m:fPr/><m:num>');
    expect(blockOmml).toContain('<m:den>');
    expect(blockOmml).toContain('<m:sSubSup>');
    expect(blockOmml).toContain('≤');
    expect(blockOmml).toContain('∑');
    expect(blockOmml).toContain('∞');
    expect(blockOmml).toContain('Δ');
    expect(blockOmml).toContain(' tokens/s');
  });

  it('generates OOXML .docx respecting 5 formats, Word/Docs margins, headers, page numbers, 10 fonts & OMML', () => {
    const md =
      '# Project Spec\n\n> [!TIP]\n> ==Key takeaway== for engineering.\n\n' +
      'Inline energy $E = mc^2$ and **bold**, *italic*, [Link](https://example.com).\n\n' +
      '$$\\frac{a + b}{\\sqrt{c}} \\neq \\pm \\int f(x)$$\n\n' +
      '<!-- pagebreak -->\n\n' +
      '| Left | Center | Right |\n|:---|:---:|---:|\n| Alpha | Beta | Gamma |\n';

    const bytesA4 = generateDocxBytes(md, {
      title: 'Combined Brief',
      docFont: 'calibri',
      fontSizePt: 11,
      pageSize: 'a4',
      pageMargin: 'wide',
      lineSpacing: '1.5',
    });

    const entriesA4 = unzipSync(bytesA4);
    expect(entriesA4['word/header1.xml']).toBeUndefined();
    expect(entriesA4['word/footer1.xml']).toBeUndefined();

    const docXmlA4 = strFromU8(entriesA4['word/document.xml']);
    expect(docXmlA4).toContain('xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"');
    expect(docXmlA4).toContain('<w:pgSz w:w="11906" w:h="16838"/>');
    expect(docXmlA4).toContain('<w:pgMar w:top="1440" w:right="2880" w:bottom="1440" w:left="2880"/>');
    expect(docXmlA4).toContain('<w:highlight w:val="yellow"/>');
    expect(docXmlA4).toContain('<w:jc w:val="center"/>');
    expect(docXmlA4).toContain('<w:jc w:val="right"/>');
    expect(docXmlA4).toContain('<m:oMath>');
    expect(docXmlA4).toContain('<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="120" w:after="160"/></w:pPr><m:oMathPara>');
    expect(docXmlA4).not.toMatch(/<w:r>(?:(?!<\/w:r>).)*<m:oMath/);
    expect(docXmlA4).not.toContain('$$');
    expect(docXmlA4).toContain('<w:br w:type="page"/>');
    expect(docXmlA4).toContain('w:line="360"');

    const settingsXml = strFromU8(entriesA4['word/settings.xml']);
    expect(settingsXml).toContain('<m:mathPr>');
    expect(settingsXml).toContain('<m:mathFont m:val="Cambria Math"/>');
    expect(strFromU8(entriesA4['word/_rels/document.xml.rels'])).toContain('Target="settings.xml"');
    expect(strFromU8(entriesA4['[Content_Types].xml'])).toContain('/word/settings.xml');

    const stylesXmlA4 = strFromU8(entriesA4['word/styles.xml']);
    expect(stylesXmlA4).toContain('Calibri');
    expect(stylesXmlA4).toContain('w:val="22"');

    const bytesLegal = generateDocxBytes(md, {
      docFont: 'times',
      fontSizePt: 14,
      pageSize: 'legal',
      pageMargin: 'narrow',
      lineSpacing: '2.0',
      headerText: 'Top Header',
      footerText: 'Bottom Footer',
    });
    const entriesLegal = unzipSync(bytesLegal);
    const docXmlLegal = strFromU8(entriesLegal['word/document.xml']);
    expect(docXmlLegal).toContain('<w:pgSz w:w="12240" w:h="20160"/>');
    expect(docXmlLegal).toContain('<w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720"/>');
    expect(docXmlLegal).toContain('w:line="480"');
    const stylesXmlLegal = strFromU8(entriesLegal['word/styles.xml']);
    expect(stylesXmlLegal).toContain('Times New Roman');
    expect(stylesXmlLegal).toContain('w:val="28"');
    expect(strFromU8(entriesLegal['word/header1.xml'])).toContain('Top Header');
    expect(strFromU8(entriesLegal['word/footer1.xml'])).toContain('Bottom Footer');

    const bytesLetter = generateDocxBytes('# Simple\n\nBody paragraph.', {
      docFont: 'garamond',
      pageSize: 'letter',
      pageMargin: 'normal',
      lineSpacing: '1.15',
    });
    const entriesLetter = unzipSync(bytesLetter);
    const docXmlLetter = strFromU8(entriesLetter['word/document.xml']);
    expect(docXmlLetter).toContain('<w:pgSz w:w="12240" w:h="15840"/>');
    expect(docXmlLetter).toContain('<w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>');
    expect(docXmlLetter).toContain('w:line="276"');
    const stylesXmlLetter = strFromU8(entriesLetter['word/styles.xml']);
    expect(stylesXmlLetter).toContain('Garamond');

    for (const fontKey of Object.keys(OFFICE_FONTS) as DocFont[]) {
      const sample = generateDocxBytes('# Font check', { docFont: fontKey });
      const sampleStyles = strFromU8(unzipSync(sample)['word/styles.xml']);
      expect(sampleStyles).toContain(OFFICE_FONTS[fontKey].docxName);
    }

    const bytesA5 = generateDocxBytes('Report :chatgpt-content-reference{index="1"} [File](sandbox:/tmp/a.pdf)', {
      pageSize: 'a5',
    });
    const docXmlA5 = strFromU8(unzipSync(bytesA5)['word/document.xml']);
    expect(docXmlA5).toContain('<w:pgSz w:w="8391" w:h="11906"/>');
    expect(docXmlA5).not.toContain('chatgpt-content-reference');
    expect(docXmlA5).not.toContain('sandbox:/tmp/a.pdf');
    expect(docXmlA5).toContain('File');

    const docXmlBorderless = strFromU8(
      unzipSync(
        generateDocxBytes('# Borderless Check', {
          pageSize: 'a5',
          pageMargin: 'none',
          showDocTitleHeader: true,
          showPageNumbers: true,
        })
      )['word/document.xml']
    );
    expect(docXmlBorderless).toContain('<w:pgMar w:top="0" w:right="0" w:bottom="0" w:left="0"/>');

    const toggleEntries = unzipSync(
      generateDocxBytes('# Derived Title Header\n\nBody text.', {
        filename: 'brief.md',
        showDocTitleHeader: true,
        showPageNumbers: true,
      })
    );
    const hdrText = strFromU8(toggleEntries['word/header1.xml']);
    const ftrText = strFromU8(toggleEntries['word/footer1.xml']);
    expect(hdrText).toContain('Derived Title Header');
    expect(ftrText).toContain(' PAGE ');
    expect(ftrText).toContain(' NUMPAGES ');

    const disabledEntries = unzipSync(
      generateDocxBytes('# Disabled Running Sections', {
        headerText: 'Should be omitted',
        footerText: 'Should also be omitted',
        showDocTitleHeader: false,
        showPageNumbers: false,
      })
    );
    expect(disabledEntries['word/header1.xml']).toBeUndefined();
    expect(disabledEntries['word/footer1.xml']).toBeUndefined();

    const docXmlA3Landscape = strFromU8(
      unzipSync(
        generateDocxBytes(
          '# Navy Tech Spec\n\n[Spec Link](https://example.com)\n\nDeepSeek inline \\(\\beta^2\\) and block:\n\n\\[\n\\frac{x}{y} \\approx \\sum_{i=1}^{n} z_i\n\\]',
          { pageSize: 'a3', orientation: 'landscape', lineSpacing: '1.45', docAccent: 'navy' }
        )
      )['word/document.xml']
    );
    expect(docXmlA3Landscape).toContain('<w:pgSz w:w="23811" w:h="16838" w:orient="landscape"/>');
    expect(docXmlA3Landscape).toContain('w:line="348"');
    expect(docXmlA3Landscape).toContain('<m:oMath>');
    expect(docXmlA3Landscape).toContain('<m:oMathPara>');
    expect(docXmlA3Landscape).toContain('β');
    expect(docXmlA3Landscape).not.toContain('\\[');

    const navyStyles = strFromU8(
      unzipSync(
        generateDocxBytes('# Accent Test', { docAccent: 'navy' })
      )['word/styles.xml']
    );
    expect(navyStyles).toContain('<w:color w:val="4F46E5"/>');

    const emeraldStyles = strFromU8(
      unzipSync(
        generateDocxBytes('# Accent Test', { docAccent: 'emerald' })
      )['word/styles.xml']
    );
    expect(emeraldStyles).toContain('<w:color w:val="059669"/>');
  });

  it('merges demo chapters and multiple Markdown files with optional page breaks', () => {
    expect(DEMO_MERGE_CHAPTERS.length).toBe(2);
    const merged = mergeMarkdownFiles(DEMO_MERGE_CHAPTERS, {
      documentTitle: 'Master Spec',
      headerText: 'Top Header',
      footerText: 'Bottom Footer',
      includeFileHeadings: true,
      insertDivider: true,
      pageBreakBetweenFiles: true,
    });

    expect(merged.fileCount).toBe(2);
    expect(merged.markdown).toContain('# Master Spec');
    expect(merged.markdown).toContain('## 01-executive-summary');
    expect(merged.markdown).toContain('## 02-architecture-specs');
    expect(merged.markdown).toContain('<!-- pagebreak -->');
  });

  it('caps DOCX embedded image dimensions to 155 mm printable width and embeds Mermaid/image PNGs in word/media/', () => {
    const wide = computeDocxImageDimensions(1200, 600, 155);
    expect(wide.widthMm).toBe(155);
    expect(wide.heightMm).toBeCloseTo(77.5, 1);
    expect(wide.cxEmu).toBe(155 * 36000);
    expect(wide.cyEmu).toBe(Math.round(77.5 * 36000));

    const small = computeDocxImageDimensions(200, 100, 155);
    expect(small.widthMm).toBeLessThan(60);

    const png1x1Base64 =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7Z0xQAAAAASUVORK5CYII=';
    const pngBytes = dataUrlToUint8Array(png1x1Base64);
    expect(pngBytes.length).toBeGreaterThan(20);

    const mdWithMedia = [
      '# Architecture Spec',
      '',
      '```mermaid',
      'flowchart LR',
      '  A --> B',
      '```',
      '',
      'Inline diagram image: ![Logo](https://example.com/logo.png)',
    ].join('\n');

    expect(extractMermaidBlocks(mdWithMedia)).toEqual(['flowchart LR\n  A --> B']);

    const bytes = generateDocxBytes(mdWithMedia, {
      pageSize: 'a4',
      pageMargin: 'normal',
      preRenderedMedia: {
        mermaidPngs: new Map([
          [
            0,
            {
              dataUrl: png1x1Base64,
              pngBytes,
              widthPx: 900,
              heightPx: 450,
              cssWidthPx: 600,
              cssHeightPx: 300,
              alt: 'Mermaid Diagram 1',
            },
          ],
        ]),
        imagePngs: new Map([
          [
            'https://example.com/logo.png',
            {
              dataUrl: png1x1Base64,
              pngBytes,
              widthPx: 320,
              heightPx: 160,
              cssWidthPx: 320,
              cssHeightPx: 160,
              alt: 'Logo',
            },
          ],
        ]),
      },
    });

    const entries = unzipSync(bytes);
    expect(entries['word/media/image1.png']).toBeDefined();
    expect(entries['word/media/image2.png']).toBeDefined();
    const docXml = strFromU8(entries['word/document.xml']);
    expect(docXml).toContain('xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"');
    expect(docXml).toContain('<w:drawing>');
    expect(docXml).toContain('cx="5580000"'); // 155 mm * 36000 EMU
    const relsXml = strFromU8(entries['word/_rels/document.xml.rels']);
    expect(relsXml).toContain('Target="media/image1.png"');
    expect(relsXml).toContain('Target="media/image2.png"');
    const typesXml = strFromU8(entries['[Content_Types].xml']);
    expect(typesXml).toContain('Extension="png"');
  });
});
