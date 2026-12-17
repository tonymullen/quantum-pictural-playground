/**
 * LatexSymbols — turn the LaTeX people type into the Unicode the Playground
 * stores in labels: \psi → ψ, \pi/2 → π/2, 1/\sqrt{2} → 1/√2, f_1 → f₁,
 * U^\dagger → U†, \alpha+\beta → α+β.
 *
 * Labels are kept as Unicode because that is what the diagrams draw and what
 * the checkers compare (the Dirac evaluator maps \psi in a formula to the same
 * ψ). Anything not recognized is left exactly as typed.
 */

export const GREEK = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η',
  theta: 'θ', vartheta: 'θ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π',
  rho: 'ρ', varrho: 'ρ', sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ',
  omega: 'ω',
  Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ', Upsilon: 'Υ',
  Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
};

const OTHER = { dagger: '†', dag: '†', cdot: '·', times: '×', pm: '±', mp: '∓', infty: '∞', otimes: '⊗',
  sqrt: '√', ast: '*', star: '*', prime: '′', minus: '−', hbar: 'ħ', ell: 'ℓ' };

const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉',
  '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎', a: 'ₐ', e: 'ₑ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', n: 'ₙ', m: 'ₘ', x: 'ₓ' };
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹',
  '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ', i: 'ⁱ', T: 'ᵀ', '*': '*', '†': '†', '′': '′' };

/** The Unicode for one LaTeX command name (without the backslash), or null. */
export function latexCommand(name) { return GREEK[name] || OTHER[name] || null; }

/** True if the text has something latexToUnicode would change. */
export function hasLatex(s) { return /\\[a-zA-Z]+|[_^]|\\[{}]/.test(s); }

/**
 * Convert LaTeX in a label to Unicode.
 * @param {string} s
 * @returns {string}
 */
export function latexToUnicode(s) {
  if (!s || !hasLatex(s)) return s;
  let t = s;
  // \frac{a}{b} → a/b (brackets kept when a part has more than one character)
  const wrap = x => (x.length > 1 && /[+\-−\s]/.test(x) ? `(${x})` : x);
  // \sqrt{2} → √2, \sqrt{a+b} → √(a+b); innermost first, so \frac{1}{\sqrt{2}} works
  for (let k = 0; k < 6; k++) {
    const before = t;
    t = t.replace(/\\sqrt\s*\{([^{}]*)\}/g, (_, a) => `√${a.length > 1 ? `(${a})` : a}`);
    t = t.replace(/\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (_, a, b) => `${wrap(a)}/${wrap(b)}`);
    if (t === before) break;
  }
  // Font commands keep their text: \mathrm{AND} → AND
  t = t.replace(/\\(?:mathrm|text|textrm|operatorname|mathsf|mathit|mathbf)\s*\{([^{}]*)\}/g, '$1');
  // Commands: \psi, \dagger, …; a following space only ends the command
  t = t.replace(/\\([a-zA-Z]+) ?/g, (m, name) => latexCommand(name) ?? m);
  t = t.replace(/\\([{}])/g, '$1');
  // Sub- and superscripts: x_1, x_{12}, U^\dagger (already †), U^{T}
  const script = (map) => (m, braced, single) => {
    const body = braced ?? single;
    const out = [...body].map(c => map[c]);
    if (out.every(Boolean)) return out.join('');
    // no Unicode script for it (e^{iπ/4}): drop the braces, bracketing a longer body
    return braced !== undefined ? `${m[0]}${body.length > 1 ? `(${body})` : body}` : m;
  };
  t = t.replace(/_(?:\{([^{}]*)\}|(.))/gu, script(SUB));
  t = t.replace(/\^(?:\{([^{}]*)\}|(.))/gu, script(SUP));
  return t;
}
