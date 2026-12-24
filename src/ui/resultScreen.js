import { drawCatPortrait } from '../game/catRenderer.js';

export class ResultScreen {
  constructor(container, audio, callbacks) {
    this.audio = audio;
    this.callbacks = callbacks;

    this.el = document.createElement('section');
    this.el.className = 'screen result-screen';
    this.el.hidden = true;
    this.el.innerHTML = `
      <div class="result-card">
        <span class="result-badge" data-role="badge"></span>
        <h2 class="result-title" data-role="title"></h2>
        <canvas class="result-portrait" width="112" height="112" data-role="portrait"></canvas>
        <p class="result-quote" data-role="quote"></p>
        <div class="section-label" data-role="stats"></div>
        <div class="result-actions" data-role="actions"></div>
      </div>
    `;
    container.appendChild(this.el);

    this.badgeEl = this.el.querySelector('[data-role="badge"]');
    this.titleEl = this.el.querySelector('[data-role="title"]');
    this.portraitEl = this.el.querySelector('[data-role="portrait"]');
    this.quoteEl = this.el.querySelector('[data-role="quote"]');
    this.statsEl = this.el.querySelector('[data-role="stats"]');
    this.actionsEl = this.el.querySelector('[data-role="actions"]');
  }

  show({ mode, isFinalLevel, result }) {
    const won = result.p1Won;
    this.badgeEl.className = `result-badge ${won ? 'win' : 'lose'}`;

    if (mode === 'tournament' && won && isFinalLevel) {
      this.badgeEl.textContent = '🏆 Campeón del Torneo';
      this.titleEl.textContent = '¡REY DE LOS MICHIS!';
    } else if (won) {
      this.badgeEl.textContent = 'Combate Ganado';
      this.titleEl.textContent = '¡Victoria!';
    } else {
      this.badgeEl.textContent = 'Fin del Asalto';
      this.titleEl.textContent = '¡Derrota!';
    }

    drawCatPortrait(this.portraitEl, result.winnerCat, result.winnerAltPalette, 'happy');
    this.quoteEl.textContent = `${result.winnerName}: "${result.quote}"`;
    this.statsEl.textContent = `Golpes acertados: ${result.stats.hitsLanded} • Bloqueos: ${result.stats.blockedHits} • Especiales: ${result.stats.specialsUsed}`;

    this.actionsEl.innerHTML = '';

    if (mode === 'tournament') {
      if (won && !isFinalLevel) {
        this._addButton('Siguiente Nivel →', 'btn-primary', () => this.callbacks.onNextLevel());
      } else {
        this._addButton(won ? 'Jugar Torneo de Nuevo' : 'Reintentar Nivel', 'btn-primary', () => this.callbacks.onRetry());
      }
      this._addButton('Elegir Otro Gato', 'btn-secondary', () => this.callbacks.onChangeCats());
      this._addButton('Inicio', 'btn-ghost', () => this.callbacks.onHome());
    } else {
      this._addButton('Revancha 🔄', 'btn-primary', () => this.callbacks.onRetry());
      this._addButton('Cambiar Gatos', 'btn-secondary', () => this.callbacks.onChangeCats());
      this._addButton('Inicio', 'btn-ghost', () => this.callbacks.onHome());
    }

    this.el.hidden = false;
  }

  _addButton(label, variant, handler) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `btn ${variant}`;
    btn.textContent = label;
    btn.addEventListener('click', () => {
      this.audio.playUiClick();
      handler();
    });
    this.actionsEl.appendChild(btn);
  }

  hide() {
    this.el.hidden = true;
  }
}
