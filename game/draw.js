'use strict';
/* Canvas rendering for one tank panel. Pure drawing from object data. */
function drawTank(ctx, tank, side, opts){
  const o = opts || {};
  const w = TANK_W, h = TANK_H;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  const deep = o.uv ? '#12082e' : '#0a4a6e';
  const shallow = o.uv ? '#2a1060' : '#1280a8';
  grad.addColorStop(0, shallow); grad.addColorStop(1, deep);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  drawBackdrop(ctx, tank, o);
  const list = side === 'A' ? tank.real : tank.forged;
  const sorted = [...list].sort((a, b) => a.y - b.y);
  for (const obj of sorted){
    if (!obj.present) continue;
    drawObject(ctx, obj, o, tank);
  }
  drawMarkers(ctx, tank, o);
  if (o.flickerSide){
    ctx.fillStyle = 'rgba(255,233,168,.14)'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 20px Georgia';
    ctx.fillText('FLICKER: ' + o.flickerSide, 16, 30);
  }
  if (o.uv){
    ctx.fillStyle = 'rgba(150,80,255,.16)'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d9b3ff'; ctx.font = 'bold 18px Georgia';
    ctx.fillText('UV LAMP — forged paint glows', 16, 28);
  }
}
function drawBackdrop(ctx, tank, o){
  const rnd = mulberry(tank.decorSeed);
  ctx.save();
  /* god rays */
  ctx.globalAlpha = o.uv ? 0.05 : 0.13; ctx.fillStyle = '#cfefff';
  for (let i = 0; i < 5; i++){
    const x = rnd() * TANK_W;
    ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x + 46, 0); ctx.lineTo(x + 130, TANK_H); ctx.lineTo(x + 30, TANK_H);
    ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
  /* sandy floor */
  ctx.fillStyle = o.uv ? '#241145' : '#d9b878';
  ctx.beginPath(); ctx.moveTo(0, TANK_H);
  for (let x = 0; x <= TANK_W; x += 40) ctx.lineTo(x, TANK_H - 26 - Math.sin(x / 57 + tank.caseIndex) * 9);
  ctx.lineTo(TANK_W, TANK_H); ctx.closePath(); ctx.fill();
  /* distant silhouettes */
  ctx.fillStyle = o.uv ? 'rgba(90,50,160,.5)' : 'rgba(6,60,92,.55)';
  for (let i = 0; i < 9; i++){
    const x = rnd() * TANK_W, s = 26 + rnd() * 46;
    ctx.beginPath(); ctx.ellipse(x, TANK_H - 30, s, s * 0.55, 0, Math.PI, 0); ctx.fill();
  }
  /* bubbles */
  ctx.strokeStyle = 'rgba(220,245,255,.65)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 26; i++){
    const x = rnd() * TANK_W, y = rnd() * TANK_H, r = 2 + rnd() * 5;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}
