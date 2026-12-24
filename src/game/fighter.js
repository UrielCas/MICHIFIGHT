export const ARENA_WIDTH = 960;
export const ARENA_HEIGHT = 540;
export const GROUND_Y = 435;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 890;
export const GRAVITY = 1900;

/**
 * Pure simulation Fighter entity (zero rendering code).
 * Attack frame data, physics, directional blocking, and energy gauge live here.
 */
export class Fighter {
  constructor(catData, options = {}) {
    this.cat = catData;
    this.slot = options.slot || 'p1';
    this.displayName = options.displayName || catData.name;
    this.isAltPalette = Boolean(options.isAltPalette);

    const hpBonus = options.hpBonus || 0;
    this.maxHp = catData.stats.maxHp + hpBonus;
    this.hp = this.maxHp;
    this.energy = options.startingEnergy ?? 0;
    this.damageMultiplier = options.damageMultiplier ?? 1.0;

    this.x = options.x ?? (this.slot === 'p1' ? 240 : 720);
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = options.facing ?? (this.slot === 'p1' ? 1 : -1);

    this.state = 'idle';
    this.stateTimer = 0;
    this.animTime = 0;
    this.isBlocking = false;
    this.flashTimer = 0;

    this.currentAttack = null;
    this.attackDuration = 0;
    this.attackHitApplied = false;
    this.specialSpawned = false;

    this.statsTracker = {
      hitsLanded: 0,
      blockedHits: 0,
      specialsUsed: 0
    };
  }

  get grounded() {
    return this.y >= GROUND_Y - 0.5;
  }

  get scale() {
    return this.cat.stats.scale || 1;
  }

  get pushWidth() {
    return this.cat.appearance.bodyWidth * this.scale;
  }

  getHurtbox() {
    const w = this.cat.appearance.bodyWidth * this.scale * 0.95;
    const h = (this.cat.appearance.bodyHeight + 24) * this.scale;
    return {
      x: this.x - w * 0.5,
      y: this.y - h,
      w,
      h
    };
  }

  getAttackSpec(type) {
    const s = this.cat.stats;
    const scaleDamage = (raw) => Math.max(1, Math.round(raw * this.damageMultiplier));
    if (type === 'light') {
      return {
        type: 'light',
        startup: s.lightStartup,
        active: s.lightActive,
        recovery: s.lightRecovery,
        damage: scaleDamage(s.lightDamage),
        knockbackX: 220,
        knockbackY: -95,
        hitstun: 0.2,
        blockstun: 0.12,
        range: 76 * this.scale,
        width: 58 * this.scale,
        height: 46 * this.scale,
        offsetY: -56 * this.scale,
        hitstop: 0.04,
        shake: 4,
        energyGain: 16
      };
    }
    if (type === 'heavy') {
      return {
        type: 'heavy',
        startup: s.heavyStartup,
        active: s.heavyActive,
        recovery: s.heavyRecovery,
        damage: scaleDamage(s.heavyDamage),
        knockbackX: 430,
        knockbackY: -220,
        hitstun: 0.34,
        blockstun: 0.18,
        range: 88 * this.scale,
        width: 68 * this.scale,
        height: 54 * this.scale,
        offsetY: -60 * this.scale,
        hitstop: 0.095,
        shake: 11,
        energyGain: 24
      };
    }
    return {
      type: 'special',
      startup: 0.16,
      active: 0.16,
      recovery: 0.26,
      damage: scaleDamage(s.specialDamage),
      knockbackX: 500,
      knockbackY: -260,
      hitstun: 0.4,
      blockstun: 0.22,
      hitstop: 0.11,
      shake: 13
    };
  }

  getActiveHitbox() {
    if (
      (this.state !== 'attack_light' && this.state !== 'attack_heavy') ||
      !this.currentAttack ||
      this.attackHitApplied
    ) {
      return null;
    }

    const spec = this.currentAttack;
    if (this.stateTimer < spec.startup || this.stateTimer > spec.startup + spec.active) {
      return null;
    }

    const centerX = this.x + this.facing * spec.range * 0.72;
    return {
      x: centerX - spec.width * 0.5,
      y: this.y + spec.offsetY - spec.height * 0.5,
      w: spec.width,
      h: spec.height,
      spec
    };
  }

  canAct() {
    return this.state === 'idle' || this.state === 'walk' || this.state === 'jump';
  }

  startAttack(type) {
    if (!this.canAct()) return false;
    if (type === 'special' && this.energy < 100) return false;

    const spec = this.getAttackSpec(type);
    this.currentAttack = spec;
    this.attackDuration = spec.startup + spec.active + spec.recovery;
    this.stateTimer = 0;
    this.attackHitApplied = false;
    this.specialSpawned = false;
    this.isBlocking = false;

    if (type === 'light') {
      this.state = 'attack_light';
    } else if (type === 'heavy') {
      this.state = 'attack_heavy';
      if (this.grounded) {
        this.vx = this.facing * 140;
      }
    } else {
      this.state = 'attack_special';
      this.energy = 0;
      this.statsTracker.specialsUsed += 1;
      if (this.grounded) this.vx = 0;
      this.applySpecialImpulse();
    }
    return true;
  }

  applySpecialImpulse() {
    const id = this.cat.special.id;
    if (id === 'rocket_claw') {
      this.vx = this.facing * 280;
    } else if (id === 'shadow_blitz') {
      this.vx = this.facing * 430;
    } else if (id === 'seismic_pounce' && this.grounded) {
      this.vy = -290;
      this.y = GROUND_Y - 1;
      this.vx = this.facing * 160;
    }
  }

