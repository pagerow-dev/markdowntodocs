export interface ProportionalTableLayout {
  percentages: number[];
  twips: number[];
  compactCols: boolean[];
}

export type SmartTableInput =
  | HTMLTableElement
  | string[][]
  | { headers: string[]; rows: string[][] };

function stripCellMarkup(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\\\|/g, '|')
    .replace(/\s+/g, ' ')
    .trim();
}

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function extractMatrixFromInput(input: SmartTableInput): {
  headers: string[];
  rows: string[][];
} {
  if (Array.isArray(input)) {
    if (input.length === 0) return { headers: [], rows: [] };
    return { headers: input[0] ?? [], rows: input.slice(1) };
  }
  if ('headers' in input && 'rows' in input) {
    return { headers: input.headers, rows: input.rows };
  }
  // HTMLTableElement
  const trList = Array.from(input.querySelectorAll('tr'));
  if (trList.length === 0) return { headers: [], rows: [] };
  const firstCells = Array.from(trList[0].querySelectorAll('th, td'));
  const hasHeader = firstCells.some((c) => c.tagName === 'TH');
  const toRow = (tr: Element) =>
    Array.from(tr.querySelectorAll('th, td')).map((c) =>
      (c.textContent || '').replace(/\s+/g, ' ').trim()
    );
  const parsed = trList.map(toRow);
  return hasHeader
    ? { headers: parsed[0] ?? [], rows: parsed.slice(1) }
    : { headers: [], rows: parsed };
}

/**
 * Computes proportional column width percentages summing to exactly 100%,
 * based on average cell text length per column, bounded to min 12% (when colCount <= 8)
 * and max 40% (when colCount >= 3).
 */
export function computeSmartColumnWidths(table: SmartTableInput): number[] {
  const { headers, rows } = extractMatrixFromInput(table);
  const allRows: string[][] = headers.length > 0 ? [headers, ...rows] : [...rows];
  const colCount = Math.max(1, headers.length, ...rows.map((r) => r.length));

  if (colCount === 1) return [100];

  const minPct = colCount <= 8 ? 12 : Math.max(4, Math.floor(100 / colCount));
  const maxPct = colCount >= 3 ? 40 : Math.max(40, Math.ceil(100 / colCount));

  const avgLens: number[] = [];
  for (let c = 0; c < colCount; c++) {
    let totalLen = 0;
    let count = 0;
    for (const r of allRows) {
      const txt = stripCellMarkup(r[c] ?? '');
      totalLen += txt.length;
      count++;
    }
    const avg = count > 0 ? totalLen / count : 1;
    avgLens.push(Math.max(1, avg));
  }

  // Water-filling bounded proportional allocation
  const weights = avgLens.map((len) => Math.pow(len, 0.8));
  const widths = new Array<number>(colCount).fill(0);
  const fixed = new Array<boolean>(colCount).fill(false);
  let remainingPct = 100;

  for (let iter = 0; iter < colCount + 2; iter++) {
    const freeIndices: number[] = [];
    let freeWeightSum = 0;
    for (let i = 0; i < colCount; i++) {
      if (!fixed[i]) {
        freeIndices.push(i);
        freeWeightSum += weights[i];
      }
    }
    if (freeIndices.length === 0) break;

    let changed = false;
    for (const i of freeIndices) {
      const share =
        freeWeightSum > 0
          ? (weights[i] / freeWeightSum) * remainingPct
          : remainingPct / freeIndices.length;
      if (share < minPct - 1e-6) {
        widths[i] = minPct;
        fixed[i] = true;
        remainingPct -= minPct;
        changed = true;
        break;
      }
      if (share > maxPct + 1e-6) {
        widths[i] = maxPct;
        fixed[i] = true;
        remainingPct -= maxPct;
        changed = true;
        break;
      }
    }

    if (!changed) {
      for (const i of freeIndices) {
        widths[i] =
          freeWeightSum > 0
            ? (weights[i] / freeWeightSum) * remainingPct
            : remainingPct / freeIndices.length;
      }
      break;
    }
  }

  // Round to integers summing strictly to 100 while preserving [minPct, maxPct]
  const rounded = widths.map((w) => Math.min(maxPct, Math.max(minPct, Math.round(w))));
  let diff = 100 - rounded.reduce((a, b) => a + b, 0);
  let guard = 0;
  while (diff !== 0 && guard < 200) {
    guard++;
    const step = diff > 0 ? 1 : -1;
    // Prefer adjusting the column with the most headroom in the direction of step
    let bestIdx = -1;
    let bestHeadroom = -1;
    for (let i = 0; i < colCount; i++) {
      const headroom = step > 0 ? maxPct - rounded[i] : rounded[i] - minPct;
      if (headroom > bestHeadroom) {
        bestHeadroom = headroom;
        bestIdx = i;
      }
    }
    if (bestIdx === -1 || bestHeadroom <= 0) break;
    rounded[bestIdx] += step;
    diff -= step;
  }

  return rounded;
}

