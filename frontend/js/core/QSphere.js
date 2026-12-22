/**
 * QSphere — where each basis state of n qubits sits on the Q-sphere (as in Qiskit's plot_state_qsphere).
 *
 * Latitude, as in Qiskit: the number of 1s in a basis state, its Hamming weight w. |0…0⟩ is at the north pole,
 * |1…1⟩ at the south, and the states with w ones on the circle at polar angle π·w/n.
 *
 * Longitude, the Playground's own choice (Qiskit only spreads a circle's states evenly, in no meaningful order):
 * each qubit k has a direction around the sphere, at angle 2πk/n, and a basis state faces the qubits that are 1
 * in it — the direction of the sum of theirs. So |100⟩, |010⟩, |001⟩ face q0, q1, q2; |110⟩ faces between q0 and
 * q1; a state and its complement face opposite ways. Flipping one bit moves a state to the next circle, toward
 * (or away from) that qubit's direction, so states one bit flip apart are close together. (Each qubit's
 * direction is weighted a little differently, 1 + 0.1·k, so that no state's sum is zero.) The states of a circle
 * are then spaced evenly, in the order of those directions and turned to match them as nearly as can be, so no
 * two dots fall on top of each other.
 *
 * The labels are read as written (basisLabels: the panel's own ⊗ order, as kets like |010⟩; only the 0s and 1s
 * count): the k-th digit is the k-th qubit shown.
 *
 *   qsphereLayout(labels)  → [{ label, bits, index, weight, facing, p: [x, y, z] }] for the basis labels, in order
 */
export function qsphereLayout(labels) {
  const bitsOf = label => String(label).replace(/[^01]/g, '');
  const n = labels.length ? bitsOf(labels[0]).length : 0;
  const rings = new Map();
  const out = labels.map((label, index) => {
    const bits = bitsOf(label);
    let x = 0, y = 0, weight = 0;
    for (let k = 0; k < n; k++) {
      if (bits[k] !== '1') continue;
      weight++;
      const a = 2 * Math.PI * k / n, m = 1 + 0.1 * k;
      x += m * Math.cos(a); y += m * Math.sin(a);
    }
    const facing = Math.atan2(y, x);
    if (!rings.has(weight)) rings.set(weight, []);
    const e = { label, bits, index, weight, facing, p: null };
    rings.get(weight).push(e);
    return e;
  });
  for (const [w, list] of rings) {
    const theta = n ? Math.PI * w / n : 0;
    const k = list.length;
    list.sort((a, b) => a.facing - b.facing || a.index - b.index);
    // evenly spaced in that order, turned by the offset that best matches the directions (a circular mean)
    let sx = 0, sy = 0;
    list.forEach((e, j) => { const d = e.facing - 2 * Math.PI * j / k; sx += Math.cos(d); sy += Math.sin(d); });
    const offset = k > 1 && Math.hypot(sx, sy) > 1e-9 ? Math.atan2(sy, sx) : (list[0] ? list[0].facing : 0);
    list.forEach((e, j) => {
      const phi = offset + 2 * Math.PI * j / k;
      e.p = [Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta)].map(v => (Math.abs(v) < 1e-12 ? 0 : v));
    });
  }
  return out;
}
