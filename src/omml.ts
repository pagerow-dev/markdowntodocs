const SYMBOL_MAP: Record<string, string> = {
  // Operators & relations
  '\\approx': '≈',
  '\\times': '×',
  '\\div': '÷',
  '\\pm': '±',
  '\\mp': '∓',
  '\\cdot': '·',
  '\\ast': '∗',
  '\\star': '⋆',
  '\\le': '≤',
  '\\leq': '≤',
  '\\ge': '≥',
  '\\geq': '≥',
  '\\neq': '≠',
  '\\ne': '≠',
  '\\equiv': '≡',
  '\\sim': '∼',
  '\\simeq': '≃',
  '\\cong': '≅',
  '\\propto': '∝',
  '\\infty': '∞',
  '\\sum': '∑',
  '\\prod': '∏',
  '\\int': '∫',
  '\\iint': '∬',
  '\\oint': '∮',
  '\\partial': '∂',
  '\\nabla': '∇',
  '\\to': '→',
  '\\rightarrow': '→',
  '\\leftarrow': '←',
  '\\leftrightarrow': '↔',
  '\\Rightarrow': '⇒',
  '\\Leftarrow': '⇐',
  '\\Leftrightarrow': '⇔',
  '\\mapsto': '↦',
  '\\in': '∈',
  '\\notin': '∉',
  '\\subset': '⊂',
  '\\subseteq': '⊆',
  '\\supset': '⊃',
  '\\supseteq': '⊇',
  '\\cup': '∪',
  '\\cap': '∩',
  '\\emptyset': '∅',
  '\\forall': '∀',
  '\\exists': '∃',
  '\\neg': '¬',
  '\\land': '∧',
  '\\lor': '∨',
  '\\degree': '°',
  '\\circ': '∘',
  '\\dots': '…',
  '\\ldots': '…',
  '\\cdots': '⋯',
  '\\%': '%',
  '\\&': '&',
  '\\_': '_',
  '\\{': '{',
  '\\}': '}',
  '\\ ': ' ',
  '\\,': ' ',
  '\\;': ' ',
  '\\:': ' ',
  '\\quad': '  ',
  '\\qquad': '    ',
  '\\!': '',
  // Lowercase Greek
  '\\alpha': 'α',
  '\\beta': 'β',
  '\\gamma': 'γ',
  '\\delta': 'δ',
  '\\epsilon': 'ϵ',
  '\\varepsilon': 'ε',
  '\\zeta': 'ζ',
  '\\eta': 'η',
  '\\theta': 'θ',
  '\\vartheta': 'ϑ',
  '\\iota': 'ι',
  '\\kappa': 'κ',
  '\\lambda': 'λ',
  '\\mu': 'μ',
  '\\nu': 'ν',
  '\\xi': 'ξ',
  '\\pi': 'π',
  '\\varpi': 'ϖ',
  '\\rho': 'ρ',
  '\\varrho': 'ϱ',
  '\\sigma': 'σ',
  '\\varsigma': 'ς',
  '\\tau': 'τ',
  '\\upsilon': 'υ',
  '\\phi': 'ϕ',
  '\\varphi': 'φ',
  '\\chi': 'χ',
  '\\psi': 'ψ',
  '\\omega': 'ω',
  // Uppercase Greek
  '\\Gamma': 'Γ',
  '\\Delta': 'Δ',
  '\\Theta': 'Θ',
  '\\Lambda': 'Λ',
  '\\Xi': 'Ξ',
  '\\Pi': 'Π',
  '\\Sigma': 'Σ',
  '\\Upsilon': 'Υ',
  '\\Phi': 'Φ',
  '\\Psi': 'Ψ',
  '\\Omega': 'Ω',
};

export type AccentKind = 'vec' | 'hat' | 'bar' | 'tilde' | 'dot' | 'ddot';
export type MatrixDelim = '(' | '[' | '{' | '|' | '||' | '';

export type MathNode =
  | { type: 'run'; text: string; normal?: boolean }
  | { type: 'group'; children: MathNode[] }
  | { type: 'frac'; num: MathNode; den: MathNode }
  | { type: 'rad'; deg: MathNode | null; base: MathNode }
  | { type: 'sup'; base: MathNode; sup: MathNode }
  | { type: 'sub'; base: MathNode; sub: MathNode }
  | { type: 'subsup'; base: MathNode; sub: MathNode; sup: MathNode }
  | { type: 'accent'; accent: AccentKind; base: MathNode }
  | {
      type: 'matrix';
      delim: MatrixDelim;
      endDelim?: string;
      align?: 'left' | 'center';
      rows: MathNode[][];
    };

