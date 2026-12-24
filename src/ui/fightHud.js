import { drawCatPortrait } from '../game/catRenderer.js';
import {
  TOUCH_CONFIG_LIMITS,
  loadTouchConfig,
  saveTouchConfig,
  resetTouchConfig,
  computeGroupPosition,
  pixelToNorm
} from './touchControlsConfig.js';

export class FightHud {
  constructor(container, input, audio, callbacks) {
    this.input = input;
    this.audio = audio;
    this.callbacks = callbacks;
    this.forceShowTouch = input.isTouchDevice();
    this.touchConfig = loadTouchConfig();
    this.isEditingTouch = false;
    this._dragState = null;

    this.el = document.createElement('section');
    this.el.className = 'fight-hud';
    this.el.hidden = true;
    this.el.innerHTML = `
      <div class="hud-top">
        <div class="fighter-hud p1">
          <canvas class="hud-portrait" width="48" height="48" data-role="p1-portrait"></canvas>
          <div class="hud-bars">
            <div class="hud-name-row">
              <span data-role="p1-name">Felina</span>
              <span class="hud-hp-num" data-role="p1-hp-num">110/110</span>
            </div>
            <div class="hp-track">
              <div class="hp-trail" data-role="p1-hp-trail"></div>
              <div class="hp-fill" data-role="p1-hp-fill"></div>
            </div>
            <div class="energy-track">
              <div class="energy-fill" data-role="p1-energy"></div>
            </div>
          </div>
        </div>

        <div class="hud-center">
          <div class="timer-box" data-role="timer">99</div>
          <div class="hud-meta-row">
            <span class="level-pill" data-role="level-pill">Pelea Libre</span>
            <span class="difficulty-pill diff-easy" data-role="difficulty-pill">Fácil</span>
            <button type="button" class="icon-btn" data-action="toggle-touch" title="Mostrar/ocultar táctiles">🎮</button>
            <button type="button" class="icon-btn" data-action="edit-touch" title="Editar controles táctiles">🎛️</button>
            <button type="button" class="icon-btn" data-action="mute" title="Silenciar"></button>
            <button type="button" class="icon-btn" data-action="pause" title="Pausa">⏸</button>
          </div>
        </div>

        <div class="fighter-hud p2">
          <canvas class="hud-portrait" width="48" height="48" data-role="p2-portrait"></canvas>
          <div class="hud-bars">
            <div class="hud-name-row">
              <span data-role="p2-name">Mónica</span>
              <span class="hud-hp-num" data-role="p2-hp-num">95/95</span>
            </div>
            <div class="hp-track">
              <div class="hp-trail" data-role="p2-hp-trail"></div>
              <div class="hp-fill" data-role="p2-hp-fill"></div>
            </div>
            <div class="energy-track">
              <div class="energy-fill" data-role="p2-energy"></div>
            </div>
          </div>
        </div>
      </div>

      <div class="dialogue-layer" data-role="dialogue" hidden>
        <div class="speech-bubble left">
          <span class="speaker" data-role="dlg-p1-name"></span>
          <span data-role="dlg-p1-text"></span>
        </div>
        <div class="speech-bubble right">
          <span class="speaker" data-role="dlg-p2-name"></span>
          <span data-role="dlg-p2-text"></span>
        </div>
        <div class="dialogue-skip">Toca o pulsa Espacio para pelear ▶</div>
      </div>

      <div class="fight-banner" data-role="banner" hidden>¡PELEA!</div>

      <div class="touch-edit-grid" data-role="touch-edit-grid" hidden></div>

      <div class="touch-editor-panel" data-role="touch-editor" hidden>
        <div class="touch-editor-title">🎛️ Editar Controles Táctiles</div>
        <p class="touch-editor-hint">Arrastra los bloques izquierdo y derecho al lugar que prefieras.</p>
        <div class="touch-slider-row">
          <label for="touch-scale-slider">Tamaño: <strong data-role="scale-val">100%</strong></label>
          <input id="touch-scale-slider" type="range" min="${TOUCH_CONFIG_LIMITS.minScale}" max="${TOUCH_CONFIG_LIMITS.maxScale}" step="0.05" value="1" data-role="scale-slider">
        </div>
        <div class="touch-slider-row">
          <label for="touch-opacity-slider">Transparencia: <strong data-role="opacity-val">80%</strong></label>
          <input id="touch-opacity-slider" type="range" min="${TOUCH_CONFIG_LIMITS.minOpacity}" max="${TOUCH_CONFIG_LIMITS.maxOpacity}" step="0.05" value="0.8" data-role="opacity-slider">
        </div>
        <div class="touch-editor-actions">
          <button type="button" class="btn btn-ghost" data-action="reset-touch">Restablecer</button>
          <button type="button" class="btn btn-primary" data-action="save-touch">Listo ✓</button>
        </div>
      </div>

      <div class="touch-controls" data-role="touch-controls">
        <div class="touch-group touch-left" data-group="left">
          <span class="touch-drag-badge" data-drag-handle="left">✋ Mover / Salto</span>
          <div class="dpad-cluster">
            <div class="dpad-horizontal">
              <button type="button" class="touch-btn dir" data-control="left" aria-label="Izquierda o Bloquear">
                <span>←</span>
                <span class="sub">Bloq</span>
              </button>
              <button type="button" class="touch-btn dir" data-control="right" aria-label="Derecha o Bloquear">
                <span>→</span>
                <span class="sub">Mover</span>
              </button>
            </div>
            <button type="button" class="touch-btn jump" data-control="jump" aria-label="Saltar">
              <span>↑</span>
              <span class="sub">Salto</span>
            </button>
          </div>
        </div>

        <div class="touch-group touch-right" data-group="right">
          <span class="touch-drag-badge" data-drag-handle="right">✋ Ataques</span>
          <div class="action-pad">
            <button type="button" class="touch-btn atk light" data-control="light" aria-label="Zarpazo rápido">
              <span>🐾</span>
              <span>Zarpazo</span>
            </button>
            <button type="button" class="touch-btn atk heavy" data-control="heavy" aria-label="Golpe fuerte">
              <span>💥</span>
              <span>Fuerte</span>
            </button>
            <button type="button" class="touch-btn atk special" data-control="special" aria-label="Ataque especial">
              <span data-role="special-btn-label">✨ Especial</span>
            </button>
          </div>
        </div>
      </div>

      <div class="pause-modal" data-role="pause-modal" hidden>
        <div class="modal-card">
          <h2>Pausa</h2>
          <button type="button" class="btn btn-primary" data-action="resume">Continuar Pelea</button>
          <button type="button" class="btn btn-secondary" data-action="edit-touch-pause">🎛️ Editar Controles</button>
          <button type="button" class="btn btn-secondary" data-action="restart">Reiniciar Combate</button>
          <button type="button" class="btn btn-ghost" data-action="quit">Salir al Menú</button>
        </div>
      </div>
    `;
    container.appendChild(this.el);

    this.hudTopEl = this.el.querySelector('.hud-top');
    this.p1Portrait = this.el.querySelector('[data-role="p1-portrait"]');
    this.p2Portrait = this.el.querySelector('[data-role="p2-portrait"]');
    this.p1Name = this.el.querySelector('[data-role="p1-name"]');
    this.p2Name = this.el.querySelector('[data-role="p2-name"]');
    this.p1HpNum = this.el.querySelector('[data-role="p1-hp-num"]');
    this.p2HpNum = this.el.querySelector('[data-role="p2-hp-num"]');
    this.p1HpFill = this.el.querySelector('[data-role="p1-hp-fill"]');
    this.p2HpFill = this.el.querySelector('[data-role="p2-hp-fill"]');
    this.p1HpTrail = this.el.querySelector('[data-role="p1-hp-trail"]');
    this.p2HpTrail = this.el.querySelector('[data-role="p2-hp-trail"]');
    this.p1Energy = this.el.querySelector('[data-role="p1-energy"]');
    this.p2Energy = this.el.querySelector('[data-role="p2-energy"]');
    this.timerEl = this.el.querySelector('[data-role="timer"]');
    this.levelPill = this.el.querySelector('[data-role="level-pill"]');
    this.difficultyPill = this.el.querySelector('[data-role="difficulty-pill"]');

    this.dialogueEl = this.el.querySelector('[data-role="dialogue"]');
    this.dlgP1Name = this.el.querySelector('[data-role="dlg-p1-name"]');
    this.dlgP1Text = this.el.querySelector('[data-role="dlg-p1-text"]');
    this.dlgP2Name = this.el.querySelector('[data-role="dlg-p2-name"]');
    this.dlgP2Text = this.el.querySelector('[data-role="dlg-p2-text"]');
    this.bannerEl = this.el.querySelector('[data-role="banner"]');

    this.touchControlsEl = this.el.querySelector('[data-role="touch-controls"]');
    this.leftGroupEl = this.el.querySelector('.touch-left');
    this.rightGroupEl = this.el.querySelector('.touch-right');
    this.specialBtn = this.el.querySelector('[data-control="special"]');
    this.specialBtnLabel = this.el.querySelector('[data-role="special-btn-label"]');

    this.editGridEl = this.el.querySelector('[data-role="touch-edit-grid"]');
    this.editorPanelEl = this.el.querySelector('[data-role="touch-editor"]');
    this.scaleSlider = this.el.querySelector('[data-role="scale-slider"]');
    this.opacitySlider = this.el.querySelector('[data-role="opacity-slider"]');
    this.scaleValEl = this.el.querySelector('[data-role="scale-val"]');
    this.opacityValEl = this.el.querySelector('[data-role="opacity-val"]');

    this.pauseModal = this.el.querySelector('[data-role="pause-modal"]');
    this.muteBtn = this.el.querySelector('[data-action="mute"]');

    // Register virtual touch buttons
    this.el.querySelectorAll('[data-control]').forEach((btn) => {
      this.input.registerTouchButton(btn, btn.dataset.control);
    });

    this._setupDragForGroup(this.leftGroupEl, 'left');
    this._setupDragForGroup(this.rightGroupEl, 'right');

    this.dialogueEl.addEventListener('click', () => this.callbacks.onSkipDialogue?.());
    this.muteBtn.addEventListener('click', () => {
      this.audio.toggleMute();
      this.audio.playUiClick();
      this.syncMute();
    });
    this.el.querySelector('[data-action="toggle-touch"]').addEventListener('click', () => {
      this.audio.playUiClick();
      this.forceShowTouch = !this.forceShowTouch;
      this.touchControlsEl.hidden = !this.forceShowTouch && !this.isEditingTouch;
      if (this.forceShowTouch) {
        requestAnimationFrame(() => this.applyTouchConfig());
      }
    });
    this.el.querySelector('[data-action="edit-touch"]').addEventListener('click', () => {
      this.audio.playUiClick();
      this.openTouchEditor();
    });
    this.el.querySelector('[data-action="edit-touch-pause"]').addEventListener('click', () => {
      this.audio.playUiClick();
      this.pauseModal.hidden = true;
      this.callbacks.onResume?.();
      this.openTouchEditor();
    });
    this.el.querySelector('[data-action="pause"]').addEventListener('click', () => {
      this.audio.playUiClick();
      if (this.isEditingTouch) this.closeTouchEditor();
      this.callbacks.onPauseToggle?.();
    });
    this.el.querySelector('[data-action="resume"]').addEventListener('click', () => {
      this.audio.playUiClick();
      this.callbacks.onResume?.();
    });
    this.el.querySelector('[data-action="restart"]').addEventListener('click', () => {
      this.audio.playUiClick();
      this.callbacks.onRestart?.();
    });
    this.el.querySelector('[data-action="quit"]').addEventListener('click', () => {
      this.audio.playUiClick();
      this.callbacks.onQuit?.();
    });

    this.scaleSlider.addEventListener('input', () => {
      this.touchConfig.scale = Number(this.scaleSlider.value);
      this.touchConfig = saveTouchConfig(this.touchConfig);
      this.applyTouchConfig();
    });

    this.opacitySlider.addEventListener('input', () => {
      this.touchConfig.opacity = Number(this.opacitySlider.value);
      this.touchConfig = saveTouchConfig(this.touchConfig);
      this.applyTouchConfig();
    });

    this.el.querySelector('[data-action="reset-touch"]').addEventListener('click', () => {
      this.audio.playUiClick();
      this.touchConfig = resetTouchConfig();
      this._syncEditorInputs();
      this.applyTouchConfig();
    });

    this.el.querySelector('[data-action="save-touch"]').addEventListener('click', () => {
      this.audio.playUiClick();
      this.touchConfig = saveTouchConfig(this.touchConfig);
      this.closeTouchEditor();
    });

    this._onResize = () => {
      if (!this.el.hidden) {
        this.applyTouchConfig();
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this._onResize);
      window.addEventListener('orientationchange', this._onResize);
    }

    this._lastPortraitKey = '';
  }

