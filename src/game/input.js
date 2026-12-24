/**
 * Unified Keyboard + Multi-Touch Virtual Controls input manager.
 * Handles edge-triggered attacks/jumps and continuous directional movement/blocking.
 */
export class InputManager {
  constructor() {
    this.keysDown = new Set();
    this.touchHolds = new Map(); // control -> Set<pointerId>
    this.touchPointers = new Map(); // pointerId -> control
    this.queued = {
      jump: false,
      light: false,
      heavy: false,
      special: false
    };
    this.onPauseToggle = null;
    this.onDialogueSkip = null;
    this.disabled = false;
    this._buttons = new Map();

    this._onKeyDown = (e) => this._handleKeyDown(e);
    this._onKeyUp = (e) => this._handleKeyUp(e);
    this._onBlur = () => this.clearAll();

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('blur', this._onBlur);
    }
  }

  isTouchDevice() {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }

  setDisabled(disabled) {
    this.disabled = Boolean(disabled);
    if (this.disabled) {
      this.clearAll();
    }
  }

  _handleKeyDown(e) {
    if (this.disabled) return;
    const code = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (!e.repeat && this.onPauseToggle) this.onPauseToggle();
      return;
    }

    if ((code === 'Space' || code === 'Enter') && !e.repeat && this.onDialogueSkip) {
      this.onDialogueSkip();
    }

    const wasDown = this.keysDown.has(code);
    this.keysDown.add(code);

    if (!wasDown) {
      if (code === 'KeyW' || code === 'ArrowUp') this.queued.jump = true;
      if (code === 'KeyJ') this.queued.light = true;
      if (code === 'KeyK') this.queued.heavy = true;
      if (code === 'KeyL') this.queued.special = true;
    }
  }

  _handleKeyUp(e) {
    this.keysDown.delete(e.code);
  }

  registerTouchButton(element, control) {
    if (!element) return;
    this._buttons.set(control, element);
    if (!this.touchHolds.has(control)) {
      this.touchHolds.set(control, new Set());
    }

    const press = (pointerId) => {
      if (this.disabled) return;
      this.touchPointers.set(pointerId, control);
      this.touchHolds.get(control).add(pointerId);
      element.classList.add('pressed');
      if (control === 'jump') this.queued.jump = true;
      if (control === 'light') this.queued.light = true;
      if (control === 'heavy') this.queued.heavy = true;
      if (control === 'special') this.queued.special = true;
    };

    const release = (pointerId) => {
      const prevControl = this.touchPointers.get(pointerId);
      if (prevControl && this.touchHolds.has(prevControl)) {
        this.touchHolds.get(prevControl).delete(pointerId);
        if (this.touchHolds.get(prevControl).size === 0) {
          this._buttons.get(prevControl)?.classList.remove('pressed');
        }
      }
      this.touchPointers.delete(pointerId);
    };

    element.addEventListener('pointerdown', (e) => {
      if (this.disabled) return;
      e.preventDefault();
      if (element.setPointerCapture) {
        try {
          element.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture failures
        }
      }
      press(e.pointerId);
    });

    // Support sliding thumb between left & right directional buttons
    if (control === 'left' || control === 'right') {
      element.addEventListener('pointermove', (e) => {
        if (!this.touchPointers.has(e.pointerId)) return;
        const target = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-control]');
        const hitControl = target?.dataset?.control;
        if ((hitControl === 'left' || hitControl === 'right') && hitControl !== this.touchPointers.get(e.pointerId)) {
          release(e.pointerId);
          this.touchPointers.set(e.pointerId, hitControl);
          this.touchHolds.get(hitControl)?.add(e.pointerId);
          this._buttons.get(hitControl)?.classList.add('pressed');
        }
      });
    }

    element.addEventListener('pointerup', (e) => {
      e.preventDefault();
      release(e.pointerId);
    });
    element.addEventListener('pointercancel', (e) => release(e.pointerId));
    element.addEventListener('lostpointercapture', (e) => release(e.pointerId));
    element.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  clearAll() {
    this.keysDown.clear();
    this.touchPointers.clear();
    for (const [control, set] of this.touchHolds.entries()) {
      set.clear();
      this._buttons.get(control)?.classList.remove('pressed');
    }
    this.queued.jump = false;
    this.queued.light = false;
    this.queued.heavy = false;
    this.queued.special = false;
  }

  consumePlayerInput() {
    const left =
      this.keysDown.has('KeyA') ||
      this.keysDown.has('ArrowLeft') ||
      (this.touchHolds.get('left')?.size ?? 0) > 0;
    const right =
      this.keysDown.has('KeyD') ||
      this.keysDown.has('ArrowRight') ||
      (this.touchHolds.get('right')?.size ?? 0) > 0;

    const actions = {
      left,
      right,
      jumpPressed: this.queued.jump,
      lightPressed: this.queued.light,
      heavyPressed: this.queued.heavy,
      specialPressed: this.queued.special
    };

    this.queued.jump = false;
    this.queued.light = false;
    this.queued.heavy = false;
    this.queued.special = false;

    return actions;
  }
}
