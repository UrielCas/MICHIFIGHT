import { getCatById } from '../data/cats.js';
import { PET_CATS, PET_FOODS, PET_MESSAGES, getPetCatMeta } from '../data/petConfig.js';
import { PetStateManager } from '../game/petState.js';
import { drawCatPortrait } from '../game/catRenderer.js';
import { drawPetCat } from '../game/petCatRenderer.js';

const ROOM_W = 960;
const ROOM_H = 540;
const ROOM_FLOOR_Y = 435;
const ROAM_MIN_X = 185;
const ROAM_MAX_X = 590;
const CAT_BED_X = 762;

export class PetScreen {
  constructor(container, audio, callbacks) {
    this.audio = audio;
    this.callbacks = callbacks;
    this.petManager = new PetStateManager();

    this.active = false;
    this.time = 0;

    // Free-roaming quadruped state
    this.catX = 390;
    this.catY = ROOM_FLOOR_Y;
    this.catFacing = 1;
    this.roamTargetX = 460;
    this.roamState = 'idle'; // 'idle' | 'walk'
    this.roamTimer = 1.6;
    this.walkPhase = 0;

    // Temporary animation timers
    this.happyTimer = 0;
    this.eatTimer = 0;
    this.eatingFoodIcon = '🥣';
    this.blinkTimer = 2.6;
    this.isBlinking = false;
    this.isPetDragging = false;
    this.floatingItems = [];
    this.statusToast = '';
    this.statusToastTimer = 0;

    // Single dropdown menu state
    this.menuOpen = false;
    this.openSubmenu = null; // null | 'food' | 'cats'

    this._rafId = null;
    this._lastTs = 0;
    this._saveAccum = 0;
    this._pendingUnlockId = null;

    this.el = document.createElement('section');
    this.el.className = 'screen pet-screen';
    this.el.hidden = true;
    this.el.innerHTML = `
      <canvas class="pet-canvas" data-role="pet-canvas" aria-label="Casita de Mi Michi"></canvas>

      <div class="pet-toast" data-role="toast" hidden></div>

      <!-- Top-Left: Single discreet dropdown menu -->
      <div class="pet-menu-wrap">
        <button type="button" class="pet-menu-btn" data-action="toggle-menu" aria-expanded="false">
          ☰ Menú <span class="pet-menu-dot" data-role="menu-dot" hidden>•</span>
        </button>

        <div class="pet-menu-drawer" data-role="menu-drawer" hidden>
          <button type="button" class="pet-menu-item" data-action="sub-food">
            <span>🍽️ Comer</span>
            <span class="pet-menu-arrow" data-role="arrow-food">▾</span>
          </button>
          <div class="pet-submenu" data-role="submenu-food" hidden></div>

          <button type="button" class="pet-menu-item" data-action="sleep-btn">
            <span data-role="sleep-label">🛏️ Dormir</span>
          </button>

          <button type="button" class="pet-menu-item" data-action="clean-bed">
            <span>🧹 Limpiar cama</span>
            <span class="pet-bed-badge" data-role="bed-badge" hidden>Sucia</span>
          </button>

          <button type="button" class="pet-menu-item" data-action="sub-cats">
            <span>🐾 Cambiar de Michi</span>
            <span class="pet-menu-arrow" data-role="arrow-cats">▾</span>
          </button>
          <div class="pet-submenu pet-cat-list" data-role="submenu-cats" hidden></div>

          <div class="pet-menu-divider"></div>

          <button type="button" class="pet-menu-item" data-action="mute">
            <span data-role="mute-label">🔊 Sonido</span>
          </button>

          <button type="button" class="pet-menu-item danger" data-action="back">
            <span>← Volver al inicio</span>
          </button>
        </div>
      </div>

      <!-- Top-Right: Compact semi-transparent stats -->
      <aside class="pet-stats-corner" aria-label="Estado de Mi Michi">
        <div class="pet-stats-head">
          <strong data-role="active-cat-name">Simba</strong>
          <span class="pet-coins-pill" data-role="coins-pill">🪙 35</span>
        </div>

        <div class="pet-xp-row">
          <span class="pet-level-pill" data-role="level-pill">Nvl 1</span>
          <div class="pet-xp-track"><div class="pet-xp-fill" data-role="xp-fill"></div></div>
          <span class="pet-xp-text" data-role="xp-text">0/50</span>
        </div>

        <div class="pet-mini-bars">
          <div class="pet-mini-row">
            <span>🍗</span>
            <div class="pet-bar-track"><div class="pet-bar-fill hunger" data-bar="hunger"></div></div>
            <span data-val="hunger">76%</span>
          </div>
          <div class="pet-mini-row">
            <span>💖</span>
            <div class="pet-bar-track"><div class="pet-bar-fill happy" data-bar="happiness"></div></div>
            <span data-val="happiness">78%</span>
          </div>
          <div class="pet-mini-row">
            <span>⚡</span>
            <div class="pet-bar-track"><div class="pet-bar-fill energy" data-bar="energy"></div></div>
            <span data-val="energy">84%</span>
          </div>
          <div class="pet-mini-row">
            <span>✨</span>
            <div class="pet-bar-track"><div class="pet-bar-fill clean" data-bar="clean"></div></div>
            <span data-val="clean">75%</span>
          </div>
        </div>
      </aside>

      <!-- Unlock celebration modal -->
      <div class="pet-unlock-modal" data-role="unlock-modal" hidden>
        <div class="modal-card pet-unlock-card">
          <span class="result-badge win">🎉 ¡Nuevo michi desbloqueado!</span>
          <h2 data-role="unlock-title">¡Chiquitín se unió a la casita!</h2>
          <canvas class="result-portrait" width="112" height="112" data-role="unlock-portrait"></canvas>
          <p class="result-quote" data-role="unlock-desc"></p>
          <div class="result-actions">
            <button type="button" class="btn btn-primary" data-action="unlock-switch">¡Ver a mi nuevo michi!</button>
            <button type="button" class="btn btn-ghost" data-action="unlock-close">Seguir aquí</button>
          </div>
        </div>
      </div>
    `;
    container.appendChild(this.el);

    this.canvas = this.el.querySelector('[data-role="pet-canvas"]');
    this.ctx = this.canvas.getContext('2d');
    this.toastEl = this.el.querySelector('[data-role="toast"]');

    this.menuBtn = this.el.querySelector('[data-action="toggle-menu"]');
    this.menuDot = this.el.querySelector('[data-role="menu-dot"]');
    this.menuDrawer = this.el.querySelector('[data-role="menu-drawer"]');
    this.submenuFood = this.el.querySelector('[data-role="submenu-food"]');
    this.submenuCats = this.el.querySelector('[data-role="submenu-cats"]');
    this.arrowFood = this.el.querySelector('[data-role="arrow-food"]');
    this.arrowCats = this.el.querySelector('[data-role="arrow-cats"]');
    this.sleepLabel = this.el.querySelector('[data-role="sleep-label"]');
    this.bedBadge = this.el.querySelector('[data-role="bed-badge"]');
    this.muteLabel = this.el.querySelector('[data-role="mute-label"]');

    this.activeCatName = this.el.querySelector('[data-role="active-cat-name"]');
    this.coinsPill = this.el.querySelector('[data-role="coins-pill"]');
    this.levelPill = this.el.querySelector('[data-role="level-pill"]');
    this.xpFill = this.el.querySelector('[data-role="xp-fill"]');
    this.xpText = this.el.querySelector('[data-role="xp-text"]');

    this.unlockModal = this.el.querySelector('[data-role="unlock-modal"]');
    this.unlockTitle = this.el.querySelector('[data-role="unlock-title"]');
    this.unlockPortrait = this.el.querySelector('[data-role="unlock-portrait"]');
    this.unlockDesc = this.el.querySelector('[data-role="unlock-desc"]');

    this._buildFoodSubmenu();
    this._buildCatsSubmenu();
    this._bindEvents();
  }

