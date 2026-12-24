import { CATS, getCatById } from '../data/cats.js';
import { STAGES, DIFFICULTIES, buildTournamentLadder } from '../data/levels.js';
import { drawCatPortrait } from '../game/catRenderer.js';

export class SelectScreen {
  constructor(container, audio, callbacks) {
    this.audio = audio;
    this.callbacks = callbacks;

    this.mode = 'tournament'; // 'tournament' | 'free'
    this.activeSlot = 'p1'; // 'p1' | 'p2' (used in free mode)
    this.p1Id = 'felina';
    this.p2Id = 'chiquitin';
    this.stageId = 'living_room';
    this.difficultyId = 'easy';

    this.el = document.createElement('section');
    this.el.className = 'screen select-screen';
    this.el.hidden = true;
    this.el.innerHTML = `
      <header class="select-header">
        <button type="button" class="btn btn-ghost" data-action="back">← Volver</button>
        <h2 class="select-title" data-role="title">Elige a tu Gato</h2>
        <button type="button" class="icon-btn" data-action="mute"></button>
      </header>

      <div class="select-body">
        <div class="roster-column">
          <div class="roster-controls">
            <div class="select-tabs" data-role="tabs" hidden>
              <button type="button" class="select-tab active" data-tab="p1">Tu Gato (J1)</button>
              <button type="button" class="select-tab" data-tab="p2">Contrincante (CPU)</button>
            </div>
            <div class="difficulty-bar" data-role="difficulty-bar">
              <span class="difficulty-label">Dificultad:</span>
              <div class="difficulty-pills" data-role="difficulty-pills"></div>
            </div>
          </div>
          <div class="cat-grid" data-role="cat-grid"></div>
        </div>

        <aside class="details-panel">
          <div class="detail-header">
            <canvas class="cat-portrait-canvas" width="96" height="96" data-role="detail-portrait"></canvas>
            <div>
              <h3 class="detail-name" data-role="detail-name"></h3>
              <p class="detail-desc" data-role="detail-desc"></p>
            </div>
          </div>

          <div class="stat-list">
            <div class="stat-row">
              <span>Vida</span>
              <div class="stat-track"><div class="stat-fill hp" data-stat="hp"></div></div>
              <span data-stat-val="hp"></span>
            </div>
            <div class="stat-row">
              <span>Velocidad</span>
              <div class="stat-track"><div class="stat-fill spd" data-stat="spd"></div></div>
              <span data-stat-val="spd"></span>
            </div>
            <div class="stat-row">
              <span>Fuerza</span>
              <div class="stat-track"><div class="stat-fill pwr" data-stat="pwr"></div></div>
              <span data-stat-val="pwr"></span>
            </div>
          </div>

          <div class="special-box">
            <strong>Especial: <span data-role="special-name"></span></strong><br>
            <span data-role="special-desc"></span>
          </div>

          <div class="ladder-preview" data-role="ladder-box">
            <span class="section-label">Ruta del Torneo</span>
            <div class="ladder-steps" data-role="ladder-steps"></div>
          </div>

          <div class="stage-picker" data-role="stage-box" hidden>
            <span class="section-label">Escenario</span>
            <div class="stage-pills" data-role="stage-pills"></div>
          </div>
        </aside>
      </div>

      <footer class="select-footer">
        <span class="section-label" data-role="matchup-summary"></span>
        <button type="button" class="btn btn-primary" data-action="fight">¡A Pelear! 🐾</button>
      </footer>
    `;
    container.appendChild(this.el);

    this.titleEl = this.el.querySelector('[data-role="title"]');
    this.muteBtn = this.el.querySelector('[data-action="mute"]');
    this.tabsEl = this.el.querySelector('[data-role="tabs"]');
    this.gridEl = this.el.querySelector('[data-role="cat-grid"]');
    this.detailPortrait = this.el.querySelector('[data-role="detail-portrait"]');
    this.detailName = this.el.querySelector('[data-role="detail-name"]');
    this.detailDesc = this.el.querySelector('[data-role="detail-desc"]');
    this.specialName = this.el.querySelector('[data-role="special-name"]');
    this.specialDesc = this.el.querySelector('[data-role="special-desc"]');
    this.ladderBox = this.el.querySelector('[data-role="ladder-box"]');
    this.ladderSteps = this.el.querySelector('[data-role="ladder-steps"]');
    this.stageBox = this.el.querySelector('[data-role="stage-box"]');
    this.stagePills = this.el.querySelector('[data-role="stage-pills"]');
    this.difficultyPills = this.el.querySelector('[data-role="difficulty-pills"]');
    this.summaryEl = this.el.querySelector('[data-role="matchup-summary"]');
    this.fightBtn = this.el.querySelector('[data-action="fight"]');

    this._buildCards();
    this._buildStagePills();
    this._buildDifficultyPills();

    this.el.querySelector('[data-action="back"]').addEventListener('click', () => {
      this.audio.playUiClick();
      this.callbacks.onBack();
    });

    this.muteBtn.addEventListener('click', () => {
      this.audio.toggleMute();
      this.audio.playUiClick();
      this.syncMute();
    });

    this.tabsEl.querySelectorAll('[data-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        this.audio.playUiClick();
        this.activeSlot = tab.dataset.tab;
        this.renderState();
      });
    });

    this.fightBtn.addEventListener('click', () => {
      this.audio.playUiClick();
      if (this.mode === 'tournament') {
        this.callbacks.onConfirmTournament(this.p1Id, this.difficultyId);
      } else {
        this.callbacks.onConfirmFreeFight({
          p1Id: this.p1Id,
          p2Id: this.p2Id,
          stageId: this.stageId,
          difficultyId: this.difficultyId
        });
      }
    });
  }

  _buildCards() {
    this.gridEl.innerHTML = '';
    this.cardEls = new Map();

    for (const cat of CATS) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'cat-card';
      card.dataset.catId = cat.id;
      card.innerHTML = `
        <span class="cat-rating-pill">${cat.overall}/10</span>
        <span class="cat-badge ${cat.isBoss ? 'boss' : ''}" data-role="badge"></span>
        <canvas class="cat-portrait-canvas" width="84" height="84"></canvas>
        <div>
          <div class="cat-card-name">${cat.name}</div>
          <div class="cat-card-role">${cat.isBoss ? 'Jefe Final 👑' : cat.title}</div>
        </div>
      `;
      card.addEventListener('click', () => {
        this.audio.playMeow(cat.id === 'monica' ? 1.25 : cat.id === 'don_bigotes' ? 0.78 : 1.0);
        if (this.mode === 'free' && this.activeSlot === 'p2') {
          this.p2Id = cat.id;
        } else {
          this.p1Id = cat.id;
          if (this.mode === 'free' && this.activeSlot === 'p1') {
            this.activeSlot = 'p2';
          }
        }
        this.renderState();
      });

      this.gridEl.appendChild(card);
      const canvas = card.querySelector('canvas');
      drawCatPortrait(canvas, cat, false);
      this.cardEls.set(cat.id, { card, canvas, lastAlt: false });
    }
  }

  _buildStagePills() {
    this.stagePills.innerHTML = '';
    for (const stage of STAGES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stage-pill';
      btn.dataset.stageId = stage.id;
      btn.textContent = stage.name;
      btn.addEventListener('click', () => {
        this.audio.playUiClick();
        this.stageId = stage.id;
        this.renderState();
      });
      this.stagePills.appendChild(btn);
    }
  }

  _buildDifficultyPills() {
    this.difficultyPills.innerHTML = '';
    for (const diff of DIFFICULTIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `difficulty-btn diff-${diff.id}`;
      btn.dataset.diffId = diff.id;
      btn.textContent = diff.label;
      btn.addEventListener('click', () => {
        this.audio.playUiClick();
        this.difficultyId = diff.id;
        this.callbacks.onDifficultyChange?.(this.difficultyId);
        this.renderState();
      });
      this.difficultyPills.appendChild(btn);
    }
  }

  syncMute() {
    this.muteBtn.textContent = this.audio.isMuted() ? '🔇' : '🔊';
  }

  open(mode) {
    this.mode = mode;
    this.activeSlot = 'p1';
    this.el.hidden = false;
    this.renderState();
  }

  hide() {
    this.el.hidden = true;
  }

  renderState() {
    this.syncMute();
    const isFree = this.mode === 'free';
    this.titleEl.textContent = isFree ? 'Pelea Libre' : 'Modo Torneo — Elige tu Gato';
    this.tabsEl.hidden = !isFree;
    this.ladderBox.hidden = isFree;
    this.stageBox.hidden = !isFree;
    this.fightBtn.textContent = isFree ? '¡A Pelear! 🐾' : '¡Empezar Torneo! 🏆';

    this.tabsEl.querySelectorAll('[data-tab]').forEach((t) => {
      t.classList.toggle('active', t.dataset.tab === this.activeSlot);
    });

    this.difficultyPills.querySelectorAll('.difficulty-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.diffId === this.difficultyId);
    });

    for (const cat of CATS) {
      const entry = this.cardEls.get(cat.id);
      const { card, canvas } = entry;
      const isP1 = this.p1Id === cat.id;
      const isP2 = isFree && this.p2Id === cat.id;
      card.classList.toggle('selected-p1', isP1);
      card.classList.toggle('selected-p2', isP2 && !isP1);

      const badge = card.querySelector('[data-role="badge"]');
      if (isP1 && isP2) {
        badge.textContent = 'J1 vs CPU';
        badge.hidden = false;
      } else if (isP1) {
        badge.textContent = 'J1';
        badge.hidden = false;
      } else if (isP2) {
        badge.textContent = 'CPU';
        badge.hidden = false;
      } else if (cat.isBoss) {
        badge.textContent = 'JEFE';
        badge.hidden = false;
      } else {
        badge.hidden = true;
      }

      const nextAlt = isP2 && isP1;
      if (entry.lastAlt !== nextAlt) {
        entry.lastAlt = nextAlt;
        drawCatPortrait(canvas, cat, nextAlt);
      }
    }

    const inspectedCatId = isFree && this.activeSlot === 'p2' ? this.p2Id : this.p1Id;
    const cat = getCatById(inspectedCatId);
    const isMirrorAlt = isFree && this.activeSlot === 'p2' && this.p1Id === this.p2Id;
    drawCatPortrait(this.detailPortrait, cat, isMirrorAlt);

    this.detailName.textContent = `${cat.name} (${cat.overall}/10)`;
    this.detailDesc.textContent = cat.description;
    this.specialName.textContent = cat.special.name;
    this.specialDesc.textContent = cat.special.description;

    this._setStat('hp', cat.ratings.hp);
    this._setStat('spd', cat.ratings.speed);
    this._setStat('pwr', cat.ratings.power);

    if (isFree) {
      this.stagePills.querySelectorAll('.stage-pill').forEach((pill) => {
        pill.classList.toggle('active', pill.dataset.stageId === this.stageId);
      });
      const p1 = getCatById(this.p1Id);
      const p2 = getCatById(this.p2Id);
      this.summaryEl.textContent = `${p1.name} (${p1.overall}/10) VS ${p2.name} (${p2.overall}/10)`;
    } else {
      const ladder = buildTournamentLadder(this.p1Id);
      this.ladderSteps.innerHTML = ladder
        .map(
          (lvl) => `
          <div class="ladder-step">
            <strong>Nvl ${lvl.levelNumber}${lvl.isBoss ? ' 👑' : ''}</strong>
            <span>${lvl.opponentName} (${lvl.opponentOverall}/10)</span>
          </div>`
        )
        .join('');
      const bossName = ladder[ladder.length - 1].opponentName;
      this.summaryEl.textContent = `${ladder.length} Combates hasta ${bossName}`;
    }
  }

  _setStat(key, value) {
    const pct = Math.min(100, Math.max(10, value * 10));
    this.el.querySelector(`[data-stat="${key}"]`).style.width = `${pct}%`;
    this.el.querySelector(`[data-stat-val="${key}"]`).textContent = `${value}/10`;
  }
}
