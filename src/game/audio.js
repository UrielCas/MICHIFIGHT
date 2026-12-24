const MUTE_STORAGE_KEY = 'michifight_muted';
const MUSIC_STORAGE_KEY = 'michifight_pet_music';
const CAT_VOICE_PITCH = {
  simba: 0.94,
  chiquitin: 1.24,
  felina: 1.12,
  monica: 1.04,
  chanclita: 1.16
};
const COZY_MELODY = [523.25, 659.25, 587.33, 783.99, 659.25, 523.25, 440, 587.33];

/**
 * Web Audio API procedural sound effects synthesizer.
 * Requires zero external audio assets and unlocks automatically on iOS touch/click.
 */
export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = this._loadMuteState();
    this._musicEnabled = this._loadMusicState();
    this._musicTimer = null;
    this._musicStep = 0;
    this._lastNeedMeowTs = 0;
    this._needMeowCooldownMap = new Map();
    this._noiseBuffer = null;
    this._unlockBound = () => this.unlock();

    if (typeof window !== 'undefined') {
      window.addEventListener('pointerdown', this._unlockBound, { passive: true });
      window.addEventListener('touchstart', this._unlockBound, { passive: true });
      window.addEventListener('keydown', this._unlockBound, { passive: true });
    }
  }

  _loadMusicState() {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(MUSIC_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  _saveMusicState() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(MUSIC_STORAGE_KEY, this._musicEnabled ? '1' : '0');
      }
    } catch {
      // Ignore storage errors
    }
  }

  _loadMuteState() {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(MUTE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  _saveMuteState() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(MUTE_STORAGE_KEY, this.muted ? '1' : '0');
      }
    } catch {
      // Ignore storage errors in private mode
    }
  }

  isMuted() {
    return this.muted;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this._saveMuteState();
    if (this.muted) {
      this.stopCozyMusic();
    }
    return this.muted;
  }

  isMusicEnabled() {
    return this._musicEnabled;
  }

  toggleMusic() {
    this._musicEnabled = !this._musicEnabled;
    this._saveMusicState();
    if (this._musicEnabled && !this.muted) {
      this.startCozyMusic();
    } else {
      this.stopCozyMusic();
    }
    return this._musicEnabled;
  }

  startCozyMusic() {
    if (!this._musicEnabled || this.muted || this._musicTimer) return;
    if (typeof setInterval === 'undefined') return;
    this._musicTimer = setInterval(() => {
      if (!this._musicEnabled || this.muted) {
        this.stopCozyMusic();
        return;
      }
      const freq = COZY_MELODY[this._musicStep % COZY_MELODY.length];
      this._musicStep += 1;
      this._tone({
        type: 'sine',
        freqStart: freq,
        freqEnd: freq * 1.003,
        duration: 0.42,
        gain: 0.032
      });
    }, 750);
  }

  stopCozyMusic() {
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  unlock() {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _ready() {
    if (this.muted) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state === 'suspended') return null;
    return this.ctx;
  }

  _getNoiseBuffer(ctx) {
    if (this._noiseBuffer) return this._noiseBuffer;
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this._noiseBuffer = buffer;
    return buffer;
  }

  _tone({ type = 'triangle', freqStart = 440, freqEnd = 220, duration = 0.12, gain = 0.18, delay = 0 }) {
    const ctx = this._ready();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise({ duration = 0.1, gain = 0.14, filterFreq = 1200, filterType = 'bandpass', delay = 0 }) {
    const ctx = this._ready();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this._getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);

    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playUiClick() {
    this._tone({ type: 'sine', freqStart: 560, freqEnd: 780, duration: 0.06, gain: 0.11 });
  }

  playJump() {
    this._tone({ type: 'triangle', freqStart: 240, freqEnd: 540, duration: 0.13, gain: 0.14 });
  }

  playLand() {
    this._tone({ type: 'sine', freqStart: 130, freqEnd: 60, duration: 0.08, gain: 0.1 });
  }

  playWhiff() {
    this._noise({ duration: 0.08, gain: 0.09, filterFreq: 1700, filterType: 'highpass' });
  }

  playLightHit() {
    this._tone({ type: 'square', freqStart: 320, freqEnd: 110, duration: 0.09, gain: 0.16 });
    this._noise({ duration: 0.07, gain: 0.15, filterFreq: 1500 });
  }

  playHeavyHit() {
    this._tone({ type: 'sawtooth', freqStart: 210, freqEnd: 52, duration: 0.19, gain: 0.24 });
    this._tone({ type: 'triangle', freqStart: 420, freqEnd: 95, duration: 0.13, gain: 0.16 });
    this._noise({ duration: 0.14, gain: 0.22, filterFreq: 900, filterType: 'lowpass' });
  }

  playBlock() {
    this._tone({ type: 'square', freqStart: 640, freqEnd: 460, duration: 0.07, gain: 0.12 });
    this._tone({ type: 'triangle', freqStart: 920, freqEnd: 720, duration: 0.06, gain: 0.09, delay: 0.02 });
  }

  playMeow(pitch = 1.0) {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(670 * pitch, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(360 * pitch, now + 0.24);

    amp.gain.setValueAtTime(0.001, now);
    amp.gain.linearRampToValueAtTime(0.15, now + 0.04);
    amp.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  playSpecial(type) {
    switch (type) {
      case 'sonic_empress':
        this.playMeow(1.42);
        this._tone({ type: 'sine', freqStart: 960, freqEnd: 1480, duration: 0.32, gain: 0.18, delay: 0.03 });
        this._tone({ type: 'triangle', freqStart: 720, freqEnd: 1180, duration: 0.28, gain: 0.14, delay: 0.09 });
        break;
      case 'lunar_slash':
        this._tone({ type: 'sine', freqStart: 620, freqEnd: 1180, duration: 0.16, gain: 0.15 });
        this._tone({ type: 'triangle', freqStart: 880, freqEnd: 460, duration: 0.18, gain: 0.13, delay: 0.05 });
        break;
      case 'rocket_claw':
        this._noise({ duration: 0.2, gain: 0.18, filterFreq: 1600, filterType: 'bandpass' });
        this._tone({ type: 'sawtooth', freqStart: 240, freqEnd: 760, duration: 0.2, gain: 0.15 });
        break;
      case 'chancla_boom':
        this._tone({ type: 'triangle', freqStart: 300, freqEnd: 740, duration: 0.18, gain: 0.18 });
        this._tone({ type: 'square', freqStart: 540, freqEnd: 290, duration: 0.14, gain: 0.11, delay: 0.07 });
        break;
      case 'fur_tornado':
        this._noise({ duration: 0.28, gain: 0.2, filterFreq: 950, filterType: 'bandpass' });
        this._tone({ type: 'triangle', freqStart: 210, freqEnd: 520, duration: 0.24, gain: 0.16 });
        break;
      case 'kibble_rain':
        for (let i = 0; i < 3; i++) {
          this._tone({ type: 'square', freqStart: 360 - i * 40, freqEnd: 210, duration: 0.08, gain: 0.11, delay: i * 0.06 });
        }
        break;
      case 'sleepy_yarn':
        this._tone({ type: 'sine', freqStart: 460, freqEnd: 310, duration: 0.24, gain: 0.15 });
        this._tone({ type: 'sine', freqStart: 380, freqEnd: 260, duration: 0.22, gain: 0.12, delay: 0.08 });
        break;
      case 'mega_fish':
        this._tone({ type: 'triangle', freqStart: 190, freqEnd: 460, duration: 0.2, gain: 0.18 });
        this._noise({ duration: 0.12, gain: 0.12, filterFreq: 700, filterType: 'lowpass', delay: 0.08 });
        break;
      case 'sock_sprint':
        for (let i = 0; i < 3; i++) {
          this._tone({ type: 'triangle', freqStart: 480 + i * 110, freqEnd: 680 + i * 110, duration: 0.07, gain: 0.12, delay: i * 0.05 });
        }
        break;
      case 'laser_beam':
        this._tone({ type: 'sawtooth', freqStart: 1380, freqEnd: 340, duration: 0.2, gain: 0.16 });
        this._tone({ type: 'sine', freqStart: 1620, freqEnd: 640, duration: 0.16, gain: 0.12, delay: 0.03 });
        break;
      case 'spice_spiral':
        this._tone({ type: 'triangle', freqStart: 340, freqEnd: 820, duration: 0.2, gain: 0.15 });
        this._tone({ type: 'sine', freqStart: 540, freqEnd: 980, duration: 0.18, gain: 0.13, delay: 0.05 });
        break;
      case 'shadow_blitz':
        this._noise({ duration: 0.16, gain: 0.18, filterFreq: 2400, filterType: 'highpass' });
        this._tone({ type: 'sawtooth', freqStart: 780, freqEnd: 190, duration: 0.18, gain: 0.16 });
        break;
      case 'chili_fireball':
        this._noise({ duration: 0.22, gain: 0.18, filterFreq: 850, filterType: 'lowpass' });
        this._tone({ type: 'sawtooth', freqStart: 300, freqEnd: 140, duration: 0.22, gain: 0.17 });
        break;
      case 'velvet_scream':
        this.playMeow(1.18);
        this._tone({ type: 'sine', freqStart: 740, freqEnd: 1080, duration: 0.25, gain: 0.15, delay: 0.04 });
        break;
      case 'seismic_pounce':
        this._tone({ type: 'sawtooth', freqStart: 145, freqEnd: 46, duration: 0.28, gain: 0.22 });
        this._noise({ duration: 0.2, gain: 0.2, filterFreq: 520, filterType: 'lowpass', delay: 0.04 });
        break;
      case 'cosmic_nova':
        this._tone({ type: 'sine', freqStart: 523.25, freqEnd: 1046.5, duration: 0.26, gain: 0.16 });
        this._tone({ type: 'triangle', freqStart: 783.99, freqEnd: 1318.5, duration: 0.24, gain: 0.13, delay: 0.06 });
        break;
      default:
        this._tone({ type: 'triangle', freqStart: 340, freqEnd: 680, duration: 0.2, gain: 0.16 });
    }
  }

  playFightGong() {
    this._tone({ type: 'triangle', freqStart: 340, freqEnd: 330, duration: 0.35, gain: 0.22 });
    this._tone({ type: 'sine', freqStart: 510, freqEnd: 502, duration: 0.38, gain: 0.15, delay: 0.02 });
  }

  playKO() {
    this._tone({ type: 'sawtooth', freqStart: 260, freqEnd: 55, duration: 0.45, gain: 0.25 });
    this._noise({ duration: 0.25, gain: 0.22, filterFreq: 750, filterType: 'lowpass' });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this._tone({ type: 'triangle', freqStart: freq, freqEnd: freq * 1.01, duration: 0.18, gain: 0.16, delay: i * 0.09 });
    });
  }

  playDefeat() {
    const notes = [440, 392, 349.23, 261.63];
    notes.forEach((freq, i) => {
      this._tone({ type: 'triangle', freqStart: freq, freqEnd: freq * 0.96, duration: 0.2, gain: 0.15, delay: i * 0.12 });
    });
  }

  playPurr() {
    for (let i = 0; i < 3; i++) {
      this._tone({ type: 'sine', freqStart: 120 + i * 18, freqEnd: 155 + i * 18, duration: 0.11, gain: 0.08, delay: i * 0.09 });
    }
    this._tone({ type: 'triangle', freqStart: 520, freqEnd: 690, duration: 0.14, gain: 0.07, delay: 0.05 });
  }

  playMunch() {
    for (let i = 0; i < 2; i++) {
      this._noise({ duration: 0.06, gain: 0.11, filterFreq: 950, filterType: 'bandpass', delay: i * 0.1 });
      this._tone({ type: 'triangle', freqStart: 320, freqEnd: 220, duration: 0.06, gain: 0.09, delay: i * 0.1 });
    }
  }

  playCleanSparkle() {
    this._tone({ type: 'sine', freqStart: 660, freqEnd: 1046.5, duration: 0.14, gain: 0.12 });
    this._tone({ type: 'sine', freqStart: 880, freqEnd: 1318.5, duration: 0.16, gain: 0.1, delay: 0.06 });
  }

  playCoin() {
    this._tone({ type: 'sine', freqStart: 987.77, freqEnd: 987.77, duration: 0.07, gain: 0.11 });
    this._tone({ type: 'sine', freqStart: 1318.51, freqEnd: 1318.51, duration: 0.16, gain: 0.11, delay: 0.065 });
  }

  /**
   * Need-specific procedural meow with per-cat voice pitch and cooldown.
   * needType: 'hunger' | 'energy' | 'clean' | 'happiness'
   * Returns true if played, false if skipped by mute/cooldown/suspension.
   */
  playNeedMeow(needType, catId = 'simba', { bypassCooldown = false } = {}) {
    const ctx = this._ready();
    if (!ctx) return false;

    const nowMs = Date.now();
    const key = `${catId}:${needType}`;
    if (!bypassCooldown) {
      if (nowMs - this._lastNeedMeowTs < 3800) return false;
      const lastForKey = this._needMeowCooldownMap.get(key) || 0;
      if (nowMs - lastForKey < 6500) return false;
    }

    this._lastNeedMeowTs = nowMs;
    this._needMeowCooldownMap.set(key, nowMs);

    const pitch = CAT_VOICE_PITCH[catId] || 1.0;

    switch (needType) {
      case 'hunger': {
        // Long pleading meow
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const amp = ctx.createGain();
        osc.type = 'triangle';
        overtone.type = 'sine';
        osc.frequency.setValueAtTime(390 * pitch, now);
        osc.frequency.exponentialRampToValueAtTime(720 * pitch, now + 0.14);
        osc.frequency.exponentialRampToValueAtTime(430 * pitch, now + 0.44);
        overtone.frequency.setValueAtTime(780 * pitch, now);
        overtone.frequency.exponentialRampToValueAtTime(1180 * pitch, now + 0.16);
        overtone.frequency.exponentialRampToValueAtTime(640 * pitch, now + 0.44);

        amp.gain.setValueAtTime(0.001, now);
        amp.gain.linearRampToValueAtTime(0.14, now + 0.05);
        amp.gain.setValueAtTime(0.12, now + 0.24);
        amp.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

        osc.connect(amp);
        overtone.connect(amp);
        amp.connect(ctx.destination);
        osc.start(now);
        overtone.start(now);
        osc.stop(now + 0.48);
        overtone.stop(now + 0.48);
        return true;
      }

      case 'energy': {
        // Low sleepy meow + soft yawn exhale
        this._tone({
          type: 'triangle',
          freqStart: 360 * pitch,
          freqEnd: 240 * pitch,
          duration: 0.34,
          gain: 0.11
        });
        this._noise({
          duration: 0.26,
          gain: 0.06,
          filterFreq: 750,
          filterType: 'bandpass',
          delay: 0.16
        });
        return true;
      }

      case 'clean': {
        // Short demanding chirp-meow
        this._tone({
          type: 'sawtooth',
          freqStart: 560 * pitch,
          freqEnd: 410 * pitch,
          duration: 0.15,
          gain: 0.1
        });
        this._tone({
          type: 'triangle',
          freqStart: 780 * pitch,
          freqEnd: 540 * pitch,
          duration: 0.12,
          gain: 0.08,
          delay: 0.02
        });
        return true;
      }

      case 'happiness':
      default: {
        // Sweet gentle short meow/trill
        this._tone({
          type: 'sine',
          freqStart: 480 * pitch,
          freqEnd: 710 * pitch,
          duration: 0.11,
          gain: 0.11
        });
        this._tone({
          type: 'triangle',
          freqStart: 640 * pitch,
          freqEnd: 540 * pitch,
          duration: 0.14,
          gain: 0.09,
          delay: 0.08
        });
        return true;
      }
    }
  }
}
