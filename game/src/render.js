// Chase-view renderer: sunset sky, valley terrain, town, rings and the aircraft.
import { BUILDINGS, CLOUDS, FAR_RUNWAY, HOME_RUNWAY, RINGS, TREES, fieldColor, groundHeight, riverX } from './world.js';

export const W = 1280, H = 720;
let cam = { x: 0, y: 130, z: -1040, fx: 0, fz: 1, rx: 1, rz: 0 };

export function setCamera(s) {
  const fx = Math.sin(s.heading), fz = Math.cos(s.heading);
  cam = {
    x: s.x - fx * 74, y: s.y + 25, z: s.z - fz * 74,
    fx, fz, rx: fz, rz: -fx, pitch: s.pitch,
  };
}

export function project(x, y, z) {
  const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
  const cz = dx * cam.fx + dz * cam.fz;
  if (cz < 8) return null;
  const cx = dx * cam.rx + dz * cam.rz;
  const f = 640;
  return { x: W / 2 + cx / cz * f, y: H * 0.44 - (dy / cz) * f + cam.pitch * 130, z: cz, s: f / cz };
}

function poly(ctx, pts, fill, stroke) {
  if (pts.some(p => !p)) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
}

function drawSky(ctx, s) {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.72);
  g.addColorStop(0, '#24365e'); g.addColorStop(0.42, '#4f7fb8');
  g.addColorStop(0.72, '#f2a65e'); g.addColorStop(1, '#ffd98a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const sunDir = Math.cos(s.heading) * 0.5 + 0.5;
  const sx = 240 + sunDir * 260, sy = 250;
  const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 230);
  glow.addColorStop(0, 'rgba(255,244,190,.95)');
  glow.addColorStop(0.22, 'rgba(255,190,90,.55)');
  glow.addColorStop(1, 'rgba(255,160,70,0)');
  ctx.fillStyle = glow; ctx.fillRect(sx - 240, sy - 240, 480, 480);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
}

function drawTerrain(ctx, s) {
  const cell = 150, range = 2100;
  const cells = [];
  const gx0 = Math.round((s.x - range) / cell), gx1 = Math.round((s.x + range) / cell);
  const gz0 = Math.round((s.z - 500) / cell), gz1 = Math.round((s.z + range + 900) / cell);
  for (let gx = gx0; gx <= gx1; gx++) {
    for (let gz = gz0; gz <= gz1; gz++) {
      const x = gx * cell, z = gz * cell;
      const cz = (x - cam.x) * cam.fx + (z - cam.z) * cam.fz;
      if (cz < -80 || cz > 3600) continue;
      cells.push({ x, z, cz });
    }
  }
  cells.sort((a, b) => b.cz - a.cz);
  for (const c of cells) {
    const corners = [[0, 0], [cell, 0], [cell, cell], [0, cell]].map(([ox, oz]) => {
      const x = c.x + ox, z = c.z + oz;
      return project(x, groundHeight(x, z), z);
    });
    if (corners.some(p => !p)) continue;
    const h = groundHeight(c.x + cell / 2, c.z + cell / 2);
    const fog = Math.min(0.62, Math.max(0, c.cz / 4200));
    poly(ctx, corners, fieldColor(c.x + cell / 2, c.z + cell / 2, h));
    if (fog > 0.08) poly(ctx, corners, `rgba(242,176,110,${fog * 0.55})`);
  }
}