const UPRIGHT_OPERATORS = new Set([
  '\\det', '\\sin', '\\cos', '\\tan', '\\cot', '\\sec', '\\csc',
  '\\log', '\\ln', '\\lim', '\\exp', '\\min', '\\max', '\\arg',
  '\\deg', '\\dim', '\\ker', '\\gcd', '\\sup', '\\inf', '\\tr',
]);

const ACCENT_MAP: Record<string, AccentKind> = {
  '\\vec': 'vec',
  '\\hat': 'hat',
  '\\widehat': 'hat',
  '\\bar': 'bar',
  '\\overline': 'bar',
  '\\tilde': 'tilde',
  '\\widetilde': 'tilde',
  '\\dot': 'dot',
  '\\ddot': 'ddot',
};

const MATRIX_ENV_SPEC: Record<
  string,
  { delim: MatrixDelim; endDelim: string; align: 'left' | 'center' }
> = {
  pmatrix: { delim: '(', endDelim: ')', align: 'center' },
  bmatrix: { delim: '[', endDelim: ']', align: 'center' },
  Bmatrix: { delim: '{', endDelim: '}', align: 'center' },
  vmatrix: { delim: '|', endDelim: '|', align: 'center' },
  Vmatrix: { delim: '||', endDelim: '||', align: 'center' },
  matrix: { delim: '', endDelim: '', align: 'center' },
  smallmatrix: { delim: '', endDelim: '', align: 'center' },
  cases: { delim: '{', endDelim: '', align: 'left' },
};

export const SUPPORTED_WORD_MATRIX_ENVS = new Set(Object.keys(MATRIX_ENV_SPEC));

function escXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

class LatexParser {
  private pos = 0;
  constructor(private readonly src: string) {}

  parseExpression(stopChar?: string): MathNode {
    const children: MathNode[] = [];
    while (this.pos < this.src.length) {
      this.skipSpaces();
      if (stopChar && this.src[this.pos] === stopChar) {
        this.pos++;
        break;
      }
      if (this.pos >= this.src.length) break;
      const atom = this.parseAtomWithScripts();
      if (atom) children.push(atom);
    }
    return children.length === 1 ? children[0] : { type: 'group', children };
  }

  private skipSpaces(): void {
    while (this.pos < this.src.length && /\s/.test(this.src[this.pos])) {
      this.pos++;
    }
  }

  private parseBracedGroup(): MathNode {
    this.skipSpaces();
    if (this.src[this.pos] === '{') {
      this.pos++;
      return this.parseExpression('}');
    }
    return this.parsePrimary();
  }

  private parseBracketGroup(): MathNode | null {
    this.skipSpaces();
    if (this.src[this.pos] === '[') {
      this.pos++;
      return this.parseExpression(']');
    }
    return null;
  }

  private readRawBracedText(): string {
    this.skipSpaces();
    if (this.src[this.pos] !== '{') {
      return this.src[this.pos++] || '';
    }
    this.pos++;
    let depth = 1;
    let out = '';
    while (this.pos < this.src.length && depth > 0) {
      const ch = this.src[this.pos++];
      if (ch === '{') {
        depth++;
        out += ch;
      } else if (ch === '}') {
        depth--;
        if (depth > 0) out += ch;
      } else {
        out += ch;
      }
    }
    return out;
  }