  _buildFoodSubmenu() {
    this.submenuFood.innerHTML = '';
    this.foodButtons = new Map();

    for (const food of PET_FOODS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pet-food-row';
      btn.dataset.foodId = food.id;
      btn.innerHTML = `
        <span class="pet-food-emoji">${food.icon}</span>
        <span class="pet-food-meta">
          <strong>${food.name}</strong>
          <small>+${food.hunger} Hambre • +${food.happiness} Feliz • +${food.xp} XP</small>
        </span>
        <span class="pet-food-cost">🪙 ${food.price}</span>
      `;
      btn.addEventListener('click', () => this._onFeed(food.id));
      this.submenuFood.appendChild(btn);
      this.foodButtons.set(food.id, btn);
    }
  }

  _buildCatsSubmenu() {
    this.submenuCats.innerHTML = '';
    this.catChipEls = new Map();

    for (const entry of PET_CATS) {
      const catData = getCatById(entry.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pet-cat-option';
      btn.dataset.catId = entry.id;
      btn.innerHTML = `
        <div class="pet-chip-avatar">
          <canvas width="44" height="44"></canvas>
          <span class="pet-lock-badge" data-role="lock">🔒</span>
        </div>
        <div class="pet-chip-text">
          <strong>${catData.name}</strong>
          <span data-role="tag">${entry.tag}</span>
        </div>
      `;
      btn.addEventListener('click', () => {
        if (!this.petManager.isUnlocked(entry.id)) {
          this.audio.playUiClick();
          this.showToast(`Se desbloquea al Nivel ${entry.unlockLevel}`);
          return;
        }
        this.audio.playMeow(entry.id === 'monica' ? 1.2 : 1.0);
        this.petManager.selectCat(entry.id);
        this._closeMenu();
        this.syncUi();
      });

      this.submenuCats.appendChild(btn);
      drawCatPortrait(btn.querySelector('canvas'), catData, false);
      this.catChipEls.set(entry.id, btn);
    }
  }

  _bindEvents() {
    this.menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.playUiClick();
      this.menuOpen = !this.menuOpen;
      if (!this.menuOpen) this.openSubmenu = null;
      this._syncMenuState();
    });

