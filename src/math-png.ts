import { parseLatexAst, type MathNode } from './omml';

export interface FormulaPngResult {
  dataUrl: string;
  cssWidth: number;
  cssHeight: number;
  baselineOffsetPx?: number;
  alt: string;
}

export type FormulaPngRenderer = (
  tex: string,
  displayMode: boolean,
  fontSizePt: number
) => FormulaPngResult | null;

interface PaintBox {
  width: number;
  ascent: number;
  descent: number;
  draw: (ctx: CanvasRenderingContext2D, x: number, baselineY: number) => void;
}

const MATH_FONT_STACK = "'Cambria Math', 'STIX Two Math', 'Georgia', 'Times New Roman', serif";
const TEXT_FONT_STACK = "'Arial', 'Helvetica Neue', sans-serif";
const INK_COLOR = '#111827';
const SPACED_OPS = new Set(['=', '+', '-', '−', '≈', '×', '÷', '≤', '≥', '≠', '≡', '→', '⇒', '↔', '∈', '⊂', '±']);
const LARGE_OPS = new Set(['∑', '∏', '∫', '∬', '∮']);

function setFont(
  ctx: CanvasRenderingContext2D,
  fontPx: number,
  italic: boolean,
  normalText: boolean
): void {
  const style = italic && !normalText ? 'italic ' : '';
  const family = normalText ? TEXT_FONT_STACK : MATH_FONT_STACK;
  ctx.font = `${style}${fontPx}px ${family}`;
}

