import { getCatById } from '../data/cats.js';
import { Fighter, ARENA_WIDTH, ARENA_HEIGHT, ARENA_LEFT, ARENA_RIGHT } from './fighter.js';
import { ProjectileManager } from './projectiles.js';
import { EffectsManager } from './effects.js';
import { CatAI } from './ai.js';
import { drawCat } from './catRenderer.js';
import { drawStage } from './stageRenderer.js';

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * Main Game Engine managing Canvas sizing, animation loop, physics, collisions,
 * hitstop, match lifecycle, and attract-mode background demo.
 */
export class GameEngine {
  constructor(canvas, input, audio, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = input;
    this.audio = audio;
    this.callbacks = callbacks;

    this.effects = new EffectsManager();
    this.projectiles = new ProjectileManager();
    this.ai = new CatAI(0.55);
    this.demoAiP1 = new CatAI(0.6);
    this.demoAiP2 = new CatAI(0.6);

    this.mode = 'demo'; // 'demo' | 'match'
    this.phase = 'idle'; // 'dialogue' | 'ready' | 'fighting' | 'ko_slowmo' | 'finished'
    this.phaseTimer = 0;
    this.matchTime = 99;
    this.stageId = 'living_room';
    this.paused = false;
    this.globalTime = 0;

    this.p1 = null;
    this.p2 = null;
    this.matchConfig = null;
    this.difficultyLabel = 'Fácil';

    this._rafId = null;
    this._lastTimestamp = 0;

    this._setupDemoFighters();
    this._resizeCanvas = () => this.resize();
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this._resizeCanvas);
    }
    this.resize();
  }

  resize() {
    if (!this.canvas || typeof window === 'undefined') return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.canvas.width = Math.max(1, Math.round(width * dpr));
    this.canvas.height = Math.max(1, Math.round(height * dpr));
  }

  start() {
    if (this._rafId) return;
    this._lastTimestamp = performance.now();
    const tick = (now) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - this._lastTimestamp) / 1000));
      this._lastTimestamp = now;
      this.update(rawDt);
      this.render();
      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  _setupDemoFighters() {
    this.mode = 'demo';
    this.stageId = 'rooftop';
    this.p1 = new Fighter(getCatById('felina'), { slot: 'p1', x: 260, facing: 1 });
    this.p2 = new Fighter(getCatById('simba'), { slot: 'p2', x: 700, facing: -1 });
    this.effects.reset();
    this.projectiles.reset();
  }

  startDemo() {
    this.paused = false;
    this._setupDemoFighters();
  }

  startMatch(config) {
    this.matchConfig = config;
    this.mode = 'match';
    this.paused = false;
    this.stageId = config.stageId || 'living_room';
    this.matchTime = 99;

    const p1Data = getCatById(config.p1Id);
    const p2Data = getCatById(config.p2Id);

    this.p1 = new Fighter(p1Data, {
      slot: 'p1',
      displayName: p1Data.name,
      x: 245,
      facing: 1
    });
    this.p2 = new Fighter(p2Data, {
      slot: 'p2',
      displayName: config.p2Name || p2Data.name,
      isAltPalette: Boolean(config.p2AltPalette),
      hpBonus: config.bossHpBonus || 0,
      damageMultiplier: config.p2DamageMultiplier ?? 1.0,
      x: 715,
      facing: -1
    });

    this.difficultyLabel = config.difficultyLabel || 'Fácil';
    this.ai = new CatAI(config.aiProfile || config.difficulty || 0.5);
    this.ai.reset();
    this.effects.reset();
    this.projectiles.reset();
    this.input.clearAll();

    this.phase = config.showDialogue ? 'dialogue' : 'ready';
    this.phaseTimer = config.showDialogue ? 3.8 : 0.95;

    if (this.phase === 'dialogue') {
      const p1Quotes = p1Data.quotes.intro;
      const p2Quotes = p2Data.quotes.intro;
      const q1 = p1Quotes[Math.floor(Math.random() * p1Quotes.length)];
      const q2 = p2Quotes[Math.floor(Math.random() * p2Quotes.length)];
      this.callbacks.onDialogue?.({
        p1Name: this.p1.displayName,
        p2Name: this.p2.displayName,
        p1Quote: q1,
        p2Quote: q2
      });
      this.audio.playMeow(1.08);
    } else {
      this.callbacks.onBanner?.('¡PELEA!');
      this.audio.playFightGong();
    }

    this.callbacks.onHudUpdate?.(this.getHudSnapshot());
  }

  skipDialogue() {
    if (this.mode !== 'match' || this.phase !== 'dialogue') return;
    this.phase = 'ready';
    this.phaseTimer = 0.85;
    this.callbacks.onDialogue?.(null);
    this.callbacks.onBanner?.('¡PELEA!');
    this.audio.playFightGong();
  }

  setPaused(paused) {
    if (this.mode !== 'match') return;
    this.paused = Boolean(paused);
    if (this.paused) this.input.clearAll();
  }

  getHudSnapshot() {
    if (!this.p1 || !this.p2) return null;
    return {
      p1: {
        name: this.p1.displayName,
        hp: this.p1.hp,
        maxHp: this.p1.maxHp,
        energy: this.p1.energy,
        cat: this.p1.cat,
        isAltPalette: this.p1.isAltPalette
      },
      p2: {
        name: this.p2.displayName,
        hp: this.p2.hp,
        maxHp: this.p2.maxHp,
        energy: this.p2.energy,
        cat: this.p2.cat,
        isAltPalette: this.p2.isAltPalette
      },
      timeLeft: Math.ceil(this.matchTime),
      phase: this.phase
    };
  }

  update(dt) {
    this.globalTime += dt;
    if (this.paused) return;

    if (this.mode === 'demo') {
      this._updateDemo(dt);
      return;
    }

    this.effects.update(dt);

    if (this.effects.hitstopTimer > 0) {
      this.effects.hitstopTimer = Math.max(0, this.effects.hitstopTimer - dt);
      return;
    }

    if (this.phase === 'dialogue') {
      this.phaseTimer -= dt;
      this.p1.animTime += dt;
      this.p2.animTime += dt;
      if (this.phaseTimer <= 0) {
        this.skipDialogue();
      }
      return;
    }

    if (this.phase === 'ready') {
      this.phaseTimer -= dt;
      this.p1.animTime += dt;
      this.p2.animTime += dt;
      if (this.phaseTimer <= 0) {
        this.phase = 'fighting';
        this.callbacks.onBanner?.(null);
      }
      return;
    }

    if (this.phase === 'ko_slowmo') {
      const slowDt = dt * 0.42;
      this.phaseTimer -= dt;
      const idleInput = { left: false, right: false, jumpPressed: false, lightPressed: false, heavyPressed: false, specialPressed: false };
      this.p1.update(slowDt, idleInput, this.p2);
      this.p2.update(slowDt, idleInput, this.p1);
      if (this.phaseTimer <= 0) {
        this._finishMatch();
      }
      this.callbacks.onHudUpdate?.(this.getHudSnapshot());
      return;
    }

    if (this.phase === 'finished') {
      const idleInput = { left: false, right: false, jumpPressed: false, lightPressed: false, heavyPressed: false, specialPressed: false };
      this.p1.update(dt, idleInput, this.p2);
      this.p2.update(dt, idleInput, this.p1);
      return;
    }

    // Active fighting phase
    this.matchTime = Math.max(0, this.matchTime - dt);

    const p1Input = this.input.consumePlayerInput();
    const p2Input = this.ai.update(dt, this.p2, this.p1, this.projectiles);

    const events = {
      onJump: (f) => {
        this.effects.spawnDust(f.x, f.y, 5);
        this.audio.playJump();
      },
      onLand: (f) => {
        this.effects.spawnDust(f.x, f.y, 6);
        this.audio.playLand();
      },
      onAttackStart: (f, type) => {
        if (type === 'special') {
          const spColor = f.cat.special.color || '#ffd166';
          this.effects.triggerFlash(spColor, 0.28);
          this.effects.spawnSpecialBurst(f.x, f.y - 54 * f.scale, spColor, 14);
          this.effects.spawnComicText(`¡${f.cat.special.name.toUpperCase()}!`, f.x, f.y - 115, spColor, 0.95);
          this.audio.playSpecial(f.cat.special.id);
        } else {
          this.audio.playWhiff();
          this.effects.spawnSlashArc(
            f.x + f.facing * 44 * f.scale,
            f.y - 54 * f.scale,
            f.facing,
            type === 'heavy' ? '#ffd166' : '#ffffff',
            type === 'heavy' ? 46 : 34
          );
        }
      },
      onSpawnSpecial: (f) => {
        const opp = f.slot === 'p1' ? this.p2 : this.p1;
        this.projectiles.spawnSpecial(f, opp, this.effects);
      }
    };

    this.p1.update(dt, p1Input, this.p2, events);
    this.p2.update(dt, p2Input, this.p1, events);

    this._resolvePushboxes();
    this._resolveMeleeHits();
    this.projectiles.update(dt, [this.p1, this.p2], this.effects, this.audio);

    // Check KO or Timeout
    if (this.p1.hp <= 0 || this.p2.hp <= 0) {
      this._enterKoPhase(this.p1.hp <= 0 ? this.p2 : this.p1);
    } else if (this.matchTime <= 0) {
      const p1Pct = this.p1.hp / this.p1.maxHp;
      const p2Pct = this.p2.hp / this.p2.maxHp;
      const winner = p1Pct >= p2Pct ? this.p1 : this.p2;
      this._enterKoPhase(winner, '¡TIEMPO!');
    }

    this.callbacks.onHudUpdate?.(this.getHudSnapshot());
  }

  _enterKoPhase(winner, bannerText = '¡K.O.!') {
    this.phase = 'ko_slowmo';
    this.phaseTimer = 1.45;
    winner.state = 'victory';
    this.effects.spawnConfetti(winner.x, winner.y - 70, 28);
    this.callbacks.onBanner?.(bannerText);
  }

  _finishMatch() {
    this.phase = 'finished';
    this.callbacks.onBanner?.(null);
    const p1Won = this.p1.hp / this.p1.maxHp >= this.p2.hp / this.p2.maxHp && this.p1.hp > 0;
    const winner = p1Won ? this.p1 : this.p2;
    const quotes = winner.cat.quotes.victory;
    const quote = quotes[Math.floor(Math.random() * quotes.length)];

    if (p1Won) this.audio.playVictory();
    else this.audio.playDefeat();

    this.callbacks.onMatchEnd?.({
      p1Won,
      winnerCat: winner.cat,
      winnerName: winner.displayName,
      winnerAltPalette: winner.isAltPalette,
      quote,
      stats: {
        p1HpLeft: Math.max(0, Math.round(this.p1.hp)),
        p1MaxHp: this.p1.maxHp,
        hitsLanded: this.p1.statsTracker.hitsLanded,
        blockedHits: this.p1.statsTracker.blockedHits,
        specialsUsed: this.p1.statsTracker.specialsUsed
      }
    });
  }

  _resolvePushboxes() {
    const minDist = (this.p1.pushWidth + this.p2.pushWidth) * 0.42;
    const dx = this.p2.x - this.p1.x;
    const absDx = Math.abs(dx);
    const verticalOverlap = Math.abs(this.p1.y - this.p2.y) < 62;

    if (verticalOverlap && absDx < minDist) {
      const push = (minDist - absDx) * 0.5;
      const dir = dx >= 0 ? 1 : -1;
      this.p1.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, this.p1.x - dir * push));
      this.p2.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, this.p2.x + dir * push));
    }
  }

  _resolveMeleeHits() {
    const pairs = [
      [this.p1, this.p2],
      [this.p2, this.p1]
    ];

    for (const [attacker, defender] of pairs) {
      const hitbox = attacker.getActiveHitbox();
      if (!hitbox || defender.state === 'ko') continue;

      const hurtbox = defender.getHurtbox();
      if (!boxesOverlap(hitbox, hurtbox)) continue;

      attacker.attackHitApplied = true;
      const result = defender.applyHit(hitbox.spec, attacker.facing);
      if (!result.blocked) {
        attacker.statsTracker.hitsLanded += 1;
        attacker.energy = Math.min(100, attacker.energy + hitbox.spec.energyGain);
      }

      const impactX = (attacker.x + defender.x) * 0.5;
      const impactY = defender.y - 58 * defender.scale;

      this.effects.spawnHitSparks(impactX, impactY, hitbox.spec.type === 'heavy', result.blocked);
      this.effects.triggerHitstop(result.blocked ? 0.035 : hitbox.spec.hitstop);
      this.effects.triggerShake(result.blocked ? 3.5 : hitbox.spec.shake, 0.16);

      if (result.ko) {
        this.effects.spawnComicText('¡K.O.!', impactX, impactY - 36, '#ff4d6d', 1.4);
        this.audio.playKO();
      } else if (result.blocked) {
        this.effects.spawnComicText('¡BLOQ!', impactX, impactY - 26, '#4cc9f0', 0.92);
        this.audio.playBlock();
      } else if (hitbox.spec.type === 'heavy') {
        const words = ['¡ZAS!', '¡PAW!', '¡PLAF!'];
        this.effects.spawnComicText(words[Math.floor(Math.random() * words.length)], impactX, impactY - 28, '#ffd166', 1.18);
        this.audio.playHeavyHit();
      } else {
        const words = ['¡ZAS!', '¡ZAP!', '¡MIAU!'];
        this.effects.spawnComicText(words[Math.floor(Math.random() * words.length)], impactX, impactY - 20, '#ffffff', 0.95);
        this.audio.playLightHit();
      }
    }
  }

  _updateDemo(dt) {
    this.effects.update(dt);
    const in1 = this.demoAiP1.update(dt, this.p1, this.p2, this.projectiles);
    const in2 = this.demoAiP2.update(dt, this.p2, this.p1, this.projectiles);

    const demoEvents = {
      onJump: (f) => this.effects.spawnDust(f.x, f.y, 4),
      onLand: (f) => this.effects.spawnDust(f.x, f.y, 4),
      onAttackStart: (f, type) => {
        if (type !== 'special') {
          this.effects.spawnSlashArc(f.x + f.facing * 40, f.y - 52, f.facing, '#ffffff', 32);
        }
      }
    };

    this.p1.update(dt, in1, this.p2, demoEvents);
    this.p2.update(dt, in2, this.p1, demoEvents);
    this._resolvePushboxes();

    // Keep demo cats healthy forever
    if (this.p1.hp < 35) this.p1.hp = this.p1.maxHp;
    if (this.p2.hp < 35) this.p2.hp = this.p2.maxHp;
  }

  render() {
    const ctx = this.ctx;
    if (!ctx) return;

    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Uniform scale keeping logical 960x540 centered, while stages fill full width
    const scale = Math.min(w / ARENA_WIDTH, h / ARENA_HEIGHT);
    const offsetX = (w - ARENA_WIDTH * scale) * 0.5;
    const offsetY = (h - ARENA_HEIGHT * scale) * 0.5;

    const shake = this.effects.getShakeOffset();

    ctx.save();
    ctx.translate(offsetX + shake.x * scale, offsetY + shake.y * scale);
    ctx.scale(scale, scale);

    drawStage(ctx, this.stageId, this.globalTime);

    if (this.p1 && this.p2) {
      drawCat(ctx, this.p1, this.globalTime);
      drawCat(ctx, this.p2, this.globalTime);
    }

    this.projectiles.render(ctx);
    this.effects.render(ctx);
    this.effects.renderScreenFlash(ctx, ARENA_WIDTH, ARENA_HEIGHT);

    ctx.restore();
  }
}
