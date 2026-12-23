/**
 * CodeEditor — stabilizer codes, as Picturing Quantum Software ch. 12 reads them (js/core/StabiliserCode.js).
 *
 * The code is its generators, typed one a line (Pauli strings, or PQS's compact X1X5X6X7), and, if you like,
 * its logical operators (X̄1 = …, Z̄1 = …; left empty, they are found). The editor shows:
 *   · ⟦n,k,d⟧ — are the generators commuting and independent, is it a CSS code, its distance and a lightest
 *     logical operator (PQS Def. 12.1.3)
 *   · the logical operators, checked (Exercise 12.5)
 *   · an error E: its syndrome, a least-weight decoding (Def. 12.1.9) and, for a code whose checks make a graph
 *     (the surface code), minimum-weight perfect matching (§12.2.4.1) — and whether E is corrected or becomes a
 *     logical error
 *   · transversal gates (§12.3.1): H, S and T on every qubit, CNOT between blocks, triorthogonality (Def. 12.3.10)
 * and makes an encoder: a ZX-diagram in X-form or Z-form for a CSS code (PQS (12.21)–(12.22)), or a circuit.
 * A surface code is drawn as its lattice, PQS (12.24): click a qubit to put an error on it.
 *
 * The code is kept in the panel's state, so it is saved with the workbook.
 */
import DocumentStore from '../../../core/js/editors/DocumentStore.js';
import CircuitDocument from '../CircuitEditor/CircuitDocument.js';
import DiagramNode, { NODE_TYPES } from '../DiagramEditor/DiagramNode.js';
import DiagramWire from '../DiagramEditor/DiagramWire.js';
import {
  distance, syndrome, decodeMinWeight, matchingDecode,
  outcome, transversal, encoderCircuit, parsePauliText, pauliString, compactString, weight, signOf, PRESETS, readCode, parseTPowers,
} from '../../core/StabiliserCode.js';
export { readCode };

