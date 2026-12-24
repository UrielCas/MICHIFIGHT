import { GROUND_Y, ARENA_WIDTH, ARENA_HEIGHT } from './fighter.js';

/**
 * Draws the 3 colorful 2D Canvas stages.
 * Extends well beyond [0, 960] horizontally (-320..1280) so ultra-wide iPhone screens
 * fill edge-to-edge without black pillarbox bars.
 */
export function drawStage(ctx, stageId, time = 0) {
  if (stageId === 'garden') {
    drawGardenStage(ctx, time);
  } else if (stageId === 'rooftop') {
    drawRooftopStage(ctx, time);
  } else if (stageId === 'neon_alley') {
    drawNeonAlleyStage(ctx, time);
  } else if (stageId === 'cardboard_throne') {
    drawCardboardThroneStage(ctx, time);
  } else if (stageId === 'monica_palace') {
    drawMonicaPalaceStage(ctx, time);
  } else {
    drawLivingRoomStage(ctx, time);
  }
}

function drawLivingRoomStage(ctx, time) {
  // Warm cream wall across extended width
  const wallGrad = ctx.createLinearGradient(0, -100, 0, GROUND_Y);
  wallGrad.addColorStop(0, '#ffe8c2');
  wallGrad.addColorStop(1, '#f7c98f');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(-360, -120, ARENA_WIDTH + 720, GROUND_Y + 120);

  // Decorative wallpaper stripes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  for (let x = -320; x < ARENA_WIDTH + 360; x += 68) {
    ctx.fillRect(x, -120, 22, GROUND_Y + 120);
  }

  // Sunny window in center-left
  ctx.save();
  ctx.fillStyle = '#90e0ef';
  ctx.strokeStyle = '#5e3a24';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(140, 88, 170, 150, 12);
  ctx.fill();
  ctx.stroke();
  // Window clouds
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const drift = (time * 10) % 70;
  ctx.beginPath();
  ctx.arc(190 + drift * 0.4, 145, 18, 0, Math.PI * 2);
  ctx.arc(210 + drift * 0.4, 140, 22, 0, Math.PI * 2);
  ctx.arc(232 + drift * 0.4, 147, 16, 0, Math.PI * 2);
  ctx.fill();
  // Window mullions
  ctx.strokeStyle = '#5e3a24';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(225, 88);
  ctx.lineTo(225, 238);
  ctx.moveTo(140, 163);
  ctx.lineTo(310, 163);
  ctx.stroke();
  // Curtains
  ctx.fillStyle = '#ff6b6b';
  ctx.beginPath();
  ctx.roundRect(122, 78, 36, 175, 10);
  ctx.roundRect(292, 78, 36, 175, 10);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Framed cat portrait on right wall
  ctx.save();
  ctx.fillStyle = '#ffd166';
  ctx.strokeStyle = '#4a2c18';
  ctx.lineWidth = 5;
  ctx.fillRect(660, 112, 105, 85);
  ctx.strokeRect(660, 112, 105, 85);
  ctx.fillStyle = '#fff5e6';
  ctx.fillRect(670, 122, 85, 65);
  // Little paw icon inside frame
  ctx.fillStyle = '#ff8a3d';
  ctx.beginPath();
  ctx.arc(712, 162, 11, 0, Math.PI * 2);
  ctx.arc(698, 146, 5, 0, Math.PI * 2);
  ctx.arc(712, 142, 5, 0, Math.PI * 2);
  ctx.arc(726, 146, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Cozy teal plush sofa
  ctx.save();
  ctx.fillStyle = '#2a9d8f';
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 4;
  // Backrest
  ctx.beginPath();
  ctx.roundRect(355, 285, 250, 96, 24);
  ctx.fill();
  ctx.stroke();
  // Cushions & armrests
  ctx.fillStyle = '#38b5a6';
  ctx.beginPath();
  ctx.roundRect(365, 345, 230, 56, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#21867a';
  ctx.beginPath();
  ctx.roundRect(338, 328, 42, 82, 16);
  ctx.roundRect(580, 328, 42, 82, 16);
  ctx.fill();
  ctx.stroke();
  // Throw pillow
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.roundRect(410, 315, 42, 36, 10);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Potted plant on right
  ctx.save();
  ctx.fillStyle = '#52b788';
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 3;
  for (const ang of [-0.5, 0, 0.5]) {
    ctx.save();
    ctx.translate(825, 365);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.ellipse(0, -34, 11, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#e76f51';
  ctx.beginPath();
  ctx.moveTo(800, 365);
  ctx.lineTo(850, 365);
  ctx.lineTo(842, 435);
  ctx.lineTo(808, 435);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Hardwood floor
  const floorGrad = ctx.createLinearGradient(0, GROUND_Y, 0, ARENA_HEIGHT + 120);
  floorGrad.addColorStop(0, '#c87d4b');
  floorGrad.addColorStop(1, '#8c4c27');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(-360, GROUND_Y, ARENA_WIDTH + 720, ARENA_HEIGHT - GROUND_Y + 120);

  // Floor line & rug
  ctx.strokeStyle = '#4a2511';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-360, GROUND_Y);
  ctx.lineTo(ARENA_WIDTH + 360, GROUND_Y);
  ctx.stroke();

  ctx.fillStyle = '#e63946';
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(ARENA_WIDTH * 0.5, GROUND_Y + 34, 290, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawRooftopStage(ctx, time) {
  // Sunset sky gradient
  const sky = ctx.createLinearGradient(0, -100, 0, GROUND_Y);
  sky.addColorStop(0, '#2b194d');
  sky.addColorStop(0.48, '#9d3c72');
  sky.addColorStop(0.85, '#ff7b54');
  sky.addColorStop(1, '#ffd166');
  ctx.fillStyle = sky;
  ctx.fillRect(-360, -120, ARENA_WIDTH + 720, GROUND_Y + 120);

  // Twinkling stars high in the sky
  ctx.fillStyle = '#fff9f0';
  for (let i = 0; i < 18; i++) {
    const sx = ((i * 137) % 1240) - 140;
    const sy = 24 + ((i * 53) % 120);
    const twinkle = 0.45 + 0.55 * Math.sin(time * 3 + i);
    ctx.globalAlpha = twinkle;
    ctx.beginPath();
    ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Big glowing setting sun
  ctx.fillStyle = 'rgba(255, 224, 130, 0.92)';
  ctx.beginPath();
  ctx.arc(480, 285, 86, 0, Math.PI * 2);
  ctx.fill();

  // Distant city skyline silhouettes
  ctx.fillStyle = '#38225a';
  const buildings = [
    [-220, 250, 90, 190],
    [-110, 210, 80, 230],
    [0, 240, 110, 200],
    [125, 190, 95, 250],
    [245, 255, 120, 185],
    [390, 225, 85, 215],
    [500, 245, 105, 195],
    [630, 185, 100, 255],
    [760, 235, 110, 205],
    [890, 210, 95, 230],
    [1010, 245, 120, 195]
  ];
  for (const [bx, by, bw, bh] of buildings) {
    ctx.fillRect(bx, by, bw, bh);
  }

  // Lit windows on skyline
  ctx.fillStyle = '#ffd166';
  for (let i = 0; i < buildings.length; i++) {
    const [bx, by, bw] = buildings[i];
    for (let wy = by + 18; wy < GROUND_Y - 45; wy += 28) {
      for (let wx = bx + 14; wx < bx + bw - 18; wx += 22) {
        if ((wx + wy + i) % 3 !== 0) {
          ctx.fillRect(wx, wy, 9, 13);
        }
      }
    }
  }

  // Water tower on left
  ctx.save();
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(95, 340);
  ctx.lineTo(80, 420);
  ctx.moveTo(145, 340);
  ctx.lineTo(160, 420);
  ctx.stroke();
  ctx.fillStyle = '#7f5539';
  ctx.beginPath();
  ctx.roundRect(84, 260, 72, 82, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#b08968';
  ctx.beginPath();
  ctx.moveTo(76, 264);
  ctx.lineTo(120, 224);
  ctx.lineTo(164, 264);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Swaying clothesline with fish socks
  ctx.save();
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(640, 250);
  ctx.quadraticCurveTo(750, 278, 860, 245);
  ctx.stroke();
  const sway = Math.sin(time * 2.5) * 0.08;
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate(690 + i * 56, 264);
    ctx.rotate(sway);
    ctx.fillStyle = ['#ff4d6d', '#4cc9f0', '#ffd166'][i];
    ctx.fillRect(-10, 0, 20, 28);
    ctx.restore();
  }
  ctx.restore();

  // Rooftop ledge & concrete floor
  ctx.fillStyle = '#4a3b5c';
  ctx.fillRect(-360, GROUND_Y - 12, ARENA_WIDTH + 720, 14);
  ctx.fillStyle = '#2e223d';
  ctx.fillRect(-360, GROUND_Y, ARENA_WIDTH + 720, ARENA_HEIGHT - GROUND_Y + 120);

  // Tile seams
  ctx.strokeStyle = '#5c4b70';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-360, GROUND_Y);
  ctx.lineTo(ARENA_WIDTH + 360, GROUND_Y);
  for (let x = -280; x < ARENA_WIDTH + 320; x += 80) {
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x - 36, ARENA_HEIGHT + 100);
  }
  ctx.stroke();
}

function drawCardboardThroneStage(ctx, time) {
  // Royal dark purple arena backdrop
  const bg = ctx.createLinearGradient(0, -100, 0, GROUND_Y);
  bg.addColorStop(0, '#1e1035');
  bg.addColorStop(1, '#3b1c54');
  ctx.fillStyle = bg;
  ctx.fillRect(-360, -120, ARENA_WIDTH + 720, GROUND_Y + 120);

  // Spotlight beams
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(310, -80);
  ctx.lineTo(150, GROUND_Y);
  ctx.lineTo(420, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(650, -80);
  ctx.lineTo(540, GROUND_Y);
  ctx.lineTo(810, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Red velvet curtains on sides
  ctx.fillStyle = '#9b1138';
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 4;
  for (const cx of [-180, -40, 880, 1020]) {
    ctx.beginPath();
    ctx.roundRect(cx, -80, 130, GROUND_Y + 80, 20);
    ctx.fill();
    ctx.stroke();
  }

  // Giant stacked cardboard boxes throne in center background
  const boxes = [
    { x: 350, y: 270, w: 260, h: 165, color: '#c88d55', label: 'CROQUETAS VIP' },
    { x: 390, y: 170, w: 180, h: 105, color: '#d99e66', label: 'TRONO REAL' },
    { x: 255, y: 335, w: 110, h: 100, color: '#b57a44', label: 'FRAGIL' },
    { x: 595, y: 330, w: 115, h: 105, color: '#b57a44', label: 'MIAU' }
  ];

  for (const b of boxes) {
    ctx.save();
    ctx.fillStyle = b.color;
    ctx.strokeStyle = '#3d2412';
    ctx.lineWidth = 4;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeRect(b.x, b.y, b.w, b.h);

    // Packing tape strip
    ctx.fillStyle = 'rgba(255, 224, 150, 0.55)';
    ctx.fillRect(b.x + b.w * 0.42, b.y, b.w * 0.16, b.h);

    // Stamped label
    ctx.fillStyle = '#5e3219';
    ctx.font = '900 13px "Fredoka", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w * 0.5, b.y + 26);
    ctx.restore();
  }

  // Crown emblem above throne
  ctx.save();
  ctx.translate(480, 146 + Math.sin(time * 2.2) * 3);
  ctx.fillStyle = '#ffd166';
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-26, 14);
  ctx.lineTo(-30, -14);
  ctx.lineTo(-10, 0);
  ctx.lineTo(0, -20);
  ctx.lineTo(10, 0);
  ctx.lineTo(30, -14);
  ctx.lineTo(26, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Royal red carpet floor
  ctx.fillStyle = '#4a2e1f';
  ctx.fillRect(-360, GROUND_Y, ARENA_WIDTH + 720, ARENA_HEIGHT - GROUND_Y + 120);

  ctx.fillStyle = '#c9184a';
  ctx.fillRect(40, GROUND_Y, ARENA_WIDTH - 80, ARENA_HEIGHT - GROUND_Y + 120);

  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-360, GROUND_Y);
  ctx.lineTo(ARENA_WIDTH + 360, GROUND_Y);
  ctx.stroke();
}

function drawGardenStage(ctx, time) {
  const sky = ctx.createLinearGradient(0, -100, 0, GROUND_Y);
  sky.addColorStop(0, '#5ec8f8');
  sky.addColorStop(1, '#cbf3f0');
  ctx.fillStyle = sky;
  ctx.fillRect(-360, -120, ARENA_WIDTH + 720, GROUND_Y + 120);

  // Warm sun
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(780, 105, 52, 0, Math.PI * 2);
  ctx.fill();

  // Soft clouds
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  const drift = (time * 12) % 160;
  for (const [cx, cy] of [
    [160 + drift * 0.4, 96],
    [480 + drift * 0.25, 76]
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.arc(cx + 26, cy - 8, 28, 0, Math.PI * 2);
    ctx.arc(cx + 52, cy, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling green hills
  ctx.fillStyle = '#74c69d';
  ctx.beginPath();
  ctx.ellipse(220, GROUND_Y, 360, 110, 0, Math.PI, 0);
  ctx.ellipse(760, GROUND_Y, 380, 125, 0, Math.PI, 0);
  ctx.fill();

  // Wooden picket fence
  ctx.fillStyle = '#fff5e4';
  ctx.strokeStyle = '#5c3a21';
  ctx.lineWidth = 3;
  ctx.fillRect(-340, 345, ARENA_WIDTH + 680, 18);
  ctx.strokeRect(-340, 345, ARENA_WIDTH + 680, 18);
  for (let x = -300; x < ARENA_WIDTH + 340; x += 56) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x, 320);
    ctx.lineTo(x + 16, 302);
    ctx.lineTo(x + 32, 320);
    ctx.lineTo(x + 32, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Cat scratching tree on left
  ctx.fillStyle = '#7f4f24';
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 4;
  ctx.fillRect(105, 225, 36, 210);
  ctx.strokeRect(105, 225, 36, 210);
  ctx.fillStyle = '#40916c';
  ctx.beginPath();
  ctx.arc(123, 190, 62, 0, Math.PI * 2);
  ctx.arc(82, 225, 42, 0, Math.PI * 2);
  ctx.arc(166, 222, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Flower bushes
  for (const [bx, fx] of [
    [340, '#ff4d6d'],
    [620, '#ffd166'],
    [820, '#ff8a3d']
  ]) {
    ctx.fillStyle = '#2d6a4f';
    ctx.beginPath();
    ctx.arc(bx, GROUND_Y - 14, 34, Math.PI, 0);
    ctx.arc(bx + 34, GROUND_Y - 10, 26, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = fx;
    ctx.beginPath();
    ctx.arc(bx - 6, GROUND_Y - 24, 6, 0, Math.PI * 2);
    ctx.arc(bx + 18, GROUND_Y - 20, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Grassy lawn
  const lawn = ctx.createLinearGradient(0, GROUND_Y, 0, ARENA_HEIGHT + 120);
  lawn.addColorStop(0, '#52b788');
  lawn.addColorStop(1, '#2d6a4f');
  ctx.fillStyle = lawn;
  ctx.fillRect(-360, GROUND_Y, ARENA_WIDTH + 720, ARENA_HEIGHT - GROUND_Y + 120);
  ctx.strokeStyle = '#1b4332';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-360, GROUND_Y);
  ctx.lineTo(ARENA_WIDTH + 360, GROUND_Y);
  ctx.stroke();
}

function drawNeonAlleyStage(ctx, time) {
  const sky = ctx.createLinearGradient(0, -100, 0, GROUND_Y);
  sky.addColorStop(0, '#100821');
  sky.addColorStop(1, '#2c154a');
  ctx.fillStyle = sky;
  ctx.fillRect(-360, -120, ARENA_WIDTH + 720, GROUND_Y + 120);

  // Brick alley walls left and right
  ctx.fillStyle = '#241838';
  ctx.strokeStyle = '#140c24';
  ctx.lineWidth = 3;
  ctx.fillRect(-260, 40, 390, GROUND_Y - 40);
  ctx.fillRect(830, 50, 390, GROUND_Y - 50);

  // Glowing neon signs
  const flicker = 0.8 + 0.2 * Math.sin(time * 9);
  ctx.save();
  ctx.globalAlpha = flicker;
  ctx.strokeStyle = '#ff4d6d';
  ctx.lineWidth = 4;
  ctx.strokeRect(210, 120, 170, 58);
  ctx.fillStyle = '#ff4d6d';
  ctx.font = '900 26px "Fredoka", "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ATÚN 24H', 295, 158);

  ctx.strokeStyle = '#4cc9f0';
  ctx.strokeRect(585, 145, 150, 54);
  ctx.fillStyle = '#4cc9f0';
  ctx.fillText('¡MIAU!', 660, 181);
  ctx.restore();

  // Streetlamp glow
  ctx.fillStyle = 'rgba(255, 209, 102, 0.14)';
  ctx.beginPath();
  ctx.moveTo(480, 95);
  ctx.lineTo(350, GROUND_Y);
  ctx.lineTo(610, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(480, 95, 12, 0, Math.PI * 2);
  ctx.fill();

  // Alley asphalt & neon puddles
  ctx.fillStyle = '#1a122b';
  ctx.fillRect(-360, GROUND_Y, ARENA_WIDTH + 720, ARENA_HEIGHT - GROUND_Y + 120);
  ctx.fillStyle = 'rgba(255, 77, 109, 0.28)';
  ctx.beginPath();
  ctx.ellipse(300, GROUND_Y + 34, 95, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(76, 201, 240, 0.28)';
  ctx.beginPath();
  ctx.ellipse(660, GROUND_Y + 38, 105, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#7209b7';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-360, GROUND_Y);
  ctx.lineTo(ARENA_WIDTH + 360, GROUND_Y);
  ctx.stroke();
}

function drawMonicaPalaceStage(ctx, time) {
  const sky = ctx.createLinearGradient(0, -100, 0, GROUND_Y);
  sky.addColorStop(0, '#140b29');
  sky.addColorStop(0.55, '#3b155e');
  sky.addColorStop(1, '#7209b7');
  ctx.fillStyle = sky;
  ctx.fillRect(-360, -120, ARENA_WIDTH + 720, GROUND_Y + 120);

  // Twinkling stars
  ctx.fillStyle = '#ffd166';
  for (let i = 0; i < 24; i++) {
    const sx = ((i * 151) % 1280) - 160;
    const sy = 20 + ((i * 47) % 160);
    ctx.globalAlpha = 0.4 + 0.6 * Math.sin(time * 3.5 + i);
    ctx.beginPath();
    ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Giant glowing full moon behind Mónica's throne
  ctx.fillStyle = 'rgba(255, 246, 214, 0.92)';
  ctx.beginPath();
  ctx.arc(480, 195, 104, 0, Math.PI * 2);
  ctx.fill();

  // Royal marble pillars with cat-ear caps
  for (const px of [120, 800]) {
    ctx.fillStyle = '#e8def8';
    ctx.strokeStyle = '#231538';
    ctx.lineWidth = 4;
    ctx.fillRect(px, 120, 44, GROUND_Y - 120);
    ctx.strokeRect(px, 120, 44, GROUND_Y - 120);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(px - 8, 108, 60, 16);
    ctx.strokeRect(px - 8, 108, 60, 16);
  }

  // Royal cat-ear emblem suspended above center
  ctx.save();
  ctx.translate(480, 130 + Math.sin(time * 2.5) * 4);
  ctx.fillStyle = '#ffd166';
  ctx.strokeStyle = '#231538';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-26, 12);
  ctx.lineTo(-28, -14);
  ctx.lineTo(-10, -2);
  ctx.lineTo(0, -20);
  ctx.lineTo(10, -2);
  ctx.lineTo(28, -14);
  ctx.lineTo(26, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Marble floor & royal crimson-gold runner
  ctx.fillStyle = '#d8cff0';
  ctx.fillRect(-360, GROUND_Y, ARENA_WIDTH + 720, ARENA_HEIGHT - GROUND_Y + 120);
  ctx.fillStyle = '#ff006e';
  ctx.fillRect(40, GROUND_Y, ARENA_WIDTH - 80, ARENA_HEIGHT - GROUND_Y + 120);

  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-360, GROUND_Y);
  ctx.lineTo(ARENA_WIDTH + 360, GROUND_Y);
  ctx.stroke();
}
