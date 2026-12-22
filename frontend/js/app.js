/**
 * App Entry Point — Quantum Pictural Playground
 *
 * Registers editor types, builds the app bar and the Blender-style layout,
 * connects to the server (if there is one) and opens a new, empty workbook
 * under a welcome splash (or the workbook a ?demo= / ?open= link names).
 */
import apiBase from '../core/js/lib/ApiBase.js';
import { connectProgress } from '../core/js/lib/ProgressSync.js';
import Account from '../core/js/lib/Account.js';
import { openAccountDialog } from '../core/js/ui/AccountDialog.js';
import { toast as panelToast } from '../core/js/ui/Toast.js';
import { showSplash } from '../core/js/ui/Splash.js';
import ClassesPanel from '../core/js/editors/ClassesPanel/ClassesPanel.js';
import AdminPanel from '../core/js/editors/AdminPanel/AdminPanel.js';
import EditorRegistry from '../core/js/editors/EditorRegistry.js';
import DiagramEditor from './editors/DiagramEditor/DiagramEditor.js';
import DiracEditor from './editors/DiracEditor/DiracEditor.js';
import CircuitEditor from './editors/CircuitEditor/CircuitEditor.js';
import EquationEditor from './editors/EquationEditor/EquationEditor.js';
import NumbersView from './editors/NumbersView/NumbersView.js';
import AmplitudeViewer from './editors/AmplitudeViewer/AmplitudeViewer.js';
import BooleanView from './editors/BooleanView/BooleanView.js';
import Optimiser from './editors/Optimiser/Optimiser.js';
import ApproxView from './editors/ApproxView/ApproxView.js';
import StabiliserView from './editors/StabiliserView/StabiliserView.js';
import PatternEditor from './editors/PatternEditor/PatternEditor.js';
import CodeEditor from './editors/CodeEditor/CodeEditor.js';
import Scratchpad from './editors/Scratchpad/Scratchpad.js';
import ExportEditor from '../core/js/editors/ExportEditor/ExportEditor.js';
import RuleReference from './editors/RuleReference/RuleReference.js';
import SumEditor from './editors/SumEditor/SumEditor.js';
import { shareURL, decodeWorkbook, workFromHash, workHash } from '../core/js/workbooks/ShareLink.js';
import { openShareDialog } from '../core/js/ui/ShareDialog.js';
import WorkbookBrowser from '../core/js/editors/WorkbookBrowser/WorkbookBrowser.js';
import ExercisePanel from '../core/js/editors/ExercisePanel/ExercisePanel.js';
import LayoutManager from '../core/js/layout/LayoutManager.js';
import DocumentStore from '../core/js/editors/DocumentStore.js';
import CircuitDocument from './editors/CircuitEditor/CircuitDocument.js';
import { derivedDiagram } from './editors/CircuitEditor/CircuitDiagramLink.js';
import Session from '../core/js/workbooks/WorkbookSession.js';
import { WORKSPACES, applyWorkspace, workspaceById } from './layout/Workspaces.js';
import { installTapTips } from '../core/js/ui/TapTips.js';
import { palette, setPalette, PALETTES } from './core/Palette.js';

// Register available editor types
EditorRegistry.register(CircuitEditor);
EditorRegistry.register(DiagramEditor);
EditorRegistry.register(DiracEditor);
EditorRegistry.register(EquationEditor);
EditorRegistry.register(NumbersView);
EditorRegistry.register(AmplitudeViewer);
EditorRegistry.register(BooleanView);
EditorRegistry.register(Optimiser);
EditorRegistry.register(ApproxView);
EditorRegistry.register(StabiliserView);
EditorRegistry.register(PatternEditor);
EditorRegistry.register(CodeEditor);
EditorRegistry.register(Scratchpad);
EditorRegistry.register(ExportEditor);
EditorRegistry.register(RuleReference);
EditorRegistry.register(SumEditor);
EditorRegistry.register(WorkbookBrowser);
EditorRegistry.register(ExercisePanel);
EditorRegistry.register(ClassesPanel);
EditorRegistry.register(AdminPanel);

