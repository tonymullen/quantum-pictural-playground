/**
 * CircuitToDirac — Write a circuit in Dirac notation, column by column.
 *
 *   (outputs) · C_k ⋯ C_2 · C_1 · (inputs)      — later steps on the left
 *
 * Each column C_t is a ⊗ of single-qubit gates and I on idle wires, e.g.
 * (H \otimes I). Adjacent CNOT / CZ / SWAP use their names; other controlled
 * columns use the projector form
 *   |0⟩⟨0| ⊗ I + |1⟩⟨1| ⊗ X
 * Inputs become a ket (|00⟩, or (I ⊗ |0⟩) when some wires are open), outputs
 * a bra likewise. Every expression parses with DiracParser and evaluates to
 * exactly the circuit's tensor (CircuitGates.circuitTensor).
 */
import { GATES, analyzeColumn, cellPhase, isDecimal, isIdleColumn, isMixedCircuit, circuitTensor } from './CircuitGates.js';
import { niceReal, percent } from './NiceNumbers.js';

/**
 * @param {{ nQubits:number, inputs:string[], outputs:string[], columns:any[][] }} circ
 * @returns {{ latex: string, info: string, category: string, reason: string }}
 */
export default function circuitToDirac(circ) {
  if (isMixedCircuit(circ)) {
    return { latex: '', category: 'D', reason: 'Measurement: no Dirac form yet',
      info: 'This circuit measures or discards, so it is a quantum process (drawn doubled) — Dirac notation for it is not available yet; the proof checker handles it' };
  }
  // Little-endian: the last qubit is the first factor — print the mirrored circuit
  if (circ.tensorOrder === 'little-endian') circ = mirrorQubits(circ);
  const n = circ.nQubits;
  if (n === 0) return { latex: '1', info: '', category: 'C', reason: 'Empty circuit' };

  const factors = [];
  const inputs = Array.from({ length: n }, (_, q) => circ.inputs[q] || 'open');
  const outputs = Array.from({ length: n }, (_, q) => circ.outputs[q] || 'open');

  const out = _boundary(outputs, 'bra');
  if (out) factors.push({ ...out, link: { columns: ['out'] } });
  // each factor remembers its step (the column's index in the circuit), for hover-highlighting
  const cols = circ.columns.map((c, t) => ({ c, t })).filter(x => !isIdleColumn(x.c));
  for (let k = cols.length - 1; k >= 0; k--) factors.push({ ..._column(cols[k].c, n), link: { columns: [cols[k].t] } });
  const inp = _boundary(inputs, 'ket');
  if (inp) factors.push({ ...inp, link: { columns: ['in'] } });

  let latex;
  if (factors.length === 0) latex = n === 1 ? 'I' : `I^{\\otimes ${n}}`;
  else latex = factors.map(f => (factors.length > 1 && f.compound ? `(${f.latex})` : f.latex)).join(' ');

  const nSteps = cols.length;
  const reason = nSteps === 0 ? 'Identity circuit'
    : `${nSteps} step${nSteps > 1 ? 's' : ''}, written column by column (latest on the left)`;
  const info = factors.some(f => f.fallback)
    ? 'A controlled swap of non-adjacent qubits is shown as U (not evaluated)' : '';
  const wrapF = f => (factors.length > 1 && f.compound ? `(${f.latex})` : f.latex);
  const annotated = factors.length ? factors.map((f, k) => `\\htmlData{qpp=${k}}{${wrapF(f)}}`).join(' ') : '';
  return { latex, info, category: 'A', reason, annotated, links: factors.map(f => f.link) };
}

/** The same circuit with qubit order reversed (qubit q ↦ n−1−q). */
export function mirrorQubits(circ) {
  const rev = a => [...a].reverse();
  return { ...circ, tensorOrder: 'big-endian', inputs: rev(circ.inputs), outputs: rev(circ.outputs),
    columns: circ.columns.map(rev) };
}

/** Input ket / output bra: |01⟩, or a ⊗ with I on open wires; null if all open. */
const SPELLED = { '+i': '\\frac{1}{\\sqrt{2}}(|0\\rangle + i|1\\rangle)', '-i': '\\frac{1}{\\sqrt{2}}(|0\\rangle - i|1\\rangle)',
  T: '\\frac{1}{\\sqrt{2}}(|0\\rangle + e^{i\\pi/4}|1\\rangle)' };   // inputs only, written out (|T⟩ alone would read as a symbol)
