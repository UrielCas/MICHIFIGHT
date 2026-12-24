import { getCatById } from '../data/cats.js';
import {
  PET_CATS,
  PET_FOODS,
  PET_ROOMS,
  PET_MESSAGES,
  getPetCatMeta,
  getPetRoomById
} from '../data/petConfig.js';
import { PetStateManager, PetBehaviorController } from '../game/petState.js';
import { drawCatPortrait } from '../game/catRenderer.js';
import { drawPetCat } from '../game/petCatRenderer.js';

const ROOM_W = 960;
const ROOM_H = 540;

function pointInRect(pt, rect) {
  return (
    pt.x >= rect.x &&
    pt.x <= rect.x + rect.w &&
    pt.y >= rect.y &&
    pt.y <= rect.y + rect.h
  );
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColor(rgbA, rgbB, t) {
  const r = Math.round(lerp(rgbA[0], rgbB[0], t));
  const g = Math.round(lerp(rgbA[1], rgbB[1], t));
  const b = Math.round(lerp(rgbA[2], rgbB[2], t));
  return `rgb(${r}, ${g}, ${b})`;
}

export class PetScreen {
  constructor(container, audio, callbacks) {
    this.audio = audio;
    this.callbacks = callbacks;
    this.petManager = new PetStateManager();

    // Per-cat behavior controllers & temporary animation state
    this.controllers = new Map();
    this.catFx = new Map(); // catId -> { happyTimer, eatTimer, eatingFoodIcon, blinkTimer, isBlinking }

    this.active = false;
    this.time = 0;

    this.isPetDragging = false;
    this.draggingCatId = null;
    this.floatingItems = [];
    this.furnitureHighlight = null; // { id, timer }
    this.statusToast = '';
    this.statusToastTimer = 0;
    this.needMeowTimer = 5.5;
    this.quickFeedOpen = false;

    // Occasional window bird for playroom panoramic window
    this.windowBird = {
      active: false,
      x: 170,
      y: 120,
      vx: 72,
      timer: 4.5,
      perched: false,
      perchTimer: 0
    };

    // Pre-seeded ambient dust motes & stars
    this.dustMotes = Array.from({ length: 18 }, (_, i) => ({
      x: 90 + ((i * 137) % 780),
      y: 70 + ((i * 89) % 320),
      r: 1.5 + (i % 3) * 0.9,
      speed: 8 + (i % 4) * 4,
      phase: i * 1.1
    }));
    this.stars = Array.from({ length: 24 }, (_, i) => ({
      x: -240 + ((i * 179) % 1440),
      y: 18 + ((i * 61) % 210),
      r: 1.3 + (i % 3) * 0.9,
      phase: i * 0.9
    }));

    // Single dropdown menu state
    this.menuOpen = false;
    this.openSubmenu = null; // null | 'food' | 'rooms' | 'cats'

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

      <!-- Quick feed bar (appears when tapping the food bowl) -->
      <div class="pet-quick-feed" data-role="quick-feed" hidden></div>

      <!-- Top-Left: Single discreet dropdown menu -->
      <div class="pet-menu-wrap">
        <button type="button" class="pet-menu-btn" data-action="toggle-menu" aria-expanded="false">
          ☰ Menú <span class="pet-menu-dot" data-role="menu-dot" hidden>•</span>
        </button>

        <div class="pet-menu-drawer" data-role="menu-drawer" hidden>
          <button type="button" class="pet-menu-item" data-action="sub-rooms">
            <span>🏡 Habitaciones</span>
            <span class="pet-menu-arrow" data-role="arrow-rooms">▾</span>
          </button>
          <div class="pet-submenu" data-role="submenu-rooms" hidden></div>

          <button type="button" class="pet-menu-item" data-action="sub-cats">
            <span>🐾 Mis Michis</span>
            <span class="pet-menu-arrow" data-role="arrow-cats">▾</span>
          </button>
          <div class="pet-submenu pet-cat-list" data-role="submenu-cats" hidden></div>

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

          <div class="pet-menu-divider"></div>

          <button type="button" class="pet-menu-item" data-action="mute">
            <span data-role="mute-label">🔊 Sonido</span>
          </button>

          <button type="button" class="pet-menu-item" data-action="music">
            <span data-role="music-label">🎶 Música: No</span>
          </button>

          <button type="button" class="pet-menu-item danger" data-action="back">
            <span>← Volver al inicio</span>
          </button>
        </div>
      </div>

      <!-- Top-Right: Compact semi-transparent stats for focused cat -->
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
            <button type="button" class="btn btn-primary" data-action="unlock-switch">¡Ir a ver a mi nuevo michi!</button>
            <button type="button" class="btn btn-ghost" data-action="unlock-close">Seguir aquí</button>
          </div>
        </div>
      </div>
    `;
    container.appendChild(this.el);

    this.canvas = this.el.querySelector('[data-role="pet-canvas"]');
    this.ctx = this.canvas.getContext('2d');
    this.toastEl = this.el.querySelector('[data-role="toast"]');
    this.quickFeedEl = this.el.querySelector('[data-role="quick-feed"]');

    this.menuBtn = this.el.querySelector('[data-action="toggle-menu"]');
    this.menuDot = this.el.querySelector('[data-role="menu-dot"]');
    this.menuDrawer = this.el.querySelector('[data-role="menu-drawer"]');
    this.submenuFood = this.el.querySelector('[data-role="submenu-food"]');
    this.submenuRooms = this.el.querySelector('[data-role="submenu-rooms"]');
    this.submenuCats = this.el.querySelector('[data-role="submenu-cats"]');
    this.arrowFood = this.el.querySelector('[data-role="arrow-food"]');
    this.arrowRooms = this.el.querySelector('[data-role="arrow-rooms"]');
    this.arrowCats = this.el.querySelector('[data-role="arrow-cats"]');
    this.sleepLabel = this.el.querySelector('[data-role="sleep-label"]');
    this.bedBadge = this.el.querySelector('[data-role="bed-badge"]');
    this.muteLabel = this.el.querySelector('[data-role="mute-label"]');
    this.musicLabel = this.el.querySelector('[data-role="music-label"]');

    this.activeCatName = this.el.querySelector('[data-role="active-cat-name"]');
    this.coinsPill = this.el.querySelector('[data-role="coins-pill"]');
    this.levelPill = this.el.querySelector('[data-role="level-pill"]');
    this.xpFill = this.el.querySelector('[data-role="xp-fill"]');
    this.xpText = this.el.querySelector('[data-role="xp-text"]');

    this.unlockModal = this.el.querySelector('[data-role="unlock-modal"]');
    this.unlockTitle = this.el.querySelector('[data-role="unlock-title"]');
    this.unlockPortrait = this.el.querySelector('[data-role="unlock-portrait"]');
    this.unlockDesc = this.el.querySelector('[data-role="unlock-desc"]');

    this._ensureControllers();
    this._buildFoodSubmenu();
    this._buildQuickFeed();
    this._buildRoomsSubmenu();
    this._buildCatsSubmenu();
    this._bindEvents();
  }

  _getCatFx(catId) {
    if (!this.catFx.has(catId)) {
      this.catFx.set(catId, {
        happyTimer: 0,
        eatTimer: 0,
        eatingFoodIcon: '🥣',
        blinkTimer: 2.2 + Math.random() * 2.4,
        isBlinking: false
      });
    }
    return this.catFx.get(catId);
  }

  _ensureControllers() {
    const slotCountByRoom = {};
    for (const catId of this.petManager.state.unlockedIds) {
      const needs = this.petManager.getCatNeeds(catId);
      const room = getPetRoomById(needs.currentRoom);
      const slot = slotCountByRoom[room.id] || 0;
      slotCountByRoom[room.id] = slot + 1;

      if (!this.controllers.has(catId)) {
        const ctrl = new PetBehaviorController(room);
        ctrl.syncFromLoadedState(needs.sleeping, room, slot);
        this.controllers.set(catId, ctrl);
      } else {
        const ctrl = this.controllers.get(catId);
        if (ctrl.room.id !== room.id) {
          ctrl.setRoom(room, slot);
        }
      }
      this._getCatFx(catId);
    }
  }

  _getController(catId = this.petManager.getActiveCatId()) {
    this._ensureControllers();
    return this.controllers.get(catId);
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

  _buildQuickFeed() {
    this.quickFeedEl.innerHTML = '';
    this.quickFeedButtons = new Map();
    for (const food of PET_FOODS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pet-quick-feed-btn';
      btn.innerHTML = `<span>${food.icon}</span><strong>${food.name.split(' ')[0]}</strong><small>🪙${food.price}</small>`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this._onFeed(food.id);
      });
      this.quickFeedEl.appendChild(btn);
      this.quickFeedButtons.set(food.id, btn);
    }
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'pet-quick-feed-close';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this._setQuickFeed(false);
    });
    this.quickFeedEl.appendChild(closeBtn);
  }

  _setQuickFeed(open) {
    this.quickFeedOpen = Boolean(open);
    this.quickFeedEl.hidden = !this.quickFeedOpen;
  }

  _buildRoomsSubmenu() {
    this.submenuRooms.innerHTML = '';
    this.roomOptionEls = new Map();

    for (const room of PET_ROOMS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pet-room-option';
      btn.dataset.roomId = room.id;
      btn.innerHTML = `
        <span class="pet-room-icon">${room.icon}</span>
        <span class="pet-room-meta">
          <strong>${room.name}</strong>
          <small>${room.desc}</small>
        </span>
        <span class="pet-room-badges" data-role="badges"></span>
      `;
      btn.addEventListener('click', () => {
        const res = this.petManager.selectRoom(room.id);
        if (!res.ok) return;
        this.audio.playUiClick();
        this._ensureControllers();
        this._setQuickFeed(false);
        this._closeMenu();
        this.showToast(`${room.icon} ${room.name}`);
        this.syncUi();
      });
      this.submenuRooms.appendChild(btn);
      this.roomOptionEls.set(room.id, btn);
    }
  }

  _buildCatsSubmenu() {
    this.submenuCats.innerHTML = '';
    this.catChipEls = new Map();

    for (const entry of PET_CATS) {
      const catData = getCatById(entry.id);
      const row = document.createElement('div');
      row.className = 'pet-cat-row';
      row.innerHTML = `
        <button type="button" class="pet-cat-option" data-action="visit">
          <div class="pet-chip-avatar">
            <canvas width="44" height="44"></canvas>
            <span class="pet-lock-badge" data-role="lock">🔒</span>
          </div>
          <div class="pet-chip-text">
            <strong>${catData.name}</strong>
            <span data-role="tag">${entry.tag}</span>
          </div>
        </button>
        <button type="button" class="pet-cat-bring-btn" data-action="bring" hidden>Traer</button>
      `;

      const visitBtn = row.querySelector('[data-action="visit"]');
      const bringBtn = row.querySelector('[data-action="bring"]');

      visitBtn.addEventListener('click', () => {
        if (!this.petManager.isUnlocked(entry.id)) {
          this.audio.playUiClick();
          this.showToast(`Se desbloquea al Nivel ${entry.unlockLevel}`);
          return;
        }
        this.audio.playNeedMeow('happiness', entry.id, { bypassCooldown: true });
        this.petManager.visitCat(entry.id);
        this._ensureControllers();
        this._setQuickFeed(false);
        this._closeMenu();
        this.syncUi();
      });

      bringBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!this.petManager.isUnlocked(entry.id)) return;
        const targetRoomId = this.petManager.getActiveRoomId();
        const res = this.petManager.bringCatToRoom(entry.id, targetRoomId);
        if (!res.ok) return;
        this._ensureControllers();
        const ctrl = this.controllers.get(entry.id);
        const slot = Math.max(0, this.petManager.getCatsInRoom(targetRoomId).indexOf(entry.id));
        if (ctrl) ctrl.setRoom(res.room, slot);
        this.audio.playNeedMeow('happiness', entry.id, { bypassCooldown: true });
        this._setQuickFeed(false);
        this._closeMenu();
        this.showToast(`🐾 ¡${catData.name} vino a ${res.room.name}!`);
        this.syncUi();
      });

      this.submenuCats.appendChild(row);
      drawCatPortrait(row.querySelector('canvas'), catData, false);
      this.catChipEls.set(entry.id, { row, visitBtn, bringBtn });
    }
  }

  _bindEvents() {
    this.menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.playUiClick();
      this._setQuickFeed(false);
      this.menuOpen = !this.menuOpen;
      if (!this.menuOpen) this.openSubmenu = null;
      this._syncMenuState();
    });

    this.el.querySelector('[data-action="sub-food"]').addEventListener('click', () => {
      this.audio.playUiClick();
      this.openSubmenu = this.openSubmenu === 'food' ? null : 'food';
      this._syncMenuState();
    });

    this.el.querySelector('[data-action="sub-rooms"]').addEventListener('click', () => {
      this.audio.playUiClick();
      this.openSubmenu = this.openSubmenu === 'rooms' ? null : 'rooms';
      this._syncMenuState();
    });

    this.el.querySelector('[data-action="sub-cats"]').addEventListener('click', () => {
      this.audio.playUiClick();
      this.openSubmenu = this.openSubmenu === 'cats' ? null : 'cats';
      this._syncMenuState();
    });

    this.el.querySelector('[data-action="sleep-btn"]').addEventListener('click', () => {
      this.audio.playUiClick();
      const catId = this.petManager.getActiveCatId();
      const ctrl = this._getController(catId);
      const needs = this.petManager.getCatNeeds(catId);
      if (!ctrl) return;

      if (ctrl.isSleepingOrHeadingToBed() || needs.sleeping) {
        this.petManager.wakeUp(catId);
        ctrl.commandWake();
        this.showToast(PET_MESSAGES.wokeStretch);
      } else {
        ctrl.commandSleep();
        this.audio.playNeedMeow('energy', catId);
        this.showToast(PET_MESSAGES.goingToBed);
      }
      this._closeMenu();
      this.syncUi();
    });

    this.el.querySelector('[data-action="clean-bed"]').addEventListener('click', () => {
      this._closeMenu();
      this._onCleanBed();
    });

    this.el.querySelector('[data-action="mute"]').addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.audio.playUiClick();
      if (!muted && this.audio.isMusicEnabled() && this.active) {
        this.audio.startCozyMusic();
      }
      this.syncMute();
    });

    this.el.querySelector('[data-action="music"]').addEventListener('click', () => {
      this.audio.toggleMusic();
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
        this.petManager.visitCat(this._pendingUnlockId);
        this._ensureControllers();
      }
      this.unlockModal.hidden = true;
      this.syncUi();
    });

    this.el.querySelector('[data-action="unlock-close"]').addEventListener('click', () => {
      this.audio.playUiClick();
      this.unlockModal.hidden = true;
    });

    // Direct scene interactions:
    // 1) poops, 2) any cat in room (focuses + pets), 3) food bowl (quick feed),
    // 4) bed (clean if messy, sleep if clean), 5) furniture (parabolic jump)
    this.canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (this.menuOpen) {
        this._closeMenu();
      }

      const pt = this._clientToRoom(e.clientX, e.clientY);
      const room = this.petManager.getActiveRoom();
      const roomPoops = this.petManager.getPoopsInRoom(room.id);

      // 1. Floor poops in current room
      for (const poop of roomPoops) {
        if (Math.hypot(pt.x - poop.x, pt.y - poop.y) <= 42) {
          this._setQuickFeed(false);
          this._onCleanPoop(poop.id, poop.x, poop.y);
          return;
        }
      }

      // 2. Any cat in current room (pick closest hit)
      const catsHere = this.petManager.getCatsInRoom(room.id);
      let hitCatId = null;
      let bestDist = Infinity;
      for (const cid of catsHere) {
        const ctrl = this.controllers.get(cid);
        if (!ctrl) continue;
        if (Math.abs(pt.x - ctrl.x) <= 82 && pt.y >= ctrl.y - 125 && pt.y <= ctrl.y + 25) {
          const dist = Math.hypot(pt.x - ctrl.x, pt.y - (ctrl.y - 40));
          if (dist < bestDist) {
            bestDist = dist;
            hitCatId = cid;
          }
        }
      }
      if (hitCatId) {
        this._setQuickFeed(false);
        this.petManager.focusCat(hitCatId);
        this.isPetDragging = true;
        this.draggingCatId = hitCatId;
        this._triggerPet(hitCatId, pt.x, pt.y);
        return;
      }

      // 3. Food bowl -> open quick feed bar
      if (room.bowl && pointInRect(pt, room.bowl.hitRect)) {
        const activeCatId = this.petManager.getActiveCatId();
        const needs = this.petManager.getCatNeeds(activeCatId);
        this.audio.playUiClick();
        if (needs.hunger <= 55) {
          this.audio.playNeedMeow('hunger', activeCatId);
        }
        this._setQuickFeed(!this.quickFeedOpen);
        this.syncUi();
        return;
      }

      // Tapping elsewhere closes quick feed
      if (this.quickFeedOpen) {
        this._setQuickFeed(false);
      }

      // 4. Bed area: clean if messy, otherwise walk focused cat to bed & sleep
      if (pointInRect(pt, room.bed.hitRect)) {
        if (this.petManager.getRoomBedMess(room.id) > 15) {
          this._onCleanBed();
        } else {
          const activeCatId = this.petManager.getActiveCatId();
          const ctrl = this._getController(activeCatId);
          if (ctrl && !ctrl.isSleepingOrHeadingToBed()) {
            this.audio.playUiClick();
            ctrl.commandSleep();
            this.audio.playNeedMeow('energy', activeCatId);
            this.showToast(PET_MESSAGES.goingToBed);
            this.syncUi();
          }
        }
        return;
      }

      // 5. Interactive furniture surfaces (move focused cat)
      const activeCatId = this.petManager.getActiveCatId();
      const activeCtrl = this._getController(activeCatId);
      if (activeCtrl && !activeCtrl.isSleepingOrHeadingToBed() && activeCtrl.phase !== 'waking_stretch') {
        for (const furn of room.furniture) {
          if (pointInRect(pt, furn.hitRect)) {
            const res = activeCtrl.commandJumpToFurniture(furn.id);
            if (res.ok) {
              this.audio.playUiClick();
              this.furnitureHighlight = { id: furn.id, timer: 0.65 };
              this._spawnFloating('🐾', pt.x, furn.surfaceY - 24, '#ffd166');
              if (!res.sameSurface) {
                this.showToast(`🐾 ¡A subir a ${furn.label}!`);
              }
            }
            return;
          }
        }
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isPetDragging || !this.draggingCatId) return;
      e.preventDefault();
      const ctrl = this.controllers.get(this.draggingCatId);
      if (!ctrl) return;
      const pt = this._clientToRoom(e.clientX, e.clientY);
      if (Math.abs(pt.x - ctrl.x) <= 105 && pt.y >= ctrl.y - 135 && pt.y <= ctrl.y + 30) {
        this._triggerPet(this.draggingCatId, pt.x, pt.y);
      }
    });

    const stopPet = () => {
      this.isPetDragging = false;
      this.draggingCatId = null;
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
    this.submenuRooms.hidden = this.openSubmenu !== 'rooms';
    this.submenuCats.hidden = this.openSubmenu !== 'cats';
    this.arrowFood.textContent = this.openSubmenu === 'food' ? '▴' : '▾';
    this.arrowRooms.textContent = this.openSubmenu === 'rooms' ? '▴' : '▾';
    this.arrowCats.textContent = this.openSubmenu === 'cats' ? '▴' : '▾';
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
      this._ensureControllers();
      const unlockedMeta = res.newlyUnlocked[res.newlyUnlocked.length - 1];
      const catData = getCatById(unlockedMeta.id);
      const room = getPetRoomById(this.petManager.getCatNeeds(unlockedMeta.id).currentRoom);
      this._pendingUnlockId = unlockedMeta.id;
      this.unlockTitle.textContent = `¡${catData.name} desbloqueado!`;
      this.unlockDesc.textContent = `${unlockedMeta.cozyNote} Te espera en ${room.icon} ${room.name}.`;
      drawCatPortrait(this.unlockPortrait, catData, false, 'happy');
      this.unlockModal.hidden = false;
      this.audio.playVictory();
    } else if (res?.leveledUp) {
      this.showToast(`⭐ ¡Subiste a Nivel ${this.petManager.state.level}!`);
      this.audio.playCleanSparkle();
    }
  }

  _triggerPet(catId, x, y) {
    const res = this.petManager.pet(catId);
    if (!res.ok) return;

    const fx = this._getCatFx(catId);
    fx.happyTimer = 1.35;
    this.audio.playPurr();
    if (!res.sleeping && Math.random() < 0.35) {
      this.audio.playNeedMeow('happiness', catId);
    }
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
    const catId = this.petManager.getActiveCatId();
    const res = this.petManager.feed(foodId, catId);
    if (!res.ok) {
      this.audio.playUiClick();
      this.showToast(`Necesitas 🪙 ${res.required} monedas`);
      return;
    }

    const fx = this._getCatFx(catId);
    const ctrl = this._getController(catId);
    fx.eatingFoodIcon = res.food.icon;
    fx.happyTimer = 0;
    this._setQuickFeed(false);
    this._closeMenu();

    if (ctrl) {
      const eatCmd = ctrl.commandApproachBowl();
      if (eatCmd.readyNow && !eatCmd.movedToBowl) {
        fx.eatTimer = 1.9;
        this.audio.playMunch();
        this._spawnFloating(res.food.icon, ctrl.x + ctrl.facing * 56, ctrl.y - 34, '#ffffff');
      } else {
        this.audio.playUiClick();
        this._spawnFloating(res.food.icon, ctrl.x, ctrl.y - 72, '#ffffff');
      }
      this._spawnFloating(`+${res.xpGained} XP`, ctrl.x, ctrl.y - 120, '#4cc9f0');
    }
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
    const room = this.petManager.getActiveRoom();
    const res = this.petManager.cleanBed(room.id);
    if (!res.ok) {
      this.audio.playUiClick();
      this.showToast('La camita ya está limpiecita ✨');
      return;
    }

    this.audio.playCleanSparkle();
    this.audio.playCoin();
    this._spawnFloating('✨', room.bed.x, room.bed.y - 45, '#52d681');
    this._spawnFloating(`+${res.coinsGained} 🪙`, room.bed.x, room.bed.y - 75, '#ffd166');
    this.showToast(`¡Camita limpia! +${res.coinsGained} 🪙 y +${res.xpGained} XP`);
    this._handleProgression(res);
    this.syncUi();
  }

  syncMute() {
    this.muteLabel.textContent = this.audio.isMuted() ? '🔇 Sonido: Silenciado' : '🔊 Sonido: Activo';
    this.musicLabel.textContent = this.audio.isMusicEnabled() ? '🎶 Música: Sí' : '🎶 Música: No';
  }

  syncUi() {
    const s = this.petManager.state;
    const activeCatId = this.petManager.getActiveCatId();
    const activeRoomId = this.petManager.getActiveRoomId();
    const needs = this.petManager.getCatNeeds(activeCatId);
    const clean = this.petManager.getCleanliness(activeCatId);
    const xp = this.petManager.getXpProgress();
    const catData = getCatById(activeCatId);
    const activeCtrl = this.controllers.get(activeCatId);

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

    const isSleepOrGoing = activeCtrl?.isSleepingOrHeadingToBed() || needs.sleeping;
    this.sleepLabel.textContent = isSleepOrGoing ? '☀️ Despertar' : '🛏️ Dormir';

    const roomBedMess = this.petManager.getRoomBedMess(activeRoomId);
    const dirtyBed = roomBedMess > 25;
    this.bedBadge.hidden = !dirtyBed;

    let anyAlert = dirtyBed;
    for (const room of PET_ROOMS) {
      const btn = this.roomOptionEls.get(room.id);
      if (!btn) continue;
      const summary = this.petManager.getRoomSummary(room.id);
      btn.classList.toggle('active', activeRoomId === room.id);
      const badgeEl = btn.querySelector('[data-role="badges"]');
      const countText = summary.catIds.length > 0 ? `🐾${summary.catIds.length}` : '';
      const alertText = summary.alerts.slice(0, 2).join('');
      badgeEl.textContent = `${countText} ${alertText}`.trim();
      if (summary.alerts.length > 0) anyAlert = true;
    }
    this.menuDot.hidden = !anyAlert;

    for (const food of PET_FOODS) {
      const disabled = s.coins < food.price;
      const btn = this.foodButtons.get(food.id);
      if (btn) btn.disabled = disabled;
      const qBtn = this.quickFeedButtons.get(food.id);
      if (qBtn) qBtn.disabled = disabled;
    }

    for (const entry of PET_CATS) {
      const refs = this.catChipEls.get(entry.id);
      if (!refs) continue;
      const unlocked = this.petManager.isUnlocked(entry.id);
      const catNeeds = this.petManager.getCatNeeds(entry.id);
      const catRoom = getPetRoomById(catNeeds.currentRoom);
      refs.visitBtn.classList.toggle('locked', !unlocked);
      refs.visitBtn.classList.toggle('active', activeCatId === entry.id);
      refs.visitBtn.querySelector('[data-role="lock"]').hidden = unlocked;

      if (unlocked) {
        const bubble = this.petManager.getCatNeedBubble(entry.id);
        const statusIcon = catNeeds.sleeping ? '💤' : bubble ? bubble.icon : '';
        refs.visitBtn.querySelector('[data-role="tag"]').textContent = `${catRoom.icon} ${catRoom.name.split(' ')[0]} ${statusIcon}`.trim();
        refs.bringBtn.hidden = catNeeds.currentRoom === activeRoomId;
      } else {
        refs.visitBtn.querySelector('[data-role="tag"]').textContent = `Nivel ${entry.unlockLevel}`;
        refs.bringBtn.hidden = true;
      }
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
    this.petManager._syncAllAutoWakeFlags();
    this.controllers.clear();
    this._ensureControllers();

    this.active = true;
    this._setQuickFeed(false);
    this._closeMenu();
    this.unlockModal.hidden = true;
    this.el.hidden = false;
    this.syncUi();
    if (this.audio.isMusicEnabled() && !this.audio.isMuted()) {
      this.audio.startCozyMusic();
    }
    requestAnimationFrame(() => this._resizeCanvas());
    this._startLoop();
  }

  hide() {
    this.active = false;
    this._setQuickFeed(false);
    this._closeMenu();
    this.audio.stopCozyMusic();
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

  _updateWindowBird(dt, room) {
    if (room.id !== 'playroom') return;
    const b = this.windowBird;
    if (!b.active) {
      b.timer -= dt;
      if (b.timer <= 0) {
        b.active = true;
        b.perched = false;
        b.x = 135;
        b.y = 110 + Math.random() * 45;
        b.vx = 68;
      }
      return;
    }

    if (b.perched) {
      b.perchTimer -= dt;
      if (b.perchTimer <= 0) {
        b.perched = false;
        b.vx = 92;
      }
      return;
    }

    b.x += b.vx * dt;
    b.y += Math.sin(this.time * 8) * 18 * dt;
    if (b.x > 290 && b.x < 325 && b.perchTimer <= 0 && Math.random() < 0.04) {
      b.perched = true;
      b.perchTimer = 3.2;
      b.y = 205;
    } else if (b.x > 520) {
      b.active = false;
      b.perchTimer = 0;
      b.timer = 7 + Math.random() * 6;
    }
  }

  _update(dt) {
    this.time += dt;
    const room = this.petManager.getActiveRoom();
    this._updateWindowBird(dt, room);

    if (this.furnitureHighlight) {
      this.furnitureHighlight.timer -= dt;
      if (this.furnitureHighlight.timer <= 0) {
        this.furnitureHighlight = null;
      }
    }

    if (this.statusToastTimer > 0) {
      this.statusToastTimer -= dt;
      if (this.statusToastTimer <= 0) {
        this.toastEl.hidden = true;
      }
    }

    // Update FX timers for unlocked cats
    for (const cid of this.petManager.state.unlockedIds) {
      const fx = this._getCatFx(cid);
      fx.happyTimer = Math.max(0, fx.happyTimer - dt);
      fx.eatTimer = Math.max(0, fx.eatTimer - dt);
      fx.blinkTimer -= dt;
      if (fx.blinkTimer <= 0) {
        if (!fx.isBlinking) {
          fx.isBlinking = true;
          fx.blinkTimer = 0.14;
        } else {
          fx.isBlinking = false;
          fx.blinkTimer = 2.4 + Math.random() * 2.8;
        }
      }
    }

    const simEvents = this.petManager.tick(dt);
    for (const ev of simEvents) {
      if (ev.type === 'happy_bonus') {
        const ctrl = this.controllers.get(this.petManager.getActiveCatId());
        this.audio.playCoin();
        if (ctrl) this._spawnFloating(`+${ev.coinsGained} 🪙`, ctrl.x, ctrl.y - 120, '#ffd166');
        this.showToast(`${PET_MESSAGES.happyBonus} (+${ev.coinsGained} 🪙)`);
        this._handleProgression(ev);
      } else if (ev.type === 'woke_up') {
        const ctrl = this.controllers.get(ev.catId);
        if (ctrl) ctrl.commandWake();
        if (ev.roomId === room.id) {
          this.audio.playMeow(1.05);
          this.showToast(`¡${getCatById(ev.catId).name} recargó al 100%!`);
        }
        this.syncUi();
      }
    }

    // Update behavior controllers for cats in current room
    const catsHere = this.petManager.getCatsInRoom(room.id);
    const birdX = room.id === 'playroom' && this.windowBird.active ? this.windowBird.x : null;

    for (const cid of catsHere) {
      const ctrl = this._getController(cid);
      const fx = this._getCatFx(cid);
      if (!ctrl) continue;

      const peers = catsHere
        .filter((otherId) => otherId !== cid)
        .map((otherId) => this.controllers.get(otherId))
        .filter(Boolean);

      const bev = ctrl.update(dt, {
        pausedForPet: fx.happyTimer > 0,
        pausedForEat: fx.eatTimer > 0,
        peers,
        lookAtX: birdX
      });

      this.petManager.setCatPose(cid, ctrl.getRenderPose({ isHappy: fx.happyTimer > 0, isEating: fx.eatTimer > 0 }).pose);

      for (const ev of bev) {
        if (ev.type === 'arrived_at_bed') {
          this.petManager.startSleeping(cid);
          this.audio.playPurr();
          if (cid === this.petManager.getActiveCatId()) {
            this.showToast(PET_MESSAGES.sleeping);
          }
          this.syncUi();
        } else if (ev.type === 'sleep_pose_changed') {
          const icon = ev.pose === 'belly_up' || ev.pose === 'knead_settle' ? '✨' : '💤';
          this._spawnFloating(icon, ctrl.x - 16, ctrl.y - 68, '#90e0ef');
        } else if (ev.type === 'jump_start') {
          this.audio.playJump();
        } else if (ev.type === 'landed') {
          this.audio.playLand();
        } else if (ev.type === 'ready_to_eat') {
          fx.eatTimer = 1.9;
          this.audio.playMunch();
          this._spawnFloating(fx.eatingFoodIcon, ctrl.x + ctrl.facing * 56, ctrl.y - 34, '#ffffff');
        } else if (ev.type === 'wake_stretch_done') {
          this.syncUi();
        }
      }
    }

    // Periodic contextual meow for a cat with a visible need bubble
    this.needMeowTimer -= dt;
    if (this.needMeowTimer <= 0 && catsHere.length > 0) {
      this.needMeowTimer = 5.5 + Math.random() * 4;
      for (const cid of catsHere) {
        const bubble = this.petManager.getCatNeedBubble(cid);
        if (bubble) {
          this.audio.playNeedMeow(bubble.type, cid);
          break;
        }
      }
    }

    const activeCatId = this.petManager.getActiveCatId();
    const activeNeeds = this.petManager.getCatNeeds(activeCatId);
    this._saveAccum += dt;
    if (this._saveAccum >= 1.5) {
      this._saveAccum = 0;
      this.petManager.save();
      this.syncUi();
    } else {
      this._setNeedBar('hunger', activeNeeds.hunger);
      this._setNeedBar('happiness', activeNeeds.happiness);
      this._setNeedBar('energy', activeNeeds.energy);
      this._setNeedBar('clean', this.petManager.getCleanliness(activeCatId));
    }

    for (let i = this.floatingItems.length - 1; i >= 0; i--) {
      const f = this.floatingItems[i];
      f.age += dt;
      f.y += f.vy * dt;
      if (f.age >= f.life) this.floatingItems.splice(i, 1);
    }
  }

  _getRoomDim(roomId) {
    let maxDim = 0;
    for (const cid of this.petManager.getCatsInRoom(roomId)) {
      const ctrl = this.controllers.get(cid);
      if (ctrl && ctrl.lightDim > maxDim) {
        maxDim = ctrl.lightDim;
      }
    }
    return maxDim;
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

    const room = this.petManager.getActiveRoom();
    const dim = this._getRoomDim(room.id);

    switch (room.id) {
      case 'night_bedroom':
        this._drawNightBedroom(ctx, room, dim);
        break;
      case 'sunny_patio':
        this._drawSunnyPatio(ctx, room, dim);
        break;
      case 'kitchen':
        this._drawKitchen(ctx, room, dim);
        break;
      case 'playroom':
        this._drawPlayroom(ctx, room, dim);
        break;
      case 'living_room':
      default:
        this._drawLivingRoom(ctx, room, dim);
        break;
    }

    this._drawFurnitureHighlight(ctx, room);
    this._drawBedArea(ctx, room, this.petManager.getRoomBedMess(room.id), dim);
    this._drawFoodBowl(ctx, room);
    this._drawPoops(ctx, this.petManager.getPoopsInRoom(room.id));
    this._drawRoomCats(ctx, room);
    this._drawNightLighting(ctx, room, dim);
    this._drawFloatingItems(ctx);

    ctx.restore();
  }

  _drawFoodBowl(ctx, room) {
    if (!room.bowl) return;
    const { x, y } = room.bowl;
    const activeNeeds = this.petManager.getActiveNeeds();
    const hungry = activeNeeds.hunger <= 45;

    ctx.save();
    if (room.id === 'kitchen') {
      // Cozy feeding mat + double bowls
      ctx.fillStyle = '#a8dadc';
      ctx.strokeStyle = '#231538';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(x - 42, y - 4, 84, 14, 7);
      ctx.fill();
      ctx.stroke();

      // Water bowl
      ctx.fillStyle = '#457b9d';
      ctx.beginPath();
      ctx.roundRect(x + 4, y - 14, 34, 15, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#90e0ef';
      ctx.beginPath();
      ctx.ellipse(x + 21, y - 13, 12, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#ff4d6d';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3;
    const bx = room.id === 'kitchen' ? x - 20 : x;
    ctx.beginPath();
    ctx.roundRect(bx - 21, y - 14, 42, 16, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hungry ? '#6b4228' : '#d4a373';
    ctx.beginPath();
    ctx.ellipse(bx, y - 13, 16, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (hungry) {
      const bob = Math.sin(this.time * 5) * 3;
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🍖', bx, y - 24 + bob);
    }
    ctx.restore();
  }

  _drawDustMotes(ctx, dim, tint = 'rgba(255, 248, 210,') {
    const alpha = lerp(0.55, 0.16, dim);
    ctx.save();
    for (const m of this.dustMotes) {
      const dx = Math.sin(this.time * 0.4 + m.phase) * 18;
      const dy = ((this.time * m.speed + m.phase * 40) % 140) - 70;
      ctx.fillStyle = `${tint} ${(alpha * (0.4 + 0.6 * Math.abs(Math.sin(this.time + m.phase)))).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x + dx, m.y + dy * 0.35, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawWindowSky(ctx, x, y, rw, rh, dim, showClouds = true) {
    ctx.save();
    const sky = ctx.createLinearGradient(0, y, 0, y + rh);
    sky.addColorStop(0, lerpColor([110, 198, 238], [16, 20, 62], dim));
    sky.addColorStop(1, lerpColor([184, 232, 250], [42, 34, 92], dim));
    ctx.fillStyle = sky;
    ctx.beginPath();
    ctx.roundRect(x, y, rw, rh, 12);
    ctx.fill();

    ctx.clip();

    if (dim < 0.7) {
      ctx.globalAlpha = 1 - dim / 0.7;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(x + rw * 0.72, y + rh * 0.3, 22, 0, Math.PI * 2);
      ctx.fill();
      if (showClouds) {
        const drift = (this.time * 12) % (rw + 80);
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        const cx = x - 30 + drift;
        ctx.beginPath();
        ctx.arc(cx, y + rh * 0.56, 16, 0, Math.PI * 2);
        ctx.arc(cx + 18, y + rh * 0.51, 20, 0, Math.PI * 2);
        ctx.arc(cx + 38, y + rh * 0.57, 15, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (dim > 0.2) {
      ctx.globalAlpha = Math.min(1, (dim - 0.2) / 0.65);
      for (const s of this.stars) {
        if (s.x < x || s.x > x + rw || s.y < y || s.y > y + rh) continue;
        const tw = 0.45 + 0.55 * Math.sin(this.time * 3.2 + s.phase);
        ctx.fillStyle = `rgba(255, 248, 200, ${tw.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      const mx = x + rw * 0.32;
      const my = y + rh * 0.32;
      ctx.fillStyle = '#ffe89c';
      ctx.beginPath();
      ctx.arc(mx, my, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lerpColor([110, 198, 238], [22, 24, 70], dim);
      ctx.beginPath();
      ctx.arc(mx + 8, my - 5, 17, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawLivingRoom(ctx, room, dim) {
    const floorY = room.floorY;

    const wall = ctx.createLinearGradient(0, -100, 0, floorY);
    wall.addColorStop(0, '#fff2d8');
    wall.addColorStop(1, '#f7cf9c');
    ctx.fillStyle = wall;
    ctx.fillRect(-420, -120, ROOM_W + 840, floorY + 120);

    ctx.fillStyle = 'rgba(218, 165, 108, 0.14)';
    for (let sx = -400; sx < ROOM_W + 420; sx += 64) {
      ctx.fillRect(sx, -120, 26, floorY + 120);
    }

    ctx.fillStyle = '#e7bb88';
    ctx.fillRect(-420, floorY - 58, ROOM_W + 840, 58);
    ctx.fillStyle = '#8b5732';
    ctx.fillRect(-420, floorY - 62, ROOM_W + 840, 6);
    ctx.fillRect(-420, floorY - 12, ROOM_W + 840, 12);

    this._drawWindowSky(ctx, 200, 74, 175, 152, dim, true);
    ctx.strokeStyle = '#6c4228';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(200, 74, 175, 152, 12);
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(287, 74);
    ctx.lineTo(287, 226);
    ctx.moveTo(200, 150);
    ctx.lineTo(375, 150);
    ctx.stroke();
    ctx.fillStyle = '#8b5732';
    ctx.beginPath();
    ctx.roundRect(190, 224, 195, 14, 5);
    ctx.fill();

    if (dim < 0.75) {
      ctx.save();
      ctx.globalAlpha = (1 - dim / 0.75) * 0.16;
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath();
      ctx.moveTo(205, 226);
      ctx.lineTo(370, 226);
      ctx.lineTo(540, floorY + 20);
      ctx.lineTo(295, floorY + 20);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Framed cat picture
    ctx.save();
    ctx.fillStyle = '#6c4228';
    ctx.beginPath();
    ctx.roundRect(412, 92, 96, 86, 8);
    ctx.fill();
    ctx.fillStyle = '#fef6e4';
    ctx.fillRect(422, 102, 76, 66);
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.arc(460, 138, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(445, 126);
    ctx.lineTo(442, 112);
    ctx.lineTo(455, 122);
    ctx.moveTo(475, 126);
    ctx.lineTo(478, 112);
    ctx.lineTo(465, 122);
    ctx.fill();
    ctx.fillStyle = '#231538';
    ctx.beginPath();
    ctx.arc(453, 136, 2.4, 0, Math.PI * 2);
    ctx.arc(467, 136, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Shelf (surfaceY: 222)
    ctx.save();
    ctx.fillStyle = '#8b5732';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(538, 222, 158, 18, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6c4228';
    ctx.fillRect(558, 240, 12, 20);
    ctx.fillRect(664, 240, 12, 20);
    for (const [bx, by, bw, bh, bc] of [
      [544, 188, 11, 34, '#e63946'],
      [556, 194, 10, 28, '#457b9d'],
      [567, 190, 9, 32, '#2a9d8f']
    ]) {
      ctx.fillStyle = bc;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);
    }
    const sway = Math.sin(this.time * 2.2) * 3;
    ctx.fillStyle = '#d47451';
    ctx.beginPath();
    ctx.roundRect(666, 204, 22, 18, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#52b788';
    ctx.beginPath();
    ctx.ellipse(672 + sway * 0.6, 194, 6, 12, -0.4, 0, Math.PI * 2);
    ctx.ellipse(682 + sway * 0.6, 194, 6, 12, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const floor = ctx.createLinearGradient(0, floorY, 0, ROOM_H + 120);
    floor.addColorStop(0, '#ce8550');
    floor.addColorStop(1, '#8d4c26');
    ctx.fillStyle = floor;
    ctx.fillRect(-420, floorY, ROOM_W + 840, ROOM_H - floorY + 140);
    ctx.strokeStyle = 'rgba(74, 37, 17, 0.35)';
    ctx.lineWidth = 2;
    for (let fy = floorY + 26; fy < ROOM_H + 90; fy += 28) {
      ctx.beginPath();
      ctx.moveTo(-420, fy);
      ctx.lineTo(ROOM_W + 420, fy);
      ctx.stroke();
    }
    ctx.strokeStyle = '#4a2511';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-420, floorY);
    ctx.lineTo(ROOM_W + 420, floorY);
    ctx.stroke();

    // Rug
    ctx.save();
    ctx.fillStyle = '#e76f51';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(420, floorY + 42, 210, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 241, 204, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(420, floorY + 42, 165, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Cat tower (surfaceY: 274)
    ctx.save();
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 4;
    ctx.fillStyle = '#c89b6e';
    ctx.beginPath();
    ctx.roundRect(66, 412, 106, 24, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e9c46a';
    ctx.fillRect(104, 292, 28, 122);
    ctx.strokeRect(104, 292, 28, 122);
    ctx.strokeStyle = 'rgba(130, 92, 42, 0.5)';
    ctx.lineWidth = 2;
    for (let ry = 304; ry < 410; ry += 10) {
      ctx.beginPath();
      ctx.moveTo(106, ry);
      ctx.lineTo(130, ry + 4);
      ctx.stroke();
    }
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 4;
    ctx.fillStyle = '#e76f51';
    ctx.beginPath();
    ctx.roundRect(72, 274, 92, 20, 9);
    ctx.fill();
    ctx.stroke();
    const pomSwing = Math.sin(this.time * 2.6) * 8;
    ctx.strokeStyle = '#5c3a21';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(152, 294);
    ctx.lineTo(152 + pomSwing, 336);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(152 + pomSwing, 340, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Sofa (surfaceY: 344)
    ctx.save();
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 4;
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(306, 418, 14, 20);
    ctx.fillRect(518, 418, 14, 20);
    ctx.fillStyle = '#3d5a80';
    ctx.beginPath();
    ctx.roundRect(298, 294, 246, 66, 20);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#547aa5';
    ctx.beginPath();
    ctx.roundRect(304, 344, 234, 48, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2c4463';
    ctx.beginPath();
    ctx.roundRect(294, 386, 254, 34, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3d5a80';
    ctx.beginPath();
    ctx.roundRect(284, 338, 30, 80, 12);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(526, 338, 30, 80, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.roundRect(318, 314, 34, 34, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff8fab';
    ctx.beginPath();
    ctx.roundRect(488, 314, 34, 34, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Star night-light plug
    ctx.save();
    ctx.fillStyle = dim > 0.25 ? '#ffe89c' : '#e2d9c8';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(886, 354, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    this._drawDustMotes(ctx, dim);
  }

  _drawNightBedroom(ctx, room, dim) {
    const floorY = room.floorY;

    const wall = ctx.createLinearGradient(0, -100, 0, floorY);
    wall.addColorStop(0, '#3a2d66');
    wall.addColorStop(1, '#584487');
    ctx.fillStyle = wall;
    ctx.fillRect(-420, -120, ROOM_W + 840, floorY + 120);

    ctx.fillStyle = 'rgba(255, 232, 156, 0.16)';
    for (const s of this.stars) {
      if (s.y < floorY - 70) {
        ctx.beginPath();
        ctx.arc(s.x, s.y + 30, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = '#43336e';
    ctx.fillRect(-420, floorY - 62, ROOM_W + 840, 62);
    ctx.fillStyle = '#735ea8';
    ctx.fillRect(-420, floorY - 66, ROOM_W + 840, 6);

    this._drawWindowSky(ctx, 130, 68, 166, 224, Math.max(0.55, dim), false);
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(130, 68, 166, 224, 12);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(213, 68);
    ctx.lineTo(213, 292);
    ctx.moveTo(130, 178);
    ctx.lineTo(296, 178);
    ctx.stroke();

    ctx.fillStyle = '#8b5fbf';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(102, 58, 42, 240, 12);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(280, 58, 42, 240, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.roundRect(92, 52, 240, 12, 6);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.fillStyle = '#231538';
    ctx.beginPath();
    ctx.roundRect(352, 86, 68, 86, 8);
    ctx.fill();
    ctx.fillStyle = '#ff8fab';
    ctx.fillRect(358, 92, 56, 74);
    ctx.font = '32px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌙', 386, 140);

    ctx.fillStyle = '#231538';
    ctx.beginPath();
    ctx.roundRect(438, 94, 64, 72, 8);
    ctx.fill();
    ctx.fillStyle = '#4cc9f0';
    ctx.fillRect(444, 100, 52, 60);
    ctx.fillText('⭐', 470, 140);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = '#7b52ab';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(338, 226, 168, 18, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(356, 214, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const floor = ctx.createLinearGradient(0, floorY, 0, ROOM_H + 120);
    floor.addColorStop(0, '#5a3e6b');
    floor.addColorStop(1, '#311f42');
    ctx.fillStyle = floor;
    ctx.fillRect(-420, floorY, ROOM_W + 840, ROOM_H - floorY + 140);
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-420, floorY);
    ctx.lineTo(ROOM_W + 420, floorY);
    ctx.stroke();

    ctx.fillStyle = '#7251b5';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(410, floorY + 42, 175, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Window bench (surfaceY: 334)
    ctx.save();
    ctx.fillStyle = '#6b478f';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(114, 334, 194, 102, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffccd5';
    ctx.beginPath();
    ctx.roundRect(122, 322, 178, 22, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Nightstand (surfaceY: 358) with lamp
    ctx.save();
    ctx.fillStyle = '#8b5e3c';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.roundRect(540, 358, 92, 78, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6e472c';
    ctx.beginPath();
    ctx.roundRect(550, 372, 72, 22, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(586, 383, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3a2d66';
    ctx.fillRect(609, 348, 12, 10);
    ctx.fillRect(613, 326, 4, 24);
    ctx.fillStyle = dim > 0.2 ? '#ffe599' : '#f4e4c1';
    ctx.beginPath();
    ctx.moveTo(600, 328);
    ctx.lineTo(630, 328);
    ctx.lineTo(623, 304);
    ctx.lineTo(607, 304);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    this._drawDustMotes(ctx, dim, 'rgba(200, 210, 255,');
  }

  _drawSunnyPatio(ctx, room, dim) {
    const floorY = room.floorY;

    const sky = ctx.createLinearGradient(0, -120, 0, floorY - 60);
    sky.addColorStop(0, lerpColor([92, 194, 242], [18, 22, 62], dim));
    sky.addColorStop(1, lerpColor([198, 242, 255], [46, 38, 96], dim));
    ctx.fillStyle = sky;
    ctx.fillRect(-420, -120, ROOM_W + 840, floorY + 120);

    if (dim < 0.72) {
      ctx.save();
      ctx.globalAlpha = 1 - dim / 0.72;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(170, 96, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      const cd = (this.time * 14) % 1200;
      for (const [bx, by] of [[320, 92], [720, 118]]) {
        const cx = ((bx + cd) % 1240) - 180;
        ctx.beginPath();
        ctx.arc(cx, by, 22, 0, Math.PI * 2);
        ctx.arc(cx + 24, by - 8, 28, 0, Math.PI * 2);
        ctx.arc(cx + 52, by, 20, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (dim > 0.2) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (dim - 0.2) / 0.6);
      for (const s of this.stars) {
        const tw = 0.4 + 0.6 * Math.sin(this.time * 2.8 + s.phase);
        ctx.fillStyle = `rgba(255, 248, 205, ${tw.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffe89c';
      ctx.beginPath();
      ctx.arc(170, 96, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lerpColor([92, 194, 242], [24, 28, 72], dim);
      ctx.beginPath();
      ctx.arc(182, 88, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const bushSway = Math.sin(this.time * 1.9) * 4;
    ctx.fillStyle = '#40916c';
    for (let bx = -380; bx < ROOM_W + 420; bx += 96) {
      ctx.beginPath();
      ctx.arc(bx + bushSway * 0.4, floorY - 122, 54, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#c88d55';
    ctx.strokeStyle = '#6c4228';
    ctx.lineWidth = 3;
    for (let fx = -410; fx < ROOM_W + 420; fx += 52) {
      ctx.beginPath();
      ctx.roundRect(fx, floorY - 126, 46, 128, 6);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#a66f3e';
    ctx.fillRect(-420, floorY - 82, ROOM_W + 840, 12);

    ctx.save();
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-120, 44);
    ctx.quadraticCurveTo(220, 108, 540, 52);
    ctx.quadraticCurveTo(780, 100, 1080, 42);
    ctx.stroke();
    for (let i = 0; i <= 10; i++) {
      const lx = 40 + i * 88;
      const ly = 56 + Math.sin(i * 0.72) * 26;
      ctx.fillStyle = dim > 0.2 ? '#ffe599' : '#fff5d6';
      ctx.beginPath();
      ctx.arc(lx, ly + 8, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = '#52b788';
    ctx.fillRect(-420, floorY - 26, ROOM_W + 840, 32);
    for (const [fx, fc] of [[80, '#ffd166'], [312, '#ff8fab'], [502, '#fff9f0'], [646, '#ffd166'], [884, '#ff8fab']]) {
      ctx.fillStyle = fc;
      ctx.beginPath();
      ctx.arc(fx + bushSway * 0.3, floorY - 14, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    const floor = ctx.createLinearGradient(0, floorY, 0, ROOM_H + 120);
    floor.addColorStop(0, '#c68b59');
    floor.addColorStop(1, '#865432');
    ctx.fillStyle = floor;
    ctx.fillRect(-420, floorY, ROOM_W + 840, ROOM_H - floorY + 140);
    ctx.strokeStyle = 'rgba(74, 37, 17, 0.35)';
    ctx.lineWidth = 2.5;
    for (let dx = -420; dx < ROOM_W + 420; dx += 78) {
      ctx.beginPath();
      ctx.moveTo(dx, floorY);
      ctx.lineTo(dx, ROOM_H + 120);
      ctx.stroke();
    }
    ctx.strokeStyle = '#4a2511';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-420, floorY);
    ctx.lineTo(ROOM_W + 420, floorY);
    ctx.stroke();

    ctx.save();
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3.5;
    ctx.fillStyle = '#d47451';
    ctx.beginPath();
    ctx.roundRect(22, 386, 48, 50, 8);
    ctx.fill();
    ctx.stroke();
    const leafSway = Math.sin(this.time * 2.4) * 5;
    ctx.fillStyle = '#2d6a4f';
    for (const [lx, ly, rot] of [[34, 352, -0.5], [48, 336, 0], [60, 356, 0.5]]) {
      ctx.beginPath();
      ctx.ellipse(lx + leafSway * 0.5, ly, 12, 28, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Outdoor sofa (surfaceY: 346)
    ctx.save();
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 4;
    ctx.fillStyle = '#a67c52';
    ctx.beginPath();
    ctx.roundRect(96, 298, 200, 62, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#74c69d';
    ctx.beginPath();
    ctx.roundRect(108, 346, 176, 46, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8b5e3c';
    ctx.beginPath();
    ctx.roundRect(92, 388, 208, 46, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.roundRect(112, 316, 32, 32, 9);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Cardboard box (surfaceY: 374)
    ctx.save();
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3.8;
    ctx.fillStyle = '#d4a373';
    ctx.beginPath();
    ctx.roundRect(334, 374, 118, 62, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e9c46a';
    ctx.fillRect(382, 374, 22, 62);
    ctx.fillStyle = '#8b5732';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🐾', 393, 412);
    ctx.restore();

    // Side table (surfaceY: 338)
    ctx.save();
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3.8;
    ctx.fillStyle = '#8d5524';
    ctx.fillRect(514, 352, 12, 82);
    ctx.fillRect(610, 352, 12, 82);
    ctx.fillStyle = '#c68b59';
    ctx.beginPath();
    ctx.roundRect(500, 338, 134, 18, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e76f51';
    ctx.fillRect(606, 324, 18, 14);
    ctx.fillStyle = '#52b788';
    ctx.beginPath();
    ctx.arc(615, 320, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    this._drawDustMotes(ctx, dim, dim > 0.35 ? 'rgba(255, 238, 150,' : 'rgba(255, 255, 220,');
  }

  _drawKitchen(ctx, room, dim) {
    const floorY = room.floorY;

    // Warm sunlit kitchen wall + ceramic tile backsplash
    ctx.fillStyle = '#fff5e4';
    ctx.fillRect(-420, -120, ROOM_W + 840, floorY + 120);
    ctx.fillStyle = '#e9f5db';
    ctx.fillRect(-420, floorY - 190, ROOM_W + 840, 190);
    ctx.strokeStyle = 'rgba(82, 183, 136, 0.25)';
    ctx.lineWidth = 2;
    for (let tx = -420; tx < ROOM_W + 420; tx += 48) {
      ctx.beginPath();
      ctx.moveTo(tx, floorY - 190);
      ctx.lineTo(tx, floorY);
      ctx.stroke();
    }
    for (let ty = floorY - 190; ty < floorY; ty += 38) {
      ctx.beginPath();
      ctx.moveTo(-420, ty);
      ctx.lineTo(ROOM_W + 420, ty);
      ctx.stroke();
    }

    // Kitchen window
    this._drawWindowSky(ctx, 294, 78, 180, 118, dim, true);
    ctx.strokeStyle = '#8b5e3c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(294, 78, 180, 118, 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(384, 78);
    ctx.lineTo(384, 196);
    ctx.stroke();

    // Overhead pantry cabinets
    ctx.save();
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3.5;
    ctx.fillStyle = '#e76f51';
    for (const [cx, cw] of [[520, 82], [608, 82]]) {
      ctx.beginPath();
      ctx.roundRect(cx, 74, cw, 92, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(cx + cw * 0.5, 148, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e76f51';
    }
    ctx.restore();

    // Treat shelf (surfaceY: 238)
    ctx.save();
    ctx.fillStyle = '#c68b59';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(542, 238, 152, 16, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.roundRect(552, 214, 18, 24, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Checkered kitchen tile floor
    ctx.fillStyle = '#f8edeb';
    ctx.fillRect(-420, floorY, ROOM_W + 840, ROOM_H - floorY + 140);
    ctx.fillStyle = 'rgba(130, 190, 175, 0.35)';
    for (let fx = -420; fx < ROOM_W + 420; fx += 64) {
      for (let fy = floorY; fy < ROOM_H + 120; fy += 48) {
        if (((Math.floor(fx / 64) + Math.floor(fy / 48)) & 1) === 0) {
          ctx.fillRect(fx, fy, 64, 48);
        }
      }
    }
    ctx.strokeStyle = '#4a2511';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-420, floorY);
    ctx.lineTo(ROOM_W + 420, floorY);
    ctx.stroke();

    // Pastel Fridge (surfaceY: 232)
    ctx.save();
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 4;
    ctx.fillStyle = '#a8dadc';
    ctx.beginPath();
    ctx.roundRect(58, 232, 118, 204, 14);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(58, 304);
    ctx.lineTo(176, 304);
    ctx.stroke();
    // Handles
    ctx.fillStyle = '#e5e5e5';
    ctx.fillRect(154, 256, 8, 34);
    ctx.fillRect(154, 326, 8, 52);
    // Cute cat magnets
    ctx.font = '18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🐟', 102, 272);
    ctx.fillText('🐾', 112, 356);
    ctx.restore();

    // Kitchen counter / island (surfaceY: 322)
    ctx.save();
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 4;
    ctx.fillStyle = '#f4a261';
    ctx.beginPath();
    ctx.roundRect(252, 336, 268, 100, 10);
    ctx.fill();
    ctx.stroke();
    // Doors
    ctx.fillStyle = '#e79552';
    for (const dx of [266, 352, 438]) {
      ctx.beginPath();
      ctx.roundRect(dx, 352, 68, 70, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(dx + 34, 368, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e79552';
    }
    // Countertop
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(244, 322, 284, 18, 7);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Small night plug light near right wall
    ctx.save();
    ctx.fillStyle = dim > 0.2 ? '#ffe599' : '#e0e0e0';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(888, 352, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    this._drawDustMotes(ctx, dim);
  }

  _drawPlayroom(ctx, room, dim) {
    const floorY = room.floorY;

    // Bright playful sky-mint wall
    const wall = ctx.createLinearGradient(0, -100, 0, floorY);
    wall.addColorStop(0, '#eef7ff');
    wall.addColorStop(1, '#d8f3dc');
    ctx.fillStyle = wall;
    ctx.fillRect(-420, -120, ROOM_W + 840, floorY + 120);

    // Big panoramic window (with occasional bird!)
    this._drawWindowSky(ctx, 130, 56, 405, 198, dim, true);
    ctx.save();
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(130, 56, 405, 198, 16);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(265, 56);
    ctx.lineTo(265, 254);
    ctx.moveTo(400, 56);
    ctx.lineTo(400, 254);
    ctx.stroke();

    // Occasional flying/perched bird clipped inside window
    if (this.windowBird.active) {
      ctx.beginPath();
      ctx.roundRect(134, 60, 397, 190, 12);
      ctx.clip();
      const b = this.windowBird;
      const wing = b.perched ? 0 : Math.sin(this.time * 18) * 6;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.fillStyle = '#ff6b6b';
      ctx.strokeStyle = '#231538';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(9, -2);
      ctx.lineTo(17, 1);
      ctx.lineTo(9, 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#231538';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-4, -2);
      ctx.quadraticCurveTo(-8, -12 + wing, -14, -4 + wing);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Floor
    const floor = ctx.createLinearGradient(0, floorY, 0, ROOM_H + 120);
    floor.addColorStop(0, '#ddb892');
    floor.addColorStop(1, '#b08968');
    ctx.fillStyle = floor;
    ctx.fillRect(-420, floorY, ROOM_W + 840, ROOM_H - floorY + 140);
    ctx.strokeStyle = '#5c3a21';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-420, floorY);
    ctx.lineTo(ROOM_W + 420, floorY);
    ctx.stroke();

    // Playful colorful rug
    ctx.fillStyle = '#4cc9f0';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(415, floorY + 42, 200, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Climbing step low (surfaceY: 296)
    ctx.save();
    ctx.fillStyle = '#ff9f1c';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.roundRect(80, 296, 150, 20, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8b5e3c';
    ctx.fillRect(102, 316, 12, 16);
    ctx.fillRect(198, 316, 12, 16);
    ctx.restore();

    // Climbing step high (surfaceY: 218)
    ctx.save();
    ctx.fillStyle = '#9b5de5';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.roundRect(536, 218, 158, 20, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8b5e3c';
    ctx.fillRect(558, 238, 12, 16);
    ctx.fillRect(660, 238, 12, 16);
    ctx.restore();

    // Cat play tunnel (surfaceY: 366)
    ctx.save();
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 4;
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.roundRect(336, 366, 168, 70, 32);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(388, 366, 18, 70);
    ctx.fillRect(434, 366, 18, 70);
    // Tunnel opening
    ctx.fillStyle = '#4a1932';
    ctx.beginPath();
    ctx.ellipse(348, 401, 20, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Yarn ball toy rolling gently on left floor
    const yarnX = 248 + Math.sin(this.time * 1.4) * 14;
    ctx.save();
    ctx.fillStyle = '#7209b7';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(yarnX, floorY + 22, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ff8fab';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(yarnX, floorY + 22, 9, 0.2, 2.5);
    ctx.stroke();
    ctx.restore();

    // Wall night-light
    ctx.save();
    ctx.fillStyle = dim > 0.2 ? '#ffe599' : '#e0e0e0';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(888, 352, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    this._drawDustMotes(ctx, dim);
  }

  _drawFurnitureHighlight(ctx, room) {
    if (!this.furnitureHighlight) return;
    const furn = room.furniture.find((f) => f.id === this.furnitureHighlight.id);
    if (!furn) return;
    const alpha = Math.max(0, Math.min(1, this.furnitureHighlight.timer / 0.65));
    ctx.save();
    ctx.globalAlpha = alpha * 0.65;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(furn.minX - 6, furn.surfaceY);
    ctx.lineTo(furn.maxX + 6, furn.surfaceY);
    ctx.stroke();
    ctx.restore();
  }

  _drawBedArea(ctx, room, bedMess, dim) {
    const bed = room.bed;
    ctx.save();
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 4;

    if (room.id === 'night_bedroom') {
      ctx.fillStyle = '#6d4c91';
      ctx.beginPath();
      ctx.roundRect(bed.x - 110, bed.y - 112, 220, 90, 22);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4a356e';
      ctx.beginPath();
      ctx.roundRect(bed.x - 116, bed.y - 54, 232, 62, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9f86c0';
      ctx.beginPath();
      ctx.roundRect(bed.x - 102, bed.y - 44, 204, 42, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe8d6';
      ctx.beginPath();
      ctx.roundRect(bed.x + 28, bed.y - 66, 62, 32, 14);
      ctx.fill();
      ctx.stroke();
    } else {
      const colorMap = {
        sunny_patio: '#40916c',
        kitchen: '#e76f51',
        playroom: '#7209b7'
      };
      ctx.fillStyle = colorMap[room.id] || '#2a9d8f';
      ctx.beginPath();
      ctx.roundRect(bed.x - 100, bed.y - 49, 200, 56, 22);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe8bd';
      ctx.beginPath();
      ctx.roundRect(bed.x - 83, bed.y - 39, 166, 36, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff8a3d';
      ctx.beginPath();
      ctx.roundRect(bed.x + 31, bed.y - 57, 54, 30, 12);
      ctx.fill();
      ctx.stroke();
    }

    if (bedMess > 15) {
      const specks = Math.min(8, Math.ceil(bedMess / 13));
      ctx.fillStyle = '#8d6e63';
      for (let i = 0; i < specks; i++) {
        const sx = bed.x - 68 + ((i * 37) % 135);
        const sy = bed.y - 33 + ((i * 19) % 24);
        ctx.beginPath();
        ctx.arc(sx, sy, 4 + (i % 2) * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (dim < 0.7) {
        ctx.fillStyle = '#ffd166';
        ctx.strokeStyle = '#231538';
        ctx.lineWidth = 3;
        ctx.font = '900 15px "Fredoka", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeText('🧹 ¡Toca para limpiar!', bed.x, bed.y - 76);
        ctx.fillText('🧹 ¡Toca para limpiar!', bed.x, bed.y - 76);
      }
    }
    ctx.restore();
  }

  _drawNightLighting(ctx, room, dim) {
    if (dim <= 0.01) return;

    ctx.save();
    ctx.fillStyle = `rgba(11, 14, 40, ${(dim * 0.56).toFixed(3)})`;
    ctx.fillRect(-420, -120, ROOM_W + 840, ROOM_H + 240);

    ctx.globalCompositeOperation = 'screen';
    const drawGlow = (gx, gy, r, inner, outer) => {
      const grad = ctx.createRadialGradient(gx, gy, 8, gx, gy, r);
      grad.addColorStop(0, inner);
      grad.addColorStop(1, outer);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, gy, r, 0, Math.PI * 2);
      ctx.fill();
    };

    if (room.id === 'night_bedroom') {
      drawGlow(615, 318, 250, `rgba(255, 224, 130, ${(dim * 0.38).toFixed(3)})`, 'rgba(255, 200, 100, 0)');
      drawGlow(213, 180, 180, `rgba(160, 196, 255, ${(dim * 0.22).toFixed(3)})`, 'rgba(120, 160, 255, 0)');
    } else if (room.id === 'sunny_patio') {
      for (let i = 0; i <= 10; i += 2) {
        const lx = 40 + i * 88;
        const ly = 64 + Math.sin(i * 0.72) * 26;
        drawGlow(lx, ly, 125, `rgba(255, 218, 128, ${(dim * 0.28).toFixed(3)})`, 'rgba(255, 200, 100, 0)');
      }
      drawGlow(room.bed.x, room.bed.y - 30, 170, `rgba(170, 205, 255, ${(dim * 0.18).toFixed(3)})`, 'rgba(120, 150, 255, 0)');
    } else if (room.id === 'playroom') {
      drawGlow(888, 352, 200, `rgba(255, 214, 120, ${(dim * 0.34).toFixed(3)})`, 'rgba(255, 195, 95, 0)');
      drawGlow(330, 150, 220, `rgba(155, 195, 255, ${(dim * 0.22).toFixed(3)})`, 'rgba(120, 160, 255, 0)');
    } else if (room.id === 'kitchen') {
      drawGlow(888, 352, 200, `rgba(255, 214, 120, ${(dim * 0.34).toFixed(3)})`, 'rgba(255, 195, 95, 0)');
      drawGlow(384, 140, 165, `rgba(155, 195, 255, ${(dim * 0.18).toFixed(3)})`, 'rgba(120, 160, 255, 0)');
    } else {
      drawGlow(886, 354, 210, `rgba(255, 214, 120, ${(dim * 0.34).toFixed(3)})`, 'rgba(255, 195, 95, 0)');
      drawGlow(288, 150, 170, `rgba(155, 195, 255, ${(dim * 0.2).toFixed(3)})`, 'rgba(120, 160, 255, 0)');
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
      for (const [yy, rx, ry] of [[4, 16, 8], [-4, 12, 7], [-11, 7, 5]]) {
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

  _drawNeedBubble(ctx, x, y, icon) {
    const bob = Math.sin(this.time * 4.5) * 3;
    const by = y + bob;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 252, 244, 0.96)';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(x, by, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x - 5, by + 16);
    ctx.lineTo(x, by + 24);
    ctx.lineTo(x + 5, by + 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = '18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon, x, by + 1);
    ctx.restore();
  }

  _drawRoomCats(ctx, room) {
    const catsHere = this.petManager.getCatsInRoom(room.id);
    const activeCatId = this.petManager.getActiveCatId();

    // Sort by Y so cats lower on screen render in front
    const sorted = [...catsHere].sort((a, b) => {
      const ca = this.controllers.get(a);
      const cb = this.controllers.get(b);
      return (ca?.y || 0) - (cb?.y || 0);
    });

    for (const cid of sorted) {
      const ctrl = this.controllers.get(cid);
      if (!ctrl) continue;
      const fx = this._getCatFx(cid);
      const catData = getCatById(cid);
      const rp = ctrl.getRenderPose({
        isHappy: fx.happyTimer > 0,
        isEating: fx.eatTimer > 0
      });
      const expr = rp.expressionHint || (fx.isBlinking ? 'sleep' : 'normal');

      // Subtle focus ring if 2 cats share the room
      if (catsHere.length > 1 && cid === activeCatId && ctrl.phase !== 'jumping_up' && ctrl.phase !== 'jumping_down') {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.72)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(ctrl.x, ctrl.y + 4, 48, 12, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw eating bowl right in front of eating cat
      if (rp.pose === 'eat') {
        const bowlX = ctrl.x + ctrl.facing * 64;
        ctx.save();
        ctx.fillStyle = '#ff4d6d';
        ctx.strokeStyle = '#231538';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(bowlX - 24, ctrl.y - 16, 48, 18, 8);
        ctx.fill();
        ctx.stroke();
        ctx.font = '26px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(fx.eatingFoodIcon, bowlX, ctrl.y - 14);
        ctx.restore();
      }

      // Subtle pupil tracking toward playroom bird
      let gazeOffset = null;
      if (room.id === 'playroom' && this.windowBird.active && ctrl.phase !== 'sleeping') {
        const dx = this.windowBird.x - ctrl.x;
        const dy = this.windowBird.y - (ctrl.y - 60);
        const len = Math.max(1, Math.hypot(dx, dy));
        gazeOffset = {
          x: (dx / len) * 2.0 * ctrl.facing,
          y: (dy / len) * 1.8
        };
      }

      drawPetCat(
        ctx,
        {
          cat: catData,
          pose: rp.pose,
          sleepPose: rp.sleepPose,
          poseShiftPulse: ctrl.poseShiftPulse,
          jumpProgress: ctrl.jumpProgress,
          shadowY: rp.shadowY,
          gazeOffset,
          x: ctrl.x,
          y: ctrl.y,
          facing: ctrl.facing,
          walkPhase: ctrl.walkPhase,
          expression: expr,
          scale: (catData.stats.scale || 1.0) * 1.15
        },
        this.time
      );

      // Sleep Zzz / waking yawn / need bubble
      if (ctrl.phase === 'sleeping') {
        const zOffset = (this.time * 24) % 36;
        ctx.save();
        ctx.fillStyle = '#90e0ef';
        ctx.strokeStyle = '#231538';
        ctx.lineWidth = 4;
        ctx.font = '900 24px "Fredoka", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeText('Zzz...', ctrl.x - 18, ctrl.y - 74 - zOffset * 0.5);
        ctx.fillText('Zzz...', ctrl.x - 18, ctrl.y - 74 - zOffset * 0.5);
        ctx.restore();
      } else if (ctrl.phase === 'waking_stretch') {
        ctx.save();
        ctx.fillStyle = '#ffd166';
        ctx.strokeStyle = '#231538';
        ctx.lineWidth = 3;
        ctx.font = '900 20px "Fredoka", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeText('¡Miau~!', ctrl.x - 10, ctrl.y - 78 + Math.sin(this.time * 7) * 4);
        ctx.fillText('¡Miau~!', ctrl.x - 10, ctrl.y - 78 + Math.sin(this.time * 7) * 4);
        ctx.restore();
      } else if (fx.happyTimer <= 0 && fx.eatTimer <= 0) {
        const bubble = this.petManager.getCatNeedBubble(cid);
        if (bubble) {
          this._drawNeedBubble(ctx, ctrl.x + ctrl.facing * 20, ctrl.y - 122, bubble.icon);
        }
      }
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
