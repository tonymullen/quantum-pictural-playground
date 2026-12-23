/**
 * Grader — checks an exercise's work, check by check. Each check is { kind, label, … }; the app registers what each
 * kind means (registerChecks), and the core knows one itself: 'choice', a multiple-choice question.
 *
 *   gradeExercise(checks, ctx) → { results: [{ label, ok, detail, id?, kind }], passed, total }
 *       ctx: { store (the DocumentStore, or anything with list(kind)), answers (the choices, by question id), … }
 *       and whatever else the app's checks read (App.gradingContext gives it for the open work)
 *   registerChecks({ kind(check, ctx) → { ok, detail } })
 *   checkKinds()   the kinds there are
 */
const GRADERS = {
  /** A multiple-choice question: answer is the right option's index (or a list of them: tick them all). */
  choice(c, { answers = {} } = {}) {
    const given = answers ? answers[c.id] : undefined;
    const got = (Array.isArray(given) ? given : given === undefined || given === null ? [] : [given]).map(Number).sort((a, b) => a - b);
    if (!got.length) return { detail: 'Not answered yet' };
    const multi = Array.isArray(c.answer);
    const want = (multi ? c.answer : [c.answer]).map(Number).sort((a, b) => a - b);
    if (got.length === want.length && got.every((x, k) => x === want[k])) return { ok: true, detail: '' };
    const wrong = got.find(x => !want.includes(x));
    const why = wrong !== undefined && Array.isArray(c.why) ? c.why[wrong] : null;
    if (why) return { detail: why };
    if (multi && wrong === undefined) return { detail: 'Right so far, but there is more to tick' };
    return { detail: multi ? 'Not quite: one you ticked is wrong' : 'Not that one: think again and try another' };
  },
};

export function registerChecks(kinds) { Object.assign(GRADERS, kinds); }
export const checkKinds = () => Object.keys(GRADERS);

export function gradeExercise(checks, ctx) {
  const results = (checks || []).map(c => {
    let r;
    try { r = GRADERS[c.kind] ? GRADERS[c.kind](c, ctx) : { ok: false, detail: `Unknown check ${c.kind}` }; }
    catch (e) { r = { ok: false, detail: `Could not check this: ${e.message}` }; }
    return { label: c.label, ok: !!r.ok, detail: r.detail || '', ...(c.id ? { id: c.id } : {}), kind: c.kind };
  });
  return { results, passed: results.filter(r => r.ok).length, total: results.length };
}