  _getSafeBounds() {
    const hudRect = this.el.getBoundingClientRect();
    const topRect = this.hudTopEl.getBoundingClientRect();
    const pad = 10;
    const minX = pad;
    const maxX = Math.max(minX + 120, hudRect.width - pad);
    const minY = Math.max(pad, topRect.bottom - hudRect.top + 8);
    const maxY = Math.max(minY + 110, hudRect.height - pad);
    return { hudRect, minX, maxX, minY, maxY };
  }

  _getScaledGroupSize(groupEl, scale) {
    return {
      width: (groupEl.offsetWidth || 160) * scale,
      height: (groupEl.offsetHeight || 120) * scale
    };
  }

  _setupDragForGroup(groupEl, groupKey) {
    groupEl.addEventListener('pointerdown', (e) => {
      if (!this.isEditingTouch) return;
      e.preventDefault();
      e.stopPropagation();

      if (groupEl.setPointerCapture) {
        try {
          groupEl.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture errors
        }
      }

      const bounds = this._getSafeBounds();
      const rect = groupEl.getBoundingClientRect();
      this._dragState = {
        groupKey,
        groupEl,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startLeft: rect.left - bounds.hudRect.left,
        startTop: rect.top - bounds.hudRect.top
      };
      groupEl.classList.add('dragging');
    });

    groupEl.addEventListener('pointermove', (e) => {
      if (!this.isEditingTouch || !this._dragState || this._dragState.pointerId !== e.pointerId) return;
      e.preventDefault();

      const bounds = this._getSafeBounds();
      const scale = this.touchConfig.scale;
      const size = this._getScaledGroupSize(this._dragState.groupEl, scale);
      const nextLeft = this._dragState.startLeft + (e.clientX - this._dragState.startX);
      const nextTop = this._dragState.startTop + (e.clientY - this._dragState.startY);

      this.touchConfig.groups[this._dragState.groupKey] = pixelToNorm(nextLeft, nextTop, size, bounds);
      this.applyTouchConfig();
    });

    const endDrag = (e) => {
      if (!this._dragState || this._dragState.pointerId !== e.pointerId) return;
      this._dragState.groupEl.classList.remove('dragging');
      this._dragState = null;
      this.touchConfig = saveTouchConfig(this.touchConfig);
    };

    groupEl.addEventListener('pointerup', endDrag);
    groupEl.addEventListener('pointercancel', endDrag);
    groupEl.addEventListener('lostpointercapture', endDrag);
  }

