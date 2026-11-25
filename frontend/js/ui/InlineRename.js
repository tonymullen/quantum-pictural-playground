/**
 * InlineRename — name or rename a document in place: a text box opens over
 * the document menu. Enter (or clicking away) keeps the name, Escape keeps the
 * old one. An empty name, or one another document of the same kind already
 * has, is refused with a message (exercises and their checks find documents
 * by name, so names stay unique).
 *
 *   renameButton({ title, onClick })     the ✎ button beside a document menu
 *   renameInPlace(menuEl, { value, kind, taken, onCommit, select })
 *     menuEl    the <select> the box stands in for while it is open
 *     value     the current name;  select: true selects it (a new document)
 *     kind      'diagram', 'circuit' or 'proof' (for the messages)
 *     taken     name → true if another document already has it
 *     onCommit  name → void (called only with a new, valid name)
 */
export function renameButton({ title, onClick }) {
  const b = document.createElement('button');
  b.className = 'diagram-tool-btn circuit-text-btn rename-btn';
  b.textContent = '✎';
  b.title = title;
  b.addEventListener('click', onClick);
  return b;
}

export function renameInPlace(menuEl, { value, kind, taken = () => false, onCommit, select = false }) {
  if (!menuEl || !menuEl.parentNode || menuEl._renaming) return;
  menuEl._renaming = true;
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'rename-input';
  input.value = value;
  input.spellcheck = false;
  input.setAttribute('aria-label', `Name of this ${kind}`);
  // Drawn over the menu (which keeps its place, hidden), so the bar never shifts: a click on
  // another button while the box is open lands where it was aimed
  const r = menuEl.getBoundingClientRect();
  Object.assign(input.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top + r.height / 2 - 11}px`,
    width: `${Math.max(r.width, 160)}px`, zIndex: 50 });
  menuEl.style.visibility = 'hidden';
  document.body.appendChild(input);
  input.focus();
  if (select) input.select(); else input.setSelectionRange(value.length, value.length);

  let done = false;
  const finish = keep => {
    if (done) return;
    const name = input.value.trim();
    if (keep && name !== value) {
      if (!name) { refuse(`A ${kind} needs a name`); return; }
      if (taken(name)) { refuse(`There is already a ${kind} called “${name}”`); return; }
    }
    done = true;
    input.remove();
    menuEl.style.visibility = '';
    menuEl._renaming = false;
    if (keep && name && name !== value) onCommit(name);
  };
  const refuse = msg => {
    input.classList.add('invalid');
    input.title = msg;
    input.setCustomValidity(msg);
    input.reportValidity();
    input.focus();
  };
  input.addEventListener('input', () => { input.classList.remove('invalid'); input.title = ''; input.setCustomValidity(''); });
  input.addEventListener('keydown', e => {
    e.stopPropagation();                         // typing a name is not an editor shortcut
    if (e.key === 'Enter') { e.preventDefault(); finish(true); }
    if (e.key === 'Escape') { e.preventDefault(); finish(false); }
  });
  input.addEventListener('blur', () => {
    // clicking away keeps a valid name, and drops an invalid one
    const name = input.value.trim();
    finish(!!name && (name === value || !taken(name)));
  });
}

/** Why a document cannot be renamed here, or null: an exercise refers to it by name. */
export function renameBlockedBy(exercise, name, namesUsedBy) {
  if (exercise && !exercise.draft && exercise.checks && namesUsedBy(exercise.checks).has(name))   // (a draft's checks follow a rename)
    return `This exercise refers to “${name}” by name, so it keeps that name`;
  return null;
}