// On a touch screen, a tap shows the tooltips a mouse sees by hovering
installTapTips();

// ---- App bar: the open workbook, Save, Workbooks ----
const bar = document.getElementById('app-bar');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
// On a narrow screen the bar keeps to icons (css: .app-label) and the title to “QPP”
const narrowBar = typeof matchMedia === 'function' ? matchMedia('(max-width: 1100px)') : { matches: false, addEventListener() {} };
/** A bar button: an icon, and a label that a narrow screen leaves out (the tooltip still names it). */
const barBtn = (tag, icon, label, tip) => {
  const b = el(tag, 'wb-btn app-bar-btn');
  b.append(el('span', 'app-icon', icon), el('span', 'app-label', label));
  b.title = tip ? `${label}: ${tip}` : label;
  return b;
};
const title = el('button', 'app-title');
title.append(el('span', 'app-title-long', 'Quantum Pictural Playground'), el('span', 'app-title-short', 'QPP'));
title.title = 'Quantum Pictural Playground: show the welcome card';
// Over anything but a fresh, empty workbook, the card also offers a new one (asking first if there are unsaved changes)
const startFresh = () => {
  if (Session.dirty && !confirm('Start a new, empty workbook? Your unsaved changes to this one will be lost.')) return;
  Session.newWorkbook(undefined, { empty: true });
};
title.addEventListener('click', () => showSplash({ signedIn: !!Account.user, hasServer: Account.reachable, onDemand: true,
  onNew: Session.current && Session.current.empty && !Session.dirty ? null : startFresh }));