function layoutNode(
  ctx: CanvasRenderingContext2D,
  node: MathNode,
  fontPx: number,
  displayMode: boolean
): PaintBox {
  switch (node.type) {
    case 'run': {
      const raw = node.text;
      if (!raw) {
        return { width: 0, ascent: fontPx * 0.7, descent: fontPx * 0.2, draw: () => {} };
      }

      if (!node.normal && SPACED_OPS.has(raw)) {
        const display = ` ${raw} `;
        setFont(ctx, fontPx, false, false);
        const w = ctx.measureText(display).width;
        return {
          width: w,
          ascent: fontPx * 0.8,
          descent: fontPx * 0.25,
          draw: (c, x, y) => {
            setFont(c, fontPx, false, false);
            c.fillStyle = INK_COLOR;
            c.fillText(display, x, y);
          },
        };
      }

      if (!node.normal && LARGE_OPS.has(raw)) {
        const bigPx = displayMode ? Math.round(fontPx * 1.45) : Math.round(fontPx * 1.15);
        setFont(ctx, bigPx, false, false);
        const w = ctx.measureText(raw).width + 4;
        return {
          width: w,
          ascent: bigPx * 0.78,
          descent: bigPx * 0.3,
          draw: (c, x, y) => {
            setFont(c, bigPx, false, false);
            c.fillStyle = INK_COLOR;
            c.fillText(raw, x + 2, y + (bigPx - fontPx) * 0.22);
          },
        };
      }

      const isItalicVar = !node.normal && /^[A-Za-z]$/.test(raw);
      setFont(ctx, fontPx, isItalicVar, Boolean(node.normal));
      const w = ctx.measureText(raw).width + (isItalicVar ? 1 : 0);
      return {
        width: w,
        ascent: fontPx * 0.82,
        descent: fontPx * 0.25,
        draw: (c, x, y) => {
          setFont(c, fontPx, isItalicVar, Boolean(node.normal));
          c.fillStyle = INK_COLOR;
          c.fillText(raw, x, y);
        },
      };
    }

    case 'group': {
      const boxes = node.children.map((ch) => layoutNode(ctx, ch, fontPx, displayMode));
      const width = boxes.reduce((sum, b) => sum + b.width, 0);
      const ascent = boxes.reduce((m, b) => Math.max(m, b.ascent), fontPx * 0.75);
      const descent = boxes.reduce((m, b) => Math.max(m, b.descent), fontPx * 0.25);
      return {
        width,
        ascent,
        descent,
        draw: (c, x, y) => {
          let curX = x;
          for (const b of boxes) {
            b.draw(c, curX, y);
            curX += b.width;
          }
        },
      };
    }

    case 'frac': {
      const subPx = Math.max(9, Math.round(fontPx * (displayMode ? 0.88 : 0.72)));
      const numBox = layoutNode(ctx, node.num, subPx, false);
      const denBox = layoutNode(ctx, node.den, subPx, false);
      const innerW = Math.max(numBox.width, denBox.width);
      const padX = displayMode ? 5 : 3;
      const totalW = innerW + padX * 2;
      const midOffset = fontPx * 0.28; // math axis above baseline
      const gap = Math.max(2, fontPx * (displayMode ? 0.16 : 0.11));
      const ascent = midOffset + gap + numBox.descent + numBox.ascent;
      const descent = Math.max(fontPx * 0.25, gap + denBox.ascent + denBox.descent - midOffset);

      return {
        width: totalW,
        ascent,
        descent,
        draw: (c, x, y) => {
          const axisY = y - midOffset;
          const numX = x + (totalW - numBox.width) / 2;
          const numBaseline = axisY - gap - numBox.descent;
          numBox.draw(c, numX, numBaseline);

          c.strokeStyle = INK_COLOR;
          c.lineWidth = Math.max(1, fontPx * 0.065);
          c.beginPath();
          c.moveTo(x + 2, axisY);
          c.lineTo(x + totalW - 2, axisY);
          c.stroke();

          const denX = x + (totalW - denBox.width) / 2;
          const denBaseline = axisY + gap + denBox.ascent;
          denBox.draw(c, denX, denBaseline);
        },
      };
    }

    case 'rad': {
      const baseBox = layoutNode(ctx, node.base, fontPx, displayMode);
      const degBox = node.deg ? layoutNode(ctx, node.deg, Math.max(9, Math.round(fontPx * 0.62)), false) : null;
      const hookW = Math.max(10, fontPx * 0.58) + (degBox ? degBox.width * 0.7 : 0);
      const padTop = Math.max(3, fontPx * 0.18);
      const padRight = 3;
      const ascent = baseBox.ascent + padTop + 2;
      const descent = baseBox.descent;

      return {
        width: hookW + baseBox.width + padRight,
        ascent,
        descent,
        draw: (c, x, y) => {
          const topY = y - baseBox.ascent - padTop;
          const botY = y + baseBox.descent * 0.55;
          const startX = x + (degBox ? degBox.width * 0.5 : 0);
          if (degBox) {
            degBox.draw(c, x, y - baseBox.ascent * 0.55);
          }

          c.strokeStyle = INK_COLOR;
          c.lineWidth = Math.max(1, fontPx * 0.065);
          c.beginPath();
          c.moveTo(startX + 1, y - fontPx * 0.2);
          c.lineTo(startX + hookW * 0.42, botY);
          c.lineTo(x + hookW - 1, topY);
          c.lineTo(x + hookW + baseBox.width + padRight - 1, topY);
          c.stroke();

          baseBox.draw(c, x + hookW, y);
        },
      };
    }

    case 'sup': {
      const baseBox = layoutNode(ctx, node.base, fontPx, displayMode);
      const supPx = Math.max(9, Math.round(fontPx * 0.68));
      const supBox = layoutNode(ctx, node.sup, supPx, false);
      const supShift = fontPx * 0.44;
      const ascent = Math.max(baseBox.ascent, supShift + supBox.ascent);
      return {
        width: baseBox.width + supBox.width + 1,
        ascent,
        descent: baseBox.descent,
        draw: (c, x, y) => {
          baseBox.draw(c, x, y);
          supBox.draw(c, x + baseBox.width, y - supShift);
        },
      };
    }

    case 'sub': {
      const baseBox = layoutNode(ctx, node.base, fontPx, displayMode);
      const subPx = Math.max(9, Math.round(fontPx * 0.68));
      const subBox = layoutNode(ctx, node.sub, subPx, false);
      const subShift = fontPx * 0.28;
      const descent = Math.max(baseBox.descent, subShift + subBox.descent);
      return {
        width: baseBox.width + subBox.width + 1,
        ascent: baseBox.ascent,
        descent,
        draw: (c, x, y) => {
          baseBox.draw(c, x, y);
          subBox.draw(c, x + baseBox.width, y + subShift);
        },
      };
    }

    case 'subsup': {
      const baseBox = layoutNode(ctx, node.base, fontPx, displayMode);
      const scriptPx = Math.max(9, Math.round(fontPx * 0.66));
      const subBox = layoutNode(ctx, node.sub, scriptPx, false);
      const supBox = layoutNode(ctx, node.sup, scriptPx, false);
      const supShift = fontPx * 0.44;
      const subShift = fontPx * 0.28;
      const scriptW = Math.max(subBox.width, supBox.width);
      return {
        width: baseBox.width + scriptW + 1,
        ascent: Math.max(baseBox.ascent, supShift + supBox.ascent),
        descent: Math.max(baseBox.descent, subShift + subBox.descent),
        draw: (c, x, y) => {
          baseBox.draw(c, x, y);
          subBox.draw(c, x + baseBox.width, y + subShift);
          supBox.draw(c, x + baseBox.width, y - supShift);
        },
      };
    }

    case 'accent': {
      const baseBox = layoutNode(ctx, node.base, fontPx, displayMode);
      const isShortLower =
        node.base.type === 'run' && /^[acemnorsuvwxzpqgy]$/.test(node.base.text);
      const visualTop = isShortLower ? fontPx * 0.54 : baseBox.ascent;
      const extraH = Math.max(5, Math.round(fontPx * 0.36));
      return {
        width: Math.max(baseBox.width + 2, fontPx * 0.55),
        ascent: Math.max(baseBox.ascent, visualTop + extraH),
        descent: baseBox.descent,
        draw: (c, x, y) => {
          const totalW = Math.max(baseBox.width + 2, fontPx * 0.55);
          const bx = x + (totalW - baseBox.width) / 2;
          baseBox.draw(c, bx, y);

          const cx = x + totalW / 2;
          const accW = Math.max(8, Math.min(baseBox.width + 2, fontPx * 0.78));
          const ay = y - visualTop - fontPx * 0.16;
          c.strokeStyle = INK_COLOR;
          c.fillStyle = INK_COLOR;
          c.lineWidth = Math.max(1.1, fontPx * 0.065);
          c.lineCap = 'round';
          c.lineJoin = 'round';

          if (node.accent === 'vec') {
            const x1 = cx - accW * 0.48;
            const x2 = cx + accW * 0.52;
            const head = Math.max(2.6, fontPx * 0.18);
            c.beginPath();
            c.moveTo(x1, ay);
            c.lineTo(x2, ay);
            c.moveTo(x2 - head, ay - head * 0.72);
            c.lineTo(x2, ay);
            c.lineTo(x2 - head, ay + head * 0.72);
            c.stroke();
          } else if (node.accent === 'hat') {
            c.beginPath();
            c.moveTo(cx - accW * 0.42, ay + 1);
            c.lineTo(cx, ay - Math.max(3, fontPx * 0.22));
            c.lineTo(cx + accW * 0.42, ay + 1);
            c.stroke();
          } else if (node.accent === 'bar') {
            c.beginPath();
            c.moveTo(cx - accW * 0.46, ay);
            c.lineTo(cx + accW * 0.46, ay);
            c.stroke();
          } else if (node.accent === 'tilde') {
            const hw = accW * 0.44;
            const amp = Math.max(1.8, fontPx * 0.1);
            c.beginPath();
            c.moveTo(cx - hw, ay + amp * 0.4);
            c.bezierCurveTo(cx - hw * 0.4, ay - amp * 1.4, cx + hw * 0.4, ay + amp * 1.6, cx + hw, ay - amp * 0.3);
            c.stroke();
          } else if (node.accent === 'dot') {
            c.beginPath();
            c.arc(cx, ay, Math.max(1.1, fontPx * 0.08), 0, Math.PI * 2);
            c.fill();
          } else {
            const r = Math.max(1.0, fontPx * 0.075);
            const sep = Math.max(2.2, fontPx * 0.16);
            c.beginPath();
            c.arc(cx - sep, ay, r, 0, Math.PI * 2);
            c.arc(cx + sep, ay, r, 0, Math.PI * 2);
            c.fill();
          }
        },
      };
    }

    case 'matrix': {
      const cellPx = Math.max(10, Math.round(fontPx * 0.94));
      const numCols = node.rows.reduce((m, r) => Math.max(m, r.length), 0);
      const cellBoxes: PaintBox[][] = node.rows.map((row) =>
        row.map((cell) => layoutNode(ctx, cell, cellPx, false))
      );
      const colWidths = new Array<number>(numCols).fill(0);
      const rowAscents: number[] = [];
      const rowDescents: number[] = [];

      for (const rBoxes of cellBoxes) {
        let ra = cellPx * 0.72;
        let rd = cellPx * 0.28;
        for (let cIdx = 0; cIdx < rBoxes.length; cIdx++) {
          colWidths[cIdx] = Math.max(colWidths[cIdx], rBoxes[cIdx].width);
          ra = Math.max(ra, rBoxes[cIdx].ascent);
          rd = Math.max(rd, rBoxes[cIdx].descent);
        }
        rowAscents.push(ra);
        rowDescents.push(rd);
      }

      const colGap = Math.max(10, Math.round(fontPx * 0.78));
      const rowGap = Math.max(5, Math.round(fontPx * 0.36));
      const innerW =
        colWidths.reduce((s, w) => s + w, 0) + Math.max(0, numCols - 1) * colGap;
      const innerH =
        rowAscents.reduce((s, a, i) => s + a + rowDescents[i], 0) +
        Math.max(0, cellBoxes.length - 1) * rowGap;

      const padV = Math.max(3, Math.round(fontPx * 0.2));
      const totalH = innerH + padV * 2;
      const delimW = node.delim === '' ? 4 : node.delim === '||' ? 12 : 9;
      const totalW = delimW * 2 + innerW + 6;
      const mathAxis = fontPx * 0.28;
      const ascent = totalH / 2 + mathAxis;
      const descent = Math.max(fontPx * 0.25, totalH / 2 - mathAxis);

      return {
        width: totalW,
        ascent,
        descent,
        draw: (c, x, y) => {
          const topY = y - ascent;
          const botY = topY + totalH;
          const strokeW = Math.max(1.2, fontPx * 0.075);
          c.strokeStyle = INK_COLOR;
          c.lineWidth = strokeW;
          c.lineCap = 'round';
          c.lineJoin = 'round';

          const drawLeft = (lx: number) => {
            if (node.delim === '(') {
              c.beginPath();
              c.moveTo(lx + delimW - 2, topY + 1);
              c.quadraticCurveTo(lx + 0.5, (topY + botY) / 2, lx + delimW - 2, botY - 1);
              c.stroke();
            } else if (node.delim === '[') {
              c.beginPath();
              c.moveTo(lx + delimW - 2, topY + 1);
              c.lineTo(lx + 2, topY + 1);
              c.lineTo(lx + 2, botY - 1);
              c.lineTo(lx + delimW - 2, botY - 1);
              c.stroke();
            } else if (node.delim === '|') {
              c.beginPath();
              c.moveTo(lx + delimW / 2, topY + 1);
              c.lineTo(lx + delimW / 2, botY - 1);
              c.stroke();
            } else if (node.delim === '||') {
              c.beginPath();
              c.moveTo(lx + 3, topY + 1);
              c.lineTo(lx + 3, botY - 1);
              c.moveTo(lx + 7, topY + 1);
              c.lineTo(lx + 7, botY - 1);
              c.stroke();
            } else if (node.delim === '{') {
              const midY = (topY + botY) / 2;
              const rx = lx + delimW - 2;
              const mx = lx + 4.5;
              c.beginPath();
              c.moveTo(rx, topY + 1);
              c.quadraticCurveTo(mx, topY + 2, mx, topY + Math.min(10, totalH * 0.25));
              c.lineTo(mx, midY - 4);
              c.quadraticCurveTo(mx, midY, lx + 1, midY);
              c.quadraticCurveTo(mx, midY, mx, midY + 4);
              c.lineTo(mx, botY - Math.min(10, totalH * 0.25));
              c.quadraticCurveTo(mx, botY - 2, rx, botY - 1);
              c.stroke();
            }
          };

          const drawRight = (rx: number) => {
            if (node.delim === '(') {
              c.beginPath();
              c.moveTo(rx + 2, topY + 1);
              c.quadraticCurveTo(rx + delimW - 0.5, (topY + botY) / 2, rx + 2, botY - 1);
              c.stroke();
            } else if (node.delim === '[') {
              c.beginPath();
              c.moveTo(rx + 2, topY + 1);
              c.lineTo(rx + delimW - 2, topY + 1);
              c.lineTo(rx + delimW - 2, botY - 1);
              c.lineTo(rx + 2, botY - 1);
              c.stroke();
            } else if (node.delim === '|') {
              c.beginPath();
              c.moveTo(rx + delimW / 2, topY + 1);
              c.lineTo(rx + delimW / 2, botY - 1);
              c.stroke();
            } else if (node.delim === '||') {
              c.beginPath();
              c.moveTo(rx + 5, topY + 1);
              c.lineTo(rx + 5, botY - 1);
              c.moveTo(rx + 9, topY + 1);
              c.lineTo(rx + 9, botY - 1);
              c.stroke();
            } else if (node.delim === '{') {
              const midY = (topY + botY) / 2;
              const lx = rx + 2;
              const mx = rx + delimW - 4.5;
              c.beginPath();
              c.moveTo(lx, topY + 1);
              c.quadraticCurveTo(mx, topY + 2, mx, topY + Math.min(10, totalH * 0.25));
              c.lineTo(mx, midY - 4);
              c.quadraticCurveTo(mx, midY, rx + delimW - 1, midY);
              c.quadraticCurveTo(mx, midY, mx, midY + 4);
              c.lineTo(mx, botY - Math.min(10, totalH * 0.25));
              c.quadraticCurveTo(mx, botY - 2, lx, botY - 1);
              c.stroke();
            }
          };

          drawLeft(x);
          drawRight(x + totalW - delimW);

          let curY = topY + padV;
          for (let rIdx = 0; rIdx < cellBoxes.length; rIdx++) {
            const baselineY = curY + rowAscents[rIdx];
            let curX = x + delimW + 3;
            for (let cIdx = 0; cIdx < cellBoxes[rIdx].length; cIdx++) {
              const cellBox = cellBoxes[rIdx][cIdx];
              const cx = curX + (colWidths[cIdx] - cellBox.width) / 2;
              cellBox.draw(c, cx, baselineY);
              curX += colWidths[cIdx] + colGap;
            }
            curY += rowAscents[rIdx] + rowDescents[rIdx] + rowGap;
          }
        },
      };
    }
  }
}

