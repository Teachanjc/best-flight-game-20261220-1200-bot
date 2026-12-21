import { MAX_ALT, MAX_SPEED } from './plane.js';

const W = 1280;
const H = 720;
const HORIZON = 330;
const PLANE_X = 380;

export function altToY(alt) {
  return 560 - (alt / MAX_ALT) * 370;
}

export function aheadX(ahead) {
  return PLANE_X + ahead * 1.15;
}

function skyGradient(ctx, fog) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON);
  g.addColorStop(0, fog ? '#e8b7c4' : '#d96a8b');
  g.addColorStop(0.45, fog ? '#f2c9a0' : '#f08a5e');
  g.addColorStop(0.8, fog ? '#f7d9ae' : '#f7c873');
  g.addColorStop(1, '#ffe9b0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, HORIZON + 2);
}

function drawSun(ctx, t) {
  const sx = 1010 + Math.sin(t * 0.05) * 6;
  const sy = 268;
  const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 150);
  glow.addColorStop(0, 'rgba(255,236,170,0.95)');
  glow.addColorStop(0.35, 'rgba(255,200,110,0.55)');
  glow.addColorStop(1, 'rgba(255,200,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 160, sy - 160, 320, 320);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(sx, sy, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffdf8a';
  ctx.beginPath();
  ctx.arc(sx, sy, 26, 0, Math.PI * 2);
  ctx.fill();
}

function drawSkyline(ctx, buildings, baseY, shift, color, windowColor, litSeed) {
  ctx.fillStyle = color;
  for (const b of buildings) {
    const bx = b.x + shift;
    if (bx + b.w < -20 || bx > W + 20) continue;
    ctx.fillRect(bx, baseY - b.h, b.w, b.h + 4);
    if (b.h > 150) {
      ctx.fillRect(bx + b.w * 0.3, baseY - b.h - 14, b.w * 0.16, 14);
    }
  }
  ctx.fillStyle = windowColor;
  for (const b of buildings) {
    const bx = b.x + shift;
    if (bx + b.w < -20 || bx > W + 20) continue;
    const rows = Math.floor(b.h / 22);
    const cols = Math.floor(b.w / 14);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const v = Math.sin(b.x * 12.9898 + r * 78.233 + c * 37.719 + litSeed) * 43758.5453;
        const frac = v - Math.floor(v);
        if (frac > 0.62) ctx.fillRect(bx + 5 + c * 14, baseY - b.h + 8 + r * 22, 5, 7);
      }
    }
  }
}

function drawWater(ctx, t, planeLat) {
  const g = ctx.createLinearGradient(0, HORIZON, 0, H);
  g.addColorStop(0, '#3d8a96');
  g.addColorStop(0.35, '#2a6b7d');
  g.addColorStop(1, '#123a4e');
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);
  ctx.strokeStyle = 'rgba(255,230,180,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const y = HORIZON + 26 + i * 30;
    const off = Math.sin(t * 0.7 + i * 1.7) * 14;
    ctx.moveTo(off - 40, y);
    ctx.lineTo(300 + off, y);
    ctx.moveTo(520 + off, y + 8);
    ctx.lineTo(900 + off, y + 8);
    ctx.moveTo(1020 + off, y);
    ctx.lineTo(1340 + off, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,244,200,0.28)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 26; i++) {
    const y = HORIZON + 12 + ((i * 53 + Math.floor(t * 30)) % 380);
    const x = (i * 211 + Math.floor(t * 12)) % W;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 26, y);
    ctx.stroke();
  }
  const sunPath = ctx.createLinearGradient(0, HORIZON, 0, H);
  sunPath.addColorStop(0, 'rgba(255,214,130,0.28)');
  sunPath.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = sunPath;
  ctx.beginPath();
  ctx.moveTo(920, HORIZON);
  ctx.lineTo(1100, HORIZON);
  ctx.lineTo(1230, H);
  ctx.lineTo(820, H);
  ctx.closePath();
  ctx.fill();
  void planeLat;
}

