function randRange(min, max) {
  return min + Math.random() * Math.max(0, max - min);
}

function profileFromNumber(difficulty = 0.55) {
  const d = Math.max(0, Math.min(1, Number(difficulty) || 0.55));
  return {
    thinkMin: 0.9 - d * 0.72,
    thinkMax: 1.3 - d * 1.0,
    attackCooldownMin: 0.95 - d * 0.7,
    attackCooldownMax: 1.35 - d * 0.92,
    blockChance: 0.08 + d * 0.5,
    projReactChance: 0.12 + d * 0.65,
    aggroChance: 0.4 + d * 0.48,
    lightRatio: 0.85 - d * 0.3,
    specialChance: 0.15 + d * 0.7,
    specialCooldown: 4.0 - d * 3.1,
    approachChance: 0.5 + d * 0.38,
    jumpChance: 0.04 + d * 0.13,
    blockDurationMin: 0.18,
    blockDurationMax: 0.32
  };
}

/**
 * CPU opponent AI controller driven by a structured difficulty profile
 * (or a numeric 0..1 fallback for attract/demo mode).
 */
export class CatAI {
  constructor(profileOrDifficulty = 0.55) {
    this.profile =
      profileOrDifficulty && typeof profileOrDifficulty === 'object'
        ? { ...profileOrDifficulty }
        : profileFromNumber(profileOrDifficulty);

    this.thinkTimer = 0;
    this.moveIntent = 0; // -1 left, 0 idle, 1 right
    this.jumpCooldown = 0;
    this.attackCooldown = 0;
    this.specialCooldown = 0;
    this.blockTimer = 0;
    this.blockDecisionCooldown = 0;
    this.projDecisionCooldown = 0;
    this.reset();
  }

  reset() {
    const p = this.profile;
    this.thinkTimer = Math.max(0.15, p.thinkMin * 0.6);
    this.moveIntent = 0;
    this.jumpCooldown = 0.4;
    this.attackCooldown = Math.max(0.25, p.attackCooldownMin);
    this.specialCooldown = p.specialCooldown * 0.65;
    this.blockTimer = 0;
    this.blockDecisionCooldown = 0;
    this.projDecisionCooldown = 0;
  }

  update(dt, self, opponent, projectiles) {
    const input = {
      left: false,
      right: false,
      jumpPressed: false,
      lightPressed: false,
      heavyPressed: false,
      specialPressed: false
    };

    if (!opponent || self.state === 'ko' || self.state === 'victory') {
      return input;
    }

    const p = this.profile;
    this.thinkTimer -= dt;
    this.jumpCooldown = Math.max(0, this.jumpCooldown - dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.specialCooldown = Math.max(0, this.specialCooldown - dt);
    this.blockTimer = Math.max(0, this.blockTimer - dt);
    this.blockDecisionCooldown = Math.max(0, this.blockDecisionCooldown - dt);
    this.projDecisionCooldown = Math.max(0, this.projDecisionCooldown - dt);

    const dx = opponent.x - self.x;
    const dist = Math.abs(dx);
    const dirToOpponent = dx >= 0 ? 1 : -1;
    const awayDir = -dirToOpponent;

    // React to incoming projectiles (rolled once per projectile window)
    const threatProj = projectiles?.getActiveThreatNear(self);
    if (threatProj && this.projDecisionCooldown <= 0) {
      this.projDecisionCooldown = 0.6;
      if (Math.random() < p.projReactChance) {
        if (threatProj.kind === 'yarn_ball' && self.grounded && this.jumpCooldown <= 0) {
          input.jumpPressed = true;
          this.jumpCooldown = 0.95;
        } else {
          this.blockTimer = randRange(p.blockDurationMin, p.blockDurationMax);
        }
      }
    }

    // React to opponent melee swings (rolled once per swing window, not every frame)
    const opponentAttacking =
      opponent.state === 'attack_light' ||
      opponent.state === 'attack_heavy' ||
      opponent.state === 'attack_special';

    if (opponentAttacking && dist < 135 && this.blockTimer <= 0 && this.blockDecisionCooldown <= 0) {
      this.blockDecisionCooldown = 0.45;
      if (Math.random() < p.blockChance) {
        this.blockTimer = randRange(p.blockDurationMin, p.blockDurationMax);
      }
    }

    if (this.blockTimer > 0) {
      if (awayDir < 0) input.left = true;
      else input.right = true;
      return input;
    }

    // Special move usage when energy is 100%
    if (self.energy >= 100 && this.attackCooldown <= 0 && this.specialCooldown <= 0 && dist < 560) {
      this.specialCooldown = p.specialCooldown;
      if (Math.random() < p.specialChance) {
        input.specialPressed = true;
        this.attackCooldown = randRange(p.attackCooldownMin, p.attackCooldownMax);
        return input;
      }
    }

    // Periodic movement decision
    if (this.thinkTimer <= 0) {
      this.thinkTimer = randRange(p.thinkMin, p.thinkMax);

      if (dist > 118) {
        this.moveIntent = Math.random() < p.approachChance ? dirToOpponent : 0;
        if (self.grounded && this.jumpCooldown <= 0 && Math.random() < p.jumpChance) {
          input.jumpPressed = true;
          this.jumpCooldown = 1.25;
        }
      } else if (dist < 58) {
        this.moveIntent = Math.random() < 0.35 ? awayDir : 0;
      } else {
        this.moveIntent = Math.random() < p.approachChance * 0.55 ? dirToOpponent : 0;
      }
    }

    if (this.moveIntent < 0) input.left = true;
    else if (this.moveIntent > 0) input.right = true;

    // Attack decision in melee range
    if (dist <= 108 && this.attackCooldown <= 0 && self.canAct()) {
      if (Math.random() < p.aggroChance) {
        if (Math.random() < p.lightRatio) {
          input.lightPressed = true;
        } else {
          input.heavyPressed = true;
        }
        this.attackCooldown = randRange(p.attackCooldownMin, p.attackCooldownMax);
      } else {
        this.attackCooldown = randRange(p.thinkMin * 0.5, p.thinkMax * 0.65);
      }
    }

    return input;
  }
}
