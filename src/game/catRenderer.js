/**
 * Procedural Cartoon Cat Renderer (completely decoupled from simulation logic).
 * Supports 16 unique cats: Boss aura & crown (Mónica), extra fluffy tails (Simba),
 * cow-spot patterns (Chanclita), calico, siamese, tuxedo, and varied accessories.
 */

function resolvePalette(cat, isAltPalette) {
  const app = cat.appearance;
  if (!isAltPalette || !app.altPalette) {
    return app;
  }
  return {
    ...app,
    ...app.altPalette
  };
}

function drawRoundedLimb(ctx, x1, y1, x2, y2, thickness, fill, outline = '#231538') {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = outline;
  ctx.lineWidth = thickness + 6;
  ctx.stroke();

  ctx.strokeStyle = fill;
  ctx.lineWidth = thickness;
  ctx.stroke();
  ctx.restore();
}

function drawTail(ctx, pal, bodyW, tailWag, isFluffy) {
  ctx.save();
  const startX = -bodyW * 0.36;
  const startY = -24;
  const cp1x = -bodyW * 0.95;
  const cp1y = -30 + tailWag;
  const cp2x = -bodyW * 1.15;
  const cp2y = -68 - tailWag * 0.6;
  const endX = -bodyW * (isFluffy ? 0.78 : 0.72);
  const endY = (isFluffy ? -84 : -78) + tailWag * 0.4;

  if (isFluffy) {
    // Extra fluffy animated plume tail (Simba & fluffy cats)
    const steps = 6;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      const px =
        u * u * u * startX +
        3 * u * u * t * cp1x +
        3 * u * t * t * cp2x +
        t * t * t * endX;
      const py =
        u * u * u * startY +
        3 * u * u * t * cp1y +
        3 * u * t * t * cp2y +
        t * t * t * endY;
      pts.push({ x: px, y: py, r: 9 + Math.sin(t * Math.PI) * 8 + t * 4 });
    }

    // Dark cartoon outline puffs
    ctx.fillStyle = '#231538';
    for (const pt of pts) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r + 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Main fur puffs
    ctx.fillStyle = pal.furPrimary;
    for (const pt of pts) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft cream tip & secondary tuft accents
    const tip = pts[pts.length - 1];
    ctx.fillStyle = pal.belly;
    ctx.beginPath();
    ctx.arc(tip.x + 2, tip.y - 2, tip.r * 0.72, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 17;
    ctx.stroke();
    ctx.strokeStyle = pal.furPrimary;
    ctx.lineWidth = 11;
    ctx.stroke();

    if (pal.stripePattern === 'cow') {
      ctx.strokeStyle = pal.furSecondary;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(cp2x * 0.92, cp2y * 0.95);
      ctx.lineTo(endX, endY);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawTorsoPattern(ctx, pal, bodyW, bodyH) {
  if (pal.stripePattern === 'cow') {
    // Organic black-and-white cow spots for Chanclita
    ctx.save();
    ctx.fillStyle = pal.furSecondary;
    ctx.beginPath();
    ctx.ellipse(-bodyW * 0.16, -48, 12, 10, -0.3, 0, Math.PI * 2);
    ctx.ellipse(bodyW * 0.14, -27, 10, 8, 0.4, 0, Math.PI * 2);
    ctx.ellipse(-bodyW * 0.04, -30, 7, 6, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (pal.stripePattern === 'calico') {
    ctx.save();
    ctx.fillStyle = pal.furSecondary;
    ctx.beginPath();
    ctx.ellipse(-bodyW * 0.15, -49, 11, 9, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.patchColor || '#5c3a21';
    ctx.beginPath();
    ctx.ellipse(bodyW * 0.14, -28, 9, 8, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (pal.stripePattern === 'tabby') {
    ctx.save();
    ctx.strokeStyle = pal.furSecondary;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    for (const sy of [-48, -39, -30]) {
      ctx.beginPath();
      ctx.moveTo(-bodyW * 0.36, sy);
      ctx.lineTo(-bodyW * 0.16, sy + 2);
      ctx.stroke();
    }
    ctx.restore();
  } else if (pal.stripePattern === 'siamese') {
    ctx.save();
    ctx.fillStyle = pal.furSecondary;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.ellipse(-4, -38, bodyW * 0.36, bodyH * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawHeadPattern(ctx, pal, headY, headR) {
  if (pal.stripePattern === 'tabby') {
    ctx.strokeStyle = pal.furSecondary;
    ctx.lineWidth = 3.1;
    ctx.lineCap = 'round';
    for (const sx of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.moveTo(sx, headY - headR * 0.85);
      ctx.lineTo(sx, headY - headR * 0.52);
      ctx.stroke();
    }
  } else if (pal.stripePattern === 'cow') {
    ctx.save();
    ctx.fillStyle = pal.furSecondary;
    ctx.beginPath();
    ctx.ellipse(-headR * 0.35, headY - headR * 0.35, headR * 0.44, headR * 0.34, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(headR * 0.46, headY - headR * 0.08, headR * 0.28, headR * 0.24, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (pal.stripePattern === 'calico') {
    ctx.save();
    ctx.fillStyle = pal.furSecondary;
    ctx.beginPath();
    ctx.ellipse(-headR * 0.42, headY - headR * 0.34, headR * 0.4, headR * 0.32, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.patchColor || '#5c3a21';
    ctx.beginPath();
    ctx.ellipse(headR * 0.46, headY - headR * 0.38, headR * 0.34, headR * 0.26, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (pal.stripePattern === 'siamese') {
    ctx.save();
    ctx.fillStyle = pal.furSecondary;
    ctx.beginPath();
    ctx.ellipse(headR * 0.14, headY + 4, headR * 0.58, headR * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawAccessory(ctx, pal, headY, headR, time) {
  if (pal.accessory === 'bandana') {
    ctx.save();
    ctx.fillStyle = pal.accessoryColor;
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-headR * 0.92, headY - headR * 0.45, headR * 1.84, 11, 5);
    ctx.fill();
    ctx.stroke();
    const wave = Math.sin(time * 9) * 4;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.85, headY - headR * 0.35);
    ctx.lineTo(-headR * 1.35, headY - headR * 0.45 + wave);
    ctx.lineTo(-headR * 1.25, headY - headR * 0.12 + wave * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (pal.accessory === 'bow') {
    ctx.save();
    ctx.translate(headR * 0.56, headY - headR * 0.78);
    ctx.rotate(-0.2);
    ctx.fillStyle = pal.accessoryColor;
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-13, -8);
    ctx.lineTo(-11, 8);
    ctx.closePath();
    ctx.moveTo(0, 0);
    ctx.lineTo(13, -8);
    ctx.lineTo(11, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (pal.accessory === 'crown' || pal.accessory === 'boss_crown') {
    const isBossCrown = pal.accessory === 'boss_crown';
    ctx.save();
    ctx.translate(0, headY - headR * (isBossCrown ? 1.02 : 0.95));
    if (isBossCrown) ctx.scale(1.18, 1.18);
    ctx.fillStyle = pal.accessoryColor;
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-18, 7);
    ctx.lineTo(-22, -16);
    ctx.lineTo(-8, -3);
    ctx.lineTo(0, -21);
    ctx.lineTo(8, -3);
    ctx.lineTo(22, -16);
    ctx.lineTo(18, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isBossCrown ? '#ff006e' : '#ff4d6d';
    ctx.beginPath();
    ctx.arc(0, -2, 4, 0, Math.PI * 2);
    ctx.fill();
    if (isBossCrown) {
      ctx.fillStyle = '#4cc9f0';
      ctx.beginPath();
      ctx.arc(-11, 0, 2.7, 0, Math.PI * 2);
      ctx.arc(11, 0, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (pal.accessory === 'tophat') {
    ctx.save();
    ctx.translate(-2, headY - headR * 0.95);
    ctx.fillStyle = pal.accessoryColor;
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-22, 0, 44, 7, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-14, -22, 28, 23, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-13, -6, 26, 4);
    ctx.restore();
  } else if (pal.accessory === 'glasses') {
    ctx.save();
    ctx.fillStyle = '#14111f';
    ctx.strokeStyle = pal.accessoryColor || '#ff2a55';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-headR * 0.45, headY - 11, 17, 13, 4);
    ctx.roundRect(headR * 0.14, headY - 11, 17, 13, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(headR * 0.14 - 4, headY - 5);
    ctx.lineTo(headR * 0.14, headY - 5);
    ctx.stroke();
    ctx.restore();
  } else if (pal.accessory === 'bell') {
    ctx.save();
    ctx.fillStyle = pal.accessoryColor;
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-18, headY + headR * 0.78, 36, 7, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(4, headY + headR * 1.02, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (pal.accessory === 'scarf') {
    ctx.save();
    ctx.fillStyle = pal.accessoryColor;
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-21, headY + headR * 0.72, 42, 11, 5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-14, headY + headR * 0.92, 11, 16, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (pal.accessory === 'halo') {
    ctx.save();
    ctx.strokeStyle = pal.accessoryColor || '#ffd166';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(0, headY - headR * 1.35 + Math.sin(time * 4) * 2, 19, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawFace(ctx, pal, expression, headY, headR) {
  // Muzzle (siamese keeps chocolate muzzle, others use belly cream)
  ctx.fillStyle = pal.stripePattern === 'siamese' ? pal.furSecondary : pal.belly;
  ctx.beginPath();
  ctx.ellipse(headR * 0.16, headY + 8, headR * 0.48, headR * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  const eyeLeftX = -headR * 0.18;
  const eyeRightX = headR * 0.45;
  const eyeY = headY - 3;

  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';

  for (const ex of [eyeLeftX, eyeRightX]) {
    if (expression === 'hurt' || expression === 'block') {
      ctx.beginPath();
      if (ex < 0) {
        ctx.moveTo(ex - 5, eyeY - 4);
        ctx.lineTo(ex + 4, eyeY);
        ctx.lineTo(ex - 5, eyeY + 4);
      } else {
        ctx.moveTo(ex + 5, eyeY - 4);
        ctx.lineTo(ex - 4, eyeY);
        ctx.lineTo(ex + 5, eyeY + 4);
      }
      ctx.stroke();
    } else if (expression === 'ko') {
      ctx.beginPath();
      ctx.moveTo(ex - 4.5, eyeY - 4.5);
      ctx.lineTo(ex + 4.5, eyeY + 4.5);
      ctx.moveTo(ex + 4.5, eyeY - 4.5);
      ctx.lineTo(ex - 4.5, eyeY + 4.5);
      ctx.stroke();
    } else if (expression === 'happy') {
      ctx.beginPath();
      ctx.arc(ex, eyeY + 2, 5.5, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else if (expression === 'sleep') {
      ctx.beginPath();
      ctx.arc(ex, eyeY - 1, 5.5, Math.PI * 0.12, Math.PI * 0.88);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 6.2, 7.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pal.eyeColor;
      ctx.beginPath();
      ctx.arc(ex + 1.2, eyeY, 3.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1b1429';
      ctx.beginPath();
      ctx.ellipse(ex + 1.4, eyeY, 1.8, 3.1, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 0.8, eyeY - 2.3, 1.7, 0, Math.PI * 2);
      ctx.fill();

      if (expression === 'fierce' || pal.bossAura) {
        ctx.beginPath();
        if (ex < 0) {
          ctx.moveTo(ex - 7, eyeY - 9);
          ctx.lineTo(ex + 6, eyeY - 5);
        } else {
          ctx.moveTo(ex - 6, eyeY - 5);
          ctx.lineTo(ex + 7, eyeY - 9);
        }
        ctx.stroke();
      }
    }
  }

  // Nose
  ctx.fillStyle = pal.noseColor;
  ctx.beginPath();
  ctx.moveTo(headR * 0.14 - 4.5, headY + 4);
  ctx.lineTo(headR * 0.14 + 4.5, headY + 4);
  ctx.lineTo(headR * 0.14, headY + 9.5);
  ctx.closePath();
  ctx.fill();

  // Mustache (Don Bigotes)
  if (pal.mustache) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 2.5;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(headR * 0.14, headY + 10);
      ctx.quadraticCurveTo(headR * 0.14 + dir * 13, headY + 7, headR * 0.14 + dir * 21, headY + 13);
      ctx.quadraticCurveTo(headR * 0.14 + dir * 12, headY + 18, headR * 0.14, headY + 13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Mouth
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 2.5;
  const mx = headR * 0.14;
  const my = headY + 12;
  if (expression === 'hurt' || expression === 'fierce') {
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.ellipse(mx, my + 2, 6, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'ko') {
    ctx.beginPath();
    ctx.moveTo(mx - 6, my + 2);
    ctx.quadraticCurveTo(mx, my - 2, mx + 6, my + 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(mx - 3.5, my, 3.5, 0, Math.PI);
    ctx.arc(mx + 3.5, my, 3.5, 0, Math.PI);
    ctx.stroke();
  }

  // Whiskers
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(35, 21, 56, 0.72)';
  ctx.beginPath();
  ctx.moveTo(-headR * 0.35, headY + 5);
  ctx.lineTo(-headR * 0.92, headY + 2);
  ctx.moveTo(-headR * 0.35, headY + 10);
  ctx.lineTo(-headR * 0.9, headY + 12);
  ctx.moveTo(headR * 0.62, headY + 5);
  ctx.lineTo(headR * 1.1, headY + 2);
  ctx.moveTo(headR * 0.62, headY + 10);
  ctx.lineTo(headR * 1.08, headY + 12);
  ctx.stroke();
}

export function drawCat(ctx, fighter, time = 0) {
  const pal = resolvePalette(fighter.cat, fighter.isAltPalette);
  const scale = fighter.scale;
  const expression = fighter.getExpression();

  const bodyW = pal.bodyWidth;
  const bodyH = pal.bodyHeight;
  const isWalking = fighter.state === 'walk';
  const isAir = !fighter.grounded;
  const isAttack =
    fighter.state === 'attack_light' ||
    fighter.state === 'attack_heavy' ||
    fighter.state === 'attack_special';

  const walkCycle = isWalking ? Math.sin(fighter.animTime * 15) : 0;
  const idleBob = fighter.state === 'idle' ? Math.sin(fighter.animTime * 5) * 2.5 : 0;

  let punchExtend = 0;
  if (isAttack && fighter.currentAttack) {
    const spec = fighter.currentAttack;
    const t = fighter.stateTimer;
    if (t < spec.startup) {
      punchExtend = -0.35 * (t / spec.startup);
    } else if (t < spec.startup + spec.active) {
      punchExtend = 1.0;
    } else {
      const rec = (t - spec.startup - spec.active) / Math.max(0.01, spec.recovery);
      punchExtend = Math.max(0, 1 - rec);
    }
  }

  ctx.save();
  ctx.translate(fighter.x, fighter.y);

  // Ground shadow
  const airRatio = Math.max(0.35, 1 - (435 - fighter.y) / 360);
  ctx.save();
  ctx.fillStyle = 'rgba(18, 10, 30, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 435 - fighter.y + 4, 34 * scale * airRatio, 10 * scale * airRatio, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Boss Final Royal Aura (Mónica)
  if ((pal.bossAura || fighter.cat.isBoss) && fighter.state !== 'ko') {
    const pulse = 1 + Math.sin(time * 6) * 0.08;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 77, 109, 0.14)';
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.85)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, -52 * scale, 48 * scale * pulse, 64 * scale * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      const ang = time * 2.8 + (i * Math.PI) / 2;
      const sx = Math.cos(ang) * 46 * scale;
      const sy = -54 * scale + Math.sin(ang) * 58 * scale;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Golden 100% Special aura
  if (fighter.energy >= 100 && fighter.state !== 'ko') {
    const pulse = 1 + Math.sin(time * 8) * 0.08;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.78)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, -48 * scale, 42 * scale * pulse, 56 * scale * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.scale(fighter.facing * scale, scale);

  let tilt = 0;
  if (fighter.state === 'hitstun') tilt = -0.22;
  else if (fighter.state === 'ko') tilt = -1.25;
  else if (isAttack && punchExtend > 0) tilt = fighter.state === 'attack_heavy' ? 0.2 : 0.1;
  else if (isWalking) tilt = 0.05;

  const koDrop = fighter.state === 'ko' ? -18 : 0;
  ctx.translate(0, koDrop + idleBob);
  ctx.rotate(tilt);

  if (fighter.flashTimer > 0 && Math.floor(fighter.flashTimer * 40) % 2 === 0) {
    ctx.filter = 'brightness(1.85)';
  }

  // Animated tail (extra fluffy for Simba & fluffy cats)
  const tailWag = Math.sin(fighter.animTime * (isWalking ? 11 : 5)) * 11;
  drawTail(ctx, pal, bodyW, tailWag, pal.tailStyle === 'fluffy');

  const sockColor =
    pal.stripePattern === 'tuxedo' || pal.stripePattern === 'siamese'
      ? pal.stripePattern === 'tuxedo'
        ? pal.belly
        : pal.furSecondary
      : pal.furSecondary;

  // Back leg & arm
  const legSwing = isAir ? 10 : walkCycle * 13;
  drawRoundedLimb(ctx, -11, -24, -14 - legSwing, -3, 12, sockColor);
  drawRoundedLimb(ctx, -8, -48, -22 - walkCycle * 7, -34, 11, pal.furSecondary);

  // Flowing Cape (Boss Mónica, Don Bigotes)
  if (pal.capeColor) {
    ctx.save();
    const capeWave = Math.sin(fighter.animTime * 7) * 5;
    ctx.fillStyle = pal.capeColor;
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-16, -62);
    ctx.quadraticCurveTo(-46, -34 + capeWave, -40, -6 + capeWave * 0.6);
    ctx.lineTo(-10, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (pal.capeTrim) {
      ctx.strokeStyle = pal.capeTrim;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-39, -7 + capeWave * 0.6);
      ctx.lineTo(-12, -14);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Torso
  ctx.fillStyle = pal.furPrimary;
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.ellipse(0, -40, bodyW * 0.46, bodyH * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawTorsoPattern(ctx, pal, bodyW, bodyH);

  // Belly patch
  ctx.fillStyle = pal.belly;
  ctx.beginPath();
  ctx.ellipse(7, -38, bodyW * 0.27, bodyH * 0.27, 0, 0, Math.PI * 2);
  ctx.fill();

  // Fluffy lion-like chest ruff (Simba)
  if (pal.fluffyMane) {
    ctx.save();
    ctx.fillStyle = pal.belly;
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 2.5;
    for (const [mx, my, mr] of [
      [-10, -56, 8],
      [2, -52, 9],
      [14, -55, 8]
    ]) {
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Front leg
  const frontLegColor =
    pal.stripePattern === 'tuxedo'
      ? pal.belly
      : pal.stripePattern === 'siamese'
        ? pal.furSecondary
        : pal.furPrimary;
  drawRoundedLimb(ctx, 11, -22, 14 + legSwing, -3, 12, frontLegColor);

  // Head
  const headY = -74;
  const headR = 27;
  const earTwitch = Math.sin(fighter.animTime * 4) * 1.5;

  // Ears
  for (const dir of [-1, 1]) {
    const earColor =
      pal.stripePattern === 'siamese'
        ? pal.furSecondary
        : pal.stripePattern === 'cow' && dir < 0
          ? pal.furSecondary
          : pal.furPrimary;

    ctx.fillStyle = earColor;
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(dir * 6, headY - headR * 0.72);
    ctx.lineTo(dir * (22 + earTwitch * dir), headY - headR * 1.38);
    ctx.lineTo(dir * 25, headY - headR * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.earInner;
    ctx.beginPath();
    ctx.moveTo(dir * 10, headY - headR * 0.72);
    ctx.lineTo(dir * (20 + earTwitch * dir), headY - headR * 1.18);
    ctx.lineTo(dir * 22, headY - headR * 0.56);
    ctx.closePath();
    ctx.fill();
  }

  // Head circle
  ctx.fillStyle = pal.furPrimary;
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.ellipse(0, headY, headR * 1.06, headR * 0.94, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawHeadPattern(ctx, pal, headY, headR);
  drawFace(ctx, pal, expression, headY, headR);
  drawAccessory(ctx, pal, headY, headR, fighter.animTime);

  // Front paw / attack punch
  if (fighter.isBlocking || fighter.state === 'blockstun') {
    drawRoundedLimb(ctx, 10, -45, 25, -62, 12, frontLegColor);
    ctx.save();
    ctx.strokeStyle = '#4cc9f0';
    ctx.fillStyle = 'rgba(76, 201, 240, 0.22)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(28, -50, 26, -1.15, 1.15);
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  } else {
    const reach = punchExtend > 0 ? 18 + punchExtend * (fighter.state === 'attack_heavy' ? 40 : 28) : 18 + walkCycle * 6;
    const pawY = punchExtend > 0 ? -50 : -36;
    drawRoundedLimb(ctx, 10, -46, reach, pawY, 12, frontLegColor);

    if (punchExtend > 0.4) {
      ctx.fillStyle = pal.belly;
      ctx.strokeStyle = '#231538';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(reach + 4, pawY, fighter.state === 'attack_heavy' ? 11 : 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Orbiting dizzy stars when knocked out
  if (fighter.state === 'ko') {
    for (let i = 0; i < 3; i++) {
      const ang = time * 5 + (i * Math.PI * 2) / 3;
      const sx = Math.cos(ang) * 24;
      const sy = headY - 30 + Math.sin(ang) * 7;
      ctx.fillStyle = '#ffd166';
      ctx.strokeStyle = '#231538';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Draws a crisp portrait bust of a cat onto a UI <canvas> element.
 */
export function drawCatPortrait(canvas, catData, isAltPalette = false, expression = 'normal') {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
  const w = canvas.clientWidth || canvas.width || 96;
  const h = canvas.clientHeight || canvas.height || 96;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  const pal = resolvePalette(catData, isAltPalette);
  const cx = w * 0.5;
  const cy = h * 0.63;
  const headR = Math.min(w, h) * 0.28;

  ctx.translate(cx, cy);

  if (pal.bossAura || catData.isBoss) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 77, 109, 0.2)';
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -headR * 0.15, headR * 1.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Ears
  for (const dir of [-1, 1]) {
    const earColor =
      pal.stripePattern === 'siamese'
        ? pal.furSecondary
        : pal.stripePattern === 'cow' && dir < 0
          ? pal.furSecondary
          : pal.furPrimary;
    ctx.fillStyle = earColor;
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(dir * headR * 0.2, -headR * 0.7);
    ctx.lineTo(dir * headR * 0.85, -headR * 1.42);
    ctx.lineTo(dir * headR * 0.94, -headR * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.earInner;
    ctx.beginPath();
    ctx.moveTo(dir * headR * 0.34, -headR * 0.72);
    ctx.lineTo(dir * headR * 0.76, -headR * 1.2);
    ctx.lineTo(dir * headR * 0.82, -headR * 0.54);
    ctx.closePath();
    ctx.fill();
  }

  // Head
  ctx.fillStyle = pal.furPrimary;
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, headR * 1.06, headR * 0.94, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawHeadPattern(ctx, pal, 0, headR);
  drawFace(ctx, pal, expression, 0, headR);
  drawAccessory(ctx, pal, 0, headR, 0.4);
  ctx.restore();
}