function drawBuoys(ctx, harbour, plane, t) {
  for (const b of harbour.buoys) {
    const ahead = b.dist - plane.dist;
    if (ahead < -60 || ahead > 1100) continue;
    const depth = Math.max(0, Math.min(1, ahead / 1100));
    const x = aheadX(ahead) + b.lat * 300 * (1 - depth * 0.4);
    const y = HORIZON + 14 + (1 - depth) * 290 + Math.sin(t * 2 + b.phase) * 2;
    const s = 0.5 + (1 - depth) * 0.9;
    ctx.fillStyle = '#e8542f';
    ctx.beginPath();
    ctx.arc(x, y, 7 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(x - 1.5 * s, y - 16 * s, 3 * s, 12 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(x, y + 5 * s, 12 * s, 3 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPiers(ctx, harbour, plane, t) {
  for (const pier of harbour.piers) {
    const ahead = pier.dist - plane.dist;
    if (ahead < -160 || ahead > 1200) continue;
    const depth = Math.max(0, Math.min(1, ahead / 1200));
    const x = aheadX(ahead) + pier.lat * 300 * (1 - depth * 0.4);
    const y = HORIZON + 16 + (1 - depth) * 296;
    const s = 0.55 + (1 - depth) * 1.0;
    ctx.fillStyle = '#7a5a3a';
    ctx.fillRect(x - 70 * s, y - 8 * s, 140 * s, 12 * s);
    ctx.fillStyle = '#a87c4e';
    ctx.fillRect(x - 70 * s, y - 8 * s, 140 * s, 4 * s);
    ctx.fillStyle = '#5d4630';
    for (let i = 0; i < 5; i++) ctx.fillRect(x - 64 * s + i * 30 * s, y + 4 * s, 6 * s, 14 * s);
    ctx.fillStyle = pier.fuel ? '#2f9e6e' : '#e8b23a';
    ctx.beginPath();
    ctx.arc(x - 58 * s, y - 22 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#123a4e';
    ctx.font = 'bold ' + Math.max(11, 13 * s) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pier.label, x, y - 30 * s);
    if (pier.fuel) {
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold ' + Math.max(10, 11 * s) + 'px sans-serif';
      ctx.fillText('FUEL', x + 52 * s, y - 22 * s);
    }
    void t;
  }
}

function drawFerries(ctx, harbour, plane, t) {
  for (const f of harbour.ferries) {
    const pos = ferryAtLocal(f, t);
    const ahead = pos.dist - plane.dist;
    if (ahead < -120 || ahead > 1200) continue;
    const depth = Math.max(0, Math.min(1, ahead / 1200));
    const x = aheadX(ahead) + pos.lat * 300 * (1 - depth * 0.4);
    const y = HORIZON + 16 + (1 - depth) * 292;
    const s = 0.5 + (1 - depth) * 0.9;
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(x - 60 * s, y + 4 * s);
    ctx.lineTo(x + 60 * s, y + 4 * s);
    ctx.lineTo(x + 78 * s, y + 10 * s);
    ctx.lineTo(x - 78 * s, y + 10 * s);
    ctx.closePath();
    ctx.fill();
    if (pos.kind === 'junk') {
      ctx.fillStyle = '#8a4b2d';
      ctx.beginPath();
      ctx.moveTo(x - 34 * s, y - 6 * s);
      ctx.lineTo(x - 10 * s, y - 34 * s);
      ctx.lineTo(x + 8 * s, y - 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c96a3a';
      ctx.beginPath();
      ctx.moveTo(x + 2 * s, y - 6 * s);
      ctx.lineTo(x + 26 * s, y - 30 * s);
      ctx.lineTo(x + 38 * s, y - 6 * s);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#f4f6f0';
      ctx.fillRect(x - 42 * s, y - 26 * s, 84 * s, 30 * s);
      ctx.fillStyle = '#2f7fa8';
      ctx.fillRect(x - 42 * s, y - 26 * s, 84 * s, 7 * s);
      ctx.fillStyle = '#ffd23e';
      for (let i = 0; i < 5; i++) ctx.fillRect(x - 36 * s + i * 16 * s, y - 16 * s, 9 * s, 8 * s);
    }
    void t;
  }
}

function ferryAtLocal(f, t) {
  const d = f.baseDist + f.speed * t * 22;
  const wrapped = ((d % 9000) + 9000) % 9000;
  return { dist: wrapped, lat: f.lat + Math.sin(t * 0.3 + f.hue * 9) * 0.05, kind: f.kind, hue: f.hue };
}

function drawTowers(ctx, harbour, plane) {
  for (const t of harbour.towers) {
    const ahead = t.dist - plane.dist;
    if (ahead < -80 || ahead > 1200) continue;
    const depth = Math.max(0, Math.min(1, ahead / 1200));
    const x = aheadX(ahead) + t.lat * 300 * (1 - depth * 0.4);
    const topY = HORIZON - t.height * (0.35 + (1 - depth) * 0.65);
    const w = 26 + (1 - depth) * 30;
    ctx.fillStyle = '#241d33';
    ctx.fillRect(x - w / 2, topY, w, HORIZON - topY);
    ctx.fillStyle = '#3a2f52';
    ctx.fillRect(x - w / 2, topY, w * 0.3, HORIZON - topY);
    ctx.fillStyle = '#ff5a4e';
    ctx.beginPath();
    ctx.arc(x, topY - 4, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,90,78,0.25)';
    ctx.beginPath();
    ctx.arc(x, topY - 4, 9, 0, Math.PI * 2);
    ctx.fill();
    if (t.name === 'clock') {
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(x, topY + 22, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#241d33';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, topY + 22);
      ctx.lineTo(x, topY + 14);
      ctx.moveTo(x, topY + 22);
      ctx.lineTo(x + 6, topY + 22);
      ctx.stroke();
    }
  }
  for (const c of harbour.cranes) {
    const ahead = c.dist - plane.dist;
    if (ahead < -60 || ahead > 1200) continue;
    const depth = Math.max(0, Math.min(1, ahead / 1200));
    const x = aheadX(ahead) + c.lat * 300 * (1 - depth * 0.4);
    const topY = HORIZON - c.height * (0.35 + (1 - depth) * 0.65);
    ctx.strokeStyle = '#241d33';
    ctx.lineWidth = 4 + (1 - depth) * 3;
    ctx.beginPath();
    ctx.moveTo(x, HORIZON);
    ctx.lineTo(x, topY);
    ctx.lineTo(x + 46, topY - 12);
    ctx.moveTo(x, topY);
    ctx.lineTo(x - 22, topY - 8);
    ctx.stroke();
    ctx.fillStyle = '#e8542f';
    ctx.fillRect(x + 40, topY - 6, 8, 8);
  }
}

function drawRing(ctx, ring, plane, t) {
  const ahead = ring.dist - plane.dist;
  if (ahead < -40 || ahead > 1200) return;
  const depth = Math.max(0, Math.min(1, ahead / 1200));
  const x = aheadX(ahead) + ring.lat * 300 * (1 - depth * 0.4);
  const y = altToY(ring.alt);
  const r = 14 + (1 - depth) * 62;
  const pulse = 0.75 + Math.sin(t * 4) * 0.25;
  ctx.save();
  ctx.globalAlpha = ring.hit ? 0.25 : 0.9;
  ctx.strokeStyle = ring.hit ? '#7dffb0' : '#ffd23e';
  ctx.lineWidth = 5 + pulse * 2;
  ctx.shadowColor = ring.hit ? '#7dffb0' : '#ffb52e';
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(x, y, r - 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = ring.hit ? '#7dffb0' : '#fff3c4';
  ctx.font = 'bold ' + Math.max(12, Math.round(r * 0.42)) + 'px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ring.hit ? 'OK' : 'RING', x, y);
  ctx.restore();
}

function drawSpray(ctx, plane, t) {
  if (plane.spray <= 0 && !plane.onWater) return;
  const y = altToY(0);
  for (let i = 0; i < 14; i++) {
    const spread = ((i * 37 + Math.floor(t * 240)) % 130) - 65;
    const up = ((i * 53 + Math.floor(t * 180)) % 46);
    const a = plane.spray * (1 - up / 60);
    ctx.fillStyle = 'rgba(255,255,255,' + Math.max(0, a).toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(PLANE_X - 30 + spread, y - up, 3 + (up % 5), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlane(ctx, plane, t) {
  const x = PLANE_X;
  const y = altToY(plane.alt);
  const bank = plane.bank * 0.35;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(bank);
  ctx.fillStyle = 'rgba(20,16,40,0.25)';
  ctx.beginPath();
  ctx.ellipse(6, 26, 62, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f7b731';
  ctx.beginPath();
  ctx.ellipse(0, 0, 58, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.beginPath();
  ctx.ellipse(-6, -6, 46, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b6cb0';
  ctx.beginPath();
  ctx.ellipse(28, -7, 14, 8, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(28, -8, 9, 5, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8542f';
  ctx.fillRect(-52, -4, 14, 5);
  ctx.fillStyle = '#f7b731';
  ctx.beginPath();
  ctx.moveTo(-46, -12);
  ctx.lineTo(-30, -12);
  ctx.lineTo(-30, 2);
  ctx.lineTo(-46, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d98a1d';
  ctx.beginPath();
  ctx.moveTo(-58, -2);
  ctx.lineTo(-38, -26);
  ctx.lineTo(-30, -26);
  ctx.lineTo(-34, -2);
  ctx.closePath();
  ctx.fill();
  const propAngle = t * 28;
  ctx.strokeStyle = 'rgba(40,30,20,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(56 + Math.cos(propAngle) * 26, -2 + Math.sin(propAngle) * 26);
  ctx.lineTo(56 - Math.cos(propAngle) * 26, -2 - Math.sin(propAngle) * 26);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(56 + Math.cos(propAngle + 1.57) * 26, -2 + Math.sin(propAngle + 1.57) * 26);
  ctx.lineTo(56 - Math.cos(propAngle + 1.57) * 26, -2 - Math.sin(propAngle + 1.57) * 26);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.arc(56, -2, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.arc(56, -2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a20';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-34, 12);
  ctx.lineTo(-20, 24);
  ctx.moveTo(26, 12);
  ctx.lineTo(14, 24);
  ctx.stroke();
  ctx.fillStyle = '#f7b731';
  ctx.beginPath();
  ctx.ellipse(-26, 26, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(20, 26, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d98a1d';
  ctx.beginPath();
  ctx.ellipse(-26, 26, 26, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(20, 26, 26, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const blink = Math.sin(t * 6) > 0;
  ctx.fillStyle = blink ? '#ff3b30' : '#7a1f1a';
  ctx.beginPath();
  ctx.arc(-56, -4, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = blink ? '#34d17b' : '#14532d';
  ctx.beginPath();
  ctx.arc(52, 8, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawInstruments(ctx, plane) {
  ctx.fillStyle = 'rgba(16,12,30,0.88)';
  ctx.fillRect(0, 596, W, 124);
  ctx.fillStyle = '#2c2440';
  ctx.fillRect(0, 596, W, 3);
  ctx.strokeStyle = '#4a3f66';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 596);
  ctx.lineTo(W, 596);
  ctx.stroke();
  dial(ctx, 70, 658, 46, 'ALT', Math.round(plane.alt), 320, plane.alt / MAX_ALT, '#ffd23e');
  dial(ctx, 180, 658, 46, 'SPD', Math.round(plane.speed), 150, plane.speed / MAX_SPEED, '#7dffb0');
  dial(ctx, 290, 658, 46, 'VSI', Math.round(plane.vspeed), 30, Math.max(-1, Math.min(1, plane.vspeed / 30)), '#7ec8ff');
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HEADING', 420, 610);
  ctx.save();
  ctx.translate(420, 664);
  ctx.fillStyle = '#1c1630';
  ctx.beginPath();
  ctx.arc(0, 0, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a3f66';
  ctx.stroke();
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 12px sans-serif';
  for (let i = 0; i < 8; i++) {
    const a = (i * 45 - plane.heading) * Math.PI / 180;
    const label = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][i];
    const lx = Math.sin(a) * 30;
    const ly = -Math.cos(a) * 30;
    ctx.fillText(label, lx, ly + 4);
  }
  ctx.fillStyle = '#ff5a4e';
  ctx.beginPath();
  ctx.moveTo(0, -42);
  ctx.lineTo(-5, -31);
  ctx.lineTo(5, -31);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FUEL', 500, 622);
  const fw = 190;
  ctx.fillStyle = '#1c1630';
  ctx.fillRect(500, 632, fw, 16);
  ctx.fillStyle = plane.fuel < 20 ? '#ff5a4e' : '#2f9e6e';
  ctx.fillRect(500, 632, fw * (plane.fuel / 100), 16);
  ctx.strokeStyle = '#4a3f66';
  ctx.strokeRect(500, 632, fw, 16);
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(Math.round(plane.fuel) + '%', 500, 668);
  ctx.fillText(plane.flaps ? 'FLAPS DOWN' : 'FLAPS UP', 500, 688);
  ctx.fillStyle = '#fff3c4';
  ctx.fillText('DAMAGE', 720, 622);
  ctx.fillStyle = '#1c1630';
  ctx.fillRect(720, 632, fw, 16);
  ctx.fillStyle = plane.damage > 60 ? '#ff5a4e' : plane.damage > 25 ? '#e8b23a' : '#2f9e6e';
  ctx.fillRect(720, 632, fw * (plane.damage / 100), 16);
  ctx.strokeStyle = '#4a3f66';
  ctx.strokeRect(720, 632, fw, 16);
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(Math.round(plane.damage) + '%', 720, 668);
  ctx.fillText(plane.onWater ? 'ON WATER' : plane.airborne ? 'AIRBORNE' : 'FLYING', 720, 688);
  ctx.fillStyle = plane.stalled ? '#ff5a4e' : '#5a4f78';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(plane.stalled ? 'STALL!' : plane.overspeed ? 'OVER-SPEED!' : plane.fuel < 15 ? 'LOW FUEL' : '', 950, 640);
  ctx.fillStyle = '#b8aee0';
  ctx.font = '11px sans-serif';
  ctx.fillText('W/S throttle  Arrows pitch + bank', 940, 644);
  ctx.fillText('F flaps  G floats  P pause  R restart', 940, 662);
  ctx.fillText('Mouse steers. Land gently: floats level.', 940, 680);
}

function dial(ctx, cx, cy, r, label, value, max, frac, color) {
  ctx.fillStyle = '#1c1630';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a3f66';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = '#5a4f78';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 10; i++) {
    const a = -Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6));
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.stroke();
  }
  const na = -Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(na) * (r - 10), cy + Math.sin(na) * (r - 10));
  ctx.stroke();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#b8aee0';
  ctx.fillText(label, cx, cy + r + 14);
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(String(value), cx, cy + 5);
  void max;
}

function drawHud(ctx, state) {
  const plane = state.plane;
  ctx.fillStyle = 'rgba(16,12,30,0.72)';
  ctx.fillRect(16, 14, 300, 96);
  ctx.strokeStyle = 'rgba(255,210,62,0.6)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16, 14, 300, 96);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ALT', 30, 40);
  ctx.fillText('SPD', 30, 68);
  ctx.fillText('HDG', 30, 96);
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(Math.round(plane.alt) + ' m', 96, 42);
  ctx.fillText(Math.round(plane.speed) + ' kt', 96, 70);
  ctx.fillText(Math.round(plane.heading) + ' deg', 96, 98);
  const target = state.target;
  ctx.fillStyle = 'rgba(16,12,30,0.72)';
  ctx.fillRect(480, 14, 320, 64);
  ctx.strokeStyle = 'rgba(126,200,255,0.6)';
  ctx.strokeRect(480, 14, 320, 64);
  ctx.fillStyle = '#7ec8ff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(target ? 'NEXT: ' + target.label : 'NO TARGET', 640, 38);
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(target ? Math.max(0, Math.round(target.dist - plane.dist)) + ' m' : '--', 640, 64);
  const mission = state.missions[state.missionIndex];
  ctx.fillStyle = 'rgba(16,12,30,0.72)';
  ctx.fillRect(964, 14, 300, 96);
  ctx.strokeStyle = 'rgba(125,255,176,0.6)';
  ctx.strokeRect(964, 14, 300, 96);
  ctx.fillStyle = '#7dffb0';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MISSION ' + (state.missionIndex + 1) + '/3  ' + mission.name, 978, 40);
  ctx.fillStyle = '#fff3c4';
  ctx.font = '13px sans-serif';
  ctx.fillText(mission.brief, 978, 62, 272);
  ctx.font = 'bold 18px monospace';
  ctx.fillStyle = mission.timeLeft < 20 ? '#ff5a4e' : '#fff3c4';
  ctx.fillText('TIME ' + Math.max(0, Math.ceil(mission.timeLeft)) + 's', 978, 92);
  if (state.flash) {
    ctx.fillStyle = 'rgba(16,12,30,0.8)';
    ctx.fillRect(440, 120, 400, 44);
    ctx.strokeStyle = '#ffd23e';
    ctx.strokeRect(440, 120, 400, 44);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.flash, 640, 149);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16,12,30,0.88)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(20,12,34,0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('HARBOUR DAWN PATROL', 640, 150);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('A twin-float seaplane courier over Victoria Harbour at sunrise', 640, 196);
  ctx.fillStyle = '#fff3c4';
  ctx.font = '19px sans-serif';
  ctx.fillText('Three missions: buoy slalom, pier deliveries, fog rescue.', 640, 250);
  ctx.fillText('W/S throttle, arrows pitch and bank, mouse steers, F flaps, G floats, P pause.', 640, 282);
  ctx.fillText('Land on the water gently: floats level, descent slow, inside the buoy lane.', 640, 314);
  ctx.fillStyle = '#7dffb0';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO BEGIN', 640, 380);
  ctx.fillStyle = '#b8aee0';
  ctx.font = '15px sans-serif';
  ctx.fillText('Fuel burns with throttle. Refuel only on the water at a fuel pontoon.', 640, 430);
}

function drawScoreCard(ctx, card, title, buttonLabel, total) {
  ctx.fillStyle = 'rgba(20,12,34,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 104, 600, 446);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7dffb0';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(title, 640, 162);
  ctx.fillStyle = '#fff3c4';
  ctx.font = '20px sans-serif';
  ctx.fillText(card.name, 640, 202);
  const rows = [
    ['Time', card.time + ' s'],
    ['Fuel left', card.fuelLeft + '%'],
    ['Damage', card.damage + '%'],
    ['Rings hit', String(card.ringsHit)],
    ['Parcels', String(card.parcels || 0)],
    ['Landings', card.landings.length ? card.landings.join(', ') : 'none'],
    ['Mission score', String(card.score)]
  ];
  let y = 240;
  for (const row of rows) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#b8aee0';
    ctx.font = '18px sans-serif';
    ctx.fillText(row[0], 420, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(row[1], 860, y);
    y += 30;
  }
  if (total !== null) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('TOTAL SCORE  ' + total, 640, y + 16);
    y += 34;
  }
  ctx.fillStyle = '#7dffb0';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(buttonLabel, 640, y + 18);
}

function drawCrash(ctx, reason) {
  ctx.fillStyle = 'rgba(40,8,12,0.62)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 150, 600, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5a4e';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('CRASHED', 640, 220);
  ctx.fillStyle = '#fff3c4';
  ctx.font = '21px sans-serif';
  ctx.fillText(reason, 640, 272);
  ctx.fillStyle = '#b8aee0';
  ctx.font = '17px sans-serif';
  ctx.fillText('The harbour keeps the wreck. The dawn keeps flying.', 640, 312);
  ctx.fillStyle = '#7dffb0';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('PRESS R TO TRY AGAIN', 640, 420);
}

export function render(ctx, state) {
  const plane = state.plane;
  const harbour = state.harbour;
  const fog = state.missionIndex === 2 && state.phase !== 'title';
  skyGradient(ctx, fog);
  drawSun(ctx, state.t);
  const shift = -plane.lat * 90 - plane.dist * 0.02;
  drawSkyline(ctx, harbour.north, HORIZON, shift, '#3a2f52', 'rgba(255,210,110,0.85)', 1);
  drawSkyline(ctx, harbour.south, HORIZON + 4, shift * 1.6 - 30, '#2c2440', 'rgba(255,190,90,0.7)', 7);
  drawWater(ctx, state.t, plane.lat);
  drawBuoys(ctx, harbour, plane, state.t);
  drawPiers(ctx, harbour, plane, state.t);
  drawFerries(ctx, harbour, plane, state.t);
  drawTowers(ctx, harbour, plane);
  if (state.phase === 'flying' || state.phase === 'paused' || state.phase === 'landed') {
    const mission = state.missions[state.missionIndex];
    if (mission.id === 0) {
      for (const ring of mission.rings) drawRing(ctx, ring, plane, state.t);
    }
  }
  if (state.phase === 'title') {
    drawPlane(ctx, { ...plane, alt: 0, bank: 0 }, state.t);
  } else {
    drawPlane(ctx, plane, state.t);
  }
  drawSpray(ctx, plane, state.t);
  if (fog) {
    const fg = ctx.createLinearGradient(0, 0, 0, H);
    fg.addColorStop(0, 'rgba(232,222,214,0.34)');
    fg.addColorStop(0.6, 'rgba(232,222,214,0.18)');
    fg.addColorStop(1, 'rgba(232,222,214,0.05)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, W, H);
  }
  if (state.phase === 'title') {
    drawTitle(ctx, state);
    return;
  }
  drawInstruments(ctx, plane);
  drawHud(ctx, state);
  if (state.phase === 'paused') {
    ctx.fillStyle = 'rgba(20,12,34,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 640, 350);
    ctx.font = '20px sans-serif';
    ctx.fillText('Press P to keep flying', 640, 392);
  }
  if (state.phase === 'missionComplete' && state.card) {
    drawScoreCard(ctx, state.card, 'MISSION COMPLETE', 'PRESS ENTER FOR THE NEXT MISSION', null);
  }
  if (state.phase === 'allComplete' && state.card) {
    drawScoreCard(ctx, state.card, 'ALL MISSIONS COMPLETE', 'PRESS R TO FLY AGAIN', state.totalScore);
  }
  if (state.phase === 'crashed') {
    drawCrash(ctx, state.crashReason || 'The plane came down hard.');
  }
}
