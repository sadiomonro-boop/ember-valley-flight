// Input, game loop, procedural engine sound and screenshot scene presets.
import { newFlight, stepFlight } from './flight.js';
import { drawWorld, W, H } from './render.js';
import { drawHud, drawOverlay } from './hud.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
let state = newFlight();
const keys = new Set();
let mouse = null;
let audio = null;

function startAudio() {
  if (audio) { audio.ctx.resume(); return; }
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ac.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 72;
    const gain = ac.createGain(); gain.gain.value = 0.018;
    const filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    osc.connect(filter).connect(gain).connect(ac.destination); osc.start();
    audio = { ctx: ac, osc, gain };
  } catch { audio = null; }
}

function chime() {
  if (!audio) return;
  const t = audio.ctx.currentTime;
  for (const [i, freq] of [880, 1318].entries()) {
    const o = audio.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
    const g = audio.ctx.createGain();
    g.gain.setValueAtTime(0.08, t + i * 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.12 + 0.35);
    o.connect(g).connect(audio.ctx.destination);
    o.start(t + i * 0.12); o.stop(t + i * 0.12 + 0.4);
  }
}

function begin() {
  if (state.mode === 'menu') { state.mode = 'flying'; startAudio(); return; }
  if (state.mode !== 'flying') { state = newFlight(); state.mode = 'flying'; startAudio(); }
}

addEventListener('keydown', e => {
  keys.add(e.code);
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'Enter') begin();
  if (e.code === 'KeyR') { state = newFlight(); state.mode = 'flying'; startAudio(); }
  if (e.code === 'KeyP' && state.mode === 'flying') state.mode = 'menu';
});
addEventListener('keyup', e => keys.delete(e.code));
canvas.addEventListener('pointermove', e => {
  const r = canvas.getBoundingClientRect();
  mouse = { x: (e.clientX - r.left) / r.width * 2 - 1, y: (e.clientY - r.top) / r.height * 2 - 1 };
});
canvas.addEventListener('pointerdown', begin);

function readInput() {
  let roll = 0, pitch = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) roll -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) roll += 1;
  if (keys.has('ArrowUp')) pitch += 1;
  if (keys.has('ArrowDown')) pitch -= 1;
  if (mouse && state.mode === 'flying' && Math.abs(mouse.x) > 0.16) roll = mouse.x;
  if (mouse && state.mode === 'flying' && Math.abs(mouse.y) > 0.2) pitch = -mouse.y * 0.8;
  return {
    roll, pitch,
    throttleUp: keys.has('KeyW') || keys.has('ShiftLeft'),
    throttleDown: keys.has('KeyS') || keys.has('ControlLeft'),
    brake: keys.has('Space'),
  };
}

// Deterministic scenes so the maker screenshots show the real game at its best.
function applyShot(n) {
  state.mode = 'flying';
  if (n === 1) Object.assign(state, { x: 0, y: 152, z: -860, heading: 0, speed: 126, throttle: 0.78, ring: 0, score: 0, time: 6, fuel: 97 });
  if (n === 2) Object.assign(state, { x: 250, y: 198, z: 860, heading: 0.28, roll: 0.34, pitch: 0.05, speed: 148, throttle: 0.84, ring: 1, score: 720, time: 38, fuel: 89, message: 'RING 1 CLEAR  +720', messageT: 3 });
  if (n === 3) Object.assign(state, { x: -180, y: 292, z: 1580, heading: -0.18, roll: -0.42, pitch: 0.1, speed: 162, throttle: 0.9, ring: 2, score: 1540, time: 71, fuel: 81 });
  if (n === 4) Object.assign(state, { x: 0, y: 118, z: 3340, heading: 0, roll: 0.03, pitch: -0.05, speed: 104, throttle: 0.46, ring: 5, score: 3980, time: 132, fuel: 68, message: 'ALL RINGS CLEAR — LAND ON THE FAR RUNWAY', messageT: 3 });
}
const shot = Number(new URLSearchParams(location.search).get('shot') || 0);
if (shot >= 1 && shot <= 4) applyShot(shot);

let last = performance.now(), lastRing = state.ring;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) stepFlight(state, readInput(), dt);
  if (state.ring !== lastRing) { lastRing = state.ring; chime(); }
  if (audio) {
    audio.osc.frequency.value = 52 + state.throttle * 78 + state.speed * 0.12;
    audio.gain.gain.value = state.mode === 'flying' ? 0.02 : 0.004;
  }
  ctx.clearRect(0, 0, W, H);
  drawWorld(ctx, state, now);
  drawHud(ctx, state);
  drawOverlay(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