  private parsePrimary(): MathNode {
    this.skipSpaces();
    if (this.pos >= this.src.length) {
      return { type: 'run', text: '' };
    }
    const ch = this.src[this.pos];

    if (ch === '{') {
      this.pos++;
      return this.parseExpression('}');
    }

    if (ch === '\\') {
      this.pos++;
      let cmd = '\\';
      if (this.pos < this.src.length && /[A-Za-z]/.test(this.src[this.pos])) {
        while (this.pos < this.src.length && /[A-Za-z]/.test(this.src[this.pos])) {
          cmd += this.src[this.pos++];
        }
      } else if (this.pos < this.src.length) {
        cmd += this.src[this.pos++];
      }

      if (cmd === '\\frac' || cmd === '\\dfrac' || cmd === '\\tfrac') {
        const num = this.parseBracedGroup();
        const den = this.parseBracedGroup();
        return { type: 'frac', num, den };
      }

      if (cmd === '\\sqrt') {
        const deg = this.parseBracketGroup();
        const base = this.parseBracedGroup();
        return { type: 'rad', deg, base };
      }

      if (cmd === '\\text' || cmd === '\\mathrm' || cmd === '\\mathbf' || cmd === '\\operatorname') {
        const txt = this.readRawBracedText();
        return { type: 'run', text: txt, normal: true };
      }

      if (UPRIGHT_OPERATORS.has(cmd)) {
        return { type: 'run', text: cmd.slice(1), normal: true };
      }

      if (ACCENT_MAP[cmd]) {
        const base = this.parseBracedGroup();
        return { type: 'accent', accent: ACCENT_MAP[cmd], base };
      }

      if (cmd === '\\begin') {
        const envName = this.readRawBracedText().trim();
        const matrixNode = this.parseMatrixEnvironment(envName);
        if (matrixNode) {
          return matrixNode;
        }
        return { type: 'run', text: `\\begin{${envName}}`, normal: true };
      }

      if (cmd === '\\left' || cmd === '\\right') {
        this.skipSpaces();
        const delim = this.src[this.pos] || '';
        if (delim === '\\') {
          this.pos++;
          const d2 = this.src[this.pos++] || '';
          return { type: 'run', text: d2 === '{' || d2 === '}' ? d2 : '' };
        }
        if (delim === '.') {
          this.pos++;
          return { type: 'run', text: '' };
        }
        this.pos++;
        return { type: 'run', text: delim };
      }

      if (SYMBOL_MAP[cmd] !== undefined) {
        return { type: 'run', text: SYMBOL_MAP[cmd] };
      }

      return { type: 'run', text: cmd };
    }

    // Read simple single character or contiguous digits/operators cleanly
    if (/[0-9]/.test(ch)) {
      let num = '';
      while (this.pos < this.src.length && /[0-9.]/.test(this.src[this.pos])) {
        num += this.src[this.pos++];
      }
      return { type: 'run', text: num };
    }

    this.pos++;
    return { type: 'run', text: ch };
  }

  private parseMatrixEnvironment(envName: string): MathNode | null {
    const spec = MATRIX_ENV_SPEC[envName];
    if (!spec) {
      return null;
    }
    const endMarker = `\\end{${envName}}`;
    const endIdx = this.src.indexOf(endMarker, this.pos);
    const body = endIdx >= 0 ? this.src.slice(this.pos, endIdx) : this.src.slice(this.pos);
    this.pos = endIdx >= 0 ? endIdx + endMarker.length : this.src.length;

    const rawRows = body
      .split(/\\\\(?:\[[^\]]*\])?/)
      .map((r) => r.trim())
      .filter((r) => r.length > 0);
    const rows: MathNode[][] = rawRows.map((rowStr) =>
      rowStr.split('&').map((cellStr) => new LatexParser(cellStr.trim()).parseExpression())
    );
    if (rows.length === 0) {
      return { type: 'run', text: '' };
    }
    return {
      type: 'matrix',
      delim: spec.delim,
      endDelim: spec.endDelim,
      align: spec.align,
      rows,
    };
  }

  private parseAtomWithScripts(): MathNode | null {
    let base = this.parsePrimary();
    let sub: MathNode | null = null;
    let sup: MathNode | null = null;

    while (this.pos < this.src.length) {
      this.skipSpaces();
      const ch = this.src[this.pos];
      if (ch === '_' && !sub) {
        this.pos++;
        sub = this.parseBracedGroup();
      } else if (ch === '^' && !sup) {
        this.pos++;
        sup = this.parseBracedGroup();
      } else {
        break;
      }
    }

    if (sub && sup) return { type: 'subsup', base, sub, sup };
    if (sup) return { type: 'sup', base, sup };
    if (sub) return { type: 'sub', base, sub };
    return base;
  }
}