/**
 * Converts percentage widths into integer DXA twips summing strictly to totalTwips.
 */
export function computeSmartColumnTwips(
  percentages: number[],
  totalTwips = 9000
): number[] {
  const colCount = Math.max(1, percentages.length);
  const safeTotal = Math.max(colCount * 360, Math.round(totalTwips));
  const pctSum = percentages.reduce((a, b) => a + b, 0) || 100;
  const twips = percentages.map((p) => Math.max(360, Math.round((p / pctSum) * safeTotal)));
  let widestIdx = 0;
  for (let i = 1; i < colCount; i++) {
    if (twips[i] > twips[widestIdx]) widestIdx = i;
  }
  const diff = safeTotal - twips.reduce((a, b) => a + b, 0);
  twips[widestIdx] = Math.max(360, twips[widestIdx] + diff);
  return twips;
}

export function computeProportionalColumnWidths(
  headers: string[],
  rows: string[][],
  totalTwips = 9000
): ProportionalTableLayout {
  const percentages = computeSmartColumnWidths({ headers, rows });
  const twips = computeSmartColumnTwips(percentages, totalTwips);
  const colCount = percentages.length;
  const compactCols: boolean[] = [];

  for (let c = 0; c < colCount; c++) {
    const headerText = stripCellMarkup(headers[c] ?? '');
    const isExplicitIndex = /^(№|#|id|no\.?)$/i.test(headerText);
    let maxLen = headerText.length;
    let allNumericShort = true;
    let hasBody = false;
    for (const r of rows) {
      const cell = stripCellMarkup(r[c] ?? '');
      if (cell.length > maxLen) maxLen = cell.length;
      if (cell.length > 0) {
        hasBody = true;
        if (cell.length > 6 || !/^[\d.,%+\-–—$€£¥\s]+$/.test(cell)) {
          allNumericShort = false;
        }
      }
    }
    compactCols.push(isExplicitIndex || (hasBody && maxLen <= 4 && allNumericShort));
  }

  return { percentages, twips, compactCols };
}

function extractRowCellsFromHtml(trHtml: string): string[] {
  const cells: string[] = [];
  const cellRegex = /<(th|td)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  for (const m of trHtml.matchAll(cellRegex)) {
    const plain = decodeHtmlEntities(m[2].replace(/<[^>]+>/g, ' '))
      .replace(/\s+/g, ' ')
      .trim();
    cells.push(plain);
  }
  return cells;
}

/**
 * Injects proportional <colgroup><col style="width: ...%"></colgroup> inside every
 * rendered HTML <table> so preview, PDF, clipboard, and standalone HTML keep
 * balanced column proportions without mid-word breaks.
 */
export function applyProportionalTableLayoutToHtml(html: string): string {
  return html.replace(/<table>([\s\S]*?)<\/table>/gi, (full, inner: string) => {
    if (/<colgroup[\s>]/i.test(inner)) {
      return full;
    }

    const rowMatches = Array.from(inner.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi));
    if (rowMatches.length === 0) {
      return full;
    }

    const parsedRows = rowMatches.map((m) => extractRowCellsFromHtml(m[1]));
    const hasThead = /<thead[\s>]/i.test(inner) || /<th\b/i.test(rowMatches[0][1]);
    const headers = hasThead ? parsedRows[0] : [];
    const bodyRows = hasThead ? parsedRows.slice(1) : parsedRows;

    const percentages = computeSmartColumnWidths({ headers, rows: bodyRows });
    const colgroup = `<colgroup>${percentages
      .map((p) => `<col style="width: ${p}%;">`)
      .join('')}</colgroup>`;

    return `<table>${colgroup}${inner}</table>`;
  });
}