const workbookEl = el('span', 'app-workbook');
const saveBtn = el('button', 'wb-btn', 'Save');
const browseBtn = barBtn('button', '▤', 'Workbooks', 'open the Workbook Browser in the focused panel');
const shareBtn = barBtn('button', '🔗', 'Share', 'a link to this workbook; whoever opens it gets their own copy');
const bookLink = barBtn('a', '📖', 'Textbook', 'learning quantum picturalism with the Playground (opens in a new tab)');
bookLink.classList.add('app-book');
bookLink.href = 'textbook/index.html'; bookLink.target = '_blank'; bookLink.rel = 'noopener';
const classesBtn = barBtn('button', '👥', 'Classes', 'join a class, or teach one (opens in the focused panel)');
const adminBtn = barBtn('button', '🛡', 'Admin', 'everyone’s accounts, classes and exercises (opens in the focused panel)');
adminBtn.hidden = true;
const accountEl = el('span', 'app-account');
// 🎨 Colors: green/red spiders, or a color-blind-safe set (core/Palette.js); kept in this browser, the textbook too
const paletteBtn = barBtn('button', '🎨', 'Colors', '');
const showPalette = () => {
  const p = palette(), other = PALETTES[p.key === 'classic' ? 'cvd' : 'classic'];
  paletteBtn.title = `Spider colors: ${p.name}. Click for ${other.name.replace(/^./, c => c.toLowerCase())}`;
  paletteBtn.classList.toggle('on', p.key !== 'classic');
};
paletteBtn.addEventListener('click', () => { setPalette(palette().key === 'classic' ? 'cvd' : 'classic'); showPalette(); });
showPalette();
const workspaceSel = el('select', 'wb-btn app-workspace');
workspaceSel.title = 'Workspaces: ready-made panel layouts for common tasks. Your documents stay as they are';
// Full screen, for a phone or a tablet (touch screens only: a desktop has F11 / the green button).
// Where the browser cannot (an iPhone's Safari allows it only for video) there is no button.
const fsEl = document.documentElement;
const canFullscreen = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
const fullscreenNow = () => document.fullscreenElement || document.webkitFullscreenElement || null;
const fullBtn = barBtn('button', '⛶', 'Full screen', 'use the whole screen for the Playground (again to leave)');
fullBtn.classList.add('touch-only', 'app-fullscreen');
fullBtn.hidden = !canFullscreen;
fullBtn.addEventListener('click', () => {
  try {
    if (fullscreenNow()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else {
      const p = (fsEl.requestFullscreen || fsEl.webkitRequestFullscreen).call(fsEl);
      if (p && p.catch) p.catch(e => console.warn('Full screen refused:', e.message));
    }
  } catch (e) { console.warn('Full screen refused:', e.message); }
});
const renderFullscreen = () => {
  const on = !!fullscreenNow();
  fullBtn.classList.toggle('on', on);
  fullBtn.querySelector('.app-label').textContent = on ? 'Exit full screen' : 'Full screen';
  fullBtn.title = on ? 'Leave full screen' : 'Full screen: use the whole screen for the Playground';
};
document.addEventListener('fullscreenchange', renderFullscreen);
document.addEventListener('webkitfullscreenchange', renderFullscreen);
bar.append(title, el('span', 'app-sep', '·'), workbookEl, workspaceSel, el('span', 'app-spacer'), fullBtn, paletteBtn, bookLink, shareBtn, saveBtn, browseBtn, classesBtn, adminBtn, accountEl);

/** Share the open workbook by a link (the workbook is inside the link). */
shareBtn.addEventListener('click', async () => {
  try {
    const wb = Session.capture();
    openShareDialog(await shareURL(wb), { name: wb.name });
  } catch (e) { console.error(e); alert(`Could not make a link: ${e.message}`); }
});

/**
 * Open the workbook in a #wb=… link: a shared one opens as a new, unsaved
 * workbook (Save keeps a copy). Work in progress the address bar kept (with
 * `from`, below) goes on where it was: still a demo, or still the workbook in
 * My Workbooks that Save saves to, with its changes unsaved.
 */
async function openShared(code, from = null) {
  try {
    const wb = await decodeWorkbook(code);
    let origin = 'new', storeId = null;
    if (from) {
      // only if it is still there (and, for My Workbooks, this person's)
      try { await Session.stores[from.origin].load(from.id); origin = from.origin; storeId = from.id; } catch { /* a copy, then */ }
    }
    Session.openJSON(wb, { origin, storeId });
    if (from) Session.markDirty();
  } catch (e) {
    console.warn('Could not open the shared workbook:', e.message);
    alert(`Could not open the shared workbook: ${e.message}`);
    history.replaceState(null, '', location.pathname + location.search);
  }
}
let lastHash = location.hash, lastURL = null;   // what syncURL (below) last put in the address bar
window.addEventListener('hashchange', () => {
  const w = workFromHash(location.hash);
  if (!w || location.hash === lastHash) return;
  if (Session.dirty && !confirm('Open the shared workbook? Your unsaved changes to this one will be lost.')) {
    history.replaceState(null, '', lastURL || location.pathname + location.search);
    return;
  }
  openShared(w.code, w.from);
});

// ---- Workspaces: ready-made layouts (Layout ▸ Circuits & diagrams, Proofs, Mixed states, …) ----
let previousLayout = null;     // what the last workspace replaced, for "↶ Previous layout"
/** The documents a layout spec names (a previous layout is only offered while they all still exist). */
const specDocIds = n => (!n ? [] : n.type === 'split' ? n.children.flatMap(specDocIds)
  : Object.entries(n.state || {}).filter(([k, v]) => /Id$/.test(k) && v).map(([, v]) => v));
function renderWorkspaces() {
  workspaceSel.innerHTML = '';
  const head = el('option', '', narrowBar.matches ? '▦' : '▦ Workspace'); head.value = ''; head.hidden = true;
  workspaceSel.appendChild(head);
  for (const w of WORKSPACES) {
    const o = el('option', '', `${w.icon}  ${w.name}`); o.value = w.id; o.title = w.description;
    workspaceSel.appendChild(o);
  }
  const ok = previousLayout && specDocIds(previousLayout).every(id => DocumentStore.get(id));
  if (ok) {
    const sep = el('option', '', '──────────'); sep.disabled = true; workspaceSel.appendChild(sep);
    const back = el('option', '', '↶  Previous layout'); back.value = '__previous'; back.title = 'The panels as they were before the last workspace';
    workspaceSel.appendChild(back);
  }
  workspaceSel.value = '';
}
workspaceSel.addEventListener('focus', renderWorkspaces);
workspaceSel.addEventListener('mousedown', renderWorkspaces);
workspaceSel.addEventListener('change', () => {
  const v = workspaceSel.value;
  workspaceSel.value = '';
  if (!v) return;
  if (v === '__previous') {
    if (!previousLayout) return;
    const back = previousLayout;
    previousLayout = layout.serialize();
    layout.loadLayout(back); layout._changed();
  } else if (workspaceById(v)) {
    previousLayout = applyWorkspace(layout, v);
  }
  renderWorkspaces();
});
renderWorkspaces();
narrowBar.addEventListener('change', () => { renderWorkspaces(); renderBar(); });

/** Show the Workbook Browser (in its panel if one is open, otherwise in the focused panel). */
function showBrowser() {
  const areas = [...layout.areas.values()];
  if (areas.some(a => a.editorType === WorkbookBrowser.typeName)) return;
  const area = layout.focusedArea();
  if (area) area.setEditorType(WorkbookBrowser.typeName);
}
browseBtn.addEventListener('click', showBrowser);

/** Show the Classes panel (in its panel if one is open, otherwise in the focused panel). */
function showClasses() {
  if ([...layout.areas.values()].some(a => a.editorType === ClassesPanel.typeName)) return;
  const area = layout.focusedArea();
  if (area) area.setEditorType(ClassesPanel.typeName);
}
classesBtn.addEventListener('click', showClasses);
window.addEventListener('qpp:show-classes', showClasses);   // e.g. “Back to the class” after reading a student's work

/** Show the Admin panel (the administrator's; in its panel if open, otherwise in the focused panel). */
function showAdmin() {
  if ([...layout.areas.values()].some(a => a.editorType === AdminPanel.typeName)) return;
  const area = layout.focusedArea();
  if (area) area.setEditorType(AdminPanel.typeName);
}
adminBtn.addEventListener('click', showAdmin);

// ---- Account: Log in or create an account / who is signed in (a menu: password, admin, log out) ----
const login = () => openAccountDialog(Account, { mode: 'login' });
window.addEventListener('qpp:login', login);
// a panel whose state lives in the layout (the Scratchpad) says it changed: the workbook has unsaved changes
window.addEventListener('qpp:panel-changed', () => Session.markDirty());
let userMenu = null;
const closeUserMenu = () => {
  if (!userMenu) return;
  userMenu.remove(); userMenu = null;
  const b = accountEl.querySelector('.app-user-btn');
  if (b) b.setAttribute('aria-expanded', 'false');
  window.removeEventListener('pointerdown', onMenuAway, true);
  window.removeEventListener('keydown', onMenuKey, true);
};
const onMenuAway = e => { if (userMenu && !userMenu.contains(e.target) && !e.target.closest('.app-user-btn')) closeUserMenu(); };
const onMenuKey = e => { if (e.key === 'Escape') { e.stopPropagation(); closeUserMenu(); } };
function openUserMenu(anchor) {
  if (userMenu) { closeUserMenu(); return; }
  const u = Account.user;
  const role = u.admin ? 'administrator' : (u.roles || []).includes('instructor') ? 'teacher' : 'student';
  const item = (text, fn) => { const b = el('button', null, text); b.addEventListener('click', () => { closeUserMenu(); fn(); }); return b; };
  userMenu = el('div', 'app-user-menu');
  userMenu.setAttribute('role', 'menu');
  userMenu.append(el('div', 'app-user-who', `${u.email || u.displayName} · ${role}`),
    item('Change password…', () => openAccountDialog(Account, { mode: 'change' })));
  if (u.admin) userMenu.append(item('🛡 Admin', showAdmin));
  userMenu.append(item('Log out', () => Account.logout().catch(e => console.error(e))));
  const r = anchor.getBoundingClientRect();
  userMenu.style.top = `${r.bottom + 4}px`;
  userMenu.style.right = `${Math.max(4, window.innerWidth - r.right)}px`;
  document.body.appendChild(userMenu);
  anchor.setAttribute('aria-expanded', 'true');
  window.addEventListener('pointerdown', onMenuAway, true);
  window.addEventListener('keydown', onMenuKey, true);
}
function renderAccount() {
  closeUserMenu();
  accountEl.innerHTML = '';
  classesBtn.hidden = !Account.reachable;
  adminBtn.hidden = !(Account.user && Account.user.admin);
  if (!Account.reachable) return;
  if (!Account.user) {
    const b = el('button', 'wb-btn app-login', 'Log in');
    b.title = 'Log in to save your workbooks on the server and join a class';
    b.addEventListener('click', login);
    const make = el('button', 'wb-btn', 'Create account');
    make.title = 'An account keeps your workbooks and progress on the server, and lets you join a class';
    make.addEventListener('click', () => openAccountDialog(Account, { mode: 'register' }));
    accountEl.append(b, make);
    return;
  }
  const who = el('button', 'app-user-btn', `${Account.user.displayName} ▾`);
  who.title = `Logged in as ${Account.user.email || Account.user.displayName}`;
  who.setAttribute('aria-haspopup', 'menu');
  who.setAttribute('aria-expanded', 'false');
  who.addEventListener('click', () => openUserMenu(who));
  accountEl.append(who);
}
Account.onChange(renderAccount);
window.addEventListener('qpp:close-browser', () => layout.closeTransients());

/**
 * An editor's ⤓ Export: show it in the Export Options editor — the one open,
 * or a new one beside the panel it came from.
 */
window.addEventListener('qpp:export', e => {
  const areas = [...layout.areas.values()];
  if (areas.some(a => a.editorType === ExportEditor.typeName)) return;       // it shows the new export itself
  const owner = e.detail && e.detail.source && e.detail.source.owner;
  const from = areas.find(a => owner && a.editorInstance === owner) || layout.focusedArea();
  if (!from) return;
  const before = new Set(layout.areas.keys());
  layout.splitArea(from.id, 'horizontal', 0.6);
  const added = [...layout.areas.values()].find(a => !before.has(a.id));
  if (added) added.setEditorType(ExportEditor.typeName);
});

/** A proof step's 📖: show the Rule Reference — the one open, or a new one beside the Proof Editor. */
window.addEventListener('qpp:open-rules', e => {
  const areas = [...layout.areas.values()];
  if (areas.some(a => a.editorType === RuleReference.typeName)) return;
  const owner = e.detail && e.detail.owner;
  const from = areas.find(a => owner && a.editorInstance === owner) || layout.focusedArea();
  if (!from) return;
  const before = new Set(layout.areas.keys());
  layout.splitArea(from.id, 'horizontal', 0.62);
  const added = [...layout.areas.values()].find(a => !before.has(a.id));
  if (added) added.setEditorType(RuleReference.typeName);
});

/**
 * Show a document in a view of a given type ({ type, docId, owner }): link a
 * view of that type already open, or open one beside the asking panel.
 */
window.addEventListener('qpp:open-view', e => {
  const { type, docId, owner, state } = e.detail || {};
  if (!type || (!docId && !state)) return;
  const areas = [...layout.areas.values()];
  // a panel that keeps its content in its state (the Code Editor): an open one shows it, or a new one opens with it
  if (!docId) {
    const open = areas.find(a => a.editorType === type && a.editorInstance && typeof a.editorInstance._load === 'function');
    if (open) { open.editorInstance._load(state); return; }
    const from = areas.find(a => owner && a.editorInstance === owner) || layout.focusedArea();
    if (!from) return;
    const before = new Set(layout.areas.keys());
    layout.splitArea(from.id, 'horizontal', 0.55);
    const added = [...layout.areas.values()].find(a => !before.has(a.id));
    if (added) added.setEditorType(type, state);
    return;
  }
  // an open panel of that type shows it (a view links to it; the Circuit Editor switches to it)
  const open = areas.find(a => a.editorType === type && a.editorInstance
    && (typeof a.editorInstance._link === 'function' || typeof a.editorInstance._setDoc === 'function'));
  if (open) {
    const doc = DocumentStore.get(docId);
    if (typeof open.editorInstance._link === 'function') open.editorInstance._link(docId);
    else if (doc) open.editorInstance._setDoc(doc);
    return;
  }
  const from = areas.find(a => owner && a.editorInstance === owner) || layout.focusedArea();
  if (!from) return;
  const before = new Set(layout.areas.keys());
  layout.splitArea(from.id, 'horizontal', 0.55);
  const added = [...layout.areas.values()].find(a => !before.has(a.id));
  if (added) added.setEditorType(type, { docId });
});

/** Save in place, or — for a demo or a new workbook — ask for a name in the browser. */
function save() {
  if (Session.canSave) { Session.save().catch(e => console.error(e)); return; }
  showBrowser();
  setTimeout(() => window.dispatchEvent(new Event('qpp:save-copy')), 0);
}
saveBtn.addEventListener('click', save);

function renderBar() {
  const c = Session.current;
  const where = c.preview ? 'preview, not saved'
    : { demo: 'Demo', assignment: 'Assignment', mine: 'My Workbooks', new: 'not saved', view: 'a student’s work, read-only' }[c.origin];
  const ex = c.exercise;
  const tag = !ex ? '' : ex.draft ? '✎ Exercise draft · ' : /^a-/.test(ex.id || '') ? `Assignment ${ex.number} · ` : `Exercise ${ex.number} · `;
  workbookEl.textContent = narrowBar.matches ? `${tag}${c.name}${Session.dirty ? ' ●' : ''}` : `${tag}${c.name} (${where})${Session.dirty ? ' ●' : ''}`;
  workbookEl.title = `${c.name} (${where})${Session.dirty ? ': unsaved changes' : ''}`;
  saveBtn.textContent = Session.canSave ? 'Save' : narrowBar.matches ? 'Save…' : 'Save a copy…';
  saveBtn.title = Session.canSave ? 'Save (⌘S)' : 'Save a copy to My Workbooks (⌘S)';
  saveBtn.disabled = Session.canSave && !Session.dirty;
  document.title = `${c.name}${Session.dirty ? ' ●' : ''} — Quantum Pictural Playground`;
}
Session.onChange(renderBar);

window.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); save(); }
});
window.addEventListener('beforeunload', e => {
  if (Session.dirty) { e.preventDefault(); e.returnValue = ''; }
});