function drawRiver(ctx, s) {
  ctx.lineCap = 'round';
  for (let z = Math.floor((s.z - 400) / 160) * 160; z < s.z + 3200; z += 160) {
    const a = project(riverX(z), groundHeight(riverX(z), z) + 3, z);
    const b = project(riverX(z + 160), groundHeight(riverX(z + 160), z + 160) + 3, z + 160);
    if (!a || !b || a.z < 150) continue;
    ctx.strokeStyle = 'rgba(110,215,245,.9)';
    ctx.lineWidth = Math.min(46, Math.max(2, 40 * a.s));
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
}

function drawRunway(ctx, r, label) {
  const hw = r.w / 2;
  const pts = [[-hw, r.z0], [hw, r.z0], [hw, r.z1], [-hw, r.z1]]
    .map(([ox, z]) => project(r.x + ox, 2, z));
  poly(ctx, pts, '#23272f', '#ffffff');
  for (let i = -2; i <= 2; i++) {
    const a = project(r.x + i * hw * 0.34, 3, r.z0 + 14);
    const b = project(r.x + i * hw * 0.34, 3, r.z0 + 78);
    if (!a || !b) continue;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, 9 * a.s);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  for (let z = r.z0 + 45; z < r.z1 - 30; z += 92) {
    const a = project(r.x, 3, z), b = project(r.x, 3, z + 44);
    if (!a || !b) continue;
    ctx.strokeStyle = '#fff8dc'; ctx.lineWidth = Math.max(1.5, 5 * a.s);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  for (const side of [-1, 1]) {
    for (let z = r.z0 + 20; z < r.z1; z += 110) {
      const p = project(r.x + side * (hw + 7), 5, z);
      if (!p) continue;
      ctx.fillStyle = '#ffe66d';
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.6, 4.5 * p.s), 0, Math.PI * 2); ctx.fill();
    }
  }
  const t = project(r.x, 4, r.z0 + 95);
  if (t && t.z < 2200) {
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
    ctx.font = `bold ${Math.max(11, Math.min(34, 30 * t.s))}px Verdana,Arial,sans-serif`;
    ctx.fillText(label, t.x, t.y);
  }
}

function drawBuildings(ctx) {
  const list = BUILDINGS.map(b => ({ b, p: project(b.x, b.h, b.z) })).filter(o => o.p && o.p.z < 3400);
  list.sort((a, b2) => b2.p.z - a.p.z);
  for (const { b } of list) {
    const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2;
    const base = groundHeight(b.x, b.z);
    const top = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => project(x, base + b.h, z));
    const front = [project(x0, base, z0), project(x1, base, z0), project(x1, base + b.h, z0), project(x0, base + b.h, z0)];
    const side = [project(x1, base, z0), project(x1, base, z1), project(x1, base + b.h, z1), project(x1, base + b.h, z0)];
    poly(ctx, front, b.tone); poly(ctx, side, '#9aa7b4'); poly(ctx, top, b.roof, 'rgba(60,40,30,.35)');
    const c = project(b.x, base + b.h * 0.62, z0 - 1);
    if (c && c.z < 1500) {
      ctx.fillStyle = 'rgba(255,226,130,.95)';
      const w = Math.max(2, 15 * c.s);
      ctx.fillRect(c.x - w, c.y, w * 0.55, w * 0.7);
      ctx.fillRect(c.x + w * 0.35, c.y, w * 0.55, w * 0.7);
    }
  }
}