function drawMarkers(ctx, tank, o){
  for (const slip of tank.slips){
    if (slip.found){
      ctx.save();
      ctx.strokeStyle = '#2effa8'; ctx.lineWidth = 3.5;
      ctx.shadowColor = '#2effa8'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(slip.x, slip.y, 30, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#2effa8'; ctx.font = 'bold 19px Georgia';
      ctx.fillText('✓', slip.x + 22, slip.y - 20);
      ctx.restore();
    } else if (o.uv){
      /* forged paint glows under UV: soft halo, still needs a click */
      ctx.save();
      ctx.strokeStyle = 'rgba(255,110,255,.75)'; ctx.lineWidth = 2;
      ctx.setLineDash([5, 6]);
      ctx.beginPath(); ctx.arc(slip.x, slip.y, 34, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }
  if (o.ping){
    const p = o.ping;
    ctx.save();
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3;
    const r = 18 + (p.t % 1) * 46;
    ctx.globalAlpha = 1 - (p.t % 1);
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}
function eye(ctx, x, y, mode){
  ctx.save();
  if (mode === 'sleepy'){
    ctx.strokeStyle = '#10222e'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(x, y, 4.4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  } else {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#10222e'; ctx.beginPath(); ctx.arc(x + 1.4, y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
function drawObject(ctx, obj, o, tank){
  ctx.save();
  ctx.translate(obj.x, obj.y);
  ctx.rotate(obj.tilt);
  ctx.scale(obj.flip * obj.s, obj.s);
  if (obj.glow){
    ctx.shadowColor = o.uv ? '#ff6eff' : '#ffe98a';
    ctx.shadowBlur = o.uv ? 26 : 17;
  }
  const c = obj.color, c2 = obj.color2;
  switch (obj.type){
    case 'fish': drawFish(ctx, obj, c, c2); break;
    case 'jelly': drawJelly(ctx, obj, c, c2); break;
    case 'seahorse': drawSeahorse(ctx, obj, c, c2); break;
    case 'turtle': drawTurtle(ctx, obj, c, c2); break;
    case 'crab': drawCrab(ctx, obj, c, c2); break;
    case 'star': drawStar(ctx, obj, c, c2); break;
    case 'shell': drawShell(ctx, obj, c, c2); break;
    case 'coral': drawCoral(ctx, obj, c, c2); break;
    case 'plant': drawPlant(ctx, obj, c, c2); break;
    case 'rock': drawRock(ctx, obj, c, c2); break;
    case 'chest': drawChest(ctx, obj, c, c2); break;
    case 'lantern': drawLantern(ctx, obj, c, c2); break;
    case 'anemone': drawAnemone(ctx, obj, c, c2); break;
    default: drawBubbleCol(ctx, obj, c, c2);
  }
  if (obj.crown) drawCrown(ctx);
  ctx.restore();
}
function bodyPattern(ctx, obj, c2, w, h){
  ctx.save(); ctx.fillStyle = c2; ctx.globalAlpha = 0.85;
  if (obj.pattern === 'stripes'){
    for (let i = 0; i < obj.stripes; i++){
      const x = -w / 2 + (i + 1) * (w / (obj.stripes + 1));
      ctx.fillRect(x - 3, -h / 2, 6, h);
    }
  } else {
    const rnd = mulberry(obj.id * 97 + obj.stripes * 13);
    for (let i = 0; i < obj.stripes + 3; i++){
      ctx.beginPath();
      ctx.arc((rnd() - 0.5) * w, (rnd() - 0.5) * h, 3.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}
function drawFish(ctx, obj, c, c2){
  ctx.fillStyle = c2;
  ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-40, -17); ctx.lineTo(-40, 17); ctx.closePath(); ctx.fill();
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.ellipse(0, 0, 27, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 27, 16, 0, 0, Math.PI * 2); ctx.clip();
  bodyPattern(ctx, obj, c2, 54, 32); ctx.restore();
  ctx.fillStyle = c2;
  ctx.beginPath(); ctx.ellipse(-2, -15, 11, 6, -0.5, 0, Math.PI * 2); ctx.fill();
  eye(ctx, 15, -4, obj.eyes);
  ctx.strokeStyle = '#10222e'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(23, 4, 4, 0.4, 2.2); ctx.stroke();
}
function drawJelly(ctx, obj, c, c2){
  ctx.strokeStyle = c2; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++){
    ctx.beginPath(); ctx.moveTo(i * 9, 6);
    ctx.bezierCurveTo(i * 9 - 8, 20, i * 9 + 8, 30, i * 9 - 4, 44); ctx.stroke();
  }
  ctx.fillStyle = c; ctx.globalAlpha = 0.92;
  ctx.beginPath(); ctx.arc(0, 4, 24, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.save(); ctx.beginPath(); ctx.arc(0, 4, 24, Math.PI, 0); ctx.clip();
  bodyPattern(ctx, obj, c2, 48, 26); ctx.restore();
  eye(ctx, -8, -8, obj.eyes); eye(ctx, 9, -8, obj.eyes);
}
function drawSeahorse(ctx, obj, c, c2){
  ctx.strokeStyle = c; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(6, -26);
  ctx.bezierCurveTo(-14, -8, 14, 8, -2, 24);
  ctx.bezierCurveTo(-12, 34, 4, 40, 10, 32); ctx.stroke();
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.ellipse(12, -28, 13, 9, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(20, -30, 15, 5);
  ctx.fillStyle = c2;
  for (let i = 0; i < obj.stripes + 2; i++){
    ctx.beginPath(); ctx.arc(-4 + (i % 2) * 9, -16 + i * 10, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath(); ctx.ellipse(-13, -6, 10, 5, -0.7, 0, Math.PI * 2); ctx.fill();
  eye(ctx, 14, -31, obj.eyes);
}
function drawTurtle(ctx, obj, c, c2){
  ctx.fillStyle = c2;
  for (const [x, y] of [[-20, 13], [18, 13], [-22, -11], [16, -12]]){
    ctx.beginPath(); ctx.ellipse(x, y, 10, 6, x > 0 ? 0.6 : -0.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(32, -2, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.ellipse(0, 0, 28, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = c2; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(0, 0, 19, 12.5, 0, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < obj.stripes; i++){
    ctx.beginPath();
    ctx.moveTo(-19 + i * (38 / Math.max(1, obj.stripes - 1 || 1)), -11);
    ctx.lineTo(-19 + i * (38 / Math.max(1, obj.stripes - 1 || 1)), 11);
    ctx.stroke();
  }
  eye(ctx, 35, -5, obj.eyes);
}
function drawCrab(ctx, obj, c, c2){
  ctx.strokeStyle = c; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++){
    ctx.beginPath(); ctx.moveTo(-16, 6 + i * 4); ctx.lineTo(-32, 16 + i * 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, 6 + i * 4); ctx.lineTo(32, 16 + i * 6); ctx.stroke();
  }
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.arc(-30, -14, 11, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(30, -14, 11, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 2, 24, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 2, 24, 15, 0, 0, Math.PI * 2); ctx.clip();
  bodyPattern(ctx, obj, c2, 48, 30); ctx.restore();
  ctx.strokeStyle = c; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-7, -10); ctx.lineTo(-8, -20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(7, -10); ctx.lineTo(8, -20); ctx.stroke();
  eye(ctx, -8, -22, obj.eyes); eye(ctx, 8, -22, obj.eyes);
}
function drawStar(ctx, obj, c, c2){
  ctx.fillStyle = c; ctx.beginPath();
  for (let i = 0; i < 10; i++){
    const r = i % 2 ? 13 : 29, a = i * Math.PI / 5 - Math.PI / 2;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = c2;
  const rnd = mulberry(obj.id * 31 + obj.stripes);
  for (let i = 0; i < obj.stripes + 4; i++){
    ctx.beginPath(); ctx.arc((rnd() - 0.5) * 30, (rnd() - 0.5) * 30, 3, 0, Math.PI * 2); ctx.fill();
  }
  eye(ctx, -6, -3, obj.eyes); eye(ctx, 7, -3, obj.eyes);
}
function drawShell(ctx, obj, c, c2){
  ctx.fillStyle = c; ctx.beginPath();
  ctx.moveTo(0, 18);
  for (let a = Math.PI; a >= 0; a -= Math.PI / 9){
    ctx.lineTo(Math.cos(a) * 28, 18 - Math.sin(a) * 34);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = c2; ctx.lineWidth = 2.6;
  for (let i = 0; i < obj.stripes + 2; i++){
    const a = Math.PI - (i + 1) * Math.PI / (obj.stripes + 3);
    ctx.beginPath(); ctx.moveTo(0, 18);
    ctx.lineTo(Math.cos(a) * 27, 18 - Math.sin(a) * 33); ctx.stroke();
  }
  ctx.fillStyle = '#fff7e0';
  ctx.beginPath(); ctx.arc(0, 12, 6.5, 0, Math.PI * 2); ctx.fill();
}
function drawCoral(ctx, obj, c, c2){
  ctx.strokeStyle = c; ctx.lineWidth = 8; ctx.lineCap = 'round';
  const branch = (x, y, len, ang, depth) => {
    if (!depth || len < 7) {
      ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(x, y, 4.6, 0, Math.PI * 2); ctx.fill(); return;
    }
    const nx = x + Math.cos(ang) * len, ny = y + Math.sin(ang) * len;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
    branch(nx, ny, len * 0.72, ang - 0.5, depth - 1);
    branch(nx, ny, len * 0.72, ang + 0.45, depth - 1);
  };
  branch(0, 26, 26, -Math.PI / 2, 3);
  ctx.fillStyle = c2;
  for (let i = 0; i < obj.stripes; i++){
    ctx.beginPath(); ctx.arc(-14 + i * 9, 24, 4, 0, Math.PI * 2); ctx.fill();
  }
}
function drawPlant(ctx, obj, c, c2){
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++){
    ctx.strokeStyle = i % 2 ? c : c2; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(i * 8, 28);
    ctx.bezierCurveTo(i * 8 - 12, 6, i * 8 + 12, -14, i * 8 - 5, -32 - Math.abs(i) * -4);
    ctx.stroke();
  }
  ctx.fillStyle = c2;
  for (let i = 0; i < obj.stripes; i++){
    ctx.beginPath(); ctx.arc(-16 + i * 10, 26, 3.6, 0, Math.PI * 2); ctx.fill();
  }
}
function drawRock(ctx, obj, c, c2){
  ctx.fillStyle = '#5d7d8c'; ctx.beginPath();
  ctx.moveTo(-30, 20); ctx.lineTo(-22, -8); ctx.lineTo(-4, -20); ctx.lineTo(18, -13); ctx.lineTo(30, 8); ctx.lineTo(26, 20);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.ellipse(-8, -14, 13, 7, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = c2;
  for (let i = 0; i < obj.stripes + 2; i++){
    ctx.beginPath(); ctx.arc(-18 + i * 10, 8 - (i % 2) * 9, 3.2, 0, Math.PI * 2); ctx.fill();
  }
  eye(ctx, 8, -2, obj.eyes);
}
function drawChest(ctx, obj, c, c2){
  ctx.fillStyle = '#7a4a21'; ctx.fillRect(-26, -4, 52, 28);
  ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, -4, 26, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd76a'; ctx.fillRect(-4, -26, 8, 50);
  ctx.beginPath(); ctx.arc(0, 4, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#10222e'; ctx.beginPath(); ctx.arc(0, 4, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = c2;
  for (let i = 0; i < obj.stripes; i++){
    ctx.beginPath(); ctx.arc(-18 + i * 12, -14, 3.4, 0, Math.PI * 2); ctx.fill();
  }
}
function drawLantern(ctx, obj, c, c2){
  ctx.strokeStyle = '#3a2c14'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, -22); ctx.stroke();
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.ellipse(0, 2, 19, 25, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = c2; ctx.lineWidth = 2.2;
  for (let i = 0; i < obj.stripes + 1; i++){
    const x = -14 + i * (28 / obj.stripes);
    ctx.beginPath(); ctx.moveTo(x, -20); ctx.quadraticCurveTo(x * 1.35, 2, x, 24); ctx.stroke();
  }
  ctx.fillStyle = '#ffe98a';
  ctx.beginPath(); ctx.arc(0, 2, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2c14'; ctx.fillRect(-9, -27, 18, 6); ctx.fillRect(-9, 24, 18, 6);
}
function drawAnemone(ctx, obj, c, c2){
  ctx.lineCap = 'round';
  for (let i = 0; i < 13; i++){
    const a = Math.PI + i * Math.PI / 12;
    ctx.strokeStyle = i % 2 ? c : c2; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 16);
    ctx.quadraticCurveTo(Math.cos(a) * 20, 16 + Math.sin(a) * 20, Math.cos(a) * 30, 16 + Math.sin(a) * 32);
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath(); ctx.arc(Math.cos(a) * 30, 16 + Math.sin(a) * 32, 3.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.ellipse(0, 18, 17, 10, 0, 0, Math.PI * 2); ctx.fill();
  eye(ctx, -5, 14, obj.eyes); eye(ctx, 6, 14, obj.eyes);
}
function drawBubbleCol(ctx, obj, c, c2){
  ctx.strokeStyle = 'rgba(225,248,255,.9)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++){
    ctx.beginPath();
    ctx.arc(Math.sin(i * 1.7) * 9, 26 - i * 12, 4 + (i % 3) * 2.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.arc(0, 30, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = c2;
  for (let i = 0; i < obj.stripes; i++){
    ctx.beginPath(); ctx.arc(-12 + i * 8, 32, 3, 0, Math.PI * 2); ctx.fill();
  }
}
function drawCrown(ctx){
  ctx.save(); ctx.translate(0, -34);
  ctx.fillStyle = '#ffd76a'; ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-15, 8); ctx.lineTo(-15, -6); ctx.lineTo(-7, 2); ctx.lineTo(0, -11);
  ctx.lineTo(7, 2); ctx.lineTo(15, -6); ctx.lineTo(15, 8); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ef476f';
  ctx.beginPath(); ctx.arc(0, 2, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