function _boundary(labels, kind) {
  if (labels.every(l => l === 'open')) return null;
  const one = l => SPELLED[l] && kind === 'ket' ? `(${SPELLED[l]})` : kind === 'ket' ? `|${l}\\rangle` : `\\langle ${l}|`;
  if (labels.every(l => l !== 'open') && !labels.some(l => SPELLED[l])) return { latex: one(labels.join('')), compound: false };
  if (labels.every(l => l !== 'open')) return { latex: labels.map(one).join(' \\otimes '), compound: true };
  return { latex: labels.map(l => (l === 'open' ? 'I' : one(l))).join(' \\otimes '), compound: true };
}

const _gateLatex = cell => {
  const g = GATES[cell.gate];
  if (!g.param) return g.latex();
  if (g.param === 'name') return g.latex(cell.param);        // a named box: its name (f, f^\dagger, …)
  const ph = cellPhase(cell);
  if (!ph && g.param === 'angle' && isDecimal(cell.param)) return g.latex(String(cell.param).trim());
  return g.latex(ph ? ph.toLatex() : _symbolicPhase(cell.param));
};
const _symbolicPhase = s => s.replace(/α/g, '\\alpha ').replace(/β/g, '\\beta ').replace(/γ/g, '\\gamma ')
  .replace(/θ/g, '\\theta ').replace(/φ/g, '\\phi ').trim();

/** One column as an operator on all n qubits. */
function _column(col, n) {
  const { controls, targets, swaps } = analyzeColumn(col);
  const tensor = slots => ({ latex: slots.join(' \\otimes '), compound: slots.length > 1 });

  if (controls.length === 0) {
    const slots = [];
    for (let q = 0; q < n; q++) {
      const t = targets.find(x => x.q === q);
      if (swaps.length === 2 && q === swaps[0] && swaps[1] === q + 1) { slots.push('\\operatorname{SWAP}'); q++; continue; }
      slots.push(t ? _gateLatex(t.cell) : 'I');
    }
    if (swaps.length === 2 && swaps[1] !== swaps[0] + 1) return _swapChain(swaps, n, slots);
    return tensor(slots);
  }

  // Named adjacent two-qubit gates
  if (controls.length === 1 && !controls[0].anti && targets.length === 1 && swaps.length === 0) {
    const c = controls[0].q, t = targets[0].q, gate = targets[0].cell.gate;
    const name = gate === 'X' && t === c + 1 ? 'CNOT' : gate === 'Z' && Math.abs(t - c) === 1 ? 'CZ' : null;
    if (name) {
      const lo = Math.min(c, t), slots = [];
      for (let q = 0; q < n; q++) {
        if (q === lo) { slots.push(`\\operatorname{${name}}`); q++; } else slots.push('I');
      }
      return tensor(slots);
    }
  }

  // Projector form: sum over control values
  const terms = [];
  const nc = controls.length;
  for (let v = 0; v < (1 << nc); v++) {
    const values = new Map(controls.map((c, i) => [c.q, (v >> (nc - 1 - i)) & 1]));
    const active = controls.every(c => values.get(c.q) === (c.anti ? 0 : 1));
    const slots = [];
    for (let q = 0; q < n; q++) {
      if (values.has(q)) { const b = values.get(q); slots.push(`|${b}\\rangle\\langle ${b}|`); continue; }
      const t = targets.find(x => x.q === q);
      if (active && swaps.length === 2 && q === swaps[0]) {
        // swap inside a controlled term: only adjacent swaps can be named here
        if (swaps[1] !== q + 1) return _fallback();
        slots.push('\\operatorname{SWAP}'); q++; continue;
      }
      slots.push(active && t ? _gateLatex(t.cell) : 'I');
    }
    terms.push(slots.join(' \\otimes '));
  }
  return { latex: terms.join(' + '), compound: true };
}

/** A non-adjacent swap (a,b) as a product of adjacent swaps, plus the column's other gates. */
function _swapChain([a, b], n, slots) {
  const adjacentSwap = k => {
    const s = [];
    for (let q = 0; q < n; q++) {
      if (q === k) { s.push('\\operatorname{SWAP}'); q++; } else s.push('I');
    }
    return `(${s.join(' \\otimes ')})`;
  };
  // SWAP(a,b) = S(a) S(a+1) … S(b-1) … S(a+1) S(a), with S(k) swapping k and k+1.
  // It acts only on a and b, so it commutes with the column's other gates.
  const seq = [];
  for (let k = a; k < b; k++) seq.push(k);
  for (let k = b - 2; k >= a; k--) seq.push(k);
  const others = slots.some((x, q) => q !== a && q !== b && x !== 'I')
    ? `(${slots.map((x, q) => (q === a || q === b ? 'I' : x)).join(' \\otimes ')})` : '';
  return { latex: [others, ...seq.map(adjacentSwap)].filter(Boolean).join(' '), compound: true };
}

