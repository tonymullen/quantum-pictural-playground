# Playground core

The playground without any subject in it. It provides:

- the app bar and the panel layout (split, merge, fold, workspaces);
- workbooks: documents plus panels, saved to My Workbooks or shared by link;
- accounts, classes and assignments, with the backend;
- the Exercise Area and its grader;
- export to PNG, JPEG, PDF and TikZ;
- the Workbook Browser, the Classes and Admin panels, and the splash.

An app supplies everything about its subject: its documents, its editors, its kinds of check, its words. The
Quantum Pictural Playground (`../js/`) is the first such app.

**The rule:** nothing under `core/` imports from outside `core/`. `node tools/check-core.mjs` lists anything that
does, and the test suite runs it too.

## How an app plugs in

Do these once, in order, before `startPlayground()`:

1. **Describe the app:** `configure({…})` (`js/App.js`). Every field has a default:
   - the name;
   - the workbook format (persisted: never change it);
   - the editors and the editor menu;
   - the default layout, and a new workbook's documents;
   - workspaces;
   - the splash's art and words;
   - extra app-bar buttons;
   - how documents and exercises are named;
   - LaTeX kinds for export;
   - exercise authoring and the grading context;
   - `onStart`.
2. **Register the document kinds:** `registerKind({ kind, order, restore, afterOpen, count, summaryKey, noun, create })`
   (`js/workbooks/DocumentKinds.js`).
   - A workbook saves every document of every kind.
   - It opens them again in order, so a kind can refer to earlier ones.
   - `DocumentStore.create(kind, name)` makes a new document.
3. **Register the kinds of check:** `registerChecks({ kind(check, ctx) → { ok, detail } })` (`js/exercises/Grader.js`).
   - The core knows `choice`, a multiple-choice question.
   - `App.gradingContext(layoutSpec, store)` adds what the checks read beyond the documents.
4. **Register old editor names** that saved layouts may still use: `EditorRegistry.renamed({ old: current })`.
5. **Start:** `await startPlayground()` (`js/Shell.js`).

Steps 1–4 that don't touch the page can live in a module that the tests and tools import too. The Quantum
Pictural Playground does this in `js/QppSetup.js` and does the rest in `js/app.js`.

An editor is a class with:

- `static typeName`;
- `constructor(containerEl, { state })`;
- `getState()`, `onResize()` and `destroy()`.

It can also have `static foldsTools` and `static hiddenFromMenu`. Panels talk through window events:

- `qpp:open-view`: show a document in a view of a type;
- `qpp:export`: an export source for the Export Options panel;
- `qpp:selection`: what is selected in a document;
- `qpp:login` and `qpp:panel-changed`.

## Styles

`css/`:

- `main.css`: the colors and base styles;
- `layout.css`: panels;
- `app.css`: the app bar and toasts;
- `touch.css`;
- one stylesheet per core panel.

An app's page links them before its own. What an editor folds away under `.tools-folded` is the editor's own
business.

## Names that stay

The `qpp.*` keys in local storage, the `qpp:` window events and the `qpp_session` cookie are persisted or shared
with saved pages, so they keep their names. The backend takes the cookie name as `COOKIE_NAME`.

## The backend

`../../backend` (Express and MongoDB) serves accounts, classes, assignments, progress and workbooks. It checks
only a workbook's envelope:

- `WORKBOOK_FORMAT`: the app's `format`;
- `DOCUMENT_KINDS` (optional): the only kinds accepted;
- the summary is the app's own.

## Not in the core yet

These are still the Quantum Pictural Playground's, though they would serve another app too:

- the textbook's page machinery (`../textbook/js/`);
- the demo builder (`../tools/build-demos.mjs` and `demo-kit.mjs`);
- the feature list and its coverage check;
- the test runner;
- asset stamping (`../tools/stamp-assets.mjs`, which knows `core/`).