    this.el.querySelector('[data-action="sub-food"]').addEventListener('click', () => {
      this.audio.playUiClick();
      this.openSubmenu = this.openSubmenu === 'food' ? null : 'food';
      this._syncMenuState();
    });

    this.el.querySelector('[data-action="sub-cats"]').addEventListener('click', () => {
      this.audio.playUiClick();
      this.openSubmenu = this.openSubmenu === 'cats' ? null : 'cats';
      this._syncMenuState();
    });

    this.el.querySelector('[data-action="sleep-btn"]').addEventListener('click', () => {
      this.audio.playUiClick();
      const res = this.petManager.toggleSleep();
      this._closeMenu();
      this.showToast(res.sleeping ? PET_MESSAGES.sleeping : '¡Buenos días, michi!');
      this.syncUi();
    });

    this.el.querySelector('[data-action="clean-bed"]').addEventListener('click', () => {
      this._closeMenu();
      this._onCleanBed();
    });

    this.el.querySelector('[data-action="mute"]').addEventListener('click', () => {
      this.audio.toggleMute();
      this.audio.playUiClick();
      this.syncMute();
    });

    this.el.querySelector('[data-action="back"]').addEventListener('click', () => {
      this.audio.playUiClick();
      this._closeMenu();
      this.callbacks.onBack();
    });

    this.el.querySelector('[data-action="unlock-switch"]').addEventListener('click', () => {
      this.audio.playUiClick();
      if (this._pendingUnlockId) {
        this.petManager.selectCat(this._pendingUnlockId);
      }
      this.unlockModal.hidden = true;
      this.syncUi();
    });

    this.el.querySelector('[data-action="unlock-close"]').addEventListener('click', () => {
      this.audio.playUiClick();
      this.unlockModal.hidden = true;
    });

    // Direct scene interactions: tap poop to clean, tap dirty bed to clean, tap/slide cat to pet
    this.canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (this.menuOpen) {
        this._closeMenu();
      }

      const pt = this._clientToRoom(e.clientX, e.clientY);

      // 1. Floor poops
      for (const poop of this.petManager.state.poops) {
        if (Math.hypot(pt.x - poop.x, pt.y - poop.y) <= 42) {
          this._onCleanPoop(poop.id, poop.x, poop.y);
          return;
        }
      }

