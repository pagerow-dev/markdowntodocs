import { marked, type Token, type Tokens } from 'marked';
import { zipSync, strToU8 } from 'fflate';
import {
  detectUnsupportedWordEquations,
  isUnsupportedWordEquation,
  latexToOmml,
} from './omml';
import { cleanAiArtifacts } from './ai-cleaner';
import {
  computeDocxImageDimensions,
  prepareDocumentMediaForExport,
  type PreparedDocumentMedia,
  type RasterizedMedia,
} from './lib/mediaExport';
import { computeProportionalColumnWidths } from './lib/tableLayout';
import {
  DOC_ACCENTS,
  getEffectivePageMm,
  getMarginBoxMm,
  OFFICE_FONTS,
  PAGE_MARGINS,
  PAGE_SIZES,
  type DocAccent,
  type DocFont,
  type FontSizePt,
  type LineSpacingOption,
  type MarginBox,
  type PageMargin,
  type PageOrientation,
  type PageSizeOption,
} from './storage';

export { latexToOmml, detectUnsupportedWordEquations, isUnsupportedWordEquation };

export interface DocxExportOptions {
  title?: string;
  headerText?: string;
  footerText?: string;
  showDocTitleHeader?: boolean;
  showPageNumbers?: boolean;
  filename?: string;
  docFont?: DocFont;
  fontSizePt?: FontSizePt;
  pageSize?: PageSizeOption;
  orientation?: PageOrientation;
  pageMargin?: PageMargin;
  lineSpacing?: LineSpacingOption;
  docAccent?: DocAccent;
  compactTables?: boolean;
  preRenderedMedia?: Partial<PreparedDocumentMedia>;
}

interface TextRunStyle {
  bold?: boolean;
  italic?: boolean;
  strike?: boolean;
  code?: boolean;
  highlight?: boolean;
  color?: string;
  szHalfPt?: number;
}

interface RelEntry {
  id: string;
  type: 'hyperlink' | 'image';
  target: string;
}

interface MediaBuildState {
  mermaidIndex: number;
  mediaFiles: Array<{ path: string; bytes: Uint8Array }>;
  docPrCounter: number;
  maxWidthMm: number;
  printableTwips: number;
  preRenderedMedia?: Partial<PreparedDocumentMedia>;
}

interface ExtractedDocxMath {
  token: string;
  tex: string;
  displayMode: boolean;
}

function escXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function preprocessDocxMarkdown(markdown: string): {
  text: string;
  mathMap: Map<string, ExtractedDocxMath>;
} {
  const mathMap = new Map<string, ExtractedDocxMath>();
  let counter = 0;

  const codePattern = /(^```[\s\S]*?^```|^~~~[\s\S]*?^~~~|`[^`\n]+`)/gm;
  const segments: string[] = [];
  let lastIndex = 0;

  for (const match of markdown.matchAll(codePattern)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      segments.push(replaceInProse(markdown.slice(lastIndex, idx)));
    }
    segments.push(match[0]);
    lastIndex = idx + match[0].length;
  }
  if (lastIndex < markdown.length) {
    segments.push(replaceInProse(markdown.slice(lastIndex)));
  }

  return { text: segments.join(''), mathMap };

  function replaceInProse(chunk: string): string {
    let out = chunk.replace(/\$\$([\s\S]+?)\$\$/g, (_m, expr: string) => {
      const token = `@@DOCX_MATH_BLOCK_${counter++}@@`;
      mathMap.set(token, { token, tex: expr.trim(), displayMode: true });
      return `\n\n${token}\n\n`;
    });

    out = out.replace(/\\\[([\s\S]+?)\\\]/g, (_m, expr: string) => {
      const token = `@@DOCX_MATH_BLOCK_${counter++}@@`;
      mathMap.set(token, { token, tex: expr.trim(), displayMode: true });
      return `\n\n${token}\n\n`;
    });

    out = out.replace(/\\\(([^\n]+?)\\\)/g, (_m, expr: string) => {
      const token = `@@DOCX_MATH_INLINE_${counter++}@@`;
      mathMap.set(token, { token, tex: expr.trim(), displayMode: false });
      return token;
    });

    out = out.replace(
      /(^|[^\\$\d])\$([^\s$][^$\n]*?[^\s$]|[^\s$])\$(?![\dA-Za-z])/g,
      (full, prefix: string, expr: string) => {
        const trimmed = expr.trim();
        if (
          /^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(trimmed) ||
          /^\d[\d,.\s]*[,\s]$/.test(expr) ||
          /^\d+\s+and\s+/i.test(trimmed) ||
          /^\d+\s*[–-]\s*\$/.test(trimmed)
        ) {
          return full;
        }
        const token = `@@DOCX_MATH_INLINE_${counter++}@@`;
        mathMap.set(token, { token, tex: trimmed, displayMode: false });
        return `${prefix}${token}`;
      }
    );

    return out;
  }
}

function buildRunXml(text: string, style: TextRunStyle = {}): string {
  const props: string[] = [];
  if (style.bold) props.push('<w:b/>');
  if (style.italic) props.push('<w:i/>');
  if (style.strike) props.push('<w:strike/>');
  if (style.code) {
    props.push('<w:rFonts w:ascii="Courier New" w:hAnsi="Courier New" w:cs="Courier New"/>');
    props.push('<w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/>');
    props.push('<w:sz w:val="20"/>');
  }
  if (style.highlight) {
    props.push('<w:highlight w:val="yellow"/>');
  }
  if (style.color) {
    props.push(`<w:color w:val="${style.color}"/>`);
  }
  if (style.szHalfPt) {
    props.push(`<w:sz w:val="${style.szHalfPt}"/>`);
  }
  const rPr = props.length ? `<w:rPr>${props.join('')}</w:rPr>` : '';
  return `<w:r>${rPr}<w:t xml:space="preserve">${escXml(text)}</w:t></w:r>`;
}

function buildProseWithHighlightsAndMath(
  text: string,
  style: TextRunStyle,
  mathMap: Map<string, ExtractedDocxMath>
): string {
  const tokenSplit = text.split(/(@@DOCX_MATH_(?:INLINE|BLOCK)_\d+@@|==[^=\n]+?==)/g);
  let xml = '';
  for (const part of tokenSplit) {
    if (!part) continue;
    const found = mathMap.get(part);
    if (found) {
      if (isUnsupportedWordEquation(found.tex)) {
        xml += buildRunXml(found.tex, { ...style, code: true });
      } else {
        xml += latexToOmml(found.tex, false);
      }
    } else if (part.startsWith('==') && part.endsWith('==') && part.length > 4) {
      xml += buildRunXml(part.slice(2, -2), { ...style, highlight: true });
    } else {
      xml += buildRunXml(part, style);
    }
  }
  return xml;
}

function addImageRunXml(
  media: RasterizedMedia,
  rels: RelEntry[],
  mediaState: MediaBuildState
): string {
  const imageNum = mediaState.mediaFiles.length + 1;
  const target = `media/image${imageNum}.png`;
  const relId = `rId${rels.length + 10}`;
  const docPrId = ++mediaState.docPrCounter;
  const dims = computeDocxImageDimensions(media.widthPx, media.heightPx, mediaState.maxWidthMm);

  mediaState.mediaFiles.push({ path: `word/${target}`, bytes: media.pngBytes });
  rels.push({ id: relId, type: 'image', target });

  const nameAttr = escXml(media.alt || `Image ${imageNum}`);
  return (
    `<w:r><w:drawing>` +
    `<wp:inline distT="0" distB="0" distL="0" distR="0">` +
    `<wp:extent cx="${dims.cxEmu}" cy="${dims.cyEmu}"/>` +
    `<wp:effectExtent l="0" t="0" r="0" b="0"/>` +
    `<wp:docPr id="${docPrId}" name="${nameAttr}" descr="${nameAttr}"/>` +
    `<wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr>` +
    `<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">` +
    `<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
    `<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
    `<pic:nvPicPr><pic:cNvPr id="${docPrId}" name="${nameAttr}"/><pic:cNvPicPr/></pic:nvPicPr>` +
    `<pic:blipFill><a:blip r:embed="${relId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
    `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${dims.cxEmu}" cy="${dims.cyEmu}"/></a:xfrm>` +
    `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
    `</pic:pic></a:graphicData></a:graphic>` +
    `</wp:inline></w:drawing></w:r>`
  );
}

function renderInlineTokens(
  tokens: Token[] | undefined,
  style: TextRunStyle,
  rels: RelEntry[],
  mathMap: Map<string, ExtractedDocxMath>,
  accentDocxHex = '111827',
  mediaState?: MediaBuildState
): string {
  if (!tokens || tokens.length === 0) return '';
  let xml = '';

  for (const token of tokens) {
    switch (token.type) {
      case 'text': {
        const t = token as Tokens.Text;
        if (t.tokens && t.tokens.length > 0) {
          xml += renderInlineTokens(t.tokens, style, rels, mathMap, accentDocxHex, mediaState);
        } else {
          xml += buildProseWithHighlightsAndMath(t.text, style, mathMap);
        }
        break;
      }
      case 'strong': {
        const t = token as Tokens.Strong;
        xml += renderInlineTokens(t.tokens, { ...style, bold: true }, rels, mathMap, accentDocxHex, mediaState);
        break;
      }
      case 'em': {
        const t = token as Tokens.Em;
        xml += renderInlineTokens(t.tokens, { ...style, italic: true }, rels, mathMap, accentDocxHex, mediaState);
        break;
      }
      case 'del': {
        const t = token as Tokens.Del;
        xml += renderInlineTokens(t.tokens, { ...style, strike: true }, rels, mathMap, accentDocxHex, mediaState);
        break;
      }
      case 'codespan': {
        const t = token as Tokens.Codespan;
        xml += buildRunXml(t.text, { ...style, code: true });
        break;
      }
      case 'br': {
        xml += '<w:r><w:br/></w:r>';
        break;
      }
      case 'link': {
        const t = token as Tokens.Link;
        const relId = `rId${rels.length + 10}`;
        rels.push({ id: relId, type: 'hyperlink', target: t.href });
        const inner =
          renderInlineTokens(t.tokens, { ...style, color: accentDocxHex }, rels, mathMap, accentDocxHex, mediaState) ||
          buildRunXml(t.text || t.href, { ...style, color: accentDocxHex });
        xml += `<w:hyperlink r:id="${relId}">${inner}</w:hyperlink>`;
        break;
      }
      case 'image': {
        const t = token as Tokens.Image;
        const imgMedia = mediaState?.preRenderedMedia?.imagePngs?.get(t.href);
        if (imgMedia && mediaState) {
          xml += addImageRunXml(
            { ...imgMedia, alt: t.text || imgMedia.alt },
            rels,
            mediaState
          );
        } else {
          xml += buildRunXml(t.text ? `[Image: ${t.text}]` : '[Image]', {
            ...style,
            italic: true,
            color: '64748B',
          });
        }
        break;
      }
      case 'escape': {
        const t = token as Tokens.Escape;
        xml += buildRunXml(t.text, style);
        break;
      }
      default: {
        if ('text' in token && typeof token.text === 'string') {
          xml += buildProseWithHighlightsAndMath(token.text, style, mathMap);
        }
        break;
      }
    }
  }
  return xml;
}

function buildParagraph(runsXml: string, pPrInner = ''): string {
  const pPr = pPrInner ? `<w:pPr>${pPrInner}</w:pPr>` : '';
  return `<w:p>${pPr}${runsXml}</w:p>`;
}

function renderListTokens(
  list: Tokens.List,
  level: number,
  rels: RelEntry[],
  mathMap: Map<string, ExtractedDocxMath>,
  accentDocxHex: string
): string {
  let xml = '';
  const numId = list.ordered ? '2' : '1';
  const clampedLevel = Math.min(level, 4);

  for (const item of list.items) {
    const prefix = item.task ? (item.checked ? '☑ ' : '☐ ') : '';
    const inlineParts: Token[] = [];
    const nestedLists: Tokens.List[] = [];

    for (const sub of item.tokens) {
      if (sub.type === 'list') {
        nestedLists.push(sub as Tokens.List);
      } else if (sub.type === 'text' || sub.type === 'paragraph') {
        const t = sub as Tokens.Text | Tokens.Paragraph;
        if (t.tokens) {
          inlineParts.push(...t.tokens);
        } else if (t.text) {
          inlineParts.push({ type: 'text', raw: t.text, text: t.text } as Tokens.Text);
        }
      } else if ('text' in sub && typeof sub.text === 'string') {
        inlineParts.push({ type: 'text', raw: sub.text, text: sub.text } as Tokens.Text);
      }
    }

    const runs =
      (prefix ? buildRunXml(prefix) : '') +
      renderInlineTokens(inlineParts, {}, rels, mathMap, accentDocxHex);
    const pPr = item.task
      ? `<w:ind w:left="${360 * (clampedLevel + 1)}"/><w:spacing w:after="80"/>`
      : `<w:numPr><w:ilvl w:val="${clampedLevel}"/><w:numId w:val="${numId}"/></w:numPr><w:spacing w:after="80"/>`;
    xml += buildParagraph(runs, pPr);

    for (const nested of nestedLists) {
      xml += renderListTokens(nested, level + 1, rels, mathMap, accentDocxHex);
    }
  }

  return xml;
}

function mapAlignToJc(align: 'center' | 'left' | 'right' | null | undefined): string {
  if (align === 'center') return '<w:jc w:val="center"/>';
  if (align === 'right') return '<w:jc w:val="right"/>';
  return '<w:jc w:val="left"/>';
}

let compactTablesActive = false;

function renderTableToken(
  table: Tokens.Table,
  rels: RelEntry[],
  mathMap: Map<string, ExtractedDocxMath>,
  accentDocxHex: string,
  printableTwips = 9000
): string {
  const headerTexts = table.header.map((c) => c.text ?? '');
  const rowTexts = table.rows.map((r) => r.map((c) => c.text ?? ''));
  const layout = computeProportionalColumnWidths(headerTexts, rowTexts, printableTwips);
  const gridCols = layout.twips.map((w) => `<w:gridCol w:w="${w}"/>`).join('');

  const borderXml =
    '<w:tblBorders>' +
    '<w:top w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>' +
    '<w:left w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>' +
    '<w:bottom w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>' +
    '<w:right w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>' +
    '<w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>' +
    '<w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>' +
    '</w:tblBorders>';

  const cellMargins =
    '<w:tblLayout w:type="fixed"/>' +
    (compactTablesActive
      ? '<w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="90" w:type="dxa"/>' +
        '<w:bottom w:w="60" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar>'
      : '<w:tblCellMar><w:top w:w="100" w:type="dxa"/><w:left w:w="140" w:type="dxa"/>' +
        '<w:bottom w:w="100" w:type="dxa"/><w:right w:w="140" w:type="dxa"/></w:tblCellMar>');

  const headerCells = table.header
    .map((cell, idx) => {
      const colW = layout.twips[idx] ?? Math.floor(printableTwips / Math.max(1, table.header.length));
      const noWrap = layout.compactCols[idx] ? '<w:noWrap/>' : '';
      const runs = renderInlineTokens(cell.tokens, { bold: true }, rels, mathMap, accentDocxHex);
      const jc = mapAlignToJc(table.align?.[idx]);
      return `<w:tc><w:tcPr><w:tcW w:w="${colW}" w:type="dxa"/>${noWrap}<w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/></w:tcPr>${buildParagraph(runs, `${jc}<w:spacing w:after="0"/>`)}</w:tc>`;
    })
    .join('');
  const headerRow = `<w:tr><w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>${headerCells}</w:tr>`;

  const bodyRows = table.rows
    .map((row) => {
      const cells = row
        .map((cell, idx) => {
          const colW = layout.twips[idx] ?? Math.floor(printableTwips / Math.max(1, table.header.length));
          const noWrap = layout.compactCols[idx] ? '<w:noWrap/>' : '';
          const runs = renderInlineTokens(cell.tokens, {}, rels, mathMap, accentDocxHex);
          const jc = mapAlignToJc(table.align?.[idx]);
          return `<w:tc><w:tcPr><w:tcW w:w="${colW}" w:type="dxa"/>${noWrap}</w:tcPr>${buildParagraph(runs, `${jc}<w:spacing w:after="0"/>`)}</w:tc>`;
        })
        .join('');
      return `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cells}</w:tr>`;
    })
    .join('');

  return (
    `<w:tbl><w:tblPr><w:tblW w:w="${printableTwips}" w:type="dxa"/>${borderXml}${cellMargins}</w:tblPr>` +
    `<w:tblGrid>${gridCols}</w:tblGrid>${headerRow}${bodyRows}</w:tbl>` +
    '<w:p><w:pPr><w:spacing w:after="120"/></w:pPr></w:p>'
  );
}

function getLineTwips(lineSpacing: LineSpacingOption): number {
  const num = Number(lineSpacing);
  return Number.isFinite(num) && num > 0 ? Math.round(num * 240) : 276;
}

function renderBlockTokens(
  tokens: Token[],
  rels: RelEntry[],
  mathMap: Map<string, ExtractedDocxMath>,
  lineSpacing: LineSpacingOption,
  accentDocxHex: string,
  mediaState: MediaBuildState
): string {
  let xml = '';
  const lineVal = getLineTwips(lineSpacing);
  const bodySpacing = `<w:spacing w:after="140" w:line="${lineVal}" w:lineRule="auto"/>`;

  for (const token of tokens) {
    switch (token.type) {
      case 'heading': {
        const h = token as Tokens.Heading;
        const depth = Math.min(Math.max(h.depth, 1), 6);
        const runs = renderInlineTokens(h.tokens, {}, rels, mathMap, accentDocxHex, mediaState);
        xml += buildParagraph(
          runs,
          `<w:pStyle w:val="Heading${depth}"/><w:keepNext/><w:spacing w:before="220" w:after="100"/>`
        );
        break;
      }
      case 'paragraph': {
        const p = token as Tokens.Paragraph;
        const trimmed = p.text.trim();
        const blockMath = mathMap.get(trimmed);
        if (blockMath && blockMath.displayMode) {
          const content = isUnsupportedWordEquation(blockMath.tex)
            ? buildRunXml(blockMath.tex, { code: true })
            : latexToOmml(blockMath.tex, true);
          xml += buildParagraph(
            content,
            '<w:jc w:val="center"/><w:spacing w:before="120" w:after="160"/>'
          );
          break;
        }
        const runs = renderInlineTokens(p.tokens, {}, rels, mathMap, accentDocxHex, mediaState);
        xml += buildParagraph(runs, bodySpacing);
        break;
      }
      case 'code': {
        const c = token as Tokens.Code;
        if (c.lang?.trim().toLowerCase() === 'mermaid') {
          const mIdx = mediaState.mermaidIndex++;
          const mMedia = mediaState.preRenderedMedia?.mermaidPngs?.get(mIdx);
          if (mMedia) {
            xml += buildParagraph(
              addImageRunXml(mMedia, rels, mediaState),
              '<w:jc w:val="center"/><w:spacing w:before="120" w:after="160"/>'
            );
            break;
          }
        }
        const lines = c.text.split('\n');
        for (const line of lines) {
          xml += buildParagraph(
            buildRunXml(line || ' ', { code: true }),
            '<w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/><w:ind w:left="200" w:right="200"/><w:spacing w:after="20"/>'
          );
        }
        xml += buildParagraph('', '<w:spacing w:after="100"/>');
        break;
      }
      case 'blockquote': {
        const b = token as Tokens.Blockquote;
        const subTokens = b.tokens || [];
        const calloutMatch = b.text.match(/^\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION)\]\s*/i);
        const calloutType = calloutMatch ? calloutMatch[1].toUpperCase() : null;
        const borderColor = calloutType === 'WARNING' || calloutType === 'CAUTION' ? 'B45309' : accentDocxHex;
        const cleanedText = calloutType
          ? b.text.replace(/^\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION)\]\s*/i, '')
          : b.text;

        let innerRuns = '';
        if (calloutType) {
          innerRuns += buildRunXml(`${calloutType}: `, { bold: true, color: borderColor });
          innerRuns += buildProseWithHighlightsAndMath(cleanedText, { color: '1E293B' }, mathMap);
        } else {
          innerRuns =
            subTokens
              .map((sub) =>
                'tokens' in sub && sub.tokens
                  ? renderInlineTokens(sub.tokens, { italic: true, color: '475569' }, rels, mathMap, accentDocxHex)
                  : ''
              )
              .join('') ||
            buildProseWithHighlightsAndMath(b.text, { italic: true, color: '475569' }, mathMap);
        }

        xml += buildParagraph(
          innerRuns,
          `<w:pBdr><w:left w:val="single" w:sz="18" w:space="12" w:color="${borderColor}"/></w:pBdr><w:ind w:left="300"/><w:spacing w:after="140"/>`
        );
        break;
      }
      case 'list': {
        xml += renderListTokens(token as Tokens.List, 0, rels, mathMap, accentDocxHex);
        break;
      }
      case 'table': {
        xml += renderTableToken(
          token as Tokens.Table,
          rels,
          mathMap,
          accentDocxHex,
          mediaState.printableTwips
        );
        break;
      }
      case 'hr': {
        xml += buildParagraph(
          '',
          '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="CBD5E1"/></w:pBdr><w:spacing w:before="120" w:after="160"/>'
        );
        break;
      }
      case 'html': {
        const htmlRaw = (token as Tokens.HTML).raw.trim().toLowerCase();
        if (htmlRaw === '<!-- pagebreak -->' || htmlRaw === '<!--pagebreak-->') {
          xml += '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
        }
        break;
      }
      case 'space': {
        break;
      }
      default: {
        if ('text' in token && typeof token.text === 'string' && token.text.trim()) {
          xml += buildParagraph(buildProseWithHighlightsAndMath(token.text, {}, mathMap));
        }
        break;
      }
    }
  }

  return xml;
}

function buildStylesXml(
  docFont: DocFont,
  fontSizePt: FontSizePt,
  accentDocxHex: string
): string {
  const fontFamily = OFFICE_FONTS[docFont]?.docxName || 'Arial';
  const bodyHalfPt = fontSizePt * 2;

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="${fontFamily}" w:hAnsi="${fontFamily}" w:cs="${fontFamily}"/>
        <w:sz w:val="${bodyHalfPt}"/>
        <w:color w:val="0F172A"/>
      </w:rPr>
    </w:rPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="${Math.max(28, bodyHalfPt + 16)}"/><w:color w:val="${accentDocxHex}"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="${Math.max(24, bodyHalfPt + 10)}"/><w:color w:val="${accentDocxHex}"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="${Math.max(22, bodyHalfPt + 5)}"/><w:color w:val="${accentDocxHex}"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading4"><w:name w:val="heading 4"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="${bodyHalfPt + 2}"/><w:color w:val="1E293B"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading5"><w:name w:val="heading 5"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="${bodyHalfPt}"/><w:color w:val="334155"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading6"><w:name w:val="heading 6"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="${Math.max(16, bodyHalfPt - 2)}"/><w:color w:val="475569"/></w:rPr></w:style>
</w:styles>`;
}

