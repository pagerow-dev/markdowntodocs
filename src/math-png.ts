import { parseLatexAst, type MathNode } from './omml';

export interface FormulaPngResult {
  dataUrl: string;
  cssWidth: number;
  cssHeight: number;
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
      const subPx = Math.max(10, Math.round(fontPx * (displayMode ? 0.88 : 0.78)));
      const numBox = layoutNode(ctx, node.num, subPx, false);
      const denBox = layoutNode(ctx, node.den, subPx, false);
      const innerW = Math.max(numBox.width, denBox.width);
      const padX = 5;
      const totalW = innerW + padX * 2;
      const midOffset = fontPx * 0.28; // math axis above baseline
      const gap = Math.max(3, fontPx * 0.16);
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

  const padX = displayMode ? 10 : 4;
  const padY = displayMode ? 6 : 3;
  const cssWidth = Math.max(8, Math.ceil(box.width + padX * 2));
  const cssHeight = Math.max(14, Math.ceil(box.ascent + box.descent + padY * 2));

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
    alt: tex.trim(),
  };
}