function nodeToOmml(node: MathNode): string {
  switch (node.type) {
    case 'run': {
      if (!node.text) return '';
      const mRPr = node.normal ? '<m:rPr><m:sty m:val="p"/></m:rPr>' : '';
      const wRPr =
        '<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math" w:cs="Cambria Math"/></w:rPr>';
      return `<m:r>${mRPr}${wRPr}<m:t xml:space="preserve">${escXml(node.text)}</m:t></m:r>`;
    }
    case 'group':
      return node.children.map(nodeToOmml).join('');
    case 'frac':
      return (
        `<m:f><m:fPr/>` +
        `<m:num>${nodeToOmml(node.num) || '<m:r><m:t> </m:t></m:r>'}</m:num>` +
        `<m:den>${nodeToOmml(node.den) || '<m:r><m:t> </m:t></m:r>'}</m:den>` +
        `</m:f>`
      );
    case 'rad': {
      const degXml = node.deg
        ? `<m:deg>${nodeToOmml(node.deg)}</m:deg>`
        : '<m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/>';
      return `<m:rad>${degXml}<m:e>${nodeToOmml(node.base)}</m:e></m:rad>`;
    }
    case 'sup':
      return `<m:sSup><m:sSupPr/><m:e>${nodeToOmml(node.base)}</m:e><m:sup>${nodeToOmml(node.sup)}</m:sup></m:sSup>`;
    case 'sub':
      return `<m:sSub><m:sSubPr/><m:e>${nodeToOmml(node.base)}</m:e><m:sub>${nodeToOmml(node.sub)}</m:sub></m:sSub>`;
    case 'subsup':
      return (
        `<m:sSubSup><m:sSubSupPr/><m:e>${nodeToOmml(node.base)}</m:e>` +
        `<m:sub>${nodeToOmml(node.sub)}</m:sub>` +
        `<m:sup>${nodeToOmml(node.sup)}</m:sup></m:sSubSup>`
      );
    case 'accent': {
      const chrMap: Record<AccentKind, string> = {
        vec: '&#x20D7;',
        hat: '&#x0302;',
        bar: '&#x0304;',
        tilde: '&#x0303;',
        dot: '&#x0307;',
        ddot: '&#x0308;',
      };
      return `<m:acc><m:accPr><m:chr m:val="${chrMap[node.accent]}"/></m:accPr><m:e>${nodeToOmml(node.base)}</m:e></m:acc>`;
    }
    case 'matrix': {
      const colCount = Math.max(1, ...node.rows.map((r) => r.length));
      const align = node.align ?? 'center';
      const rowsXml = node.rows
        .map((row) => {
          const cells: string[] = [];
          for (let c = 0; c < colCount; c++) {
            const cellXml = row[c] ? nodeToOmml(row[c]) : '';
            cells.push(cellXml ? `<m:e>${cellXml}</m:e>` : '<m:e/>');
          }
          return `<m:mr>${cells.join('')}</m:mr>`;
        })
        .join('');
      const mXml =
        `<m:m>` +
        `<m:mPr><m:mcs><m:mc><m:mcPr><m:count m:val="${colCount}"/><m:mcJc m:val="${align}"/></m:mcPr></m:mc></m:mcs></m:mPr>` +
        rowsXml +
        `</m:m>`;
      if (!node.delim) {
        return mXml;
      }
      const mapOmmlChr = (d: string): string => {
        if (d === '||') return '&#x2016;';
        return escXml(d);
      };
      const begChr = mapOmmlChr(node.delim);
      const endChr =
        node.endDelim !== undefined
          ? mapOmmlChr(node.endDelim)
          : mapOmmlChr(
              node.delim === '('
                ? ')'
                : node.delim === '['
                  ? ']'
                  : node.delim === '{'
                    ? '}'
                    : node.delim
            );
      // ECMA-376 order inside <m:dPr>: begChr, endChr, grow
      return (
        `<m:d>` +
        `<m:dPr><m:begChr m:val="${begChr}"/><m:endChr m:val="${endChr}"/><m:grow m:val="1"/></m:dPr>` +
        `<m:e>${mXml}</m:e>` +
        `</m:d>`
      );
    }
  }
}

function formatRichTextToken(txt: string, normal?: boolean): { html: string; plain: string } {
  if (!txt) return { html: '', plain: '' };
  const spacedOps = new Set(['=', '+', '-', '−', '≈', '×', '÷', '≤', '≥', '≠', '≡', '→', '⇒', '↔', '∈', '⊂', '±']);
  if (!normal && spacedOps.has(txt)) {
    return { html: ` ${escHtml(txt)} `, plain: ` ${txt} ` };
  }
  if (!normal && /^[A-Za-z]$/.test(txt)) {
    return { html: `<i>${escHtml(txt)}</i>`, plain: txt };
  }
  return { html: escHtml(txt), plain: txt };
}

