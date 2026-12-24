/**
 * Visual impact juice: particles, floating comic texts, hitstop, and screen shake.
 */
export class EffectsManager {
  constructor() {
    this.particles = [];
    this.popups = [];
    this.slashArcs = [];
    this.shakeTime = 0;
    this.shakeDuration = 0.001;
    this.shakeMagnitude = 0;
    this.hitstopTimer = 0;
    this.flashAlpha = 0;
    this.flashColor = '#ffffff';
  }

  reset() {
    this.particles = [];
    this.popups = [];
    this.slashArcs = [];
    this.shakeTime = 0;
    this.shakeMagnitude = 0;
    this.hitstopTimer = 0;
    this.flashAlpha = 0;
  }

  triggerHitstop(seconds) {
    this.hitstopTimer = Math.max(this.hitstopTimer, seconds);
  }

  triggerShake(magnitude, duration = 0.16) {
    this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
    this.shakeDuration = Math.max(duration, 0.05);
    this.shakeTime = this.shakeDuration;
  }

  triggerFlash(color = '#ffffff', alpha = 0.35) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  spawnComicText(text, x, y, color = '#ffd166', scale = 1.0) {
    this.popups.push({
      text,
      x,
      y,
      vy: -85,
      age: 0,
      life: 0.68,
      color,
      scale,
      rotation: (Math.random() - 0.5) * 0.28
    });
  }

  spawnSlashArc(x, y, facing, color = '#ffffff', radius = 44) {
    this.slashArcs.push({
      x,
      y,
      facing,
      color,
      radius,
      age: 0,
      life: 0.17
    });
  }

  spawnHitSparks(x, y, heavy = false, blocked = false) {
    const count = blocked ? 8 : heavy ? 18 : 11;
    const palette = blocked
      ? ['#4cc9f0', '#90e0ef', '#ffffff']
      : heavy
        ? ['#ffd166', '#ff4d6d', '#ff8a3d', '#ffffff']
        : ['#ffd166', '#ffffff', '#ff9f1c'];

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (heavy ? 180 : 120) + Math.random() * (heavy ? 240 : 150);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: (heavy ? 5 : 3.5) + Math.random() * 4.5,
        color: palette[i % palette.length],
        age: 0,
        life: 0.26 + Math.random() * 0.2,
        gravity: 520,
        shape: blocked ? 'ring' : i % 3 === 0 ? 'star' : 'circle'
      });
    }
  }

  spawnSpecialBurst(x, y, color = '#ffd166', count = 14) {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 14,
      color,
      age: 0,
      life: 0.28,
      gravity: 0,
      shape: 'ring'
    });
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.2;
      const speed = 130 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 4 + Math.random() * 4,
        color: i % 2 === 0 ? color : '#ffffff',
        age: 0,
        life: 0.28 + Math.random() * 0.16,
        gravity: 160,
        shape: i % 3 === 0 ? 'star' : 'circle'
      });
    }
  }

  spawnDust(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 32,
        y: y - Math.random() * 6,
        vx: (Math.random() - 0.5) * 110,
        vy: -25 - Math.random() * 45,
        size: 6 + Math.random() * 6,
        color: 'rgba(255, 244, 224, 0.72)',
        age: 0,
        life: 0.32 + Math.random() * 0.16,
        gravity: -15,
        shape: 'circle'
      });
    }
  }

  spawnConfetti(x, y, count = 28) {
    const colors = ['#ffd166', '#ff4d6d', '#4cc9f0', '#52d681', '#ff8a3d'];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 260,
        y: y - Math.random() * 90,
        vx: (Math.random() - 0.5) * 260,
        vy: -160 - Math.random() * 200,
        size: 5 + Math.random() * 5,
        color: colors[i % colors.length],
        age: 0,
        life: 1.1 + Math.random() * 0.7,
        gravity: 380,
        shape: 'rect'
      });
    }
  }

  update(dt) {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.9);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.slashArcs.length - 1; i >= 0; i--) {
      const arc = this.slashArcs[i];
      arc.age += dt;
      if (arc.age >= arc.life) {
        this.slashArcs.splice(i, 1);
      }
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.age += dt;
      if (pop.age >= pop.life) {
        this.popups.splice(i, 1);
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= 0.94;
    }
  }

  getShakeOffset() {
    if (this.shakeTime <= 0) return { x: 0, y: 0 };
    const ratio = this.shakeTime / this.shakeDuration;
    const amp = this.shakeMagnitude * ratio;
    return {
      x: (Math.random() * 2 - 1) * amp,
      y: (Math.random() * 2 - 1) * amp
    };
  }

  render(ctx) {
    // Claw slash arcs
    for (const arc of this.slashArcs) {
      const t = arc.age / arc.life;
      ctx.save();
      ctx.translate(arc.x, arc.y);
      ctx.scale(arc.facing, 1);
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = 6 * (1 - t * 0.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, arc.radius * (0.85 + t * 0.25), -0.95, 0.85);
      ctx.stroke();
      ctx.lineWidth = 3 * (1 - t * 0.5);
      ctx.beginPath();
      ctx.arc(-6, 4, arc.radius * 0.72, -0.75, 0.65);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.age / p.life);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;

      if (p.shape === 'ring') {
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 + (p.age / p.life) * 1.4), 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === 'rect') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.age * 8);
        ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
      } else if (p.shape === 'star') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.age * 5);
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const ang = (k * Math.PI) / 2;
          ctx.lineTo(Math.cos(ang) * p.size * 1.4, Math.sin(ang) * p.size * 1.4);
          ctx.lineTo(Math.cos(ang + Math.PI / 4) * p.size * 0.5, Math.sin(ang + Math.PI / 4) * p.size * 0.5);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating comic texts ("¡ZAS!", "¡PAW!", "¡BLOQ!")
    for (const pop of this.popups) {
      const t = pop.age / pop.life;
      const popScale = t < 0.18 ? 0.6 + (t / 0.18) * 0.55 : 1.15 - (t - 0.18) * 0.25;
      const alpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;

      ctx.save();
      ctx.translate(pop.x, pop.y);
      ctx.rotate(pop.rotation);
      ctx.scale(pop.scale * popScale, pop.scale * popScale);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = '900 28px "Fredoka", "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#231538';
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }
  }

  renderScreenFlash(ctx, width, height) {
    if (this.flashAlpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = this.flashAlpha;
    ctx.fillStyle = this.flashColor;
    ctx.fillRect(-300, -100, width + 600, height + 200);
    ctx.restore();
  }
}
