// Cockpit panel, flight tapes, minimap and mission overlays.
import { RINGS, TOWN } from './world.js';
import { headingDeg, missionText } from './flight.js';
import { W, H } from './render.js';

function box(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill; ctx.fill();
}

function tape(ctx, x, label, value, unit, color) {
  box(ctx, x, 118, 132, 104, 14, 'rgba(8,18,30,.78)');
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = color;
  ctx.font = 'bold 19px Verdana,Arial,sans-serif'; ctx.fillText(label, x + 66, 148);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 43px Verdana,Arial,sans-serif';
  ctx.fillText(String(value), x + 66, 194);
  ctx.fillStyle = '#cfe8ff'; ctx.font = 'bold 15px Verdana,Arial,sans-serif';
  ctx.fillText(unit, x + 66, 214);
}

function gauge(ctx, cx, cy, r, label, frac, text, color) {
  ctx.fillStyle = '#0b1522';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8fb6cc'; ctx.lineWidth = 3; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    ctx.strokeStyle = i % 5 ? '#6f8fa3' : '#ffffff'; ctx.lineWidth = i % 5 ? 2 : 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9));
    ctx.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2));
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(a) * (r - 13), cy + Math.sin(a) * (r - 13)); ctx.stroke();
  ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
  ctx.textAlign = 'center'; ctx.fillStyle = '#bfe3ff';
  ctx.font = 'bold 13px Verdana,Arial,sans-serif'; ctx.fillText(label, cx, cy + r - 13);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 17px Verdana,Arial,sans-serif'; ctx.fillText(text, cx, cy + 25);
}

function attitude(ctx, cx, cy, r, s) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(cx, cy); ctx.rotate(-s.roll);
  const off = s.pitch * 95;
  ctx.fillStyle = '#3f8fd2'; ctx.fillRect(-r - 8, -r - 8 + off, r * 2 + 16, r + 8);
  ctx.fillStyle = '#8a5a34'; ctx.fillRect(-r - 8, off, r * 2 + 16, r + 8);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-r, off); ctx.lineTo(r, off); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#8fb6cc'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 10, cy); ctx.lineTo(cx, cy + 8);
  ctx.lineTo(cx + 10, cy); ctx.lineTo(cx + 34, cy); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#bfe3ff';
  ctx.font = 'bold 13px Verdana,Arial,sans-serif'; ctx.fillText('ATTITUDE', cx, cy + r - 8);
}

function minimap(ctx, s) {
  const cx = 1128, cy = 618, r = 76;
  ctx.fillStyle = 'rgba(10,28,34,.92)';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7fd4c1'; ctx.lineWidth = 3; ctx.stroke();
  const px = x => cx + x / 2400 * r;
  const pz = z => cy + r - (z + 1100) / 6100 * r * 2;
  ctx.strokeStyle = '#55b6d9'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(px(-700), pz(-900)); ctx.quadraticCurveTo(px(-430), pz(2100), px(-760), pz(5000)); ctx.stroke();
  ctx.fillStyle = '#f2d492'; ctx.fillRect(px(TOWN.x) - 8, pz(TOWN.z) - 8, 16, 16);
  ctx.fillStyle = '#fff'; ctx.fillRect(px(0) - 3, pz(-420), 6, 18); ctx.fillRect(px(0) - 3, pz(3920), 6, 18);
  RINGS.forEach((ring, i) => {
    ctx.strokeStyle = i < s.ring ? '#62ff96' : i === s.ring ? '#ffd23e' : '#62d8ff';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(px(ring.x), pz(ring.z), i === s.ring ? 9 : 6, 0, Math.PI * 2); ctx.stroke();
  });
  ctx.save(); ctx.translate(px(s.x), pz(s.z)); ctx.rotate(s.heading);
  ctx.fillStyle = '#ff5147';
  ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(9, 10); ctx.lineTo(0, 5); ctx.lineTo(-9, 10); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.textAlign = 'center'; ctx.fillStyle = '#bff5e8';
  ctx.font = 'bold 13px Verdana,Arial,sans-serif'; ctx.fillText('VALLEY MAP', cx, cy - r + 18);
}

