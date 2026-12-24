export class HomeScreen {
  constructor(container, audio, callbacks) {
    this.audio = audio;
    this.callbacks = callbacks;

    this.el = document.createElement('section');
    this.el.className = 'screen home-screen';
    this.el.innerHTML = `
      <div class="home-topbar">
        <button type="button" class="icon-btn" data-action="mute" aria-label="Silenciar sonido"></button>
      </div>
      <div class="home-center">
        <span class="logo-badge">¡Edición Torneo Felino!</span>
        <h1 class="game-title">MICHIFIGHT</h1>
        <p class="game-subtitle">Zarpazos, maullidos sónicos y gloria en el trono de cartón</p>
        <div class="home-actions">
          <button type="button" class="btn btn-primary" data-action="tournament">🏆 Torneo (Niveles)</button>
          <button type="button" class="btn btn-secondary" data-action="free">⚡ Pelea Libre</button>
          <button type="button" class="btn btn-cozy" data-action="pet">
            <span>🏠 Mi Michi</span>
            <small class="btn-sub">Cuida y desbloquea</small>
          </button>
        </div>
      </div>
      <div class="home-footer">
        <span><span class="kbd">A</span> / <span class="kbd">D</span> Caminar y Bloquear</span>
        <span><span class="kbd">W</span> Saltar</span>
        <span><span class="kbd">J</span> Zarpazo</span>
        <span><span class="kbd">K</span> Fuerte</span>
        <span><span class="kbd">L</span> Especial</span>
      </div>
    `;
    container.appendChild(this.el);

    this.muteBtn = this.el.querySelector('[data-action="mute"]');
    this.muteBtn.addEventListener('click', () => {
      this.audio.toggleMute();
      this.audio.playUiClick();
      this.syncMute();
      this.callbacks.onMuteChange?.();
    });

    this.el.querySelector('[data-action="tournament"]').addEventListener('click', () => {
      this.audio.playUiClick();
      this.callbacks.onStartMode('tournament');
    });

    this.el.querySelector('[data-action="free"]').addEventListener('click', () => {
      this.audio.playUiClick();
      this.callbacks.onStartMode('free');
    });

    this.el.querySelector('[data-action="pet"]').addEventListener('click', () => {
      this.audio.playUiClick();
      this.callbacks.onStartMode('pet');
    });

    this.syncMute();
  }

  syncMute() {
    if (!this.muteBtn) return;
    this.muteBtn.textContent = this.audio.isMuted() ? '🔇 Silencio' : '🔊 Sonido';
  }

  show() {
    this.syncMute();
    this.el.hidden = false;
  }

  hide() {
    this.el.hidden = true;
  }
}