// ---- Layout + the first workbook ----
const appRoot = document.getElementById('app');
const layout = new LayoutManager(appRoot, { spec: false });
Session.attach(layout);
// Which workbook to start with:
//   #wb=<code>          a shared workbook (🔗 Share): the workbook itself is in the link
//   ?demo=<id>          a demo, e.g. ?demo=spider-rules (shareable link)
//   ?open=<path>.json   a workbook file served with the app (e.g. a test fixture)
//   otherwise           a new, empty workbook, under the welcome splash
const params = new URLSearchParams(location.search);
// The server, if there is one: who is signed in; My Workbooks and progress follow the login
await Account.connect(apiBase());
Session.followAccount(Account);
Account.watch();          // a role given elsewhere (the administrator made me a teacher) shows without a reload
let progress = null;
Account.onChange(() => {
  if (Account.user && !progress) progress = connectProgress(Account.baseUrl);
  else if (!Account.user && progress) { progress.stop(); progress = null; }
});
if (Account.user) progress = connectProgress(Account.baseUrl);
renderAccount();
try {
  const file = params.get('open');
  const shared = workFromHash(location.hash);
  if (shared) {
    await openShared(shared.code, shared.from);
  } else if (params.get('mine')) {
    await Session.open('mine', params.get('mine'));
  } else if (file && /^[\w./-]+\.json$/.test(file) && !file.startsWith('/') && !file.includes('..')) {
    const r = await fetch(file, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`Could not load ${file}`);
    Session.openJSON(await r.json(), { origin: 'new' });
  } else if (params.get('demo')) {
    await Session.open('demo', params.get('demo'));
  } else {
    Session.newWorkbook();
    if (!params.has('nosplash') && !params.has('invite') && !params.has('reset')) showSplash({ signedIn: !!Account.user, hasServer: Account.reachable, onNew: startFresh });
  }
} catch (e) {
  console.warn('Could not open the starting workbook:', e.message);
  Session.newWorkbook();
}
renderBar();

