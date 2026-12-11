/**
 * RuleReference — the named rules a proof step can use (RuleBook.js), to
 * look up and to pick from.
 *
 *   ┌ 🔍 search · [ ] only rules for strict proofs                      ┐
 *   │ Wiring: only connectivity matters                                 │
 *   │   Yanking (4.8)           PQP (4.8)        every theory           │
 *   │   A cap and a cup joined in a snake are a plain wire.             │
 *   │   How: T (Pull taut) …                         [Use for D₃]       │
 *   └ …                                                                 ┘
 *
 * "Use for Dₖ" names the rule on the step open in a Proof Editor (the
 * qpp:rule-pick event); the Proof Editor says which step that is
 * (qpp:proof-step).
 */
import { RULES, FAMILIES, searchRules, strictAllows } from '../../core/RuleBook.js';

export default class RuleReference {
  static get typeName() { return 'Rule Reference'; }

  constructor(containerEl, options = {}) {
    const st = options.state || {};
    this.el = document.createElement('div');
    this.el.className = 'rule-ref';
    containerEl.appendChild(this.el);
    const bar = document.createElement('div');
    bar.className = 'rule-ref-bar';
    this.searchEl = document.createElement('input');
    this.searchEl.type = 'search';
    this.searchEl.placeholder = 'Search rules (yank, adjoint, 4.30, zero …)';
    this.searchEl.value = st.q || '';
    this.searchEl.addEventListener('input', () => this.render());
    this.searchEl.addEventListener('keydown', e => e.stopPropagation());
    const lab = document.createElement('label');
    lab.className = 'rule-ref-strict';
    this.strictBox = document.createElement('input'); this.strictBox.type = 'checkbox'; this.strictBox.checked = !!st.strict;
    this.strictBox.addEventListener('change', () => this.render());
    lab.append(this.strictBox, document.createTextNode(' Only rules for strict proofs'));
    lab.title = 'Rules that hold in every process theory and are checked without numbers';
    this.countEl = document.createElement('span'); this.countEl.className = 'rule-ref-count';
    bar.append(this.searchEl, lab, this.countEl);
    this.listEl = document.createElement('div');
    this.listEl.className = 'rule-ref-list';
    this.el.append(bar, this.listEl);
    this.target = null;      // { proofName, step: 'D₃', editable }
    this._onStep = e => { this.target = e.detail || null; this.render(); };
    window.addEventListener('qpp:proof-step', this._onStep);
    window.dispatchEvent(new Event('qpp:proof-step-ask'));
    this.render();
  }

  getState() { return { q: this.searchEl.value, strict: this.strictBox.checked }; }

  render() {
    const q = this.searchEl.value.trim();
    const shown = (q ? searchRules(q) : RULES).filter(r => !this.strictBox.checked || strictAllows(r) || r.strictWhen || r.kind === 'inference');
    this.countEl.textContent = `${shown.length} of ${RULES.length}`;
    this.listEl.innerHTML = '';
    if (!shown.length) { const p = document.createElement('div'); p.className = 'rule-ref-none'; p.textContent = 'No rule matches'; this.listEl.appendChild(p); return; }
    for (const [fam, title] of FAMILIES) {
      const rs = shown.filter(r => r.family === fam);
      if (!rs.length) continue;
      const h = document.createElement('h3'); h.textContent = title; this.listEl.appendChild(h);
      for (const r of rs) this.listEl.appendChild(this._card(r));
    }
  }

  _card(r) {
    const c = document.createElement('div');
    c.className = 'rule-card';
    c.dataset.rule = r.id;
    const top = document.createElement('div'); top.className = 'rule-card-top';
    const name = document.createElement('b'); name.textContent = r.name;
    const ref = document.createElement('span'); ref.className = 'rule-ref-pqp'; ref.textContent = r.ref;
    // its name in Picturing Quantum Software, beside PQP's: a short name in brackets, (sc); an equation or theorem as it is,
    // and not at all when the citation already gives it (a rule that only PQS has)
    const pqsName = r.pqs && (/^[a-z]+$/i.test(r.pqs) ? `(${r.pqs})` : r.pqs);
    if (pqsName && !(r.ref || '').startsWith('PQS')) {
      const q = document.createElement('span'); q.className = 'rule-ref-pqs'; q.textContent = `PQS ${pqsName}`;
      q.title = `Picturing Quantum Software (Kissinger and van de Wetering) calls this rule ${pqsName}`;
      ref.append(' · ', q);
    }
    const th = document.createElement('span');
    th.className = 'rule-theory ' + (strictAllows(r) || r.strictWhen ? 'any' : r.kind === 'inference' ? 'any' : 'linear');
    th.textContent = r.kind === 'inference' ? 'from an equation' : strictAllows(r) ? 'every theory' : r.strictWhen ? 'every theory, for ' + r.strictWhen.replace(/^always.*/, 'phase-free spiders') : 'linear maps';
    th.title = r.kind === 'inference' ? 'Makes a new line of a proof from a line already proved (or another proof)'
      : strictAllows(r) ? 'Holds in every process theory: a strict proof may use it'
      : r.strictWhen ? `Holds in every process theory with spiders for ${r.strictWhen.replace(/^always.*/, 'phase-free spiders')}: a strict proof may use it there, and not with phases` : 'Holds for linear maps (checked with numbers): not in a strict proof';
    top.append(name, ref, th);
    const stmt = document.createElement('div'); stmt.className = 'rule-statement'; stmt.textContent = r.statement;
    const how = document.createElement('div'); how.className = 'rule-how'; how.textContent = `How: ${r.how}`;
    c.append(top, stmt, how);
    if (this.target && this.target.editable && r.kind !== 'inference') {
      const b = document.createElement('button');
      b.className = 'numbers-btn rule-use';
      b.textContent = `Use for ${this.target.step}`;
      b.title = `Name this rule on step ${this.target.step} of “${this.target.proofName}”`;
      b.addEventListener('click', () => window.dispatchEvent(new CustomEvent('qpp:rule-pick', { detail: { ruleId: r.id, name: r.name } })));
      c.appendChild(b);
    }
    return c;
  }

  onResize() {}
  destroy() { window.removeEventListener('qpp:proof-step', this._onStep); this.el.remove(); }
}
