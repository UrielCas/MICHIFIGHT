import { GROUND_Y, ARENA_LEFT, ARENA_RIGHT } from './fighter.js';

/**
 * Handles all 16 unique special move projectiles across the 16-cat roster.
 */
export class ProjectileManager {
  constructor() {
    this.items = [];
  }

  reset() {
    this.items = [];
  }

  spawnSpecial(owner, opponent, effects = null) {
    const specialId = owner.cat.special.id;
    const facing = owner.facing;
    const baseDamage = Math.max(1, Math.round(owner.cat.stats.specialDamage * (owner.damageMultiplier ?? 1)));
    const specialColor = owner.cat.special.color || '#ffd166';

    switch (specialId) {
      case 'sonic_empress': {
        for (let i = 0; i < 4; i++) {
          this.items.push({
            kind: 'sonic_empress',
            ownerSlot: owner.slot,
            facing,
            x: owner.x + facing * (44 + i * 24),
            y: owner.y - 66,
            vx: facing * (640 + i * 45),
            vy: 0,
            radius: 34 + i * 6,
            damage: Math.max(4, Math.round(baseDamage / 2.6)),
            knockbackX: 390,
            knockbackY: -210,
            hitstun: 0.32,
            blockstun: 0.16,
            hitstop: 0.06,
            shake: 10,
            age: -i * 0.08,
            life: 1.45,
            color: specialColor,
            hitWord: '¡SUPREMO!'
          });
        }
        break;
      }

      case 'lunar_slash': {
        for (let i = 0; i < 2; i++) {
          this.items.push({
            kind: 'lunar_slash',
            ownerSlot: owner.slot,
            facing,
            x: owner.x + facing * (42 + i * 18),
            y: owner.y - 64 + i * 16,
            vx: facing * 640,
            vy: i === 0 ? -40 : 40,
            radius: 26,
            damage: Math.max(5, Math.round(baseDamage * 0.56)),
            knockbackX: 360,
            knockbackY: -175,
            hitstun: 0.3,
            blockstun: 0.16,
            hitstop: 0.07,
            shake: 9,
            age: -i * 0.09,
            life: 1.45,
            color: owner.isAltPalette ? '#2a9d8f' : specialColor,
            hitWord: '¡LUNAR!'
          });
        }
        break;
      }

      case 'rocket_claw': {
        this.items.push({
          kind: 'rocket_claw',
          ownerSlot: owner.slot,
          facing,
          x: owner.x + facing * 52,
          y: owner.y - 54,
          vx: facing * 700,
          vy: 0,
          radius: 27,
          damage: baseDamage,
          knockbackX: 460,
          knockbackY: -200,
          hitstun: 0.35,
          blockstun: 0.18,
          hitstop: 0.095,
          shake: 11,
          age: 0,
          life: 1.35,
          color: specialColor,
          hitWord: '¡COHETE!'
        });
        break;
      }

      case 'chancla_boom': {
        this.items.push({
          kind: 'chancla_boom',
          ownerSlot: owner.slot,
          facing,
          x: owner.x + facing * 46,
          y: owner.y - 64,
          vx: facing * 550,
          vy: -210,
          radius: 26,
          rotation: 0,
          bounced: false,
          damage: baseDamage,
          knockbackX: 480,
          knockbackY: -250,
          hitstun: 0.38,
          blockstun: 0.2,
          hitstop: 0.1,
          shake: 12,
          age: 0,
          life: 1.9,
          color: specialColor,
          hitWord: '¡CHANCLAZO!'
        });
        break;
      }

      case 'fur_tornado': {
        this.items.push({
          kind: 'fur_tornado',
          ownerSlot: owner.slot,
          facing,
          x: owner.x + facing * 56,
          y: GROUND_Y - 58,
          vx: facing * 430,
          vy: 0,
          radius: 38,
          damage: baseDamage,
          knockbackX: 520,
          knockbackY: -290,
          hitstun: 0.42,
          blockstun: 0.22,
          hitstop: 0.12,
          shake: 14,
          age: 0,
          life: 1.75,
          color: specialColor,
          hitWord: '¡CICLÓN!'
        });
        break;
      }

      case 'kibble_rain': {
        const targetX = opponent ? opponent.x : owner.x + facing * 240;
        const count = 6;
        for (let i = 0; i < count; i++) {
          const spread = (i - (count - 1) / 2) * 58;
          const dropX = Math.max(ARENA_LEFT + 15, Math.min(ARENA_RIGHT - 15, targetX + spread));
          this.items.push({
            kind: 'kibble',
            ownerSlot: owner.slot,
            facing,
            x: dropX - facing * 40,
            y: -40 - i * 45,
            vx: facing * 75,
            vy: 420 + (i % 2) * 60,
            radius: 21,
            rotation: i * 0.9,
            damage: Math.max(3, Math.round(baseDamage * 0.34)),
            knockbackX: 240,
            knockbackY: -140,
            hitstun: 0.22,
            blockstun: 0.12,
            hitstop: 0.05,
            shake: 7,
            age: -i * 0.07,
            life: 2.0,
            hitWord: '¡CRUNCH!'
          });
        }
        break;
      }

      case 'sleepy_yarn': {
        this.items.push({
          kind: 'sleepy_yarn',
          ownerSlot: owner.slot,
          facing,
          x: owner.x + facing * 48,
          y: owner.y - 52,
          vx: facing * 480,
          vy: -130,
          radius: 31,
          rotation: 0,
          damage: baseDamage,
          knockbackX: 430,
          knockbackY: -220,
          hitstun: 0.42,
          blockstun: 0.2,
          hitstop: 0.1,
          shake: 11,
          age: 0,
          life: 2.2,
          color: specialColor,
          trail: [],
          hitWord: '¡ZZZAP!'
        });
        break;
      }

      case 'mega_fish': {
        this.items.push({
          kind: 'mega_fish',
          ownerSlot: owner.slot,
          facing,
          x: owner.x + facing * 42,
          y: owner.y - 76,
          vx: facing * 450,
          vy: -360,
          radius: 30,
          rotation: 0,
          damage: baseDamage,
          knockbackX: 490,
          knockbackY: -240,
          hitstun: 0.38,
          blockstun: 0.2,
          hitstop: 0.11,
          shake: 13,
          age: 0,
          life: 2.0,
          color: specialColor,
          hitWord: '¡SALMÓN!'
        });
        break;
      }

      case 'sock_sprint': {
        for (let i = 0; i < 4; i++) {
          this.items.push({
            kind: 'sock_sprint',
            ownerSlot: owner.slot,
            facing,
            x: owner.x + facing * (36 + i * 16),
            y: owner.y - 44 - (i % 2) * 26,
            vx: facing * (580 + i * 25),
            vy: i % 2 === 0 ? -150 : 60,
            radius: 19,
            damage: Math.max(4, Math.round(baseDamage * 0.32)),
            knockbackX: 250,
            knockbackY: -120,
            hitstun: 0.22,
            blockstun: 0.12,
            hitstop: 0.045,
            shake: 6,
            age: -i * 0.08,
            life: 1.5,
            color: specialColor,
            hitWord: '¡PATITA!'
          });
        }
        break;
      }

      case 'laser_beam': {
        this.items.push({
          kind: 'laser_beam',
          ownerSlot: owner.slot,
          facing,
          x: owner.x + facing * 56,
          y: owner.y - 64,
          vx: facing * 830,
          vy: 0,
          radius: 24,
          damage: baseDamage,
          knockbackX: 440,
          knockbackY: -175,
          hitstun: 0.35,
          blockstun: 0.18,
          hitstop: 0.09,
          shake: 11,
          age: 0,
          life: 1.25,
          color: specialColor,
          hitWord: '¡LÁSER!'
        });
        break;
      }

      case 'spice_spiral': {
        for (const phase of [0, Math.PI]) {
          this.items.push({
            kind: 'spice_spiral',
            ownerSlot: owner.slot,
            facing,
            x: owner.x + facing * 44,
            baseY: owner.y - 58,
            y: owner.y - 58,
            phase,
            vx: facing * 540,
            vy: 0,
            radius: 22,
            rotation: 0,
            damage: Math.max(5, Math.round(baseDamage * 0.54)),
            knockbackX: 350,
            knockbackY: -165,
            hitstun: 0.3,
            blockstun: 0.16,
            hitstop: 0.07,
            shake: 9,
            age: 0,
            life: 1.65,
            color: phase === 0 ? specialColor : '#ffd166',
            hitWord: '¡CANELA!'
          });
        }
        break;
      }

      case 'shadow_blitz': {
        effects?.spawnSpecialBurst(owner.x, owner.y - 52, specialColor, 12);
        this.items.push({
          kind: 'shadow_blitz',
          ownerSlot: owner.slot,
          facing,
          x: owner.x + facing * 56,
          y: owner.y - 54,
          vx: facing * 740,
          vy: 0,
          radius: 30,
          damage: baseDamage,
          knockbackX: 470,
          knockbackY: -200,
          hitstun: 0.36,
          blockstun: 0.18,
          hitstop: 0.1,
          shake: 12,
          age: 0,
          life: 1.2,
          color: specialColor,
          hitWord: '¡RAYO!'
        });
        break;
      }

      case 'chili_fireball': {
        this.items.push({
          kind: 'chili_fireball',
          ownerSlot: owner.slot,
          facing,
          x: owner.x + facing * 50,
          y: owner.y - 58,
          vx: facing * 600,
          vy: 0,
          radius: 28,
          damage: baseDamage,
          knockbackX: 480,
          knockbackY: -225,
          hitstun: 0.36,
          blockstun: 0.19,
          hitstop: 0.1,
          shake: 12,
          age: 0,
          life: 1.55,
          color: specialColor,
          hitWord: '¡PICANTE!'
        });
        break;
      }

      case 'velvet_scream': {
        for (let i = 0; i < 3; i++) {
          this.items.push({
            kind: 'velvet_scream',
            ownerSlot: owner.slot,
            facing,
            x: owner.x + facing * (42 + i * 22),
            y: owner.y - 66,
            vx: facing * (600 + i * 40),
            vy: 0,
            radius: 27 + i * 5,
            damage: Math.max(4, Math.round(baseDamage / 2.2)),
            knockbackX: 350,
            knockbackY: -175,
            hitstun: 0.29,
            blockstun: 0.16,
            hitstop: 0.065,
            shake: 8,
            age: -i * 0.09,
            life: 1.4,
            color: specialColor,
            hitWord: '¡DIVA!'
          });
        }
        break;
      }

      case 'seismic_pounce': {
        effects?.spawnDust(owner.x, GROUND_Y, 10);
        effects?.triggerShake(8, 0.2);
        for (let i = 0; i < 3; i++) {
          this.items.push({
            kind: 'seismic_pounce',
            ownerSlot: owner.slot,
            facing,
            x: owner.x + facing * (75 + i * 82),
            y: GROUND_Y - 26,
            vx: facing * 130,
            vy: 0,
            radius: 30,
            pillarHeight: 62 + i * 10,
            damage: Math.max(5, Math.round(baseDamage * 0.45)),
            knockbackX: 430,
            knockbackY: -270,
            hitstun: 0.36,
            blockstun: 0.18,
            hitstop: 0.09,
            shake: 12,
            age: -i * 0.12,
            life: 0.65,
            color: specialColor,
            hitWord: '¡SISMO!'
          });
        }
        break;
      }

      case 'cosmic_nova':
      default: {
        effects?.spawnSpecialBurst(owner.x + facing * 42, owner.y - 62, specialColor, 16);
        this.items.push({
          kind: 'cosmic_nova',
          ownerSlot: owner.slot,
          facing,
          x: owner.x + facing * 52,
          y: owner.y - 62,
          vx: facing * 560,
          vy: 0,
          radius: 33,
          rotation: 0,
          damage: baseDamage,
          knockbackX: 500,
          knockbackY: -240,
          hitstun: 0.39,
          blockstun: 0.21,
          hitstop: 0.11,
          shake: 13,
          age: 0,
          life: 1.65,
          color: specialColor,
          hitWord: '¡NOVA!'
        });
        break;
      }
    }
  }