// ---- A link from the administrator: ?invite=<token> (create an account) or ?reset=<token> (set a password) ----
const toast = msg => panelToast(appRoot, msg, 4000);
async function followLink() {
  const kind = params.has('invite') ? 'invite' : params.has('reset') ? 'reset' : null;
  if (!kind) return;
  const token = params.get(kind);
  const q = new URLSearchParams(location.search);
  q.delete('invite'); q.delete('reset');                 // the token leaves the address bar (and the history) at once
  const qs = q.toString().replace(/=(?=&|$)/g, '');
  history.replaceState(null, '', location.pathname + (qs ? `?${qs}` : '') + location.hash);
  if (!Account.reachable) { toast('This link needs the server, and it could not be reached'); return; }
  let link;
  try { link = await Account.linkInfo(token); } catch (e) { toast(e.message); return; }
  if (link.kind === 'invite' && link.hasAccount) { toast(`${link.email} already has an account: log in`); login(); return; }
  if (Account.user && Account.user.email !== link.email) await Account.logout().catch(() => {});
  const user = await openAccountDialog(Account, { mode: link.kind === 'invite' ? 'register' : 'reset', token, link });
  if (user) toast(link.kind === 'invite' ? `Welcome, ${user.displayName}` : 'Your new password is set');
}
followLink();