function drawTreesAndClouds(ctx) {
  for (const t of TREES) {
    const base = groundHeight(t.x, t.z);
    const p = project(t.x, base + t.s, t.z);
    if (!p || p.z > 2600) continue;
    const w = Math.max(2, t.s * 0.75 * p.s), h = Math.max(4, t.s * 2.1 * p.s);
    ctx.fillStyle = '#275c36';
    ctx.beginPath(); ctx.moveTo(p.x, p.y - h * 0.45);
    ctx.lineTo(p.x - w, p.y + h * 0.5); ctx.lineTo(p.x + w, p.y + h * 0.5);
    ctx.closePath(); ctx.fill();
  }
  for (const c of CLOUDS) {
    const p = project(c.x, c.y, c.z);
    if (!p || p.z > 4200) continue;
    const w = c.s * p.s;
    ctx.fillStyle = 'rgba(255,244,230,.82)';
    for (const [ox, oy, r] of [[-0.45, 0.08, 0.42], [0, -0.12, 0.58], [0.48, 0.06, 0.44]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * w, p.y + oy * w, r * w, r * w * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawRings(ctx, s, now) {
  RINGS.forEach((ring, i) => {
    const pts = [];
    for (let k = 0; k <= 42; k++) {
      const a = k / 42 * Math.PI * 2;
      pts.push(project(ring.x + Math.cos(a) * ring.r, ring.y + Math.sin(a) * ring.r, ring.z));
    }
    if (pts.some(p => !p)) return;
    const active = i === s.ring, done = i < s.ring;
    ctx.beginPath();
    pts.forEach((p, k) => k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.strokeStyle = done ? 'rgba(90,255,150,.75)' : active ? '#ffd23e' : 'rgba(90,220,255,.8)';
    ctx.lineWidth = active ? 11 + Math.sin(now * 0.006) * 2.5 : 6;
    ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = active ? 24 : 8;
    ctx.stroke(); ctx.shadowBlur = 0;
    if (active) {
      const c = project(ring.x, ring.y + ring.r + 28, ring.z);
      if (c) {
        ctx.fillStyle = '#fff2a8'; ctx.textAlign = 'center';
        ctx.font = 'bold 25px Verdana,Arial,sans-serif';
        ctx.fillText(`▼ RING ${i + 1}`, c.x, c.y);
      }
    }
  });
}

export function drawPlane(ctx, s, now) {
  const shadow = project(s.x, groundHeight(s.x, s.z) + 3, s.z);
  if (shadow) {
    ctx.fillStyle = 'rgba(20,30,20,.34)';
    ctx.beginPath(); ctx.ellipse(shadow.x, shadow.y, 58 * shadow.s + 12, 13 * shadow.s + 4, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.save();
  ctx.translate(W / 2, H * 0.575);
  ctx.scale(0.84, 0.84);
  ctx.rotate(s.roll * 0.72);
  const bob = Math.sin(now * 0.004) * 2;
  ctx.translate(0, bob);
  ctx.fillStyle = 'rgba(240,248,255,.28)';
  ctx.beginPath(); ctx.ellipse(0, -18, 13, 66, 0, 0, Math.PI * 2); ctx.fill();
  const wing = ctx.createLinearGradient(-235, 0, 235, 0);
  wing.addColorStop(0, '#c63d2e'); wing.addColorStop(0.5, '#f4f6f8'); wing.addColorStop(1, '#c63d2e');
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-238, 26); ctx.lineTo(-58, -4); ctx.lineTo(58, -4); ctx.lineTo(238, 26);
  ctx.lineTo(222, 48); ctx.lineTo(54, 28); ctx.lineTo(-54, 28); ctx.lineTo(-222, 48);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7c241c'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(-238, 24, 52, 15); ctx.fillRect(186, 24, 52, 15);
  const body = ctx.createLinearGradient(-34, 0, 34, 0);
  body.addColorStop(0, '#aeb9c4'); body.addColorStop(0.45, '#ffffff'); body.addColorStop(1, '#8fa0ae');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -96); ctx.quadraticCurveTo(31, -58, 29, 8);
  ctx.quadraticCurveTo(27, 66, 13, 96); ctx.lineTo(-13, 96);
  ctx.quadraticCurveTo(-27, 66, -29, 8); ctx.quadraticCurveTo(-31, -58, 0, -96);
  ctx.fill(); ctx.strokeStyle = '#5d6b78'; ctx.stroke();
  ctx.fillStyle = '#d63b2c'; ctx.fillRect(-29, 34, 58, 17);
  const canopy = ctx.createLinearGradient(0, -72, 0, -8);
  canopy.addColorStop(0, '#bfeaff'); canopy.addColorStop(1, '#16658f');
  ctx.fillStyle = canopy;
  ctx.beginPath(); ctx.ellipse(0, -38, 19, 37, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#eaf8ff'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#d63b2c';
  ctx.beginPath(); ctx.moveTo(-72, 92); ctx.lineTo(0, 68); ctx.lineTo(72, 92); ctx.lineTo(58, 108); ctx.lineTo(-58, 108); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, 58); ctx.lineTo(13, 104); ctx.lineTo(-13, 104); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#26313d';
  ctx.beginPath(); ctx.arc(0, -98, 10, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawWorld(ctx, s, now) {
  setCamera(s);
  drawSky(ctx, s);
  drawTerrain(ctx, s);
  drawRiver(ctx, s);
  drawRunway(ctx, HOME_RUNWAY, 'EMBER 09');
  drawRunway(ctx, FAR_RUNWAY, 'EMBER 27');
  drawBuildings(ctx);
  drawTreesAndClouds(ctx);
  drawRings(ctx, s, now);
  drawPlane(ctx, s, now);
}
