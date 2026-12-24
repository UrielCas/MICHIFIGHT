/**
 * Dedicated Quadruped (4-Paw) Pet Renderer for Mi Michi mode.
 * Completely separate from the bipedal fighting renderer in catRenderer.js.
 *
 * Poses supported:
 *  - 'walk': Horizontal quadruped profile with 4 alternating legs
 *  - 'idle': Relaxed standing on all 4 paws with tail wag & blinking
 *  - 'sit_pet': Cute upright seated posture with happy closed ^ ^ eyes
 *  - 'sit_look': Elegant upright seated posture looking around with open eyes
 *  - 'loaf_rest': Cozy bread-loaf rest with tucked front paws
 *  - 'eat': Quadruped leaning forward toward food bowl
 *  - 'crouch': Low coiled crouch before jumping onto/off furniture
 *  - 'jump': Parabolic 4-paw leap tilted along jumpProgress
 *  - 'stretch_yawn': Waking cat stretch with front paws extended & yawn mouth
 *  - 'sleep': Multiple sleeping poses via pet.sleepPose:
 *      'curl' | 'stretch_side' | 'belly_up' | 'face_paw' | 'knead_settle'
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

function drawHeadAndFace(ctx, pal, headX, headY, headR, expression, time, gazeOffset = null) {
  ctx.save();
  ctx.translate(headX, headY);
  const gx = gazeOffset ? Math.max(-2.2, Math.min(2.2, gazeOffset.x || 0)) : 0;
  const gy = gazeOffset ? Math.max(-2.2, Math.min(2.2, gazeOffset.y || 0)) : 0;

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
    if (expression === 'happy' || expression === 'sleep_happy') {
      ctx.beginPath();
      ctx.arc(ex, eyeY + 2, 5.2, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else if (expression === 'yawn') {
      ctx.beginPath();
      ctx.moveTo(ex - 4.5, eyeY - 2.5);
      ctx.lineTo(ex + 3.5, eyeY + 1.2);
      ctx.lineTo(ex - 4.5, eyeY + 4.2);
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
      ctx.arc(ex + 1.2 + gx * 0.65, eyeY + gy * 0.65, 3.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1b1429';
      ctx.beginPath();
      ctx.ellipse(ex + 1.4 + gx, eyeY + gy, 1.7, 2.9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 0.7 + gx * 0.35, eyeY - 2.2 + gy * 0.35, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Nose & mouth
  ctx.fillStyle = pal.noseColor;
  ctx.beginPath();
  ctx.moveTo(headR * 0.22 - 4, 3.5);
  ctx.lineTo(headR * 0.22 + 4, 3.5);
  ctx.lineTo(headR * 0.22, 8.5);
  ctx.closePath();
  ctx.fill();

  if (expression === 'yawn') {
    const yawnPulse = 0.85 + Math.sin(time * 5.5) * 0.15;
    ctx.fillStyle = '#7a1c36';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(headR * 0.22, 13.5, 6.5 * yawnPulse, 7.8 * yawnPulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ff758f';
    ctx.beginPath();
    ctx.ellipse(headR * 0.22, 16.2, 4.2 * yawnPulse, 3.2 * yawnPulse, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(headR * 0.22 - 3.2, 10.5, 3.2, 0, Math.PI);
    ctx.arc(headR * 0.22 + 3.2, 10.5, 3.2, 0, Math.PI);
    ctx.stroke();
  }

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

function drawBodySpots(ctx, pal, offsets) {
  if (pal.stripePattern === 'cow') {
    ctx.fillStyle = pal.furSecondary;
    for (const [ox, oy, rx, ry, rot] of offsets) {
      ctx.beginPath();
      ctx.ellipse(ox, oy, rx, ry, rot || 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pal.stripePattern === 'tabby') {
    ctx.strokeStyle = pal.furSecondary;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const [ox, oy] of offsets) {
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox - 2, oy + 12);
      ctx.stroke();
    }
  }
}

function drawCurledSleepPose(ctx, pal, time, expr = 'sleep') {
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
    drawBodySpots(ctx, pal, [[-14, -22, 13, 10, -0.3], [12, -12, 10, 8, 0.3]]);
  } else if (pal.stripePattern === 'tabby') {
    drawBodySpots(ctx, pal, [[-16, -38], [-5, -38], [6, -38]]);
  }

  // Head tucked peacefully on front paw
  drawHeadAndFace(ctx, pal, 24, -22 + breathe * 0.3, 22, expr, time);
}

function drawStretchSideSleepPose(ctx, pal, time, expr = 'sleep') {
  const breathe = Math.sin(time * 2.0) * 1.8;

  ctx.fillStyle = 'rgba(18, 10, 30, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 58, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Relaxed trailing tail
  ctx.save();
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = pal.tailStyle === 'fluffy' ? 20 : 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-40, -14);
  ctx.quadraticCurveTo(-58, -4 + Math.sin(time * 1.8) * 3, -64, -18);
  ctx.stroke();
  ctx.strokeStyle = pal.furPrimary;
  ctx.lineWidth = pal.tailStyle === 'fluffy' ? 14 : 9;
  ctx.stroke();
  ctx.restore();

  // Stretched back paws
  drawPawLeg(ctx, -36, -12, -52, -2, 10, pal.furSecondary, pal.belly);
  drawPawLeg(ctx, -28, -9, -46, 1, 10, pal.furPrimary, pal.belly);

  // Elongated lying torso
  ctx.fillStyle = pal.furPrimary;
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.ellipse(-2, -16 + breathe * 0.4, 48, 18 + breathe * 0.45, 0.03, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (pal.stripePattern === 'cow') {
    drawBodySpots(ctx, pal, [[-18, -20, 14, 9, -0.1], [14, -18, 11, 8, 0.2]]);
  } else if (pal.stripePattern === 'tabby') {
    drawBodySpots(ctx, pal, [[-20, -32], [-8, -32], [4, -32]]);
  }

  // Visible warm belly stripe
  ctx.fillStyle = pal.belly;
  ctx.beginPath();
  ctx.ellipse(2, -7, 29, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Extended front paws forward
  drawPawLeg(ctx, 26, -10, 50, -3, 10, pal.furSecondary, pal.belly);
  drawPawLeg(ctx, 30, -6, 56, 1, 10, pal.furPrimary, pal.belly);

  drawHeadAndFace(ctx, pal, 34, -22 + breathe * 0.2, 21, expr, time);
}

function drawBellyUpSleepPose(ctx, pal, time, expr = 'sleep_happy') {
  const breathe = Math.sin(time * 2.1) * 2;

  ctx.fillStyle = 'rgba(18, 10, 30, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 52, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lazy extended tail
  ctx.save();
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = pal.tailStyle === 'fluffy' ? 20 : 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-36, -10);
  ctx.quadraticCurveTo(-56, 0, -60, -14 + Math.sin(time * 1.5) * 4);
  ctx.stroke();
  ctx.strokeStyle = pal.furPrimary;
  ctx.lineWidth = pal.tailStyle === 'fluffy' ? 14 : 9;
  ctx.stroke();
  ctx.restore();

  // Body flipped upside down showing belly
  ctx.fillStyle = pal.furPrimary;
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.ellipse(0, -18 + breathe * 0.3, 40, 21 + breathe * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (pal.stripePattern === 'cow') {
    drawBodySpots(ctx, pal, [[-22, -16, 11, 10, -0.3], [20, -15, 10, 9, 0.3]]);
  } else if (pal.stripePattern === 'tabby') {
    drawBodySpots(ctx, pal, [[-24, -26], [16, -26]]);
  }

  // Soft fluffy belly facing up
  ctx.fillStyle = pal.belly;
  ctx.beginPath();
  ctx.ellipse(0, -24 + breathe * 0.5, 29, 13 + breathe * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Four cute curled-up paws with pink toe beans
  const paws = [
    [-22, -22, -26, -38],
    [-10, -25, -12, -41],
    [14, -24, 16, -40],
    [24, -20, 29, -35]
  ];
  for (const [x1, y1, x2, y2] of paws) {
    drawPawLeg(ctx, x1, y1, x2, y2, 8.5, pal.furPrimary, pal.belly);
    ctx.fillStyle = '#ffa6b8';
    ctx.beginPath();
    ctx.arc(x2 + 2.5, y2 - 1, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Happy tilted head
  ctx.save();
  ctx.translate(34, -18 + breathe * 0.25);
  ctx.rotate(0.28);
  drawHeadAndFace(ctx, pal, 0, 0, 21, expr, time);
  ctx.restore();
}

function drawFacePawSleepPose(ctx, pal, time, expr = 'sleep') {
  const breathe = Math.sin(time * 2.2) * 1.8;

  ctx.fillStyle = 'rgba(18, 10, 30, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 48, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cozy wrapped tail
  ctx.save();
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = pal.tailStyle === 'fluffy' ? 21 : 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -14, 34, 0.4, Math.PI * 1.3);
  ctx.stroke();
  ctx.strokeStyle = pal.furPrimary;
  ctx.lineWidth = pal.tailStyle === 'fluffy' ? 15 : 10;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = pal.furPrimary;
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.ellipse(-4, -16 + breathe * 0.35, 39, 24 + breathe * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (pal.stripePattern === 'cow') {
    drawBodySpots(ctx, pal, [[-18, -22, 12, 9, -0.3], [8, -14, 10, 8, 0.2]]);
  } else if (pal.stripePattern === 'tabby') {
    drawBodySpots(ctx, pal, [[-18, -36], [-6, -36], [6, -36]]);
  }

  drawHeadAndFace(ctx, pal, 24, -22 + breathe * 0.3, 22, expr, time);

  // Cute front paw lifted over face/eyes
  const pawSway = Math.sin(time * 2.0) * 1.2;
  drawPawLeg(ctx, 18, -8, 22, -23 + pawSway, 9.5, pal.furPrimary, pal.belly);
  ctx.fillStyle = '#ffa6b8';
  ctx.beginPath();
  ctx.arc(24.5, -23.5 + pawSway, 2.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawKneadSettleSleepPose(ctx, pal, time, expr = 'sleep_happy') {
  const breathe = Math.sin(time * 2.4) * 1.8;
  const kneadL = Math.sin(time * 6) * 5.5;
  const kneadR = Math.sin(time * 6 + Math.PI) * 5.5;

  ctx.fillStyle = 'rgba(18, 10, 30, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 48, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gently swaying tail while settling in
  ctx.save();
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = pal.tailStyle === 'fluffy' ? 20 : 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-34, -18);
  ctx.quadraticCurveTo(-50, -32 + Math.sin(time * 3.5) * 6, -36, -46);
  ctx.stroke();
  ctx.strokeStyle = pal.furPrimary;
  ctx.lineWidth = pal.tailStyle === 'fluffy' ? 14 : 9;
  ctx.stroke();
  ctx.restore();

  // Settling body
  ctx.fillStyle = pal.furPrimary;
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.ellipse(-4, -18 + breathe * 0.4, 38, 22 + breathe * 0.4, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (pal.stripePattern === 'cow') {
    drawBodySpots(ctx, pal, [[-18, -22, 12, 9, -0.25], [8, -16, 10, 8, 0.3]]);
  } else if (pal.stripePattern === 'tabby') {
    drawBodySpots(ctx, pal, [[-18, -36], [-6, -36], [4, -36]]);
  }

  // Alternating front kneading paws
  drawPawLeg(ctx, 14, -12, 30, -5 + Math.min(0, kneadL), 9.5, pal.furSecondary, pal.belly);
  drawPawLeg(ctx, 20, -10, 38, -4 + Math.min(0, kneadR), 10, pal.furPrimary, pal.belly);

  drawHeadAndFace(ctx, pal, 24, -30 + breathe * 0.3, 22, expr, time);
}

function drawSleepPoseVariant(ctx, pal, time, sleepPose, expr, poseShiftPulse) {
  const pulse = Math.max(0, Math.min(1, poseShiftPulse || 0));
  if (pulse > 0.01) {
    ctx.save();
    const s = 1 + Math.sin(pulse * Math.PI) * 0.06;
    ctx.scale(s, 2 - s);
  }

  switch (sleepPose) {
    case 'stretch_side':
      drawStretchSideSleepPose(ctx, pal, time, expr);
      break;
    case 'belly_up':
      drawBellyUpSleepPose(ctx, pal, time, expr === 'sleep' ? 'sleep_happy' : expr);
      break;
    case 'face_paw':
      drawFacePawSleepPose(ctx, pal, time, expr);
      break;
    case 'knead_settle':
      drawKneadSettleSleepPose(ctx, pal, time, expr === 'sleep' ? 'sleep_happy' : expr);
      break;
    case 'curl':
    default:
      drawCurledSleepPose(ctx, pal, time, expr);
      break;
  }

  if (pulse > 0.01) {
    ctx.restore();
  }
}

function drawStretchYawnPose(ctx, pal, time) {
  ctx.fillStyle = 'rgba(18, 10, 30, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 5, 56, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // High happy curled tail
  drawQuadrupedTail(ctx, pal, -34, -46, time * 1.1, false);

  // Straight back legs with raised hips
  drawPawLeg(ctx, -30, -36, -34, -2, 10, pal.furSecondary, pal.belly);
  drawPawLeg(ctx, -20, -36, -24, -2, 10.5, pal.furPrimary, pal.belly);

  // Arched bow-stretch torso (hips high, chest low)
  ctx.save();
  ctx.translate(-2, -28);
  ctx.rotate(0.42);
  ctx.fillStyle = pal.furPrimary;
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 38, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (pal.stripePattern === 'cow') {
    drawBodySpots(ctx, pal, [[-14, -4, 12, 8, -0.2], [10, -2, 9, 7, 0.2]]);
  } else if (pal.stripePattern === 'tabby') {
    drawBodySpots(ctx, pal, [[-14, -17], [-4, -17], [6, -17]]);
  }
  ctx.restore();

  // Front paws stretched far forward along the bed
  drawPawLeg(ctx, 20, -14, 52, -3, 10, pal.furSecondary, pal.belly);
  drawPawLeg(ctx, 24, -10, 58, -1, 10.5, pal.furPrimary, pal.belly);

  // Head tilted slightly up with big yawn
  ctx.save();
  ctx.translate(34, -28 + Math.sin(time * 4) * 1.5);
  ctx.rotate(-0.18);
  drawHeadAndFace(ctx, pal, 0, 0, 22, 'yawn', time);
  ctx.restore();
}

function drawCrouchPose(ctx, pal, time) {
  const wiggle = Math.sin(time * 22) * 1.8;

  ctx.fillStyle = 'rgba(18, 10, 30, 0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 48, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Low alert wiggling tail
  ctx.save();
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = pal.tailStyle === 'fluffy' ? 20 : 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-36, -24);
  ctx.quadraticCurveTo(-56, -20 + wiggle, -66, -28 - wiggle);
  ctx.stroke();
  ctx.strokeStyle = pal.furPrimary;
  ctx.lineWidth = pal.tailStyle === 'fluffy' ? 14 : 9;
  ctx.stroke();
  ctx.restore();

  // Bent coiled legs
  drawPawLeg(ctx, -28, -18, -16, -2, 10, pal.furSecondary, pal.belly);
  drawPawLeg(ctx, 20, -18, 28, -2, 10, pal.furSecondary, pal.belly);

  // Compressed low torso
  ctx.fillStyle = pal.furPrimary;
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(-2, -21, 41, 18, 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (pal.stripePattern === 'cow') {
    drawBodySpots(ctx, pal, [[-18, -24, 12, 8, -0.2], [8, -18, 10, 7, 0.3]]);
  } else if (pal.stripePattern === 'tabby') {
    drawBodySpots(ctx, pal, [[-18, -36], [-8, -36], [2, -36]]);
  }

  ctx.fillStyle = pal.belly;
  ctx.beginPath();
  ctx.ellipse(0, -10, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  drawPawLeg(ctx, -22, -16, -12, -1, 11, pal.furPrimary, pal.belly);
  drawPawLeg(ctx, 24, -16, 32, -1, 11, pal.furPrimary, pal.belly);

  drawHeadAndFace(ctx, pal, 36 + wiggle * 0.4, -36, 22, 'normal', time);
}

function drawJumpPose(ctx, pal, pet, time) {
  const progress = Math.max(0, Math.min(1, pet.jumpProgress ?? 0.5));
  // Tilt up while rising, level at apex, tilt down while landing
  const tilt = (progress - 0.48) * 0.85;

  // Optional ground shadow drawn in parent coordinate space
  if (typeof pet.shadowY === 'number') {
    const height = Math.max(0, pet.shadowY - pet.y);
    const shrink = Math.max(0.38, 1 - height / 280);
    ctx.save();
    ctx.translate(0, (pet.shadowY - pet.y) / (pet.scale || 1.15));
    ctx.fillStyle = `rgba(18, 10, 30, ${(0.24 * shrink).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 4, 42 * shrink, 9 * shrink, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(0, -24);
  ctx.rotate(tilt);

  // Flowing trailing tail
  ctx.save();
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = pal.tailStyle === 'fluffy' ? 20 : 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-36, -6);
  ctx.quadraticCurveTo(-56, -12, -68, 2);
  ctx.stroke();
  ctx.strokeStyle = pal.furPrimary;
  ctx.lineWidth = pal.tailStyle === 'fluffy' ? 14 : 9;
  ctx.stroke();
  ctx.restore();

  // Back legs kicked backward
  drawPawLeg(ctx, -28, -4, -48, 16, 10, pal.furSecondary, pal.belly);
  drawPawLeg(ctx, -24, 0, -44, 22, 10.5, pal.furPrimary, pal.belly);

  // Torso stretched mid-air
  ctx.fillStyle = pal.furPrimary;
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(-2, -6, 39, 19, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (pal.stripePattern === 'cow') {
    drawBodySpots(ctx, pal, [[-16, -10, 12, 8, -0.25], [8, -4, 10, 7, 0.3]]);
  } else if (pal.stripePattern === 'tabby') {
    drawBodySpots(ctx, pal, [[-18, -22], [-8, -22], [2, -22]]);
  }

  ctx.fillStyle = pal.belly;
  ctx.beginPath();
  ctx.ellipse(0, 6, 25, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Front legs reaching forward
  drawPawLeg(ctx, 22, -4, 46, 12, 10, pal.furSecondary, pal.belly);
  drawPawLeg(ctx, 26, 0, 50, 18, 10.5, pal.furPrimary, pal.belly);

  drawHeadAndFace(ctx, pal, 35, -24, 22, 'happy', time);
  ctx.restore();
}

function drawLoafRestPose(ctx, pal, time, expr = 'normal', gazeOffset = null) {
  const breathe = Math.sin(time * 2.5) * 1.6;

  ctx.fillStyle = 'rgba(18, 10, 30, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 44, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Neat tucked tail beside loaf
  ctx.save();
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = pal.tailStyle === 'fluffy' ? 19 : 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-34, -10);
  ctx.quadraticCurveTo(-48, 0, -28, 3);
  ctx.stroke();
  ctx.strokeStyle = pal.furPrimary;
  ctx.lineWidth = pal.tailStyle === 'fluffy' ? 13 : 8.5;
  ctx.stroke();
  ctx.restore();

  // Bread-loaf rounded torso
  ctx.fillStyle = pal.furPrimary;
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.ellipse(-2, -19 + breathe * 0.3, 38, 22 + breathe * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (pal.stripePattern === 'cow') {
    drawBodySpots(ctx, pal, [[-16, -24, 12, 9, -0.25], [8, -18, 10, 8, 0.3]]);
  } else if (pal.stripePattern === 'tabby') {
    drawBodySpots(ctx, pal, [[-16, -37], [-6, -37], [4, -37]]);
  }

  // Tucked paws peeking slightly in front
  ctx.fillStyle = pal.belly;
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(16, -3, 9.5, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(30, -3, 9.5, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawHeadAndFace(ctx, pal, 28, -36 + breathe * 0.25, 22, expr, time, gazeOffset);
}

function drawSitPose(ctx, pal, time, { purr = true, expr = 'happy', gazeOffset = null } = {}) {
  const purrWiggle = purr ? Math.sin(time * 16) * 1.2 : 0;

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
    drawBodySpots(ctx, pal, [[-12, -38, 11, 9, -0.3]]);
  } else if (pal.stripePattern === 'tabby') {
    drawBodySpots(ctx, pal, [[-12, -52], [-2, -54], [6, -50]]);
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

  drawHeadAndFace(ctx, pal, 8 + purrWiggle, -70, 24, expr, time, gazeOffset);
}

/**
 * Renders a relaxed quadruped (4-paw) cat in Mi Michi room.
 * pet = { cat, pose, sleepPose, poseShiftPulse, x, y, facing, walkPhase, expression, scale, jumpProgress, shadowY, gazeOffset }
 */
