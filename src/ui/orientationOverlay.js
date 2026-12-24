/**
 * Monitors mobile portrait orientation and displays a friendly rotate-to-landscape prompt.
 */
export class OrientationOverlay {
  constructor(onPortraitChange) {
    this.onPortraitChange = onPortraitChange;
    this.isPortraitWarningActive = false;

    this._check = () => this.evaluate();
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this._check);
      window.addEventListener('orientationchange', this._check);
      this.evaluate();
    }
  }

  evaluate() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const isNarrowMobile = Math.min(window.innerWidth, window.innerHeight) <= 950;
    const isPortrait = window.innerHeight > window.innerWidth;
    const coarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
    const shouldWarn = isPortrait && (isNarrowMobile && (coarsePointer || window.innerWidth <= 700));

    document.body.classList.toggle('force-portrait-warning', shouldWarn);
    const overlay = document.getElementById('orientation-overlay');
    if (overlay) {
      overlay.hidden = !shouldWarn;
    }

    if (shouldWarn !== this.isPortraitWarningActive) {
      this.isPortraitWarningActive = shouldWarn;
      this.onPortraitChange?.(shouldWarn);
    }
  }
}
