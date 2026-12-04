/**
 * SplitHandle — Draggable divider between two panels in a split.
 */
export default class SplitHandle {
  /**
   * @param {'horizontal'|'vertical'} direction
   * @param {Function} onDrag - callback(delta) during drag
   */
  constructor(direction, onDrag) {
    this.direction = direction;
    this.onDragCallback = onDrag;

    this.el = document.createElement('div');
    this.el.className = `split-handle ${direction}`;

    this._onMouseDown = this._onMouseDown.bind(this);
    this.el.addEventListener('pointerdown', this._onMouseDown);
  }

  _onMouseDown(e) {
    if (e.isPrimary === false) return;
    e.preventDefault();
    e.stopPropagation();
    const isH = this.direction === 'horizontal';
    const startPos = isH ? e.clientX : e.clientY;

    document.body.classList.add(isH ? 'resizing' : 'resizing-v');
    this.el.classList.add('active');

    const onMove = (ev) => {
      if (ev.isPrimary === false) return;
      const currentPos = isH ? ev.clientX : ev.clientY;
      const delta = currentPos - startPos;
      this.onDragCallback(delta, ev);
    };

    const onUp = () => {
      document.body.classList.remove('resizing', 'resizing-v');
      this.el.classList.remove('active', 'snapped');
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp); document.removeEventListener('pointercancel', onUp);
    };

    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp); document.addEventListener('pointercancel', onUp);
  }

  destroy() {
    this.el.removeEventListener('pointerdown', this._onMouseDown);
    this.el.remove();
  }
}