  _syncEditorInputs() {
    this.scaleSlider.value = String(this.touchConfig.scale);
    this.opacitySlider.value = String(this.touchConfig.opacity);
    this.scaleValEl.textContent = `${Math.round(this.touchConfig.scale * 100)}%`;
    this.opacityValEl.textContent = `${Math.round(this.touchConfig.opacity * 100)}%`;
  }

  applyTouchConfig() {
    if (!this.touchControlsEl || this.el.hidden) return;
    const cfg = this.touchConfig;

    this._syncEditorInputs();
    this.touchControlsEl.style.setProperty('--touch-opacity', String(cfg.opacity));

    const bounds = this._getSafeBounds();
    for (const [key, groupEl] of [
      ['left', this.leftGroupEl],
      ['right', this.rightGroupEl]
    ]) {
      groupEl.style.transform = `scale(${cfg.scale})`;
      const size = this._getScaledGroupSize(groupEl, cfg.scale);
      const pos = computeGroupPosition(cfg.groups[key], size, bounds);
      groupEl.style.left = `${pos.left}px`;
      groupEl.style.top = `${pos.top}px`;
    }
  }

  openTouchEditor() {
    if (this.el.hidden) return;
    this.isEditingTouch = true;
    this.forceShowTouch = true;
    this.touchControlsEl.hidden = false;
    this.touchControlsEl.classList.add('touch-editing');
    this.editGridEl.hidden = false;
    this.editorPanelEl.hidden = false;
    this._syncEditorInputs();
    this.callbacks.onEditTouchChange?.(true);
    requestAnimationFrame(() => this.applyTouchConfig());
  }