/** Last resort (a controlled swap of non-adjacent qubits): named, not evaluable. */
function _fallback() {
  return { latex: '\\operatorname{U}', compound: false, fallback: true };
}

/* ---- The output state, as amplitudes of basis states ---- */

const AMP_EPS = 1e-9;

/** A real number in LaTeX, exactly where it looks exact: \frac{1}{\sqrt{2}}, \frac{\sqrt{3}}{2}, 0.2955. */
function _realLatex(x) {
  const t = niceReal(x).replace(/^−/, '-').replace(/√(\d+)/g, '\\sqrt{$1}');
  if (/\./.test(t)) return _surd2(x) || { latex: t, exact: false };
  const k = t.indexOf('/');
  if (k < 0) return { latex: t, exact: true };
  const neg = t.startsWith('-'), num = t.slice(neg ? 1 : 0, k), den = t.slice(k + 1).replace(/^\((.*)\)$/, '$1');
  return { latex: `${neg ? '-' : ''}\\frac{${num || '1'}}{${den}}`, exact: true };
}

/**
 * (p + r√2)/q, as Clifford+T circuits give (H·T·H has (2 + √2)/4): small p, r, q.
 * `sum`: it is written as a sum, so it needs brackets as a factor.
 */
function _surd2(x) {
  for (const q of [1, 2, 4, 8, 16]) {
    for (let r = -16; r <= 16; r++) {
      if (!r) continue;
      const p = Math.round(x * q - r * Math.SQRT2);
      if (!p || Math.abs(p) > 32 || Math.abs(x * q - p - r * Math.SQRT2) > 1e-9 * q) continue;
      const num = `${p}${r > 0 ? '+' : '-'}${Math.abs(r) === 1 ? '' : Math.abs(r)}\\sqrt{2}`;
      return q === 1 ? { latex: num, exact: true, sum: true } : { latex: `\\frac{${num}}{${q}}`, exact: true };
    }
  }
  return null;
}

/** A unit complex number as a phase: '' (1), '-', 'i', '-i', or e^{iπk/d}; null if not a nice multiple of π. */
function _phaseLatex([re, im]) {
  if (Math.abs(im) < AMP_EPS) return re > 0 ? '' : '-';
  if (Math.abs(re) < AMP_EPS) return im > 0 ? 'i' : '-i';
  const t = Math.atan2(im, re) / Math.PI;
  for (const d of [3, 4, 6, 8, 12, 16]) {
    const k = Math.round(t * d);
    if (Math.abs(t * d - k) > 1e-7) continue;
    const g = (a, b) => (b ? g(b, a % b) : Math.abs(a)), c = g(k, d), kk = k / c, dd = d / c;
    const sign = kk < 0 ? '-' : '', m = Math.abs(kk);
    return `e^{${sign}${m === 1 ? '' : m}i\\pi/${dd}}`;
  }
  return null;
}

/** One coefficient written in full: magnitude × phase, or a decimal a + bi when neither is nice. */
function _coeffLatex(z) {
  const mag = Math.hypot(z[0], z[1]);
  const ph = _phaseLatex([z[0] / mag, z[1] / mag]);
  const m = _realLatex(mag);
  if (ph !== null && m.exact) {
    const body = m.latex === '1' ? '' : m.sum ? `(${m.latex})` : m.latex;
    if (ph === '' || ph === '-') return { latex: ph + body, exact: true, sum: false };
    if (ph === 'i' || ph === '-i') return { latex: `${ph[0] === '-' ? '-' : ''}${body}i`, exact: true, sum: false };
    return { latex: `${body}${ph}`, exact: true, sum: false };
  }
  // otherwise its real and imaginary parts, each exact if it can be (else to 4 places)
  const part = v => (Math.abs(v) < AMP_EPS ? null : _realLatex(v));
  const re = part(z[0]), imAbs = part(Math.abs(z[1]));
  const im = imAbs && (imAbs.latex === '1' ? 'i' : imAbs.sum ? `(${imAbs.latex})i` : `${imAbs.latex}i`);
  const exact = (!re || re.exact) && (!imAbs || imAbs.exact);
  if (re && im) return { latex: `(${re.latex} ${z[1] < 0 ? '-' : '+'} ${im})`, exact };
  if (re) return { latex: re.sum ? `(${re.latex})` : re.latex, exact };
  return { latex: (z[1] < 0 ? '-' : '') + im, exact };
}