export function drawPetCat(ctx, pet, time = 0) {
  const pal = pet.cat.appearance;
  const scale = pet.scale || 1.15;
  const pose = pet.pose || 'idle';

  ctx.save();
  ctx.translate(pet.x, pet.y);
  ctx.scale(pet.facing * scale, scale);

  if (pose === 'sleep') {
    drawSleepPoseVariant(ctx, pal, time, pet.sleepPose || 'curl', pet.expression || 'sleep', pet.poseShiftPulse || 0);
    ctx.restore();
    return;
  }

  if (pose === 'stretch_yawn') {
    drawStretchYawnPose(ctx, pal, time);
    ctx.restore();
    return;
  }

  if (pose === 'crouch') {
    drawCrouchPose(ctx, pal, time);
    ctx.restore();
    return;
  }

  if (pose === 'jump') {
    drawJumpPose(ctx, pal, pet, time);
    ctx.restore();
    return;
  }

  if (pose === 'loaf_rest') {
    drawLoafRestPose(ctx, pal, time, pet.expression || 'normal', pet.gazeOffset || null);
    ctx.restore();
    return;
  }

  if (pose === 'sit_pet') {
    drawSitPose(ctx, pal, time, { purr: true, expr: 'happy', gazeOffset: pet.gazeOffset || null });
    ctx.restore();
    return;
  }

  if (pose === 'sit_look') {
    drawSitPose(ctx, pal, time, { purr: false, expr: pet.expression || 'normal', gazeOffset: pet.gazeOffset || null });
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
  drawHeadAndFace(ctx, pal, headX, headY, 23, expr, time, pet.gazeOffset || null);

  ctx.restore();
}
