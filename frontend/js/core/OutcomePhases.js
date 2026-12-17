/**
 * OutcomePhases — measurement outcomes written into phases, as PQS writes
 * them: aπ with a ∈ {0, 1} (aπ, aπ/2, aπ + α, aπ + bπ). A proof's "for all"
 * variables are such bits; each step (and each rewrite made in it) is checked
 * for every assignment of 0 and 1.
 *
 *   phaseWith(label, { a: '1' })   the label with those outcomes put in ("aπ" → "π")
 *   outcomeVarsIn(labels, vars)    which of the variables the labels use as outcomes
 *   assignments(vars)              every assignment of 0 and 1 to them
 */
import Phase from './Phase.js';
import { parsePhaseExpr } from './ProofCheck.js';

/** The outcome variable of a phase term's name ("aπ" → "a"), or null. */
export const outcomeOf = name => { const m = /^([a-z])π$/.exec(name); return m ? m[1] : null; };

/**
 * A phase label with its outcome variables given values: each term kaπ/d
 * becomes the multiple of π it is; other terms (α, π/4) stay. "aπ" with a = 1
 * is "π"; "aπ+bπ/2+α" with a = 1, b = 0 is "π+α". A label that is not a phase
 * expression is left alone.
 */
export function phaseWith(label, assign) {
  const e = parsePhaseExpr(label);
  if (!e) return label;
  let constant = e.constant, changed = false;
  const rest = {};
  for (const [name, r] of Object.entries(e.symbols)) {
    const v = outcomeOf(name);
    if (v && v in assign) { constant = constant.add(new Phase(r.num * Number(assign[v]), r.den)); changed = true; }
    else rest[name] = r;
  }
  if (!changed) return label;
  const terms = Object.entries(rest).map(([name, r]) => {
    const k = Math.abs(r.num);
    return { neg: r.num < 0, s: `${k === 1 ? '' : k}${name}${r.den === 1 ? '' : '/' + r.den}` };
  });
  let c = constant.mod2();
  if (c.num > c.den) c = c.sub(new Phase(2));                        // −π/2 rather than 3π/2
  if (!c.isZero()) terms.push({ neg: c.num < 0, s: new Phase(Math.abs(c.num), c.den).toString() });
  return terms.map((t, i) => (t.neg ? '-' : i ? '+' : '') + t.s).join('');
}

/** Which of `vars` the phase labels use as outcomes (aπ …). */
export function outcomeVarsIn(labels, vars) {
  const used = new Set();
  for (const l of labels) {
    const e = l && parsePhaseExpr(l);
    if (e) for (const name of Object.keys(e.symbols)) { const v = outcomeOf(name); if (v && vars.includes(v)) used.add(v); }
  }
  return vars.filter(v => used.has(v));
}

/** Every assignment of 0 and 1 to the variables. */
export function assignments(vars, values = ['0', '1']) {
  let out = [{}];
  for (const v of vars) out = out.flatMap(a => values.map(x => ({ ...a, [v]: x })));
  return out;
}
