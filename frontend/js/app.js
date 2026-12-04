/**
 * App Entry Point — Quantum Pictural Playground
 *
 * Registers editor types, builds the app bar and the Blender-style layout,
 * connects to the server (if there is one) and opens a new, empty workbook
 * under a welcome splash (or the workbook a ?demo= / ?open= link names).
 */
import apiBase from './core/ApiBase.js';
import { connectProgress } from './core/ProgressSync.js';
import Account from './core/Account.js';
import { openLoginDialog } from './ui/LoginDialog.js';
import { showSplash } from './ui/Splash.js';
import ClassesPanel from './editors/ClassesPanel/ClassesPanel.js';
import EditorRegistry from './editors/EditorRegistry.js';
import DiagramEditor from './editors/DiagramEditor/DiagramEditor.js';
import DiracEditor from './editors/DiracEditor/DiracEditor.js';
import CircuitEditor from './editors/CircuitEditor/CircuitEditor.js';
import EquationEditor from './editors/EquationEditor/EquationEditor.js';
import NumbersView from './editors/NumbersView/NumbersView.js';
import AmplitudeViewer from './editors/AmplitudeViewer/AmplitudeViewer.js';
import ExportEditor from './editors/ExportEditor/ExportEditor.js';
import RuleReference from './editors/RuleReference/RuleReference.js';
import SumEditor from './editors/SumEditor/SumEditor.js';
import { shareURL, decodeWorkbook, sharedFromHash } from './workbooks/ShareLink.js';
import { openShareDialog } from './ui/ShareDialog.js';
import WorkbookBrowser from './editors/WorkbookBrowser/WorkbookBrowser.js';
import ExercisePanel from './editors/ExercisePanel/ExercisePanel.js';
import LayoutManager from './layout/LayoutManager.js';
import DocumentStore from './editors/DocumentStore.js';
import CircuitDocument from './editors/CircuitEditor/CircuitDocument.js';
import { derivedDiagram } from './editors/CircuitEditor/CircuitDiagramLink.js';
import Session from './workbooks/WorkbookSession.js';
import { WORKSPACES, applyWorkspace, workspaceById } from './layout/Workspaces.js';
import { installTapTips } from './ui/TapTips.js';

// Register available editor types
EditorRegistry.register(CircuitEditor);
EditorRegistry.register(DiagramEditor);
EditorRegistry.register(DiracEditor);
EditorRegistry.register(EquationEditor);
EditorRegistry.register(NumbersView);
EditorRegistry.register(AmplitudeViewer);
EditorRegistry.register(ExportEditor);
EditorRegistry.register(RuleReference);
EditorRegistry.register(SumEditor);
EditorRegistry.register(WorkbookBrowser);
EditorRegistry.register(ExercisePanel);
EditorRegistry.register(ClassesPanel);

// On a touch screen, a tap shows the tooltips a mouse sees by hovering
installTapTips();

// ---- App bar: the open workbook, Save, Workbooks ----
const bar = document.getElementById('app-bar');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const title = el('span', 'app-title', 'Quantum Pictural Playground');
const workbookEl = el('span', 'app-workbook');
const saveBtn = el('button', 'wb-btn', 'Save');
const browseBtn = el('button', 'wb-btn', '▤ Workbooks');
const shareBtn = el('button', 'wb-btn', '🔗 Share');
shareBtn.title = 'A link to this workbook: whoever opens it gets their own copy';
browseBtn.title = 'Open the Workbook Browser in the focused panel';
const bookLink = el('a', 'wb-btn app-book', '📖 Textbook');
bookLink.href = 'textbook/index.html'; bookLink.target = '_blank'; bookLink.rel = 'noopener';
bookLink.title = 'Learning quantum picturalism with the Playground: the textbook (opens in a new tab)';
const classesBtn = el('button', 'wb-btn', '👥 Classes');
classesBtn.title = 'Join a class, or teach one (opens in the focused panel)';
const accountEl = el('span', 'app-account');
const workspaceSel = el('select', 'wb-btn app-workspace');
workspaceSel.title = 'Workspaces: ready-made panel layouts for common tasks. Your documents stay as they are';
bar.append(title, el('span', 'app-sep', '·'), workbookEl, workspaceSel, el('span', 'app-spacer'), bookLink, shareBtn, saveBtn, browseBtn, classesBtn, accountEl);

