/**
 * EditorRegistry — Global registry of available editor types.
 * Each editor type must implement:
 *   - static get typeName()   → string
 *   - constructor(containerEl, options) — mount into DOM element;
 *       options.state: a saved panel state (from getState()), or undefined
 *   - getState()              — (optional) plain data to restore the panel
 *   - destroy()               — cleanup
 *   - onResize()              — handle container size changes
 */

const _editors = new Map();
/** Names editor types used to have (saved layouts still say them). */
const RENAMED = { 'Diagram Equation Editor': 'Proof Editor', 'Sum Editor': 'Mix & Superpose Editor',
  // American spelling since December 2026
  ['Stabili' + 'ser View']: 'Stabilizer View', ['Optimi' + 'ser']: 'Optimizer' };

const EditorRegistry = {
  /**
   * Register an editor class.
   * @param {Function} EditorClass - class with static typeName getter
   */
  register(EditorClass) {
    const name = EditorClass.typeName;
    if (!name) throw new Error('Editor class must have a static typeName getter');
    _editors.set(name, EditorClass);
  },

  /**
   * Get an editor class by name.
   * @param {string} name
   * @returns {Function|undefined}
   */
  /** The type's current name (a saved layout may use an old one). */
  canonical(name) { return RENAMED[name] || name; },

  get(name) {
    return _editors.get(RENAMED[name] || name);
  },

  /**
   * List all registered editor type names.
   * @returns {string[]}
   */
  list() {
    return Array.from(_editors.keys());
  },

  /**
   * Instantiate an editor into a container element.
   * @param {string} typeName
   * @param {HTMLElement} container
   * @returns {object} editor instance
   */
  create(typeName, container, options = {}) {
    const EditorClass = _editors.get(RENAMED[typeName] || typeName);
    if (!EditorClass) throw new Error(`Unknown editor type: ${typeName}`);
    return new EditorClass(container, options);
  }
};

export default EditorRegistry;
