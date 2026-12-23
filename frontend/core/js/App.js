/**
 * App — what this playground is, for the core to ask. The app sets it once, with configure(), before
 * startPlayground() (Shell.js) and before any workbook is opened; the core reads its fields when it needs them,
 * never at import time. Every field has a default with which a bare playground still works.
 *
 *   name, shortName       the app bar's title (shortName on a narrow screen) and the page title
 *   workbookFormat        the `format` saved workbooks carry, e.g. 'qpp-workbook' (persisted: never change it)
 *   editors               editor classes to register (EditorRegistry); the core registers its own panels
 *   editorMenu            the editor menu's groups: [[group, [editor type names]]] (the core's own panels are added
 *                         under Workbook, and any type not listed goes under Other)
 *   defaultLayout()       the panels of a new workbook (a layout spec)
 *   freshWorkbook(spec, { empty })
 *                         make a new workbook's documents and put them in the spec's panels (returns the spec);
 *                         empty: the barest one, as "Start a new, empty workbook" asks
 *   workspaces            ready-made layouts for the app bar's Workspace menu:
 *                         { list: [{ id, name, icon, description }], apply(layout, id) → the layout replaced }
 *   splash                the welcome card: { art: SVG markup, title, tagline: HTML }
 *   barButtons(make)      extra app-bar buttons (make(tag, icon, label, tip) makes one); put before Share
 *   docGroups(store)      the document picker's groups: [[label, docs]] (default: one group per kind)
 *   displayName(doc, store)  how a document is named in menus (null: its name)
 *   shareNote             what a shared link carries, for the Share dialog ("its documents and panels")
 *   exportNote            the Export Options panel's text before anything is exported
 *   latexKinds            extra LaTeX kinds an export can offer: { kind: [label, tip] }
 *   exerciseNumber(id)    an exercise id as its number ('pqp03-ex05' → '3.5'), or null
 *   exerciseChapter(id)   the chapter an exercise id is in, or null
 *   authoring             the teachers' exercise authoring, if the app has it:
 *                         { Author (a class: new Author(panel), .render(el)), prepareDraft(ex, store),
 *                           afterDraft(draft, store), renameInChecks(checks, from, to) }
 *   gradingContext(layoutSpec, store)  what else the grader needs to know of the open work (Grader.js)
 *   onStart({ layout, Session, debug })  anything else the app sets up once the layout is there
 */
const App = {
  name: 'Playground',
  shortName: 'Playground',
  workbookFormat: 'playground-workbook',
  editors: [],
  editorMenu: [],
  defaultLayout: () => ({ type: 'leaf', editorType: 'Workbook Browser' }),
  freshWorkbook: spec => spec,
  workspaces: { list: [], apply: () => null },
  splash: { art: '', title: null, tagline: '' },
  barButtons: () => [],
  docGroups: null,
  displayName: null,
  shareNote: 'its documents and panels',
  exportNote: 'Click ⤓ Export in an editor to export what it shows here.',
  latexKinds: {},
  exerciseNumber: () => null,
  exerciseChapter: () => null,
  authoring: null,
  gradingContext: () => ({}),
  onStart: () => {},
};

/** Describe the app (once, first). Unknown fields are kept too, for the app's own use. */
export function configure(cfg) {
  Object.assign(App, cfg);
  return App;
}

export default App;
