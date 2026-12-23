/**
 * App Entry Point — Quantum Pictural Playground
 *
 * The playground itself (the app bar, panels, workbooks, accounts, classes, exercises, export) is the core's
 * (core/js/Shell.js). This describes the Quantum Pictural Playground to it — its editors and their menu, its
 * workspaces, its welcome card, its own app-bar buttons, its exercise authoring — on top of what QppSetup.js
 * already says (its documents and workbooks), and starts it.
 */
import './QppSetup.js';
import { configure } from '../core/js/App.js';
import { startPlayground } from '../core/js/Shell.js';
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
import RuleReference from './editors/RuleReference/RuleReference.js';
import SumEditor from './editors/SumEditor/SumEditor.js';
import CircuitDocument from './editors/CircuitEditor/CircuitDocument.js';
import { derivedDiagram } from './editors/CircuitEditor/CircuitDiagramLink.js';
import { WORKSPACES, applyWorkspace } from './layout/Workspaces.js';
import { palette, setPalette, PALETTES } from './core/Palette.js';
import { gradingContext, authoring } from './core/ExerciseHooks.js';
import { SPLASH_ART, SPLASH_TAGLINE } from './ui/SplashArt.js';

/** The app bar's own buttons: 🎨 Colors (green/red spiders, or a color-blind-safe set; core/Palette.js) and 📖 Textbook. */
function barButtons(make) {
  const paletteBtn = make('button', '🎨', 'Colors', '');
  const showPalette = () => {
    const p = palette(), other = PALETTES[p.key === 'classic' ? 'cvd' : 'classic'];
    paletteBtn.title = `Spider colors: ${p.name}. Click for ${other.name.replace(/^./, c => c.toLowerCase())}`;
    paletteBtn.classList.toggle('on', p.key !== 'classic');
  };
  paletteBtn.addEventListener('click', () => { setPalette(palette().key === 'classic' ? 'cvd' : 'classic'); showPalette(); });
  showPalette();
  const bookLink = make('a', '📖', 'Textbook', 'learning quantum picturalism with the Playground (opens in a new tab)');
  bookLink.classList.add('app-book');
  bookLink.href = 'textbook/index.html'; bookLink.target = '_blank'; bookLink.rel = 'noopener';
  return [paletteBtn, bookLink];
}

/** Once the layout is there: a proof step's 📖 opens the Rule Reference beside it; and the debugging handle. */
function onStart({ layout, Session, Account, EditorRegistry, DocumentStore }) {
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
  // Expose for debugging (and building circuits from the console)
  window.__QPP = { layout, EditorRegistry, DocumentStore, CircuitDocument, derivedDiagram, Session, Account };
}

configure({
  editors: [CircuitEditor, DiagramEditor, DiracEditor, EquationEditor, NumbersView, AmplitudeViewer, BooleanView, Optimiser,
    ApproxView, StabiliserView, PatternEditor, CodeEditor, Scratchpad, RuleReference, SumEditor],
  editorMenu: [
    ['Make', ['Circuit Editor', 'Diagram Editor', 'Proof Editor', 'Mix & Superpose Editor', 'Scratchpad']],
    ['See', ['Dirac Formula Editor', 'Numbers Editor', 'Amplitude Viewer', 'Rule Reference']],
    ['Compilation (PQS)', ['Optimizer', 'Approximation View', 'Boolean View', 'Stabilizer View', 'Pattern Editor', 'Code Editor']],
  ],
  workspaces: { list: WORKSPACES, apply: applyWorkspace },
  splash: { art: SPLASH_ART, title: 'Quantum Pictural Playground', tagline: SPLASH_TAGLINE },
  barButtons,
  authoring,
  gradingContext,
  onStart,
});

await startPlayground();