  getActiveThreatNear(fighter) {
    for (const item of this.items) {
      if (item.ownerSlot === fighter.slot || item.age < 0) continue;
      const dist = Math.hypot(item.x - fighter.x, item.y - (fighter.y - 45));
      if (dist < 220) return item;
    }
    return null;
  }

  update(dt, fighters, effects, audio) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i];
      p.age += dt;
      if (p.age < 0) continue;
      if (p.age >= p.life) {
        this.items.splice(i, 1);
        continue;
      }

      if (p.kind === 'sleepy_yarn') {
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 8) p.trail.shift();
        p.vy += 980 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.facing * 12 * dt;
        if (p.y + p.radius >= GROUND_Y) {
          p.y = GROUND_Y - p.radius;
          p.vy = -340;
          effects.spawnDust(p.x, GROUND_Y, 4);
        }
      } else if (p.kind === 'sonic_empress' || p.kind === 'velvet_scream') {
        p.x += p.vx * dt;
        p.radius += 28 * dt;
      } else if (p.kind === 'chancla_boom') {
        p.vy += 760 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.facing * 19 * dt;
        if (!p.bounced && p.y + p.radius >= GROUND_Y) {
          p.y = GROUND_Y - p.radius;
          p.vy = -350;
          p.bounced = true;
          effects.spawnDust(p.x, GROUND_Y, 5);
        }
      } else if (p.kind === 'mega_fish') {
        p.vy += 860 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.facing * 11 * dt;
        if (p.y + p.radius >= GROUND_Y) {
          effects.spawnSpecialBurst(p.x, GROUND_Y - 12, '#4cc9f0', 10);
          this.items.splice(i, 1);
          continue;
        }
      } else if (p.kind === 'sock_sprint') {
        p.vy += 820 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y + p.radius >= GROUND_Y) {
          p.y = GROUND_Y - p.radius;
          p.vy = -310;
        }
      } else if (p.kind === 'spice_spiral') {
        p.x += p.vx * dt;
        p.y = p.baseY + Math.sin(p.age * 16 + p.phase) * 34;
        p.rotation += p.facing * 14 * dt;
      } else if (p.kind === 'lunar_slash') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      } else if (p.kind === 'cosmic_nova') {
        p.x += p.vx * dt;
        p.rotation += 7 * dt;
      } else if (p.kind === 'kibble') {
        p.vy += 650 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += 7 * dt;
        if (p.y + p.radius >= GROUND_Y) {
          effects.spawnDust(p.x, GROUND_Y, 4);
          this.items.splice(i, 1);
          continue;
        }
      } else {
        p.x += p.vx * dt;
      }

      if (p.x < -140 || p.x > 1100) {
        this.items.splice(i, 1);
        continue;
      }

      const target = fighters.find((f) => f.slot !== p.ownerSlot && f.state !== 'ko');
      if (!target) continue;

      const box = target.getHurtbox();
      const closestX = Math.max(box.x, Math.min(p.x, box.x + box.w));
      const closestY = Math.max(box.y, Math.min(p.y, box.y + box.h));
      const dist = Math.hypot(p.x - closestX, p.y - closestY);

      if (dist <= p.radius) {
        const result = target.applyHit(p, p.facing);
        const owner = fighters.find((f) => f.slot === p.ownerSlot);
        if (owner && !result.blocked) owner.statsTracker.hitsLanded += 1;

        effects.spawnHitSparks(p.x, p.y, !result.blocked, result.blocked);
        effects.triggerHitstop(result.blocked ? 0.04 : p.hitstop);
        effects.triggerShake(result.blocked ? 4 : p.shake, 0.18);

        if (result.ko) {
          effects.spawnComicText('¡K.O.!', target.x, target.y - 110, '#ff4d6d', 1.35);
          audio.playKO();
        } else if (result.blocked) {
          effects.spawnComicText('¡BLOQ!', target.x, target.y - 95, '#4cc9f0', 0.95);
          audio.playBlock();
        } else {
          effects.spawnComicText(p.hitWord || '¡ZAS!', p.x, p.y - 25, '#ffd166', 1.15);
          audio.playHeavyHit();
        }

        this.items.splice(i, 1);
      }
    }
  }

  render(ctx) {
    for (const p of this.items) {
      if (p.age < 0) continue;
      ctx.save();

      if (p.kind === 'sleepy_yarn') {
        if (p.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(p.trail[0].x, p.trail[0].y);
          for (const pt of p.trail) ctx.lineTo(pt.x, pt.y);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 5;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#231538';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#fff9f0';
        ctx.lineWidth = 3;
        for (let a = -1; a <= 1; a++) {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.radius * 0.85, p.radius * 0.35, a * 0.7, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (p.kind === 'sonic_empress') {
        ctx.translate(p.x, p.y);
        ctx.scale(p.facing, 1);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-8, 0, p.radius, -0.9, 0.9);
        ctx.stroke();
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(-12, 0, p.radius * 0.72, -0.74, 0.74);
        ctx.stroke();
      } else if (p.kind === 'velvet_scream') {
        ctx.translate(p.x, p.y);
        ctx.scale(p.facing, 1);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(-10, -p.radius * 0.85);
        ctx.lineTo(14, 0);
        ctx.lineTo(-10, p.radius * 0.85);
        ctx.stroke();
        ctx.fillStyle = '#ffd166';
        ctx.font = '900 18px sans-serif';
        ctx.fillText('♪', -6, -p.radius * 0.55);
      } else if (p.kind === 'lunar_slash') {
        ctx.translate(p.x, p.y);
        ctx.scale(p.facing, 1);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(-8, 0, p.radius, -1.1, 1.1);
        ctx.quadraticCurveTo(4, 0, -8, -p.radius * 0.9);
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'rocket_claw') {
        ctx.translate(p.x, p.y);
        ctx.scale(p.facing, 1);
        // Rocket flame tail
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.moveTo(-10, -11);
        ctx.lineTo(-42 - Math.random() * 10, 0);
        ctx.lineTo(-10, 11);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        for (const dy of [-11, 0, 11]) {
          ctx.beginPath();
          ctx.arc(-4, dy, 20, -0.8, 0.8);
          ctx.stroke();
        }
      } else if (p.kind === 'chancla_boom') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#231538';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(-22, -11, 44, 22, 11);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-4, -10);
        ctx.lineTo(10, 0);
        ctx.lineTo(-4, 10);
        ctx.stroke();
      } else if (p.kind === 'fur_tornado') {
        ctx.translate(p.x, p.y);
        for (let k = 0; k < 4; k++) {
          const w = 44 - k * 7;
          const yy = -36 + k * 24;
          const wobble = Math.sin(p.age * 24 + k) * 7;
          ctx.fillStyle = k % 2 === 0 ? p.color : '#ffe8bd';
          ctx.strokeStyle = '#231538';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(wobble, yy, w, 13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (p.kind === 'mega_fish') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#231538';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(4, 0, 26, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.lineTo(-34, -13);
        ctx.lineTo(-34, 13);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(16, -4, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'sock_sprint') {
        ctx.translate(p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#231538';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 4, 11, 0, Math.PI * 2);
        ctx.arc(-9, -9, 4.5, 0, Math.PI * 2);
        ctx.arc(0, -12, 4.5, 0, Math.PI * 2);
        ctx.arc(9, -9, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'laser_beam') {
        ctx.translate(p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#231538';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-36, -8, 72, 16, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(-28, -3, 56, 6, 3);
        ctx.fill();
      } else if (p.kind === 'spice_spiral') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#231538';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.55, 0, Math.PI * 1.4);
        ctx.stroke();
      } else if (p.kind === 'shadow_blitz') {
        ctx.translate(p.x, p.y);
        ctx.scale(p.facing, 1);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-26, -18);
        ctx.lineTo(14, -8);
        ctx.lineTo(4, 0);
        ctx.lineTo(28, 8);
        ctx.lineTo(-14, 18);
        ctx.lineTo(-4, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'chili_fireball') {
        ctx.translate(p.x, p.y);
        ctx.scale(p.facing, 1);
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(-10, 0, p.radius * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#231538';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(4, 0, p.radius * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'seismic_pounce') {
        ctx.translate(p.x, GROUND_Y);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#231538';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-24, 0);
        ctx.lineTo(-10, -p.pillarHeight);
        ctx.lineTo(4, -p.pillarHeight * 0.72);
        ctx.lineTo(16, -p.pillarHeight * 0.9);
        ctx.lineTo(26, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'cosmic_nova') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const ang = (k * Math.PI) / 4;
          const r = k % 2 === 0 ? p.radius * 1.15 : p.radius * 0.48;
          if (k === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
          else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'kibble') {
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath();
        ctx.ellipse(p.x, GROUND_Y + 4, 14, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = '#c97b36';
        ctx.strokeStyle = '#231538';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(-16, -12, 32, 24, 9);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f2b872';
        ctx.beginPath();
        ctx.arc(-5, -3, 3.5, 0, Math.PI * 2);
        ctx.arc(6, 3, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }
}
