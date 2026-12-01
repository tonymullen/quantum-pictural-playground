/**
 * StateParts — what can honestly be shown of part of a state.
 *
 * A state of n wires is given as its density matrix ρ (wire 0 the most
 * significant bit of an index, in ⊗ order). Two things are asked of it:
 *
 *   split on the measured wires — a measurement makes the whole state a
 *     mixture, but each outcome b (with probability p_b) leaves the other
 *     wires in a state of their own, ρ_b: a pure state has amplitudes again;
 *   show only some wires — the state of those wires is the partial trace of
 *     ρ_b over the others. It has amplitudes (up to a global phase) only if
 *     it is pure. If ρ_b is pure but the part is not, the part is entangled
 *     with the wires left out: it has no amplitudes of its own, only the
 *     probabilities of measuring just it.
 *
 *   stateParts(rho, kinds, { show, split }) → { panels, measured, … }
 */
import Tensor from './Tensor.js';
import C from './Complex.js';
import { rank } from './LinAlg.js';
import { pureVector } from './DensityMatrix.js';

const TOL = 1e-10;

/** The bits of index i at the given wire positions (of n), as one number, first wire most significant. */
function pick(i, n, wires) {
  let v = 0;
  for (const w of wires) v = (v << 1) | ((i >> (n - 1 - w)) & 1);
  return v;
}

/** ρ restricted to the wires `keep`, the other wires traced out. */
export function partialTrace(rho, n, keep) {
  const others = [...Array(n).keys()].filter(w => !keep.includes(w));
  const out = Tensor.zeros(1 << keep.length, 1 << keep.length);
  for (let r = 0; r < rho.rows; r++) {
    const ro = pick(r, n, others), rk = pick(r, n, keep);
    for (let c = 0; c < rho.cols; c++) {
      if (pick(c, n, others) !== ro) continue;
      const v = rho.get(r, c);
      if (C.isZero(v)) continue;
      const ck = pick(c, n, keep);
      out.set(rk, ck, C.add(out.get(rk, ck), v));
    }
  }
  return out;
}

/** The (unnormalised) state of the other wires when the wires `on` read `bits`: its trace is the probability. */
export function condition(rho, n, on, bits) {
  const keep = [...Array(n).keys()].filter(w => !on.includes(w));
  const out = Tensor.zeros(1 << keep.length, 1 << keep.length);
  for (let r = 0; r < rho.rows; r++) {
    if (pick(r, n, on) !== bits) continue;
    const rk = pick(r, n, keep);
    for (let c = 0; c < rho.cols; c++) {
      if (pick(c, n, on) !== bits) continue;
      out.set(rk, pick(c, n, keep), rho.get(r, c));
    }
  }
  return { rho: out, wires: keep };
}

/** |ψ⟩⟨ψ| for a column vector. */
export function outer(psi) {
  const N = psi.rows, rho = Tensor.zeros(N, N);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) rho.set(i, j, C.mul(psi.get(i, 0), C.conj(psi.get(j, 0))));
  return rho;
}

const traceOf = rho => { let t = 0; for (let i = 0; i < rho.rows; i++) t += rho.get(i, i)[0]; return t; };
const scaled = (rho, k) => new Tensor(rho.rows, rho.cols, rho.d.map(z => [z[0] * k, z[1] * k]));
const isPure = rho => rho.rows === 1 || rank(rho) === 1;
const purityOf = rho => { const t = traceOf(rho); return t > TOL ? traceOf(Tensor.mul(rho, rho)) / (t * t) : 0; };

/**
 * @param {Tensor} rho   the whole state's density matrix (any trace)
 * @param {('q'|'c')[]} kinds  each wire: quantum, or classical (measured)
 * @param {{ show?: number[], split?: boolean }} opts
 *   show — the wire positions to show (default all); split — one panel per
 *   outcome of the measured wires (default true)
 * @returns {{ panels: object[], measured: number[], split: boolean, show: number[] }}
 *   each panel: { outcome: {wire,bit}[], p, wires: number[] (shown, unmeasured),
 *     amps: [re,im][] (pure, normalised) | null, probs: number[],
 *     pure, purity, entangledWith: number[]|null (wires it is entangled with),
 *     mixedBy: 'measured'|'mixed'|null }
 */
export function stateParts(rho, kinds, { show, split = true } = {}) {
  const n = kinds.length;
  const shown = (show && show.length ? [...new Set(show)].filter(w => w >= 0 && w < n) : [...Array(n).keys()]).sort((a, b) => a - b);
  const measured = kinds.map((k, w) => (k === 'c' ? w : -1)).filter(w => w >= 0);
  const on = split ? measured : [];
  const total = traceOf(rho);
  const panels = [];
  for (let bits = 0; bits < (1 << on.length); bits++) {
    const { rho: rb, wires: rest } = condition(rho, n, on, bits);
    const p = total > TOL ? traceOf(rb) / total : 0;
    if (p < 1e-12) continue;
    const outcome = on.map((w, k) => ({ wire: w, bit: (bits >> (on.length - 1 - k)) & 1 }));
    const wires = shown.filter(w => rest.includes(w));
    const local = wires.map(w => rest.indexOf(w));
    const whole = scaled(rb, 1 / traceOf(rb));
    const part = local.length === rest.length ? whole : partialTrace(whole, rest.length, local);
    const probs = Array.from({ length: part.rows }, (_, i) => Math.max(0, part.get(i, i)[0]));
    const pure = isPure(part);
    let amps = null;
    if (pure && part.rows > 1) {
      const v = pureVector(part);
      if (v) { const nm = Math.sqrt(v.d.reduce((a, z) => a + C.abs2(z), 0)); amps = v.d.map(z => [z[0] / nm, z[1] / nm]); }
    }
    let entangledWith = null, mixedBy = null;
    if (!pure) {
      if (isPure(whole)) {
        // the part is mixed only because it is entangled with the wires left out: which of them?
        // (the fewest of them that, taken with it, make a pure state: drop any not needed)
        let need = rest.filter(w => !wires.includes(w));
        for (const w of [...need]) {
          const trial = need.filter(x => x !== w);
          const with_ = rest.filter(x => wires.includes(x) || trial.includes(x)).map(x => rest.indexOf(x));
          if (isPure(partialTrace(whole, rest.length, with_))) need = trial;
        }
        entangledWith = need;
      } else mixedBy = !split && measured.length ? 'measured' : 'mixed';
    }
    panels.push({ outcome, p, wires, amps, probs, pure, purity: purityOf(part), entangledWith, mixedBy });
  }
  return { panels, measured, split, show: shown, n };
}