  closeTouchEditor() {
    if (!this.isEditingTouch) return;
    this.isEditingTouch = false;
    this._dragState = null;
    this.touchControlsEl.classList.remove('touch-editing');
    this.leftGroupEl.classList.remove('dragging');
    this.rightGroupEl.classList.remove('dragging');
    this.editGridEl.hidden = true;
    this.editorPanelEl.hidden = true;
    this.touchControlsEl.hidden = !this.forceShowTouch;
    this.callbacks.onEditTouchChange?.(false);
  }

  syncMute() {
    this.muteBtn.textContent = this.audio.isMuted() ? '🔇' : '🔊';
  }

  show(levelLabel, difficultyInfo = { id: 'easy', label: 'Fácil' }) {
    this.levelPill.textContent = levelLabel || 'Pelea Libre';
    const diffId = difficultyInfo?.id || 'easy';
    this.difficultyPill.textContent = difficultyInfo?.label || 'Fácil';
    this.difficultyPill.className = `difficulty-pill diff-${diffId}`;
    this.syncMute();
    this.isEditingTouch = false;
    this.editGridEl.hidden = true;
    this.editorPanelEl.hidden = true;
    this.touchControlsEl.classList.remove('touch-editing');
    this.touchControlsEl.hidden = !this.forceShowTouch;
    this.pauseModal.hidden = true;
    this.dialogueEl.hidden = true;
    this.bannerEl.hidden = true;
    this._lastPortraitKey = '';
    this.el.hidden = false;
    requestAnimationFrame(() => this.applyTouchConfig());
  }