// ---- The address bar follows the work ----
// So that a reload, or Back after leaving the page by mistake, comes back to
// the work: an untouched demo or workbook of My Workbooks is named in the
// query (?demo=…, ?mine=…); anything else (changes, a new workbook, a shared
// one) is in the fragment, as a Share link carries it (#wb=…), with where it
// came from (&from=mine:…). Replaced, not pushed: Back still leaves the page.
const PLACE_PARAMS = ['demo', 'open', 'mine'];
const MAX_HASH = 1_500_000;           // beyond this, browsers may refuse the address
let urlSeq = 0, urlTimer = null;
async function syncURL() {
  const seq = ++urlSeq;
  const c = Session.current;
  const q = new URLSearchParams(location.search);
  PLACE_PARAMS.forEach(k => q.delete(k));
  let hash = '';
  if (!Session.dirty && c.origin === 'demo' && c.storeId && !c.preview) q.set('demo', c.storeId);
  else if (!Session.dirty && c.origin === 'mine' && c.storeId) q.set('mine', c.storeId);
  else if (Session.dirty || !c.blank) {
    try {
      const from = (c.origin === 'mine' || c.origin === 'demo') && c.storeId ? { origin: c.origin, id: c.storeId } : null;
      hash = await workHash(Session.capture(), from);
    } catch (e) { console.warn('Could not keep the work in the address bar:', e.message); return; }
    if (seq !== urlSeq) return;         // a later change is on its way
    if (hash.length > MAX_HASH) { console.warn('This workbook is too large to keep in the address bar'); return; }
  }
  const qs = q.toString().replace(/=(?=&|$)/g, '');   // ?nosplash stays ?nosplash
  const url = location.pathname + (qs ? `?${qs}` : '') + hash;
  lastHash = hash; lastURL = url;
  if (url !== location.pathname + location.search + location.hash) history.replaceState(null, '', url);
}
const scheduleURL = () => { clearTimeout(urlTimer); urlTimer = setTimeout(syncURL, 600); };
Session.onChange(scheduleURL);
Session.onEdit(scheduleURL);
syncURL();

// Expose for debugging (and building circuits from the console)
window.__QPP = { layout, EditorRegistry, DocumentStore, CircuitDocument, derivedDiagram, Session, Account };