/** Share the open workbook by a link (the workbook is inside the link). */
shareBtn.addEventListener('click', async () => {
  try {
    const wb = Session.capture();
    openShareDialog(await shareURL(wb), { name: wb.name });
  } catch (e) { console.error(e); alert(`Could not make a link: ${e.message}`); }
});

/** Open the workbook in a shared link (#wb=…): as a new, unsaved workbook — Save keeps a copy. */
async function openShared(code) {
  try {
    const wb = await decodeWorkbook(code);
    Session.openJSON(wb, { origin: 'new' });
  } catch (e) {
    console.warn('Could not open the shared workbook:', e.message);
    alert(`Could not open the shared workbook: ${e.message}`);
  }
  // the workbook is open now: take it out of the address bar, so a reload does not open it again over your changes
  history.replaceState(null, '', location.pathname + location.search);
}
window.addEventListener('hashchange', () => {
  const code = sharedFromHash(location.hash);
  if (!code) return;
  if (Session.dirty && !confirm('Open the shared workbook? Your unsaved changes to this one will be lost.')) {
    history.replaceState(null, '', location.pathname + location.search);
    return;
  }
  openShared(code);
});

// ---- Workspaces: ready-made layouts (Layout ▸ Circuits & diagrams, Proofs, Mixed states, …) ----
let previousLayout = null;     // what the last workspace replaced, for "↶ Previous layout"
/** The documents a layout spec names (a previous layout is only offered while they all still exist). */
const specDocIds = n => (!n ? [] : n.type === 'split' ? n.children.flatMap(specDocIds)
  : Object.entries(n.state || {}).filter(([k, v]) => /Id$/.test(k) && v).map(([, v]) => v));
function renderWorkspaces() {
  workspaceSel.innerHTML = '';
  const head = el('option', '', '▦ Workspace'); head.value = ''; head.hidden = true;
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

// ---- Account: Log in / who is signed in / Log out ----
const login = () => openLoginDialog(Account);
window.addEventListener('qpp:login', login);
function renderAccount() {
  accountEl.innerHTML = '';
  classesBtn.hidden = !Account.reachable;
  if (!Account.reachable) return;
  if (!Account.user) {
    const b = el('button', 'wb-btn app-login', 'Log in');
    b.title = 'Log in to save your workbooks on the server and join a class';
    b.addEventListener('click', login);
    accountEl.appendChild(b);
    return;
  }
  const who = el('span', 'app-user', Account.user.displayName);
  who.title = `Logged in as ${Account.user.email || Account.user.displayName}`;
  const out = el('button', 'wb-btn', 'Log out');
  out.addEventListener('click', () => Account.logout().catch(e => console.error(e)));
  accountEl.append(who, out);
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
  const { type, docId, owner } = e.detail || {};
  if (!type || !docId) return;
  const areas = [...layout.areas.values()];
  const open = areas.find(a => a.editorType === type && a.editorInstance && typeof a.editorInstance._link === 'function');
  if (open) { open.editorInstance._link(docId); return; }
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
  workbookEl.textContent = `${tag}${c.name} (${where})${Session.dirty ? ' ●' : ''}`;
  workbookEl.title = Session.dirty ? 'Unsaved changes' : '';
  saveBtn.textContent = Session.canSave ? 'Save' : 'Save a copy…';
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
let progress = null;
Account.onChange(() => {
  if (Account.user && !progress) progress = connectProgress(Account.baseUrl);
  else if (!Account.user && progress) { progress.stop(); progress = null; }
});
if (Account.user) progress = connectProgress(Account.baseUrl);
renderAccount();
try {
  const file = params.get('open');
  const shared = sharedFromHash(location.hash);
  if (shared) {
    await openShared(shared);
  } else if (file && /^[\w./-]+\.json$/.test(file) && !file.startsWith('/') && !file.includes('..')) {
    const r = await fetch(file, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`Could not load ${file}`);
    Session.openJSON(await r.json(), { origin: 'new' });
  } else if (params.get('demo')) {
    await Session.open('demo', params.get('demo'));
  } else {
    Session.newWorkbook();
    if (!params.has('nosplash')) showSplash({ signedIn: !!Account.user, hasServer: Account.reachable });
  }
} catch (e) {
  console.warn('Could not open the starting workbook:', e.message);
  Session.newWorkbook();
}
renderBar();

// Expose for debugging (and building circuits from the console)
window.__QPP = { layout, EditorRegistry, DocumentStore, CircuitDocument, derivedDiagram, Session, Account };