  hide() {
    if (this.isEditingTouch) {
      this.closeTouchEditor();
    }
    this.el.hidden = true;
    this.pauseModal.hidden = true;
  }

  setPaused(paused) {
    this.pauseModal.hidden = !paused;
  }

  setDialogue(dlg) {
    if (!dlg) {
      this.dialogueEl.hidden = true;
      return;
    }
    this.dlgP1Name.textContent = dlg.p1Name;
    this.dlgP1Text.textContent = `"${dlg.p1Quote}"`;
    this.dlgP2Name.textContent = dlg.p2Name;
    this.dlgP2Text.textContent = `"${dlg.p2Quote}"`;
    this.dialogueEl.hidden = false;
  }

  setBanner(text) {
    if (!text) {
      this.bannerEl.hidden = true;
      return;
    }
    this.bannerEl.textContent = text;
    this.bannerEl.hidden = false;
  }

  updateSnapshot(snap) {
    if (!snap) return;

    const portraitKey = `${snap.p1.cat.id}:${snap.p2.cat.id}:${snap.p2.isAltPalette}`;
    if (portraitKey !== this._lastPortraitKey) {
      this._lastPortraitKey = portraitKey;
      drawCatPortrait(this.p1Portrait, snap.p1.cat, snap.p1.isAltPalette);
      drawCatPortrait(this.p2Portrait, snap.p2.cat, snap.p2.isAltPalette);
      this.p1Name.textContent = snap.p1.name;
      this.p2Name.textContent = snap.p2.name;
      this.specialBtnLabel.textContent = `✨ ${snap.p1.cat.special.name}`;
      if (this.forceShowTouch) {
        requestAnimationFrame(() => this.applyTouchConfig());
      }
    }

    const p1Pct = Math.max(0, Math.min(100, (snap.p1.hp / snap.p1.maxHp) * 100));
    const p2Pct = Math.max(0, Math.min(100, (snap.p2.hp / snap.p2.maxHp) * 100));

    this.p1HpNum.textContent = `${Math.ceil(snap.p1.hp)}/${snap.p1.maxHp}`;
    this.p2HpNum.textContent = `${Math.ceil(snap.p2.hp)}/${snap.p2.maxHp}`;

    this.p1HpFill.style.width = `${p1Pct}%`;
    this.p1HpTrail.style.width = `${p1Pct}%`;
    this.p1HpFill.classList.toggle('low', p1Pct <= 28);

    this.p2HpFill.style.width = `${p2Pct}%`;
    this.p2HpTrail.style.width = `${p2Pct}%`;
    this.p2HpFill.classList.toggle('low', p2Pct <= 28);

    const e1 = Math.max(0, Math.min(100, snap.p1.energy));
    const e2 = Math.max(0, Math.min(100, snap.p2.energy));
    this.p1Energy.style.width = `${e1}%`;
    this.p1Energy.classList.toggle('ready', e1 >= 100);
    this.p2Energy.style.width = `${e2}%`;
    this.p2Energy.classList.toggle('ready', e2 >= 100);

    this.specialBtn.classList.toggle('ready', e1 >= 100);
    this.timerEl.textContent = String(snap.timeLeft).padStart(2, '0');
  }
}