function nodeToHtmlAndPlain(node: MathNode): { html: string; plain: string } {
  switch (node.type) {
    case 'run': {
      return formatRichTextToken(node.text, node.normal);
    }
    case 'group': {
      let html = '';
      let plain = '';
      for (const ch of node.children) {
        const res = nodeToHtmlAndPlain(ch);
        html += res.html;
        plain += res.plain;
      }
      return { html, plain };
    }
    case 'frac': {
      const n = nodeToHtmlAndPlain(node.num);
      const d = nodeToHtmlAndPlain(node.den);
      const nWrap = node.num.type === 'group' ? `(${n.html})` : n.html;
      const dWrap = node.den.type === 'group' ? `(${d.html})` : d.html;
      const nPlain = node.num.type === 'group' ? `(${n.plain})` : n.plain;
      const dPlain = node.den.type === 'group' ? `(${d.plain})` : d.plain;
      return {
        html: `${nWrap} / ${dWrap}`,
        plain: `${nPlain} / ${dPlain}`,
      };
    }
    case 'rad': {
      const b = nodeToHtmlAndPlain(node.base);
      if (node.deg) {
        const dg = nodeToHtmlAndPlain(node.deg);
        return {
          html: `<sup>${dg.html}</sup>√(${b.html})`,
          plain: `${dg.plain}√(${b.plain})`,
        };
      }
      return { html: `√(${b.html})`, plain: `√(${b.plain})` };
    }
    case 'sup': {
      const b = nodeToHtmlAndPlain(node.base);
      const s = nodeToHtmlAndPlain(node.sup);
      return { html: `${b.html}<sup>${s.html}</sup>`, plain: `${b.plain}^${s.plain}` };
    }
    case 'sub': {
      const b = nodeToHtmlAndPlain(node.base);
      const s = nodeToHtmlAndPlain(node.sub);
      return { html: `${b.html}<sub>${s.html}</sub>`, plain: `${b.plain}_${s.plain}` };
    }
    case 'subsup': {
      const b = nodeToHtmlAndPlain(node.base);
      const sb = nodeToHtmlAndPlain(node.sub);
      const sp = nodeToHtmlAndPlain(node.sup);
      return {
        html: `${b.html}<sub>${sb.html}</sub><sup>${sp.html}</sup>`,
        plain: `${b.plain}_${sb.plain}^${sp.plain}`,
      };
    }
    case 'accent': {
      const combining: Record<AccentKind, string> = {
        vec: '\u20D7',
        hat: '\u0302',
        bar: '\u0304',
        tilde: '\u0303',
        dot: '\u0307',
        ddot: '\u0308',
      };
      const b = nodeToHtmlAndPlain(node.base);
      const mark = combining[node.accent];
      return {
        html: `${b.html}${mark}`,
        plain: `${b.plain}${mark}`,
      };
    }
    case 'matrix': {
      const closeMap: Record<MatrixDelim, string> = {
        '(': ')',
        '[': ']',
        '{': '}',
        '|': '|',
        '||': '||',
        '': '',
      };
      const openD = node.delim;
      const closeD = closeMap[node.delim];
      const rowHtml = node.rows
        .map((row) => row.map((cell) => nodeToHtmlAndPlain(cell).html).join(', '))
        .join('; ');
      const rowPlain = node.rows
        .map((row) => row.map((cell) => nodeToHtmlAndPlain(cell).plain).join(', '))
        .join('; ');
      return {
        html: `${escHtml(openD)}${rowHtml}${escHtml(closeD)}`,
        plain: `${openD}${rowPlain}${closeD}`,
      };
    }
  }
}

export function parseLatexAst(tex: string): MathNode {
  return new LatexParser(tex.trim()).parseExpression();
}

export function isSimpleSingleVariable(tex: string): boolean {
  const trimmed = tex.trim();
  if (/^[A-Za-z]$/.test(trimmed)) {
    return true;
  }
  const sym = SYMBOL_MAP[trimmed];
  return Boolean(sym && /^[\u0391-\u03C9]$/.test(sym));
}

export function isSimpleInlineFormula(tex: string): boolean {
  const trimmed = tex.trim();
  if (!trimmed) return true;
  if (/\\(?:frac|dfrac|tfrac|sqrt|sum|prod|int|iint|oint|lim|binom|matrix|begin|end|vec|hat|widehat|bar|overline|tilde|widetilde|dot|ddot)(?![A-Za-z])|cases/.test(trimmed)) {
    return false;
  }
  return true;
}

