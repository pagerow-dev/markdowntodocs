function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function convertExprToMathMLInner(tex: string): string {
  let s = tex.trim();
  // Replace common LaTeX fractions \frac{a}{b}
  s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, (_m, num: string, den: string) => {
    return `<mfrac><mrow>${convertExprToMathMLInner(num)}</mrow><mrow>${convertExprToMathMLInner(den)}</mrow></mfrac>`;
  });
  // Replace \sqrt{a}
  s = s.replace(/\\sqrt\{([^{}]+)\}/g, (_m, inner: string) => {
    return `<msqrt>${convertExprToMathMLInner(inner)}</msqrt>`;
  });
  // If already contains generated tags, wrap remaining text safely; otherwise tokenize simple expressions
  if (s.includes('<mfrac>') || s.includes('<msqrt>')) {
    return s;
  }

  const symbols: Record<string, string> = {
    '\\alpha': 'α',
    '\\beta': 'β',
    '\\gamma': 'γ',
    '\\delta': 'δ',
    '\\epsilon': 'ε',
    '\\theta': 'θ',
    '\\lambda': 'λ',
    '\\mu': 'μ',
    '\\pi': 'π',
    '\\sigma': 'σ',
    '\\Sigma': 'Σ',
    '\\sum': '∑',
    '\\int': '∫',
    '\\infty': '∞',
    '\\approx': '≈',
    '\\neq': '≠',
    '\\leq': '≤',
    '\\geq': '≥',
    '\\times': '×',
    '\\cdot': '·',
    '\\pm': '±',
    '\\rightarrow': '→',
    '\\to': '→',
    '\\leftarrow': '←',
  };

  for (const [k, v] of Object.entries(symbols)) {
    s = s.split(k).join(v);
  }

  // Handle simple superscripts/subscripts like x^2 or x_i
  s = s.replace(/([A-Za-z0-9α-ωΑ-Ω])_\{([^{}]+)\}/g, '<msub><mi>$1</mi><mrow><mi>$2</mi></mrow></msub>');
  s = s.replace(/([A-Za-z0-9α-ωΑ-Ω])_([A-Za-z0-9])/g, '<msub><mi>$1</mi><mi>$2</mi></msub>');
  s = s.replace(/([A-Za-z0-9α-ωΑ-Ω])\^\{([^{}]+)\}/g, '<msup><mi>$1</mi><mrow><mi>$2</mi></mrow></msup>');
  s = s.replace(/([A-Za-z0-9α-ωΑ-Ω])\^([A-Za-z0-9])/g, '<msup><mi>$1</mi><mi>$2</mi></msup>');

  if (s.includes('<msub>') || s.includes('<msup>')) {
    return s;
  }
  return `<mrow><mi>${escapeXml(s)}</mi></mrow>`;
}

export function renderMathLiteToMathML(tex: string, displayMode: boolean): string {
  const displayAttr = displayMode ? ' display="block"' : '';
  return `<math xmlns="http://www.w3.org/1998/Math/MathML"${displayAttr}>${convertExprToMathMLInner(tex)}</math>`;
}
