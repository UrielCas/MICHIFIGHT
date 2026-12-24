/**
 * Dedicated Quadruped (4-Paw) Pet Renderer for Mi Michi mode.
 * Completely separate from the bipedal fighting renderer in catRenderer.js.
 *
 * Poses supported:
 *  - 'walk': Horizontal quadruped profile with 4 alternating legs
 *  - 'idle': Relaxed standing on all 4 paws with tail wag & blinking
 *  - 'sit_pet': Cute upright seated posture with happy closed ^ ^ eyes
 *  - 'eat': Quadruped leaning forward toward food bowl
 *  - 'sleep': Curled into a cozy sleeping ball on the bed
 */

function drawPawLeg(ctx, x1, y1, x2, y2, thickness, color, pawTipColor) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = thickness + 5.5;
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = thickness;
  ctx.stroke();

  // Cute round paw pad at bottom
  ctx.fillStyle = pawTipColor;
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(x2 + 2.5, y2 + 1, thickness * 0.68, thickness * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawQuadrupedTail(ctx, pal, startX, startY, time, isWalking) {
  const wag = Math.sin(time * (isWalking ? 8.5 : 4.2)) * 10;
  const cp1x = startX - 24;
  const cp1y = startY - 12 + wag * 0.4;
  const cp2x = startX - 36;
  const cp2y = startY - 46 - wag * 0.5;
  const endX = startX - 18;
  const endY = startY - 56 + wag * 0.5;

  ctx.save();
  if (pal.tailStyle === 'fluffy') {
    // Extra fluffy multi-tuft plume tail (Simba & Mónica)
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
      pts.push({ x: px, y: py, r: 8.5 + Math.sin(t * Math.PI) * 7.5 + t * 3.5 });
    }

    ctx.fillStyle = '#231538';
    for (const pt of pts) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r + 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = pal.furPrimary;
    for (const pt of pts) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    const tip = pts[pts.length - 1];
    ctx.fillStyle = pal.belly;
    ctx.beginPath();
    ctx.arc(tip.x + 2, tip.y - 2, tip.r * 0.7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 16;
    ctx.stroke();
    ctx.strokeStyle = pal.furPrimary;
    ctx.lineWidth = 10.5;
    ctx.stroke();

    if (pal.stripePattern === 'cow') {
      ctx.strokeStyle = pal.furSecondary;
      ctx.lineWidth = 9.5;
      ctx.beginPath();
      ctx.moveTo(cp2x * 0.96, cp2y * 0.96);
      ctx.lineTo(endX, endY);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHeadAndFace(ctx, pal, headX, headY, headR, expression, time) {
  ctx.save();
  ctx.translate(headX, headY);

  // Ears
  for (const dir of [-1, 1]) {
    const earColor = pal.stripePattern === 'cow' && dir < 0 ? pal.furSecondary : pal.furPrimary;
    ctx.fillStyle = earColor;
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(dir * 5, -headR * 0.7);
    ctx.lineTo(dir * 20, -headR * 1.35);
    ctx.lineTo(dir * 23, -headR * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.earInner;
    ctx.beginPath();
    ctx.moveTo(dir * 9, -headR * 0.72);
    ctx.lineTo(dir * 18, -headR * 1.15);
    ctx.lineTo(dir * 20, -headR * 0.54);
    ctx.closePath();
    ctx.fill();
  }

  // Head
  ctx.fillStyle = pal.furPrimary;
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, headR * 1.06, headR * 0.94, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head fur patterns
  if (pal.stripePattern === 'tabby') {
    ctx.strokeStyle = pal.furSecondary;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    for (const sx of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.moveTo(sx, -headR * 0.84);
      ctx.lineTo(sx, -headR * 0.52);
      ctx.stroke();
    }
  } else if (pal.stripePattern === 'cow') {
    ctx.fillStyle = pal.furSecondary;
    ctx.beginPath();
    ctx.ellipse(-headR * 0.34, -headR * 0.34, headR * 0.42, headR * 0.32, -0.35, 0, Math.PI * 2);
    ctx.ellipse(headR * 0.46, -headR * 0.08, headR * 0.27, headR * 0.22, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Muzzle
  ctx.fillStyle = pal.belly;
  ctx.beginPath();
  ctx.ellipse(headR * 0.22, 7, headR * 0.46, headR * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  const eyesX = [-headR * 0.14, headR * 0.46];
  const eyeY = -3;
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';

  for (const ex of eyesX) {
    if (expression === 'happy') {
      ctx.beginPath();
      ctx.arc(ex, eyeY + 2, 5.2, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else if (expression === 'sleep') {
      ctx.beginPath();
      ctx.arc(ex, eyeY - 1, 5.2, Math.PI * 0.12, Math.PI * 0.88);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 5.8, 6.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pal.eyeColor;
      ctx.beginPath();
      ctx.arc(ex + 1.2, eyeY, 3.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1b1429';
      ctx.beginPath();
      ctx.ellipse(ex + 1.4, eyeY, 1.7, 2.9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 0.7, eyeY - 2.2, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Nose & ":3" smile
  ctx.fillStyle = pal.noseColor;
  ctx.beginPath();
  ctx.moveTo(headR * 0.22 - 4, 3.5);
  ctx.lineTo(headR * 0.22 + 4, 3.5);
  ctx.lineTo(headR * 0.22, 8.5);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.arc(headR * 0.22 - 3.2, 10.5, 3.2, 0, Math.PI);
  ctx.arc(headR * 0.22 + 3.2, 10.5, 3.2, 0, Math.PI);
  ctx.stroke();

  // Whiskers
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = 'rgba(35, 21, 56, 0.7)';
  ctx.beginPath();
  ctx.moveTo(-headR * 0.3, 4);
  ctx.lineTo(-headR * 0.88, 1);
  ctx.moveTo(-headR * 0.3, 9);
  ctx.lineTo(-headR * 0.85, 11);
  ctx.moveTo(headR * 0.66, 4);
  ctx.lineTo(headR * 1.12, 1);
  ctx.moveTo(headR * 0.66, 9);
  ctx.lineTo(headR * 1.1, 11);
  ctx.stroke();

  // Accessories matching each of the 5 cats
  if (pal.accessory === 'bandana') {
    ctx.fillStyle = pal.accessoryColor;
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-headR * 0.9, -headR * 0.45, headR * 1.8, 10, 5);
    ctx.fill();
    ctx.stroke();
  } else if (pal.accessory === 'boss_crown') {
    ctx.save();
    ctx.translate(0, -headR * 0.98);
    ctx.fillStyle = pal.accessoryColor;
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-16, 6);
    ctx.lineTo(-20, -14);
    ctx.lineTo(-7, -2);
    ctx.lineTo(0, -18);
    ctx.lineTo(7, -2);
    ctx.lineTo(20, -14);
    ctx.lineTo(16, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff006e';
    ctx.beginPath();
    ctx.arc(0, -1, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (pal.accessory === 'bell') {
    ctx.fillStyle = pal.accessoryColor;
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-16, headR * 0.76, 32, 6.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(6, headR * 0.98, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (pal.accessory === 'scarf') {
    ctx.fillStyle = pal.accessoryColor;
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-19, headR * 0.7, 38, 10, 5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-12, headR * 0.9, 10, 14 + Math.sin(time * 4) * 1.5, 4);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawCurledSleepPose(ctx, pal, time) {
  const breathe = Math.sin(time * 2.2) * 2;

  // Soft shadow on bed
  ctx.fillStyle = 'rgba(18, 10, 30, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 48, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wrapped tail curled around sleeping ball
  ctx.save();
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = pal.tailStyle === 'fluffy' ? 22 : 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(4, -14, 34, 0.15, Math.PI * 1.25);
  ctx.stroke();
  ctx.strokeStyle = pal.furPrimary;
  ctx.lineWidth = pal.tailStyle === 'fluffy' ? 16 : 10;
  ctx.stroke();
  ctx.restore();

  // Curled round sleeping body
  ctx.fillStyle = pal.furPrimary;
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.ellipse(0, -16 + breathe * 0.4, 42, 26 + breathe * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (pal.stripePattern === 'cow') {
    ctx.fillStyle = pal.furSecondary;
    ctx.beginPath();
    ctx.ellipse(-14, -22, 13, 10, -0.3, 0, Math.PI * 2);
    ctx.ellipse(12, -12, 10, 8, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (pal.stripePattern === 'tabby') {
    ctx.strokeStyle = pal.furSecondary;
    ctx.lineWidth = 3;
    for (const sx of [-16, -5, 6]) {
      ctx.beginPath();
      ctx.moveTo(sx, -38);
      ctx.lineTo(sx - 2, -23);
      ctx.stroke();
    }
  }

  // Head tucked peacefully on front paw
  drawHeadAndFace(ctx, pal, 24, -22 + breathe * 0.3, 22, 'sleep', time);
}

function drawSitPetPose(ctx, pal, time) {
  const purrWiggle = Math.sin(time * 16) * 1.2;

  ctx.fillStyle = 'rgba(18, 10, 30, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 38, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  drawQuadrupedTail(ctx, pal, -22, -22, time, false);

  // Seated torso
  ctx.fillStyle = pal.furPrimary;
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.ellipse(-2 + purrWiggle * 0.5, -32, 27, 32, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (pal.stripePattern === 'cow') {
    ctx.fillStyle = pal.furSecondary;
    ctx.beginPath();
    ctx.ellipse(-12, -38, 11, 9, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Belly
  ctx.fillStyle = pal.belly;
  ctx.beginPath();
  ctx.ellipse(6, -30, 15, 22, 0.05, 0, Math.PI * 2);
  ctx.fill();

  // Tucked haunch + neat front paws
  drawPawLeg(ctx, -14, -14, -18, -2, 11, pal.furSecondary, pal.belly);
  drawPawLeg(ctx, 4, -24, 9, -2, 10, pal.furPrimary, pal.belly);
  drawPawLeg(ctx, 16, -24, 21, -2, 10, pal.furPrimary, pal.belly);

  if (pal.fluffyMane) {
    ctx.fillStyle = pal.belly;
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 2.4;
    for (const [mx, my, mr] of [
      [-6, -54, 7.5],
      [6, -51, 8.5],
      [17, -54, 7.5]
    ]) {
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  drawHeadAndFace(ctx, pal, 8 + purrWiggle, -70, 24, 'happy', time);
}

/**
 * Renders a relaxed quadruped (4-paw) cat in Mi Michi room.
 * pet = { cat, pose ('walk'|'idle'|'sit_pet'|'eat'|'sleep'), x, y, facing, walkPhase, expression, scale }
 */
export function drawPetCat(ctx, pet, time = 0) {
  const pal = pet.cat.appearance;
  const scale = pet.scale || 1.15;
  const pose = pet.pose || 'idle';

  ctx.save();
  ctx.translate(pet.x, pet.y);
  ctx.scale(pet.facing * scale, scale);

  if (pose === 'sleep') {
    drawCurledSleepPose(ctx, pal, time);
    ctx.restore();
    return;
  }

  if (pose === 'sit_pet') {
    drawSitPetPose(ctx, pal, time);
    ctx.restore();
    return;
  }

  // Quadruped ('walk', 'idle', or 'eat')
  const isWalking = pose === 'walk';
  const isEating = pose === 'eat';
  const stride = isWalking ? Math.sin(pet.walkPhase || time * 7) : 0;
  const oppStride = isWalking ? Math.sin((pet.walkPhase || time * 7) + Math.PI) : 0;
  const bob = isWalking ? Math.abs(Math.sin(pet.walkPhase || time * 7)) * -3.5 : Math.sin(time * 3) * 1.2;

  // Ground shadow
  ctx.fillStyle = 'rgba(18, 10, 30, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 48, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bob);

  // Far legs (back-left & front-left) — opposing diagonal phase
  const farBackX = -24 + oppStride * 11;
  const farFrontX = 20 + stride * 11;
  const farBackLift = isWalking ? Math.max(0, -oppStride) * 6 : 0;
  const farFrontLift = isWalking ? Math.max(0, -stride) * 6 : 0;
  drawPawLeg(ctx, -23, -24, farBackX, -2 - farBackLift, 10, pal.furSecondary, pal.belly);
  drawPawLeg(ctx, 21, -24, farFrontX, -2 - farFrontLift, 10, pal.furSecondary, pal.belly);

  // Animated tail
  drawQuadrupedTail(ctx, pal, -36, -38, time, isWalking);

  // Horizontal quadruped torso
  ctx.fillStyle = pal.furPrimary;
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(-2, -34, 38, 21, isEating ? 0.14 : 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Torso patterns (tabby or cow spots)
  if (pal.stripePattern === 'cow') {
    ctx.fillStyle = pal.furSecondary;
    ctx.beginPath();
    ctx.ellipse(-18, -38, 12, 9, -0.25, 0, Math.PI * 2);
    ctx.ellipse(8, -32, 10, 8, 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (pal.stripePattern === 'tabby') {
    ctx.strokeStyle = pal.furSecondary;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const sx of [-18, -8, 2]) {
      ctx.beginPath();
      ctx.moveTo(sx, -52);
      ctx.lineTo(sx - 2, -39);
      ctx.stroke();
    }
  }

  // Soft underbelly
  ctx.fillStyle = pal.belly;
  ctx.beginPath();
  ctx.ellipse(0, -21, 25, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Near legs (back-right & front-right)
  const nearBackX = -20 + stride * 12;
  const nearFrontX = 24 + oppStride * 12;
  const nearBackLift = isWalking ? Math.max(0, -stride) * 6.5 : 0;
  const nearFrontLift = isWalking ? Math.max(0, -oppStride) * 6.5 : 0;
  drawPawLeg(ctx, -20, -23, nearBackX, -2 - nearBackLift, 11, pal.furPrimary, pal.belly);
  drawPawLeg(ctx, 24, -23, nearFrontX, -2 - nearFrontLift, 11, pal.furPrimary, pal.belly);

  // Simba fluffy chest mane
  if (pal.fluffyMane) {
    ctx.fillStyle = pal.belly;
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 2.4;
    for (const [mx, my, mr] of [
      [25, -44, 7.5],
      [33, -38, 8],
      [24, -32, 7]
    ]) {
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Head position (leans down toward food bowl when eating)
  const headX = isEating ? 44 : 34;
  const headY = isEating ? -22 + Math.sin(time * 14) * 3 : -56;
  const expr = isEating ? 'happy' : pet.expression || 'normal';
  drawHeadAndFace(ctx, pal, headX, headY, 23, expr, time);

  ctx.restore();
}