export function renderFormulaToRetinaPng(
  tex: string,
  displayMode: boolean,
  fontSizePt = 11
): FormulaPngResult | null {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    return null;
  }
  if (!ctx) return null;

  const scale = 3; // 3x Retina DPI
  const basePx = Math.round(fontSizePt * (96 / 72) * (displayMode ? 1.18 : 1.0));
  const ast = parseLatexAst(tex);
  const box = layoutNode(ctx, ast, basePx, displayMode);

  const padX = displayMode ? 10 : 1;
  const padY = displayMode ? 6 : 1;
  const cssWidth = Math.max(8, Math.ceil(box.width + padX * 2));
  const cssHeight = Math.max(14, Math.ceil(box.ascent + box.descent + padY * 2));
  const baselineOffsetPx = Math.max(0, Math.round(box.descent + padY));

  canvas.width = cssWidth * scale;
  canvas.height = cssHeight * scale;
  ctx.scale(scale, scale);
  ctx.clearRect(0, 0, cssWidth, cssHeight);
  ctx.textBaseline = 'alphabetic';

  box.draw(ctx, padX, padY + box.ascent);

  const dataUrl = canvas.toDataURL('image/png');
  if (!dataUrl || !dataUrl.startsWith('data:image/png;base64,')) {
    return null;
  }

  return {
    dataUrl,
    cssWidth,
    cssHeight,
    baselineOffsetPx,
    alt: tex.trim(),
  };
}