const UNSUPPORTED_WORD_MACRO_RE =
  /\\(?:substack|binom|choose|overset|underset|stackrel|overbrace|underbrace|cancel)(?![A-Za-z])/;

export function isUnsupportedWordEquation(tex: string): boolean {
  const trimmed = tex.trim();
  if (!trimmed) return false;
  if (UNSUPPORTED_WORD_MACRO_RE.test(trimmed)) return true;

  const beginMatches = [...trimmed.matchAll(/\\begin\s*\{([^}]+)\}/g)].map((m) => m[1].trim());
  const endMatches = [...trimmed.matchAll(/\\end\s*\{([^}]+)\}/g)].map((m) => m[1].trim());
  for (const env of beginMatches) {
    if (!SUPPORTED_WORD_MATRIX_ENVS.has(env)) return true;
  }
  for (const env of endMatches) {
    if (!SUPPORTED_WORD_MATRIX_ENVS.has(env)) return true;
  }
  if (beginMatches.length !== endMatches.length) return true;
  return false;
}

export interface UnsupportedWordEquationsReport {
  count: number;
  samples: string[];
}

export function detectUnsupportedWordEquations(markdown: string): UnsupportedWordEquationsReport {
  const samples: string[] = [];
  let count = 0;

  const inspect = (expr: string): void => {
    const clean = expr.trim();
    if (!clean) return;
    if (isUnsupportedWordEquation(clean)) {
      count++;
      if (samples.length < 5) {
        samples.push(clean.replace(/\s+/g, ' ').slice(0, 80));
      }
    }
  };

  const scanProse = (chunk: string): void => {
    let rest = chunk.replace(/\$\$([\s\S]+?)\$\$/g, (_m, expr: string) => {
      inspect(expr);
      return ' ';
    });
    rest = rest.replace(/\\\[([\s\S]+?)\\\]/g, (_m, expr: string) => {
      inspect(expr);
      return ' ';
    });
    rest = rest.replace(/\\\(([^\n]+?)\\\)/g, (_m, expr: string) => {
      inspect(expr);
      return ' ';
    });
    rest.replace(
      /(^|[^\\$\d])\$([^\s$][^$\n]*?[^\s$]|[^\s$])\$(?![\dA-Za-z])/g,
      (full, _prefix: string, expr: string) => {
        const trimmed = expr.trim();
        if (
          /^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(trimmed) ||
          /^\d[\d,.\s]*[,\s]$/.test(expr) ||
          /^\d+\s+and\s+/i.test(trimmed) ||
          /^\d+\s*[–-]\s*\$/.test(trimmed)
        ) {
          return full;
        }
        inspect(trimmed);
        return ' ';
      }
    );
  };

  const codePattern = /(^```[\s\S]*?^```|^~~~[\s\S]*?^~~~|`[^`\n]+`)/gm;
  let lastIndex = 0;
  for (const match of markdown.matchAll(codePattern)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      scanProse(markdown.slice(lastIndex, idx));
    }
    lastIndex = idx + match[0].length;
  }
  if (lastIndex < markdown.length) {
    scanProse(markdown.slice(lastIndex));
  }

  return { count, samples };
}

export function latexToOmml(tex: string, displayMode: boolean): string {
  const ast = parseLatexAst(tex);
  const inner =
    nodeToOmml(ast) ||
    `<m:r><w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math" w:cs="Cambria Math"/></w:rPr><m:t>${escXml(tex.trim())}</m:t></m:r>`;
  const oMath = `<m:oMath>${inner}</m:oMath>`;
  if (displayMode) {
    return `<m:oMathPara><m:oMathParaPr><m:jc m:val="centerGroup"/></m:oMathParaPr>${oMath}</m:oMathPara>`;
  }
  return oMath;
}

export function latexToRichHtml(
  tex: string,
  displayMode: boolean
): { html: string; plain: string } {
  const ast = parseLatexAst(tex);
  const res = nodeToHtmlAndPlain(ast);
  const html = res.html.replace(/\s{2,}/g, ' ').trim();
  const plain = res.plain.replace(/\s{2,}/g, ' ').trim();
  if (displayMode) {
    return {
      html: `<div style="margin: 12px 0; padding: 10px 14px; background-color: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 6px; text-align: center;">${html}</div>`,
      plain,
    };
  }
  // Return baseline-aligned inline HTML without overriding document font family/size
  return {
    html,
    plain,
  };
}