      // 2. Dirty sleeping bed area
      if (pt.x >= 650 && pt.x <= 890 && pt.y >= 330 && pt.y <= 480 && this.petManager.state.bedMess > 10) {
        this._onCleanBed();
        return;
      }

      // 3. Cat petting area (tracks live catX)
      const activeX = this._getActiveCatX();
      const activeY = this._getActiveCatY();
      if (Math.abs(pt.x - activeX) <= 85 && pt.y >= activeY - 125 && pt.y <= activeY + 25) {
        this.isPetDragging = true;
        this._triggerPet(pt.x, pt.y);
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isPetDragging) return;
      e.preventDefault();
      const pt = this._clientToRoom(e.clientX, e.clientY);
      const activeX = this._getActiveCatX();
      const activeY = this._getActiveCatY();
      if (Math.abs(pt.x - activeX) <= 105 && pt.y >= activeY - 135 && pt.y <= activeY + 30) {
        this._triggerPet(pt.x, pt.y);
      }
    });

    const stopPet = () => {
      this.isPetDragging = false;
    };
    this.canvas.addEventListener('pointerup', stopPet);
    this.canvas.addEventListener('pointercancel', stopPet);
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', () => {
        if (this.active) this._resizeCanvas();
      });
    }
  }

  _closeMenu() {
    this.menuOpen = false;
    this.openSubmenu = null;
    this._syncMenuState();
  }

  _syncMenuState() {
    this.menuDrawer.hidden = !this.menuOpen;
    this.menuBtn.setAttribute('aria-expanded', String(this.menuOpen));
    this.submenuFood.hidden = this.openSubmenu !== 'food';
    this.submenuCats.hidden = this.openSubmenu !== 'cats';
    this.arrowFood.textContent = this.openSubmenu === 'food' ? '▴' : '▾';
    this.arrowCats.textContent = this.openSubmenu === 'cats' ? '▴' : '▾';
  }

  _getActiveCatX() {
    return this.petManager.getActiveNeeds().sleeping ? CAT_BED_X : this.catX;
  }

  _getActiveCatY() {
    return this.petManager.getActiveNeeds().sleeping ? ROOM_FLOOR_Y - 18 : this.catY;
  }

  _clientToRoom(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = this.canvas.width / Math.max(1, rect.width);
    const px = (clientX - rect.left) * dpr;
    const py = (clientY - rect.top) * dpr;
    const scale = Math.min(this.canvas.width / ROOM_W, this.canvas.height / ROOM_H);
    const offsetX = (this.canvas.width - ROOM_W * scale) * 0.5;
    const offsetY = (this.canvas.height - ROOM_H * scale) * 0.5;
    return {
      x: (px - offsetX) / scale,
      y: (py - offsetY) / scale
    };
  }

  _resizeCanvas() {
    if (!this.canvas || typeof window === 'undefined') return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.max(1, Math.round(w * dpr));
    this.canvas.height = Math.max(1, Math.round(h * dpr));
  }

  _spawnFloating(text, x, y, color = '#ffd166') {
    this.floatingItems.push({
      text,
      x,
      y,
      vy: -55,
      age: 0,
      life: 1.05,
      color
    });
  }

  showToast(message) {
    this.statusToast = message;
    this.statusToastTimer = 2.6;
    this.toastEl.textContent = message;
    this.toastEl.hidden = false;
  }

  _handleProgression(res) {
    if (res?.newlyUnlocked?.length > 0) {
      const unlockedMeta = res.newlyUnlocked[res.newlyUnlocked.length - 1];
      const catData = getCatById(unlockedMeta.id);
      this._pendingUnlockId = unlockedMeta.id;
      this.unlockTitle.textContent = `¡${catData.name} desbloqueado!`;
      this.unlockDesc.textContent = unlockedMeta.cozyNote;
      drawCatPortrait(this.unlockPortrait, catData, false, 'happy');
      this.unlockModal.hidden = false;
      this.audio.playVictory();
    } else if (res?.leveledUp) {
      this.showToast(`⭐ ¡Subiste a Nivel ${this.petManager.state.level}!`);
      this.audio.playCleanSparkle();
    }
  }

  _triggerPet(x, y) {
    const res = this.petManager.pet();
    if (!res.ok) return;

    this.happyTimer = 1.35;
    this.audio.playPurr();
    this._spawnFloating('💖', x + (Math.random() - 0.5) * 32, y - 16, '#ff4d6d');
    if (res.coinsGained > 0) {
      this._spawnFloating(`+${res.coinsGained} 🪙`, x + 24, y - 34, '#ffd166');
    }
    if (!res.sleeping) {
      const list = PET_MESSAGES.petted;
      this.showToast(list[Math.floor(Math.random() * list.length)]);
    } else {
      this.showToast(PET_MESSAGES.sleeping);
    }
    this._handleProgression(res);
    this.syncUi();
  }

  _onFeed(foodId) {
    const res = this.petManager.feed(foodId);
    if (!res.ok) {
      this.audio.playUiClick();
      this.showToast(`Necesitas 🪙 ${res.required} monedas`);
      return;
    }

    this.eatingFoodIcon = res.food.icon;
    this.eatTimer = 1.8;
    this.happyTimer = 0;
    this._closeMenu();
    this.audio.playMunch();
    this._spawnFloating(res.food.icon, this.catX + this.catFacing * 56, ROOM_FLOOR_Y - 34, '#ffffff');
    this._spawnFloating(`+${res.xpGained} XP`, this.catX, ROOM_FLOOR_Y - 125, '#4cc9f0');
    const list = PET_MESSAGES.fed;
    this.showToast(list[Math.floor(Math.random() * list.length)]);
    this._handleProgression(res);
    this.syncUi();
  }

  _onCleanPoop(poopId, x, y) {
    const res = this.petManager.cleanPoop(poopId);
    if (!res.ok) return;

    this.audio.playCleanSparkle();
    this.audio.playCoin();
    this._spawnFloating('✨', x, y - 12, '#90e0ef');
    this._spawnFloating(`+${res.coinsGained} 🪙`, x, y - 36, '#ffd166');
    this.showToast(`¡Piso limpio! +${res.coinsGained} 🪙 y +${res.xpGained} XP`);
    this._handleProgression(res);
    this.syncUi();
  }

  _onCleanBed() {
    const res = this.petManager.cleanBed();
    if (!res.ok) {
      this.audio.playUiClick();
      this.showToast('La camita ya está limpiecita ✨');
      return;
    }

    this.audio.playCleanSparkle();
    this.audio.playCoin();
    this._spawnFloating('✨', CAT_BED_X, ROOM_FLOOR_Y - 45, '#52d681');
    this._spawnFloating(`+${res.coinsGained} 🪙`, CAT_BED_X, ROOM_FLOOR_Y - 75, '#ffd166');
    this.showToast(`¡Camita limpia! +${res.coinsGained} 🪙 y +${res.xpGained} XP`);
    this._handleProgression(res);
    this.syncUi();
  }

  syncMute() {
    this.muteLabel.textContent = this.audio.isMuted() ? '🔇 Sonido: Silenciado' : '🔊 Sonido: Activo';
  }

  syncUi() {
    const s = this.petManager.state;
    const needs = this.petManager.getActiveNeeds();
    const clean = this.petManager.getCleanliness();
    const xp = this.petManager.getXpProgress();
    const catData = getCatById(s.activeCatId);

    this.syncMute();
    this.activeCatName.textContent = catData.name;
    this.coinsPill.textContent = `🪙 ${s.coins}`;
    this.levelPill.textContent = `Nvl ${xp.level}`;
    this.xpFill.style.width = `${xp.pct}%`;
    this.xpText.textContent = `${xp.xp}/${xp.required}`;

    this._setNeedBar('hunger', needs.hunger);
    this._setNeedBar('happiness', needs.happiness);
    this._setNeedBar('energy', needs.energy);
    this._setNeedBar('clean', clean);

    this.sleepLabel.textContent = needs.sleeping ? '☀️ Despertar' : '🛏️ Dormir';
    const dirtyBed = s.bedMess > 25;
    this.bedBadge.hidden = !dirtyBed;
    this.menuDot.hidden = !dirtyBed;

    for (const food of PET_FOODS) {
      const btn = this.foodButtons.get(food.id);
      if (btn) btn.disabled = s.coins < food.price;
    }

    for (const entry of PET_CATS) {
      const chip = this.catChipEls.get(entry.id);
      const unlocked = this.petManager.isUnlocked(entry.id);
      chip.classList.toggle('locked', !unlocked);
      chip.classList.toggle('active', s.activeCatId === entry.id);
      chip.querySelector('[data-role="lock"]').hidden = unlocked;
      chip.querySelector('[data-role="tag"]').textContent = unlocked
        ? getPetCatMeta(entry.id).tag === 'Inicial'
          ? 'Listo'
          : 'Desbloqueado'
        : `Nivel ${entry.unlockLevel}`;
    }
  }

  _setNeedBar(key, val) {
    const rounded = Math.round(val);
    const fill = this.el.querySelector(`[data-bar="${key}"]`);
    const label = this.el.querySelector(`[data-val="${key}"]`);
    if (fill) {
      fill.style.width = `${rounded}%`;
      fill.classList.toggle('low', rounded <= 25);
    }
    if (label) label.textContent = `${rounded}%`;
  }

  show() {
    this.petManager.state = this.petManager.load();
    this.active = true;
    this._closeMenu();
    this.unlockModal.hidden = true;
    this.el.hidden = false;
    this.syncUi();
    requestAnimationFrame(() => this._resizeCanvas());
    this._startLoop();
  }

  hide() {
    this.active = false;
    this._closeMenu();
    this.petManager.save();
    this.el.hidden = true;
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  _startLoop() {
    if (this._rafId) return;
    this._lastTs = performance.now();
    const step = (now) => {
      if (!this.active) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastTs) / 1000));
      this._lastTs = now;
      this._update(dt);
      this._render();
      this._rafId = requestAnimationFrame(step);
    };
    this._rafId = requestAnimationFrame(step);
  }

  _updateRoaming(dt, needs) {
    if (needs.sleeping || this.happyTimer > 0 || this.eatTimer > 0) {
      return;
    }

    if (this.roamState === 'idle') {
      this.roamTimer -= dt;
      if (this.roamTimer <= 0) {
        this.roamState = 'walk';
        this.roamTargetX = ROAM_MIN_X + Math.random() * (ROAM_MAX_X - ROAM_MIN_X);
        if (Math.abs(this.roamTargetX - this.catX) < 60) {
          this.roamTargetX = this.catX < 380 ? ROAM_MAX_X - 40 : ROAM_MIN_X + 40;
        }
      }
    } else {
      const dx = this.roamTargetX - this.catX;
      if (Math.abs(dx) <= 6) {
        this.roamState = 'idle';
        this.roamTimer = 1.8 + Math.random() * 2.2;
      } else {
        const dir = dx >= 0 ? 1 : -1;
        this.catFacing = dir;
        this.catX += dir * 68 * dt;
        this.walkPhase += dt * 7.8;
      }
    }
  }

  _update(dt) {
    this.time += dt;
    this.happyTimer = Math.max(0, this.happyTimer - dt);
    this.eatTimer = Math.max(0, this.eatTimer - dt);

    if (this.statusToastTimer > 0) {
      this.statusToastTimer -= dt;
      if (this.statusToastTimer <= 0) {
        this.toastEl.hidden = true;
      }
    }

    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      if (!this.isBlinking) {
        this.isBlinking = true;
        this.blinkTimer = 0.14;
      } else {
        this.isBlinking = false;
        this.blinkTimer = 2.4 + Math.random() * 2.8;
      }
    }

    const events = this.petManager.tick(dt);
    for (const ev of events) {
      if (ev.type === 'happy_bonus') {
        this.audio.playCoin();
        this._spawnFloating(`+${ev.coinsGained} 🪙`, this._getActiveCatX(), this._getActiveCatY() - 120, '#ffd166');
        this.showToast(`${PET_MESSAGES.happyBonus} (+${ev.coinsGained} 🪙)`);
        this._handleProgression(ev);
      } else if (ev.type === 'woke_up') {
        this.showToast('¡Energía al 100%! Tu michi despertó.');
      }
    }

    const needs = this.petManager.getActiveNeeds();
    this._updateRoaming(dt, needs);

    this._saveAccum += dt;
    if (this._saveAccum >= 1.5) {
      this._saveAccum = 0;
      this.petManager.save();
      this.syncUi();
    } else {
      this._setNeedBar('hunger', needs.hunger);
      this._setNeedBar('happiness', needs.happiness);
      this._setNeedBar('energy', needs.energy);
      this._setNeedBar('clean', this.petManager.getCleanliness());
    }

    for (let i = this.floatingItems.length - 1; i >= 0; i--) {
      const f = this.floatingItems[i];
      f.age += dt;
      f.y += f.vy * dt;
      if (f.age >= f.life) this.floatingItems.splice(i, 1);
    }
  }

  _render() {
    const ctx = this.ctx;
    if (!ctx) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    const scale = Math.min(w / ROOM_W, h / ROOM_H);
    const offsetX = (w - ROOM_W * scale) * 0.5;
    const offsetY = (h - ROOM_H * scale) * 0.5;

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    const needs = this.petManager.getActiveNeeds();
    const sleeping = needs.sleeping;

    this._drawRoomBackground(ctx, sleeping);
    this._drawBedArea(ctx, this.petManager.state.bedMess);
    this._drawPoops(ctx, this.petManager.state.poops);
    this._drawActivePet(ctx, needs);
    this._drawFloatingItems(ctx);

    ctx.restore();
  }

  _drawRoomBackground(ctx, sleeping) {
    // Extended edge-to-edge wall
    const wall = ctx.createLinearGradient(0, -100, 0, ROOM_FLOOR_Y);
    if (sleeping) {
      wall.addColorStop(0, '#1e1638');
      wall.addColorStop(1, '#312554');
    } else {
      wall.addColorStop(0, '#fff0d4');
      wall.addColorStop(1, '#f8cfa0');
    }
    ctx.fillStyle = wall;
    ctx.fillRect(-420, -120, ROOM_W + 840, ROOM_FLOOR_Y + 120);

    // Cozy window
    ctx.save();
    ctx.fillStyle = sleeping ? '#20184a' : '#8ecae6';
    ctx.strokeStyle = '#6c4228';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(120, 88, 165, 145, 14);
    ctx.fill();
    ctx.stroke();

    if (sleeping) {
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(175, 140, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#20184a';
      ctx.beginPath();
      ctx.arc(183, 135, 18, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(240, 134, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#6c4228';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(202, 88);
    ctx.lineTo(202, 233);
    ctx.moveTo(120, 160);
    ctx.lineTo(285, 160);
    ctx.stroke();
    ctx.restore();

    // Scratching post on left
    ctx.save();
    ctx.fillStyle = '#d4a373';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(75, 412, 96, 24, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e9c46a';
    ctx.fillRect(110, 290, 26, 124);
    ctx.strokeRect(110, 290, 26, 124);
    ctx.fillStyle = '#e76f51';
    ctx.beginPath();
    ctx.roundRect(84, 274, 78, 20, 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Extended wooden floor
    const floor = ctx.createLinearGradient(0, ROOM_FLOOR_Y, 0, ROOM_H + 120);
    floor.addColorStop(0, sleeping ? '#6b4228' : '#cc824f');
    floor.addColorStop(1, sleeping ? '#422615' : '#8c4c27');
    ctx.fillStyle = floor;
    ctx.fillRect(-420, ROOM_FLOOR_Y, ROOM_W + 840, ROOM_H - ROOM_FLOOR_Y + 140);

    ctx.strokeStyle = '#4a2511';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-420, ROOM_FLOOR_Y);
    ctx.lineTo(ROOM_W + 420, ROOM_FLOOR_Y);
    ctx.stroke();

    // Center soft rug
    ctx.fillStyle = sleeping ? '#4a356e' : '#ff6b6b';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(400, ROOM_FLOOR_Y + 38, 195, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (sleeping) {
      ctx.fillStyle = 'rgba(18, 12, 36, 0.24)';
      ctx.fillRect(-420, -120, ROOM_W + 840, ROOM_H + 240);
    }
  }

  _drawBedArea(ctx, bedMess) {
    ctx.save();
    ctx.fillStyle = '#2a9d8f';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(665, 386, 200, 56, 22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffe8bd';
    ctx.beginPath();
    ctx.roundRect(682, 396, 166, 36, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ff8a3d';
    ctx.beginPath();
    ctx.roundRect(796, 378, 54, 30, 12);
    ctx.fill();
    ctx.stroke();

    if (bedMess > 15) {
      const specks = Math.min(8, Math.ceil(bedMess / 13));
      ctx.fillStyle = '#8d6e63';
      for (let i = 0; i < specks; i++) {
        const sx = 695 + ((i * 37) % 135);
        const sy = 402 + ((i * 19) % 24);
        ctx.beginPath();
        ctx.arc(sx, sy, 4 + (i % 2) * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd166';
      ctx.strokeStyle = '#231538';
      ctx.lineWidth = 3;
      ctx.font = '900 15px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText('🧹 ¡Toca para limpiar!', 765, 362);
      ctx.fillText('🧹 ¡Toca para limpiar!', 765, 362);
    }
    ctx.restore();
  }

  _drawPoops(ctx, poops) {
    for (const p of poops) {
      ctx.save();
      ctx.translate(p.x, p.y + Math.sin(this.time * 4 + p.id) * 1.5);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 10, 18, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#7f4f24';
      ctx.strokeStyle = '#231538';
      ctx.lineWidth = 3;
      for (const [yy, rx, ry] of [
        [4, 16, 8],
        [-4, 12, 7],
        [-11, 7, 5]
      ]) {
        ctx.beginPath();
        ctx.ellipse(0, yy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-4, -2, 2.5, 0, Math.PI * 2);
      ctx.arc(4, -2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawActivePet(ctx, needs) {
    const catData = getCatById(this.petManager.getActiveCatId());
    const catX = this._getActiveCatX();
    const catY = this._getActiveCatY();

    let pose = 'idle';
    let expr = this.isBlinking ? 'sleep' : 'normal';

    if (needs.sleeping) {
      pose = 'sleep';
      expr = 'sleep';
    } else if (this.eatTimer > 0) {
      pose = 'eat';
      expr = 'happy';
    } else if (this.happyTimer > 0) {
      pose = 'sit_pet';
      expr = 'happy';
    } else if (this.roamState === 'walk') {
      pose = 'walk';
    }

    // Draw food bowl in front of cat while eating
    if (pose === 'eat') {
      const bowlX = catX + this.catFacing * 68;
      ctx.save();
      ctx.fillStyle = '#ff4d6d';
      ctx.strokeStyle = '#231538';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(bowlX - 24, ROOM_FLOOR_Y - 16, 48, 18, 8);
      ctx.fill();
      ctx.stroke();
      ctx.font = '26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.eatingFoodIcon, bowlX, ROOM_FLOOR_Y - 14);
      ctx.restore();
    }

    drawPetCat(
      ctx,
      {
        cat: catData,
        pose,
        x: catX,
        y: catY,
        facing: needs.sleeping ? -1 : this.catFacing,
        walkPhase: this.walkPhase,
        expression: expr,
        scale: (catData.stats.scale || 1.0) * 1.18
      },
      this.time
    );

    if (needs.sleeping) {
      const zOffset = (this.time * 24) % 36;
      ctx.save();
      ctx.fillStyle = '#90e0ef';
      ctx.strokeStyle = '#231538';
      ctx.lineWidth = 4;
      ctx.font = '900 26px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText('Zzz...', catX - 20, catY - 76 - zOffset * 0.5);
      ctx.fillText('Zzz...', catX - 20, catY - 76 - zOffset * 0.5);
      ctx.restore();
    }
  }

  _drawFloatingItems(ctx) {
    for (const f of this.floatingItems) {
      const alpha = Math.max(0, 1 - f.age / f.life);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '900 24px "Fredoka", "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#231538';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }
}