export function drawHud(ctx, s) {
  const alt = Math.max(0, Math.round(s.y * 3.2));
  const spd = Math.round(s.speed * 1.55);
  const hdg = headingDeg(s);
  box(ctx, 318, 16, 644, 72, 16, 'rgba(8,18,30,.82)');
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 27px Verdana,Arial,sans-serif'; ctx.fillText(missionText(s), W / 2, 49);
  const mins = String(Math.floor(s.time / 60)).padStart(2, '0');
  const secs = String(Math.floor(s.time % 60)).padStart(2, '0');
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 20px Verdana,Arial,sans-serif';
  ctx.fillText(`RINGS ${s.ring}/${RINGS.length}    SCORE ${s.score}    TIME ${mins}:${secs}`, W / 2, 77);
  tape(ctx, 22, 'ALTITUDE', alt, 'FEET', '#62d8ff');
  tape(ctx, W - 154, 'AIRSPEED', spd, 'KNOTS', '#7dff9a');
  box(ctx, 508, 98, 264, 46, 12, 'rgba(8,18,30,.78)');
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 25px Verdana,Arial,sans-serif';
  ctx.fillText(`HDG ${String(hdg).padStart(3, '0')}°`, W / 2, 140);
  ctx.font = 'bold 13px Verdana,Arial,sans-serif'; ctx.fillStyle = '#9fd8ff';
  for (let d = -60; d <= 60; d += 30) {
    const label = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(((hdg + d) % 360 + 360) % 360 / 45) % 8];
    ctx.fillText(d === 0 ? '▼' : label, W / 2 + d * 1.9, 112);
  }
  if (s.messageT > 0) {
    box(ctx, 290, 158, 700, 52, 14, 'rgba(24,92,46,.88)');
    ctx.fillStyle = '#eaffea'; ctx.font = 'bold 24px Verdana,Arial,sans-serif';
    ctx.fillText(s.message, W / 2, 192);
  }
  if (s.stall) {
    box(ctx, 470, 222, 340, 52, 12, 'rgba(170,24,18,.92)');
    ctx.fillStyle = '#fff'; ctx.font = 'bold 30px Verdana,Arial,sans-serif';
    ctx.fillText('⚠ STALL', W / 2, 258);
  }
  const panel = ctx.createLinearGradient(0, 528, 0, H);
  panel.addColorStop(0, '#26313d'); panel.addColorStop(0.12, '#141c26'); panel.addColorStop(1, '#090f16');
  ctx.fillStyle = panel; ctx.fillRect(0, 532, W, H - 532);
  ctx.fillStyle = '#ffd23e'; ctx.fillRect(0, 532, W, 4);
  attitude(ctx, 250, 626, 72, s);
  gauge(ctx, 430, 626, 68, 'ALTIMETER', Math.min(1, alt / 2600), `${alt} FT`, '#62d8ff');
  gauge(ctx, 592, 626, 68, 'AIRSPEED', Math.min(1, spd / 330), `${spd} KT`, '#7dff9a');
  gauge(ctx, 754, 626, 68, 'FUEL', s.fuel / 100, `${Math.round(s.fuel)}%`, s.fuel < 22 ? '#ff5147' : '#ffd23e');
  ctx.textAlign = 'left'; ctx.fillStyle = '#bfe3ff'; ctx.font = 'bold 15px Verdana,Arial,sans-serif';
  ctx.fillText('THROTTLE  W / S', 858, 578);
  box(ctx, 858, 590, 178, 24, 8, '#0b1522');
  box(ctx, 860, 592, 174 * s.throttle, 20, 7, '#ff8c3b');
  ctx.fillStyle = '#fff'; ctx.font = 'bold 17px Verdana,Arial,sans-serif';
  ctx.fillText(`${Math.round(s.throttle * 100)}%`, 922, 608);
  ctx.fillStyle = '#bfe3ff'; ctx.font = 'bold 15px Verdana,Arial,sans-serif';
  ctx.fillText('ARROWS / A D  STEER', 858, 648);
  ctx.fillText('SPACE BRAKE · R RESTART', 858, 674);
  minimap(ctx, s);
}

export function drawOverlay(ctx, s) {
  if (s.mode === 'flying') return;
  ctx.fillStyle = s.mode === 'menu' ? 'rgba(8,14,28,.38)' : 'rgba(8,14,28,.58)';
  ctx.fillRect(0, 0, W, 532);
  box(ctx, 300, 176, 680, 300, 24, 'rgba(10,22,38,.9)');
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 54px Verdana,Arial,sans-serif';
  ctx.fillText(s.mode === 'menu' ? 'EMBER VALLEY FLIGHT' : s.landed ? '✈ MISSION COMPLETE' : 'AIRCRAFT DOWN', W / 2, 248);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 25px Verdana,Arial,sans-serif';
  const lines = s.mode === 'menu'
    ? ['Thread 5 golden rings over the valley,', 'then land gently on the far runway.', 'W/S throttle · Arrows or A/D steer · Mouse steers too']
    : [`Score ${s.score}   ·   Rings ${s.ring}/${RINGS.length}   ·   Best ${s.best}`,
       s.landed ? 'Smooth touchdown. The valley is yours.' : 'Watch the stall warning and flare before touchdown.',
       'Press R or click to fly again'];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 302 + i * 42));
  box(ctx, 510, 414, 260, 48, 14, '#d63b2c');
  ctx.fillStyle = '#fff'; ctx.font = 'bold 24px Verdana,Arial,sans-serif';
  ctx.fillText(s.mode === 'menu' ? '▶  TAKE OFF' : '↻  FLY AGAIN', W / 2, 446);
}
