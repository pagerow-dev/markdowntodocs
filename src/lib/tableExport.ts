import { strToU8, zipSync } from 'fflate';

export function extractTableMatrix(table: HTMLTableElement): string[][] {
  const rows: string[][] = [];
  table.querySelectorAll('tr').forEach((tr) => {
    const cells = Array.from(tr.querySelectorAll('th, td')).map((cell) =>
      (cell.textContent || '').replace(/\s+/g, ' ').trim()
    );
    if (cells.length > 0) {
      rows.push(cells);
    }
  });
  return rows;
}

const SAFE_SIGNED_NUMBER_RE = /^[+-]\d+(?:[.,]\d+)?%?$/;
const SAFE_NEGATIVE_FORMATTED_NUMBER_RE =
  /^-(?:\d+(?:,\d{3})*(?:\.\d+)?%?|\$\d+(?:,\d{3})*(?:\.\d+)?|€\d+(?:,\d{3})*(?:\.\d+)?)$/;

/**
 * Guards cells that spreadsheets (Excel / Google Sheets) might evaluate as formulas
 * (`=`, `@`, leading tab/CR, or non-numeric `+...`/`-...`) by prefixing with `'`.
 * Preserves leading-zero identifiers (`007`) and safe signed numeric values/percentages
 * (e.g. `+26.4%`, `+14.8`, `-5`, `-12.34`).
 */
export function escapeSpreadsheetFormulaCell(value: string): string {
  if (!value) return value;
  const first = value[0];
  if (first === '=' || first === '@' || first === '\t' || first === '\r') {
    return `'${value}`;
  }
  if (first === '+') {
    return SAFE_SIGNED_NUMBER_RE.test(value) ? value : `'${value}`;
  }
  if (first === '-') {
    return SAFE_SIGNED_NUMBER_RE.test(value) ||
      SAFE_NEGATIVE_FORMATTED_NUMBER_RE.test(value.trim())
      ? value
      : `'${value}`;
  }
  return value;
}

function escapeCsvCell(value: string, escapeFormulas: boolean): string {
  const safe = escapeFormulas ? escapeSpreadsheetFormulaCell(value) : value;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function matrixToCsv(
  rows: string[][],
  options: { bom?: boolean; escapeFormulas?: boolean } = {}
): string {
  const escapeFormulas = options.escapeFormulas !== false;
  const csv = rows
    .map((row) => row.map((cell) => escapeCsvCell(cell, escapeFormulas)).join(','))
    .join('\r\n');
  const useBom = options.bom !== false;
  return useBom ? `\uFEFF${csv}` : csv;
}

export function matrixToTsv(
  rows: string[][],
  options: { escapeFormulas?: boolean } = {}
): string {
  const escapeFormulas = options.escapeFormulas !== false;
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const guarded = escapeFormulas ? escapeSpreadsheetFormulaCell(cell) : cell;
          return guarded.replace(/\t/g, ' ').replace(/\r?\n/g, ' ');
        })
        .join('\t')
    )
    .join('\n');
}

function escXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colIndexToLetter(colIdxZeroBased: number): string {
  let n = colIdxZeroBased + 1;
  let letters = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

function sanitizeSheetName(name: string): string {
  const cleaned = name.replace(/[:\\/?*\[\]]/g, ' ').trim().slice(0, 31);
  return cleaned || 'Sheet1';
}

/**
 * Generates a standalone OOXML .xlsx spreadsheet (via fflate) with styled header
 * row, hairline borders, text wrapping, and proportional column widths.
 */
export function generateXlsxBytes(
  rows: string[][],
  sheetName = 'Table'
): Uint8Array {
  const safeRows = rows.length > 0 ? rows : [['']];
  const colCount = Math.max(1, ...safeRows.map((r) => r.length));
  const safeSheetName = sanitizeSheetName(sheetName);

  // Proportional Excel column widths (in character units, clamped 10..60)
  const colWidths = Array.from({ length: colCount }, (_, c) => {
    let maxLen = 8;
    for (const r of safeRows) {
      const len = (r[c] ?? '').length;
      if (len > maxLen) maxLen = len;
    }
    return Math.min(60, Math.max(10, Math.round(maxLen * 1.15 + 3)));
  });

  const colsXml =
    '<cols>' +
    colWidths
      .map(
        (w, i) =>
          `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`
      )
      .join('') +
    '</cols>';

  const sheetRowsXml = safeRows
    .map((row, rIdx) => {
      const rowNum = rIdx + 1;
      const styleId = rIdx === 0 ? '1' : '0';
      const cellsXml = Array.from({ length: colCount }, (_, cIdx) => {
        const ref = `${colIndexToLetter(cIdx)}${rowNum}`;
        const raw = (row[cIdx] ?? '').trim();
        if (
          rIdx > 0 &&
          raw !== '' &&
          /^-?\d+(?:\.\d+)?$/.test(raw) &&
          Number.isFinite(Number(raw))
        ) {
          return `<c r="${ref}" s="${styleId}" t="n"><v>${raw}</v></c>`;
        }
        return `<c r="${ref}" s="${styleId}" t="inlineStr"><is><t xml:space="preserve">${escXml(row[cIdx] ?? '')}</t></is></c>`;
      }).join('');
      return `<row r="${rowNum}">${cellsXml}</row>`;
    })
    .join('');

  const worksheetXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `${colsXml}` +
    `<sheetData>${sheetRowsXml}</sheetData>` +
    `</worksheet>`;

  const stylesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<fonts count="2">` +
    `<font><sz val="11"/><color rgb="FF1C1C1B"/><name val="Calibri"/></font>` +
    `<font><b/><sz val="11"/><color rgb="FF1C1C1B"/><name val="Calibri"/></font>` +
    `</fonts>` +
    `<fills count="3">` +
    `<fill><patternFill patternType="none"/></fill>` +
    `<fill><patternFill patternType="gray125"/></fill>` +
    `<fill><patternFill patternType="solid"><fgColor rgb="FFF3F1EC"/></patternFill></fill>` +
    `</fills>` +
    `<borders count="2">` +
    `<border><left/><right/><top/><bottom/><diagonal/></border>` +
    `<border>` +
    `<left style="thin"><color rgb="FFD6D2C7"/></left>` +
    `<right style="thin"><color rgb="FFD6D2C7"/></right>` +
    `<top style="thin"><color rgb="FFD6D2C7"/></top>` +
    `<bottom style="thin"><color rgb="FFD6D2C7"/></bottom>` +
    `</border>` +
    `</borders>` +
    `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
    `<cellXfs count="2">` +
    `<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>` +
    `<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>` +
    `</cellXfs>` +
    `</styleSheet>`;

  const workbookXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ` +
    `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<sheets><sheet name="${escXml(safeSheetName)}" sheetId="1" r:id="rId1"/></sheets>` +
    `</workbook>`;

  const workbookRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
    `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
    `</Relationships>`;

  const rootRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
    `</Relationships>`;

  const contentTypesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
    `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
    `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
    `</Types>`;

  return zipSync(
    {
      '[Content_Types].xml': strToU8(contentTypesXml),
      '_rels/.rels': strToU8(rootRelsXml),
      'xl/workbook.xml': strToU8(workbookXml),
      'xl/_rels/workbook.xml.rels': strToU8(workbookRelsXml),
      'xl/styles.xml': strToU8(stylesXml),
      'xl/worksheets/sheet1.xml': strToU8(worksheetXml),
    },
    { level: 6 }
  );
}

function triggerBytesDownload(bytes: Uint8Array, filename: string, mimeType: string): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadTableAsXlsx(table: HTMLTableElement, filename = 'table.xlsx'): void {
  const rows = extractTableMatrix(table);
  const bytes = generateXlsxBytes(rows);
  triggerBytesDownload(
    bytes,
    filename,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
}

export function downloadTableAsCsv(table: HTMLTableElement, filename = 'table.csv'): void {
  const rows = extractTableMatrix(table);
  const csv = matrixToCsv(rows, { bom: true });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