const NUMBERING_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:abstractNum w:abstractNumId="0">
    <w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl>
    <w:lvl w:ilvl="1"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="◦"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="1440" w:hanging="360"/></w:pPr></w:lvl>
  </w:abstractNum>
  <w:abstractNum w:abstractNumId="1">
    <w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl>
    <w:lvl w:ilvl="1"><w:start w:val="1"/><w:numFmt w:val="lowerLetter"/><w:lvlText w:val="%2."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="1440" w:hanging="360"/></w:pPr></w:lvl>
  </w:abstractNum>
  <w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>
  <w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num>
</w:numbering>`;

function getPageDimensionsTwips(pageSize: PageSizeOption): { w: number; h: number } {
  return PAGE_SIZES[pageSize]?.docxTwips ?? PAGE_SIZES.a4.docxTwips;
}

function getPageMarginTwips(pageMargin: PageMargin): MarginBox {
  return PAGE_MARGINS[pageMargin]?.twips ?? PAGE_MARGINS.normal.twips;
}

function deriveDocTitle(options: DocxExportOptions, tokens: Token[]): string {
  if (options.title && options.title.trim()) {
    return options.title.trim();
  }
  for (const token of tokens) {
    if (token.type === 'heading' && 'text' in token && typeof token.text === 'string' && token.text.trim()) {
      return token.text.trim();
    }
  }
  if (options.filename && options.filename.trim()) {
    const cleaned = options.filename.replace(/\.(md|markdown|mdown|mkd|txt)$/i, '').trim();
    if (cleaned) return cleaned;
  }
  return 'Document';
}

function buildFieldXml(fieldName: 'PAGE' | 'NUMPAGES', color = '64748B', szHalfPt = 18): string {
  const rPr = `<w:rPr><w:color w:val="${color}"/><w:sz w:val="${szHalfPt}"/></w:rPr>`;
  return (
    `<w:r>${rPr}<w:fldChar w:fldCharType="begin"/></w:r>` +
    `<w:r>${rPr}<w:instrText xml:space="preserve"> ${fieldName} </w:instrText></w:r>` +
    `<w:r>${rPr}<w:fldChar w:fldCharType="separate"/></w:r>` +
    `<w:r>${rPr}<w:t>1</w:t></w:r>` +
    `<w:r>${rPr}<w:fldChar w:fldCharType="end"/></w:r>`
  );
}

export function generateDocxBytes(
  markdown: string,
  options: DocxExportOptions = {}
): Uint8Array {
  const rels: RelEntry[] = [];
  const docFont: DocFont = options.docFont || 'arial';
  const fontSizePt: FontSizePt = options.fontSizePt || 11;
  const pageSize: PageSizeOption = options.pageSize || 'a4';
  const pageMargin: PageMargin = options.pageMargin || 'normal';
  const lineSpacing: LineSpacingOption = options.lineSpacing || '1.15';
  const accentDocxHex = DOC_ACCENTS[options.docAccent ?? 'slate']?.docxHex ?? '111827';

  const normalized = cleanAiArtifacts(markdown.replace(/\r\n?/g, '\n'));
  const { text, mathMap } = preprocessDocxMarkdown(normalized);
  const tokens = marked.lexer(text);

  const orientation: PageOrientation = options.orientation ?? 'portrait';
  const pgSz = getPageDimensionsTwips(pageSize);
  const mar = getPageMarginTwips(pageMargin);
  const pageWidthTwips = orientation === 'landscape' ? pgSz.h : pgSz.w;
  const printableTwips = Math.max(4000, pageWidthTwips - mar.left - mar.right);
  const effMm = getEffectivePageMm(pageSize, orientation);
  const marMm = getMarginBoxMm(pageMargin);
  const printableWidthMm = Math.max(60, effMm.widthMm - marMm.left - marMm.right);
  const mediaState: MediaBuildState = {
    mermaidIndex: 0,
    mediaFiles: [],
    docPrCounter: 0,
    maxWidthMm: Math.min(155, printableWidthMm),
    printableTwips,
    preRenderedMedia: options.preRenderedMedia,
  };

  let bodyXml = '';
  if (options.title && options.title.trim()) {
    bodyXml += buildParagraph(
      buildRunXml(options.title.trim(), { bold: true, color: accentDocxHex }),
      '<w:pStyle w:val="Heading1"/><w:spacing w:after="200"/>'
    );
  }
  compactTablesActive = Boolean(options.compactTables);
  try {
    bodyXml += renderBlockTokens(tokens, rels, mathMap, lineSpacing, accentDocxHex, mediaState);
  } finally {
    compactTablesActive = false;
  }

  const resolvedHeader =
    options.showDocTitleHeader === false
      ? ''
      : options.headerText?.trim() ||
        (options.showDocTitleHeader ? deriveDocTitle(options, tokens) : '');
  const hasHeader = Boolean(resolvedHeader);

  const resolvedFooterText =
    options.showPageNumbers === false ? '' : options.footerText?.trim() || '';
  const hasPageNumbers = Boolean(options.showPageNumbers);
  const hasFooter = Boolean(resolvedFooterText) || hasPageNumbers;

  const sectRefs: string[] = [];
  if (hasHeader) {
    sectRefs.push('<w:headerReference w:type="default" r:id="rId3"/>');
  }
  if (hasFooter) {
    sectRefs.push('<w:footerReference w:type="default" r:id="rId4"/>');
  }

  const pgSzTag =
    orientation === 'landscape'
      ? `<w:pgSz w:w="${pgSz.h}" w:h="${pgSz.w}" w:orient="landscape"/>`
      : `<w:pgSz w:w="${pgSz.w}" w:h="${pgSz.h}"/>`;

  const documentXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ` +
    `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ` +
    `xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" ` +
    `xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" ` +
    `xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ` +
    `xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
    `<w:body>${bodyXml}` +
    `<w:sectPr>${sectRefs.join('')}${pgSzTag}<w:pgMar w:top="${mar.top}" w:right="${mar.right}" w:bottom="${mar.bottom}" w:left="${mar.left}"/></w:sectPr>` +
    `</w:body></w:document>`;

  const docRelsList = [
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`,
    `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>`,
    `<Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>`,
  ];
  if (hasHeader) {
    docRelsList.push(
      `<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>`
    );
  }
  if (hasFooter) {
    docRelsList.push(
      `<Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>`
    );
  }
  for (const rel of rels) {
    if (rel.type === 'image') {
      docRelsList.push(
        `<Relationship Id="${rel.id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${escXml(rel.target)}"/>`
      );
    } else {
      docRelsList.push(
        `<Relationship Id="${rel.id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${escXml(rel.target)}" TargetMode="External"/>`
      );
    }
  }

  const docRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${docRelsList.join('')}</Relationships>`;

  const contentOverrides = [
    `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>`,
    `<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>`,
    `<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>`,
    `<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>`,
  ];
  if (hasHeader) {
    contentOverrides.push(
      `<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>`
    );
  }
  if (hasFooter) {
    contentOverrides.push(
      `<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>`
    );
  }

  const contentTypesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Default Extension="png" ContentType="image/png"/>` +
    `${contentOverrides.join('')}</Types>`;

  const rootRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>` +
    `</Relationships>`;

  const settingsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ` +
    `xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math">` +
    `<m:mathPr>` +
    `<m:mathFont m:val="Cambria Math"/>` +
    `<m:brkBin m:val="before"/>` +
    `<m:brkBinSub m:val="--"/>` +
    `<m:smallFrac m:val="0"/>` +
    `<m:dispDef/>` +
    `<m:lMargin m:val="0"/>` +
    `<m:rMargin m:val="0"/>` +
    `<m:defJc m:val="centerGroup"/>` +
    `<m:wrapIndent m:val="1440"/>` +
    `<m:intLim m:val="subSup"/>` +
    `<m:naryLim m:val="undOvr"/>` +
    `</m:mathPr>` +
    `</w:settings>`;

  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8(contentTypesXml),
    '_rels/.rels': strToU8(rootRelsXml),
    'word/document.xml': strToU8(documentXml),
    'word/_rels/document.xml.rels': strToU8(docRelsXml),
    'word/styles.xml': strToU8(buildStylesXml(docFont, fontSizePt, accentDocxHex)),
    'word/numbering.xml': strToU8(NUMBERING_XML),
    'word/settings.xml': strToU8(settingsXml),
  };

  for (const media of mediaState.mediaFiles) {
    files[media.path] = media.bytes;
  }

  if (hasHeader) {
    const hdrXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
      buildParagraph(
        buildRunXml(resolvedHeader, { color: '64748B', szHalfPt: 18 }),
        '<w:jc w:val="center"/>'
      ) +
      `</w:hdr>`;
    files['word/header1.xml'] = strToU8(hdrXml);
  }

  if (hasFooter) {
    let footerRuns = '';
    if (resolvedFooterText) {
      footerRuns += buildRunXml(
        hasPageNumbers ? `${resolvedFooterText} · ` : resolvedFooterText,
        { color: '64748B', szHalfPt: 18 }
      );
    }
    if (hasPageNumbers) {
      footerRuns +=
        buildFieldXml('PAGE', '64748B', 18) +
        buildRunXml(' / ', { color: '64748B', szHalfPt: 18 }) +
        buildFieldXml('NUMPAGES', '64748B', 18);
    }
    const ftrXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
      buildParagraph(footerRuns, '<w:jc w:val="center"/>') +
      `</w:ftr>`;
    files['word/footer1.xml'] = strToU8(ftrXml);
  }

  return zipSync(files, { level: 6 });
}

export async function downloadDocxWithMedia(
  markdown: string,
  options: DocxExportOptions = {}
): Promise<void> {
  const preRenderedMedia =
    options.preRenderedMedia ?? (await prepareDocumentMediaForExport(markdown));
  downloadDocx(markdown, { ...options, preRenderedMedia });
}

export function downloadDocx(markdown: string, options: DocxExportOptions = {}): void {
  const bytes = generateDocxBytes(markdown, options);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const rawName = (options.filename || 'document').replace(/\.(md|markdown|txt|docx)$/i, '');
  a.href = url;
  a.download = `${rawName || 'document'}.docx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