/** Terms joined into a sum: "a|00⟩ - b|11⟩" (a leading minus kept, later ones become " - "). */
const _joinTerms = terms => terms.map((t, k) => (k === 0 ? t : t.startsWith('-') ? `- ${t.slice(1)}` : `+ ${t}`)).join(' ');

/**
 * The circuit's output state as a sum over computational basis states, e.g.
 * \frac{1}{\sqrt{2}}(|00⟩ + |11⟩), with the chance of each outcome. Only for
 * a circuit whose every input is set (otherwise it is an operator, not a
 * state) and which neither measures nor discards; outputs with an effect
 * (a bra) are projected onto it, and the ket covers the open outputs.
 * @returns {{ latex: string, info: string, category: string, reason: string, outcomes?: {label:string,p:number}[] }}
 */
export function circuitAmplitudes(circ) {
  const none = why => ({ latex: '', info: why, category: 'D', reason: why });
  if (isMixedCircuit(circ)) return none('This circuit measures or discards, so its output is a mixture, not a single state: no amplitudes to list (the Numbers view shows its density operator)');
  if (circ.tensorOrder === 'little-endian') circ = mirrorQubits(circ);
  const n = circ.nQubits;
  if (Array.from({ length: n }, (_, q) => circ.inputs[q] || 'open').some(l => l === 'open'))
    return none('Amplitudes need every input set: with an open input the circuit is an operator, not a state');
  const T = circuitTensor(circ);
  if (!T) return none('Amplitudes need numbers: this circuit has a symbolic angle');
  const k = Math.round(Math.log2(T.rows));
  const label = i => (k ? i.toString(2).padStart(k, '0') : '');
  const amps = [];
  for (let i = 0; i < T.rows; i++) {
    const z = T.get(i, 0);
    if (Math.hypot(z[0], z[1]) > AMP_EPS) amps.push({ i, z });
  }
  const ket = i => (k ? `|${label(i)}\\rangle` : '');
  if (!amps.length) return { latex: k ? `0 ${ket(0)}` : '0', info: 'The state is zero: the outputs’ effects never happen', category: 'A', reason: 'Zero state', outcomes: [] };

  // all of one size: take it out, leaving phases inside — \frac{1}{2}(|00⟩ + i|01⟩ − …)
  const m0 = Math.hypot(amps[0].z[0], amps[0].z[1]);
  const same = amps.every(a => Math.abs(Math.hypot(a.z[0], a.z[1]) - m0) < 1e-9);
  const M = _realLatex(m0);
  let latex = null, exact = true;
  if (k && amps.length > 1 && same && M.exact) {
    const phases = amps.map(a => _phaseLatex([a.z[0] / m0, a.z[1] / m0]));
    if (phases.every(p => p !== null)) {
      const sum = _joinTerms(amps.map((a, j) => `${phases[j]}${ket(a.i)}`));
      latex = M.latex === '1' ? sum : `${M.sum ? `(${M.latex})` : M.latex}(${sum})`;
    }
  }
  if (latex === null) {
    const cs = amps.map(a => _coeffLatex(a.z));
    exact = cs.every(c => c.exact);
    latex = k ? _joinTerms(amps.map((a, j) => `${cs[j].latex}${ket(a.i)}`))
      : cs[0].latex === '' || cs[0].latex === '-' ? `${cs[0].latex}1` : cs[0].latex;   // a number: every input and output fixed
  }
  const outcomes = amps.map(a => ({ label: label(a.i), p: a.z[0] ** 2 + a.z[1] ** 2 }));
  const total = outcomes.reduce((s, o) => s + o.p, 0);
  const chances = k ? `Outcomes if measured: ${outcomes.slice(0, 16).map(o => `${o.label} ${percent(o.p / total)}`).join(', ')}${outcomes.length > 16 ? ', …' : ''}` : '';
  const projected = Array.from({ length: n }, (_, q) => circ.outputs[q] || 'open').some(l => l !== 'open');
  const notes = [chances,
    projected && k ? 'Wires with an output effect are projected onto it (the state is not normalized)' : '',
    exact ? '' : 'Some amplitudes are rounded to 4 places, so Verify will not match them exactly (Steps is exact)'].filter(Boolean);
  return { latex, info: notes.join(' · '), category: 'A', reason: `The output state, ${amps.length} basis state${amps.length > 1 ? 's' : ''}`, outcomes };
}