  applyHit(spec, attackerFacing) {
    if (this.state === 'ko') return { blocked: false, damage: 0, ko: false };

    const blocked = this.isBlocking && this.grounded;
    const rawDamage = spec.damage;
    const finalDamage = blocked ? Math.max(2, Math.round(rawDamage * 0.25)) : Math.round(rawDamage);

    this.hp = Math.max(0, this.hp - finalDamage);
    this.flashTimer = blocked ? 0.08 : 0.14;
    this.currentAttack = null;

    if (blocked) {
      this.state = 'blockstun';
      this.stateTimer = spec.blockstun;
      this.vx = attackerFacing * spec.knockbackX * 0.35;
      this.energy = Math.min(100, this.energy + 8);
      this.statsTracker.blockedHits += 1;
    } else {
      this.energy = Math.min(100, this.energy + 12);
      if (this.hp <= 0) {
        this.state = 'ko';
        this.stateTimer = 0;
        this.vx = attackerFacing * Math.max(260, spec.knockbackX * 0.85);
        this.vy = -340;
        this.isBlocking = false;
        return { blocked: false, damage: finalDamage, ko: true };
      }
      this.state = 'hitstun';
      this.stateTimer = spec.hitstun;
      this.vx = attackerFacing * spec.knockbackX;
      if (spec.knockbackY < -140 || !this.grounded) {
        this.vy = Math.min(this.vy, spec.knockbackY);
      }
      this.isBlocking = false;
    }

    return { blocked, damage: finalDamage, ko: false };
  }

  getExpression() {
    if (this.state === 'ko') return 'ko';
    if (this.state === 'victory') return 'happy';
    if (this.state === 'hitstun') return 'hurt';
    if (this.isBlocking || this.state === 'blockstun') return 'block';
    if (this.state === 'attack_light' || this.state === 'attack_heavy' || this.state === 'attack_special') {
      return 'fierce';
    }
    return 'normal';
  }

  update(dt, input, opponent, events = {}) {
    this.animTime += dt;
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);

    if (this.state === 'ko' || this.state === 'victory') {
      this.isBlocking = false;
      this._integratePhysics(dt, events);
      if (this.grounded) {
        this.vx *= Math.pow(0.002, dt);
      }
      return;
    }

    // Passive energy trickle so fights stay dynamic
    if (this.state !== 'attack_special') {
      this.energy = Math.min(100, this.energy + dt * 3.5);
    }

    // Auto-face opponent when able to act on ground
    if (opponent && this.canAct() && this.grounded) {
      if (opponent.x > this.x + 8) this.facing = 1;
      else if (opponent.x < this.x - 8) this.facing = -1;
    }

    // Handle active states
    if (this.state === 'hitstun' || this.state === 'blockstun') {
      this.stateTimer -= dt;
      this.vx *= Math.pow(0.015, dt);
      if (this.stateTimer <= 0) {
        this.state = this.grounded ? 'idle' : 'jump';
        this.isBlocking = false;
      }
      this._integratePhysics(dt, events);
      return;
    }

    if (this.state === 'attack_light' || this.state === 'attack_heavy' || this.state === 'attack_special') {
      this.stateTimer += dt;
      if (this.grounded) {
        this.vx *= Math.pow(0.004, dt);
      }
      if (this.state === 'attack_special' && !this.specialSpawned && this.stateTimer >= this.currentAttack.startup) {
        this.specialSpawned = true;
        events.onSpawnSpecial?.(this);
      }
      if (this.stateTimer >= this.attackDuration) {
        this.currentAttack = null;
        this.state = this.grounded ? 'idle' : 'jump';
      }
      this._integratePhysics(dt, events);
      return;
    }

    // Actionable state: check attacks first
    if (input.specialPressed && this.energy >= 100) {
      if (this.startAttack('special')) {
        events.onAttackStart?.(this, 'special');
        this._integratePhysics(dt, events);
        return;
      }
    }
    if (input.heavyPressed) {
      if (this.startAttack('heavy')) {
        events.onAttackStart?.(this, 'heavy');
        this._integratePhysics(dt, events);
        return;
      }
    }
    if (input.lightPressed) {
      if (this.startAttack('light')) {
        events.onAttackStart?.(this, 'light');
        this._integratePhysics(dt, events);
        return;
      }
    }

    // Horizontal movement & directional Back-to-Block
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const holdingAway = moveDir !== 0 && moveDir !== this.facing;
    this.isBlocking = this.grounded && holdingAway;

    const speedFactor = this.isBlocking ? 0.62 : 1.0;
    this.vx = moveDir * this.cat.stats.speed * speedFactor;

    if (input.jumpPressed && this.grounded) {
      this.vy = -this.cat.stats.jumpForce;
      this.y = GROUND_Y - 1;
      this.isBlocking = false;
      this.state = 'jump';
      events.onJump?.(this);
    } else if (this.grounded) {
      this.state = moveDir !== 0 ? 'walk' : 'idle';
    } else {
      this.state = 'jump';
    }

    this._integratePhysics(dt, events);
  }

  _integratePhysics(dt, events) {
    const wasAirborne = !this.grounded;

    if (!this.grounded || this.vy < 0) {
      this.vy += GRAVITY * dt;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (this.x < ARENA_LEFT) {
      this.x = ARENA_LEFT;
      if (this.vx < 0) this.vx = 0;
    } else if (this.x > ARENA_RIGHT) {
      this.x = ARENA_RIGHT;
      if (this.vx > 0) this.vx = 0;
    }

    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y;
      this.vy = 0;
      if (wasAirborne) {
        events.onLand?.(this);
        if (this.state === 'jump') {
          this.state = 'idle';
        }
      }
    }
  }
}