const SVGNS = 'http://www.w3.org/2000/svg';
const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const sub = k => String(k).split('').map(d => SUBS[d]).join('');

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
const svg = (tag, attrs = {}) => { const e = document.createElementNS(SVGNS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };

/**
 * The encoder of a CSS code as a ZX-diagram, PQS (12.21) (X-form) or (12.22) (Z-form): an output spider on each
 * qubit, a spider with an input for each logical operator, an internal spider for each check, joined to the
 * outputs on their support. Time runs up the page, so the inputs are at the bottom. Draws into the diagram doc.
 */
export function encoderDiagram(doc, code, L, form = 'X') {
  const { n, gens, css } = code;
  const k = L.X.length;
  const out = form === 'X' ? NODE_TYPES.X_SPIDER : NODE_TYPES.Z_SPIDER, inner = form === 'X' ? NODE_TYPES.Z_SPIDER : NODE_TYPES.X_SPIDER;
  const supp = P => (form === 'X' ? P.x : P.z);
  const lows = [...L[form].map(P => ({ mask: supp(P), input: true })), ...css[form].map(i => ({ mask: supp(gens[i]), input: false }))];
  const gap = 64, width = Math.max(n, lows.length) * gap;
  const outs = [...Array(n).keys()].map(q => {
    const s = new DiagramNode(out, 80 + (width - n * gap) / 2 + q * gap, 80);
    s.inputs = 0; s.outputs = 1; s.label = '';
    doc.nodes.set(s.id, s);
    return s;
  });
  const lowNodes = lows.map((l, i) => {
    const s = new DiagramNode(inner, 80 + (width - lows.length * gap) / 2 + i * gap, l.input ? 300 : 240);
    s.inputs = l.input ? 1 : 0; s.outputs = 0; s.label = '';
    doc.nodes.set(s.id, s);
    return s;
  });
  const ins = Array(n).fill(0);
  lows.forEach(l => { for (let q = 0; q < n; q++) if ((l.mask >>> q) & 1) ins[q]++; });
  outs.forEach((s, q) => { s.inputs = ins[q]; });
  const next = Array(n).fill(0);
  lows.forEach((l, i) => {
    for (let q = 0; q < n; q++) if ((l.mask >>> q) & 1) {
      doc.wires.push(new DiagramWire(lowNodes[i].id, lowNodes[i].outputs++, outs[q].id, next[q]++));
    }
  });
  return doc;
}

export default class CodeEditor {
  static get typeName() { return 'Code Editor'; }
  static get foldsTools() { return true; }

  constructor(containerEl, options = {}) {
    const st = options.state || {};
    this.state = { gens: st.gens ?? PRESETS.steane.gens.join('\n'), logicals: st.logicals ?? (st.gens == null ? PRESETS.steane.logicals.join('\n') : ''), error: st.error || '', layout: st.layout || null, form: st.form === 'Z' ? 'Z' : 'X', tPowers: st.tPowers || '' };
    this.el = el('div', 'code-editor');
    containerEl.appendChild(this.el);

    // the bar: the codes of PQS ch. 12, and the encoders
    const bar = el('div', 'code-bar');
    const presets = el('select', 'editor-type-select');
    const o0 = el('option', '', 'Codes…'); o0.value = ''; presets.appendChild(o0);
    for (const [k, v] of Object.entries(PRESETS)) { const o = el('option', '', v.name); o.value = k; presets.appendChild(o); }
    const oe = el('option', '', 'Empty'); oe.value = 'empty'; presets.appendChild(oe);
    presets.addEventListener('change', () => { const k = presets.value; presets.value = ''; if (k) this._preset(k); });
    const btn = (text, title, fn) => { const b = el('button', 'code-btn', text); b.title = title; b.addEventListener('click', fn); return b; };
    this.formEl = el('select', 'editor-type-select');
    for (const [k, t] of [['X', 'X-form'], ['Z', 'Z-form']]) { const o = el('option', '', t); o.value = k; this.formEl.appendChild(o); }
    this.formEl.value = this.state.form;
    this.formEl.title = 'X-form: built from the X̄s and the X checks, PQS (12.21); Z-form: from the Z̄s and the Z checks, the colors reversed, (12.22)';
    this.formEl.addEventListener('change', () => { this.state.form = this.formEl.value; });
    this.diagBtn = btn('◇ Encoder as diagram', 'The encoder of a CSS code as a ZX-diagram, in generalized parity form (PQS §12.2.3)', () => this._asDiagram());
    this.circBtn = btn('▭ Encoder as circuit', 'An encoder as a circuit: the logical qubits come in on the open inputs, the other wires start fixed (PQS §12.1.5)', () => this._asCircuit());
    bar.append(presets, this.diagBtn, this.formEl, this.circBtn);
    this.el.appendChild(bar);

    // the body: what you type on the left, what it is on the right
    const body = el('div', 'code-body');
    const left = el('div', 'code-left');
    const genLab = el('div', 'code-dim', 'Generators, one a line (PQS’s X1X5X6X7 works too)');
    this.gensEl = el('textarea', 'code-text'); this.gensEl.spellcheck = false; this.gensEl.value = this.state.gens;
    const logLab = el('div', 'code-dim', 'Logical operators X̄ᵢ, Z̄ᵢ, as X1 = …, Z1 = … (or X = …, Z = … for one logical qubit; leave empty and they are found)');
    this.logEl = el('textarea', 'code-text code-text-short'); this.logEl.spellcheck = false; this.logEl.value = this.state.logicals;
    this.latticeEl = el('div', 'code-lattice');
    left.append(genLab, this.gensEl, logLab, this.logEl, this.latticeEl);
    this.reportEl = el('div', 'code-report');
    body.append(left, this.reportEl);
    this.el.appendChild(body);
    this.statusEl = el('div', 'code-status');
    this.el.appendChild(this.statusEl);

    const later = () => { clearTimeout(this._t); this._t = setTimeout(() => this.render(), 250); };
    this.gensEl.addEventListener('input', () => { this.state.gens = this.gensEl.value; later(); });
    this.logEl.addEventListener('input', () => { this.state.logicals = this.logEl.value; later(); });
    this.render();
  }

  getState() {
    const { gens, logicals, error, layout, form, tPowers } = this.state;
    return { gens, logicals, ...(error ? { error } : {}), ...(layout ? { layout } : {}), ...(form === 'Z' ? { form } : {}), ...(tPowers ? { tPowers } : {}) };
  }

  /** Show another code (from the Stabilizer View, say). */
  _load(st) {
    this.state = { ...this.state, gens: st.gens || '', logicals: st.logicals || '', error: st.error || '', layout: st.layout || null, tPowers: st.tPowers || '' };
    this.gensEl.value = this.state.gens; this.logEl.value = this.state.logicals;
    this.render();
  }

  _preset(key) {
    const p = PRESETS[key];
    this._load(p ? { gens: p.gens.join('\n'), logicals: p.logicals.join('\n'), layout: p.layout || null } : { gens: '', logicals: '' });
  }

  _say(text) { this.statusEl.textContent = text; }

  render() {
    const r = this.info = readCode(this.state);
    const { parsed, code } = r;
    const R = this.reportEl;
    R.innerHTML = '';
    const sec = title => { const s = el('div', 'code-sec'); if (title) s.appendChild(el('div', 'code-head', title)); R.appendChild(s); return s; };
    const line = (parent, text, cls = '') => { const d = el('div', `code-line ${cls}`, text); parent.appendChild(d); return d; };
    this.diagBtn.disabled = this.circBtn.disabled = true;
    this.formEl.disabled = true;
    this._renderLattice(null);

    // ⟦n,k,d⟧
    const top = sec();
    for (const e of parsed.errors) line(top, `Line ${e.line + 1}: ${e.why}`, 'bad');
    if (!code) { line(top, 'Type the generators of a stabilizer code, or choose one from Codes….', 'dim'); return; }
    const probs = [];
    for (const [i, j] of code.anticommute.slice(0, 4)) probs.push(`generators ${i + 1} and ${j + 1} anti-commute, so they cannot both stabilize a state`);
    for (const i of code.dependent) probs.push(`generator ${i + 1} is a product of the ones before it (the generators should be independent)`);
    for (const i of code.notHermitian) probs.push(`generator ${i + 1} has a sign ±i, so it is not self-adjoint`);
    if (code.minusI) probs.push('the generators multiply to −1, so no state is stabilized');
    const d = code.ok ? distance(code) : null;
    const dText = !d ? '?' : d.d ?? (d.atLeast ? `≥${d.atLeast}` : d.none ? '—' : '?');
    const h = el('div', 'code-big', `⟦${code.n},${code.k},${dText}⟧`);
    h.title = 'n physical qubits, k logical qubits, distance d (PQS §12.1.3)';
    top.appendChild(h);
    const chips = el('div', 'code-chips');
    const chip = (text, ok, title) => { const c = el('span', `code-chip ${ok ? 'ok' : 'bad'}`, text); c.title = title; chips.appendChild(c); };
    chip(code.anticommute.length ? 'not commuting' : 'commuting ✓', !code.anticommute.length, 'Every pair of generators commutes');
    chip(code.dependent.length ? 'not independent' : 'independent ✓', !code.dependent.length, 'No generator is a product of the others, so k = n − m (PQS §12.1.2)');
    if (code.css) chip(code.selfDual ? 'CSS, self-dual' : 'CSS', true, code.selfDual ? 'Each generator is all X or all Z (PQS §12.2), and the X checks and Z checks span the same space (Def. 12.3.7)' : 'Each generator is all X or all Z (PQS §12.2)');
    top.appendChild(chips);
    for (const p of probs) line(top, p, 'bad');
    if (!code.ok) return;
    line(top, `${code.n} physical qubit${code.n === 1 ? '' : 's'} and ${code.gens.length} generator${code.gens.length === 1 ? '' : 's'}, so k = ${code.n} − ${code.gens.length} = ${code.k} logical qubit${code.k === 1 ? '' : 's'}.`);
    if (d.none) line(top, 'With k = 0 the code holds no logical qubit: its generators fix a single stabilizer state (PQS §6.2).', 'dim');
    else if (d.d) {
      const t = Math.floor((d.d - 1) / 2);
      line(top, `d = ${d.d}: the lightest Pauli that commutes with every generator but is not a stabilizer is ${compactString(d.witness)} (PQS Def. 12.1.3). The code detects errors on up to ${d.d - 1} qubit${d.d - 1 === 1 ? '' : 's'} and corrects errors on up to ${t} (Thm 12.1.4).`);
    } else if (d.atLeast) line(top, `d ≥ ${d.atLeast}: the search for a lighter logical operator stopped there.`, 'dim');
    else if (d.why) line(top, `The distance is not known: ${d.why}.`, 'dim');

    // the logical operators
    const ls = sec('Logical operators');
    for (const e of r.given.errors) line(ls, `Line ${e.line + 1}: ${e.why}`, 'bad');
    if (r.L && code.k) {
      const k = code.k;
      for (let i = 0; i < k; i++) for (const t of ['X', 'Z']) {
        const P = r.L[t][i];
        if (!P) continue;
        const d = line(ls, `${t}̄${k > 1 ? sub(i + 1) : ''} = `);
        d.append(el('span', 'code-mono', pauliString(P, code.n)), el('span', 'code-dim', `  ${compactString(P)}, weight ${weight(P)}`));
      }
      line(ls, r.Lsource === 'given' ? 'As you gave them.' : 'Found for you: each made as light as multiplying by stabilizers can. Type your own below the generators to use others.', 'dim');
    }
    for (const p of r.Lproblems) line(ls, p, 'bad');
    if (!code.k) line(ls, 'None: k = 0.', 'dim');
    if (code.css && r.Lok && code.k) { this.diagBtn.disabled = false; this.formEl.disabled = false; }
    this.circBtn.disabled = !(code.k === 0 || r.Lok);

    // an error, its syndrome and its decoding
    const es = sec('An error and its syndrome');
    const row = el('div', 'code-row');
    const inp = el('input', 'code-input'); inp.type = 'text'; inp.spellcheck = false; inp.value = this.state.error; inp.placeholder = 'e.g. ' + 'I'.repeat(Math.max(0, code.n - 2)) + 'ZI';
    inp.title = 'A Pauli error on the physical qubits: a string, or compact (Z3, X1Z5)';
    inp.addEventListener('change', () => { this.state.error = inp.value.trim(); this.render(); });
    const clear = el('button', 'code-btn', 'Clear'); clear.addEventListener('click', () => { this.state.error = ''; this.render(); });
    row.append(el('span', 'code-dim', 'Error E = '), inp, clear);
    es.appendChild(row);
    let E = null, s = null, matched = null;
    if (this.state.error) {
      const pe = parsePauliText(this.state.error, code.n);
      if (pe.why) line(es, pe.why, 'bad');
      else if (pe.n != null && pe.n !== code.n) line(es, `It has ${pe.n} letters, and the code has ${code.n} qubits.`, 'bad');
      else E = pe.P;
    }
    if (E) {
      s = syndrome(code, E);
      line(es, `Syndrome s = ${s.join('')}: ${s.some(Boolean) ? `E anti-commutes with generator${s.filter(Boolean).length === 1 ? '' : 's'} ${s.map((b, j) => (b ? j + 1 : 0)).filter(Boolean).join(', ')}` : 'E commutes with every generator, so measuring them sees nothing'} (PQS §12.1.2).`);
      const say = (who, Q, extra = '') => {
        const o = outcome(code, r.Lok ? r.L : null, E, Q);
        const what = { none: 'there was no error', corrected: 'Q E is a stabilizer, so the error is corrected', logical: `Q E commutes with the code but is not a stabilizer: a logical error${o.logical ? `, ${o.logical}` : ''}`, uncorrected: 'Q E does not commute with the code' }[o.kind];
        line(es, `${who}: Q = ${compactString(Q)} (weight ${weight(Q)})${extra}. ${what[0].toUpperCase() + what.slice(1)}.`, o.kind === 'logical' || o.kind === 'uncorrected' ? 'bad' : 'ok');
      };
      if (!s.some(Boolean)) {
        const o = outcome(code, r.Lok ? r.L : null, E, { x: 0, z: 0, e: 0 });
        if (o.kind === 'corrected') line(es, 'E is a stabilizer: it does nothing to the encoded state.', 'ok');
        else if (o.kind === 'logical') line(es, `E is undetectable and not a stabilizer: a logical error${o.logical ? `, ${o.logical}` : ''}. Its weight, ${weight(E)}, is at least the distance.`, 'bad');
      } else {
        const D = decodeMinWeight(code, s);
        if (D && D.Q) say('Least-weight decoding', D.Q, D.how === 'split' ? ', its X part and Z part each as light as can be' : ' (Def. 12.1.9)');
        else line(es, 'Least-weight decoding: the search is too long for this code.', 'dim');
        if (code.css) {
          const M = matchingDecode(code, s);
          if (M.Q) { matched = M; say('Matching (§12.2.4.1)', M.Q); }
        }
      }
    } else line(es, code.n <= 30 ? 'Type an error, or click a qubit of the lattice when there is one.' : '', 'dim');

    // transversal gates
    if (code.k) {
      const ts = sec('Transversal gates (PQS §12.3.1)');
      const powers = this.state.tPowers ? parseTPowers(this.state.tPowers, code.n) : null;
      const tr = transversal(code, r.Lok ? r.L : null, { tPowers: powers });
      line(ts, code.css ? 'CNOT between two blocks: ✓, as for every CSS code (Thm 12.3.6).' : 'CNOT between two blocks: this is not a CSS code (Thm 12.3.6 is about CSS codes).', code.css ? 'ok' : 'dim');
      for (const U of ['H', 'S']) {
        const a = tr[U];
        if (!a.keeps) { line(ts, `${U} on every qubit: ✗, it does not keep the code (some generator is not sent to a stabilizer).`, 'dim'); continue; }
        const map = a.action ? a.action.map(m => `${m.from} ↦ ${m.to}`).join(', ') : '';
        line(ts, `${U} on every qubit: ✓ ${a.name ? `a logical ${a.name}` : 'a logical Clifford'}${map ? ` (${map})` : ''}.`, 'ok');
      }
      if (tr.T) {
        const T = tr.T;
        const what = powers ? 'Those powers of T' : 'T on every qubit';
        if (T.why) line(ts, `${what}: ${T.why}.`, 'dim');
        else if (!T.keeps) line(ts, `${what}: ✗, it does not keep the code.`, 'dim');
        else line(ts, `${what}: ✓ ${T.name ? `a logical ${T.name}` : `a diagonal logical gate: |a⟩ gets ω^(${T.phases.join(', ')}) for a = 0, 1, …`}.`, 'ok');
        const prow = el('div', 'code-row');
        const pin = el('input', 'code-input'); pin.type = 'text'; pin.spellcheck = false; pin.value = this.state.tPowers;
        pin.placeholder = Array(code.n).fill('1').join(' ');
        pin.title = 'A power of T for each qubit, mod 8: 1 is T, 7 is T† (PQS Example 12.3.13). Empty: T on every qubit';
        pin.addEventListener('change', () => { this.state.tPowers = pin.value.trim(); this.render(); });
        prow.append(el('span', 'code-dim', 'Powers of T:'), pin);
        ts.appendChild(prow);
        if (this.state.tPowers && !powers) line(ts, `Give one power of T for each of the ${code.n} qubits (1 for T, 7 for T†).`, 'bad');
      }
      if (tr.triorthogonal) {
        const t = tr.triorthogonal;
        line(ts, `With these X̄s, the matrix (I L_X ; 0 S_X) is ${t.strong ? 'strongly 3-even: the code is strongly triorthogonal, so T on every qubit is T† on every logical qubit (Thm 12.3.11)' : t.three ? '3-even but not strongly: the code is triorthogonal, so T on every qubit is a logical T up to a diagonal Clifford (Exercise 12.14)' : 'not 3-even: the code is not triorthogonal (Def. 12.3.10)'}.`, 'dim');
      }
    }
    this._renderLattice(s, E, matched);
  }

  /** The surface code's lattice, PQS (12.24): tiles and blobs for the checks; click a qubit to cycle its error. */
  _renderLattice(s, E = null, matched = null) {
    const box = this.latticeEl;
    box.innerHTML = '';
    const lay = this.state.layout, code = this.info && this.info.code;
    if (!lay || !code || code.n !== lay.rows * lay.cols) return;
    const cs = 52, m = 34, W = (lay.cols - 1) * cs + 2 * m, H = (lay.rows - 1) * cs + 2 * m;
    const at = q => [m + (q % lay.cols) * cs, m + Math.floor(q / lay.cols) * cs];
    const S = svg('svg', { class: 'code-lattice-svg', viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    const cx = W / 2, cy = H / 2;
    code.gens.forEach((g, j) => {
      const qs = []; for (let q = 0; q < code.n; q++) if (((g.x | g.z) >>> q) & 1) qs.push(at(q));
      const kind = !g.z ? 'x' : !g.x ? 'z' : 'mixed', fired = s && s[j];
      let shape;
      if (qs.length === 2) {
        const [[x1, y1], [x2, y2]] = qs, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        let nx = -(y2 - y1), ny = x2 - x1; const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
        if (nx * (mx - cx) + ny * (my - cy) < 0) { nx = -nx; ny = -ny; }        // bulge away from the middle
        shape = svg('path', { d: `M${x1},${y1} Q${mx + nx * cs * 0.9},${my + ny * cs * 0.9} ${x2},${y2} Z` });
      } else {
        const gx = qs.reduce((a, p) => a + p[0], 0) / qs.length, gy = qs.reduce((a, p) => a + p[1], 0) / qs.length;
        qs.sort((a, b) => Math.atan2(a[1] - gy, a[0] - gx) - Math.atan2(b[1] - gy, b[0] - gx));
        shape = svg('polygon', { points: qs.map(p => p.join(',')).join(' ') });
      }
      shape.setAttribute('class', `code-check ${kind}${fired ? ' fired' : ''}`);
      shape.appendChild(Object.assign(svg('title'), { textContent: `Generator ${j + 1}: ${compactString(g)}${fired ? ' — it fires: the error anti-commutes with it' : ''}` }));
      S.appendChild(shape);
    });
    if (matched) for (const p of matched.pairs) {
      for (const q of p.path) { const [x, y] = at(q); S.appendChild(svg('circle', { cx: x, cy: y, r: 15, class: `code-fix ${p.kind.toLowerCase()}` })); }
    }
    for (let q = 0; q < code.n; q++) {
      const [x, y] = at(q), xb = E ? (E.x >>> q) & 1 : 0, zb = E ? (E.z >>> q) & 1 : 0;
      const letter = xb && zb ? 'Y' : xb ? 'X' : zb ? 'Z' : '';
      const g = svg('g', { class: 'code-qubit' });
      g.appendChild(svg('circle', { cx: x, cy: y, r: 10, class: letter ? `err ${letter.toLowerCase()}` : '' }));
      const t = svg('text', { x, y: y + 4 }); t.textContent = letter || String(q + 1); if (!letter) t.setAttribute('class', 'num');
      g.appendChild(t);
      g.appendChild(Object.assign(svg('title'), { textContent: `Qubit ${q + 1}: click to put an X, Z or Y error on it` }));
      g.addEventListener('click', () => this._cycle(q));
      S.appendChild(g);
    }
    box.appendChild(S);
    if (matched && matched.pairs.length) box.appendChild(el('div', 'code-dim', 'Rings: the correction matching chose, along shortest paths between the checks that fired (or to the boundary).'));
  }

  /** Click a qubit: its error goes I → X → Z → Y → I. */
  _cycle(q) {
    const n = this.info.code.n;
    let E = { x: 0, z: 0, e: 0 };
    if (this.state.error) { const pe = parsePauliText(this.state.error, n); if (!pe.why) E = pe.P; }
    const xb = (E.x >>> q) & 1, zb = (E.z >>> q) & 1;
    const [nx, nz] = !xb && !zb ? [1, 0] : xb && !zb ? [0, 1] : !xb && zb ? [1, 1] : [0, 0];
    const b = 1 << q;
    const x = (E.x & ~b) | (nx ? b : 0), z = (E.z & ~b) | (nz ? b : 0);
    this.state.error = (x | z) ? pauliString({ x, z, e: [...Array(n).keys()].reduce((a, t) => a + (((x & z) >>> t) & 1), 0) % 4 }, n) : '';
    this.render();
  }

  /** The encoder as a ZX-diagram of the workbook. */
  _asDiagram() {
    const { code, L, Lok } = this.info || {};
    if (!code || !code.ok || !code.css || !Lok) { this._say('A CSS code with its logical operators makes a diagram'); return; }
    if (code.gens.some(g => signOf(g)) || [...L.X, ...L.Z].some(P => signOf(P))) { this._say('The diagram is drawn for generators and logical operators with + signs'); return; }
    const form = this.state.form;
    if (L[form].some(P => (form === 'X' ? P.z : P.x))) { this._say(`The ${form}-form needs all-${form} ${form}̄s`); return; }
    const d = DocumentStore.create('diagram', `Encoder, ${form}-form (⟦${code.n},${code.k}⟧)`);
    encoderDiagram(d, code, L, form);
    d._undoStack = [];
    d.notify && d.notify();
    window.dispatchEvent(new CustomEvent('qpp:open-view', { detail: { type: 'Diagram Editor', docId: d.id, owner: this } }));
    this._say(form === 'X'
      ? 'Made the X-form of the encoder (PQS (12.21)): an X spider on each output, a Z spider with an input for each X̄ and an internal Z spider for each X check, each joined to the qubits it acts on. It is the encoder up to a number.'
      : 'Made the Z-form of the encoder (PQS (12.22)): a Z spider on each output, an X spider with an input for each Z̄ and an internal X spider for each Z check, each joined to the qubits it acts on. It is the encoder up to a number.');
  }

  /** The encoder as a circuit of the workbook. */
  _asCircuit() {
    const { code, L, Lok } = this.info || {};
    if (!code || !code.ok || (code.k && !Lok)) { this._say('The code and its logical operators need to be right first'); return; }
    const r = encoderCircuit(code, code.k ? L : { X: [], Z: [] });
    if (r.why) { this._say(`No encoder: ${r.why}`); return; }
    const c = DocumentStore.add(CircuitDocument.fresh(`Encoder (⟦${code.n},${code.k}⟧)`, code.n));
    c._edit(() => { c.columns = r.circuit.columns; c.inputs = [...r.circuit.inputs]; });
    c._undoStack = [];
    window.dispatchEvent(new CustomEvent('qpp:open-view', { detail: { type: 'Circuit Editor', docId: c.id, owner: this } }));
    const wires = r.logicalWires.map((w, i) => `${code.k > 1 ? `logical qubit ${i + 1}` : 'the logical qubit'} on qubit ${w}`).join(', ');
    this._say(r.form === 'parity'
      ? `Made a CNOT encoder in parity form (PQS (12.21)): |+⟩ on one qubit of each X check, each X̄ fanned out from a qubit of its own${wires ? ` (${wires})` : ''}.`
      : `Made a Clifford encoder from the code’s tableau: Z on each fixed |0⟩ becomes a generator, and X and Z on the open inputs become X̄ and Z̄${wires ? ` (${wires})` : ''}.`);
  }

  onResize() {}
  destroy() { clearTimeout(this._t); this.el.remove(); }
}
