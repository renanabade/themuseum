// The guide: an arrow made of the same light as the pieces. It gathers near the target,
// taps once and dissolves. It has its own canvas, so it takes no particles from the scene.
import { calm } from '../ui/dom.js';
import { arrowCanvas } from './elements.js';
import { view } from './particles.js';

const SIDE = 320,
  TIP = 120, // where the tip sits inside the canvas
  N = 420;
const c = arrowCanvas.getContext('2d');
const speck = (color) => {
  const g = document.createElement('canvas');
  g.width = g.height = 32;
  const x = g.getContext('2d'),
    r = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, `rgba(${color},1)`);
  r.addColorStop(0.22, `rgba(${color},.75)`);
  r.addColorStop(0.5, `rgba(${color},.14)`);
  r.addColorStop(1, `rgba(${color},0)`);
  x.fillStyle = r;
  x.fillRect(0, 0, 32, 32);
  return g;
};
const pale = speck('232,234,245'),
  ember = speck('255,84,54');
const chance = (a) => (Math.random() + Math.random() - 1) * a;

// it points up and to the left: a shaft and two barbs leaving the tip
const points = Array.from({ length: N }, (_, i) => {
  const t = Math.random(),
    [dx, dy, l] = i % 5 < 2 ? [0.707, 0.707, 82] : i % 2 ? [1, 0.06, 40] : [0.06, 1, 40],
    g = Math.random() * 6.28,
    r = 50 + Math.random() * 70;
  return {
    x: dx * l * t + chance(6),
    y: dy * l * t + chance(6),
    // where it comes from and goes to when there is no arrow
    sx: 28 + Math.cos(g) * r,
    sy: 28 + Math.sin(g) * r,
    delay: Math.random() * 0.45,
    d: 2.5 + Math.random() ** 3 * 7,
    f: Math.random() * 6.28,
    color: Math.random() < 0.22 ? ember : pale,
  };
});

let formed = 0, // 0 dissolved, 1 formed
  wanted = 0,
  tap = 1, // 0 to 1 during the tap; 1 at rest
  x = 0,
  y = 0,
  ax = 0,
  ay = 0,
  side = 1, // -1: mirrored, when the target is on the right edge
  toSide = 1,
  before = 0,
  id = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - before) / 1000) * view.pace;
  before = now;
  formed = Math.max(0, Math.min(1, formed + (wanted ? dt / 0.65 : -dt / 0.8)));
  tap = Math.min(1, tap + dt / 0.45);
  const k = 1 - Math.exp(-dt * 11);
  x += (ax - x) * k;
  y += (ay - y) * k;
  side += (toSide - side) * k;
  arrowCanvas.style.transform = `translate(${x - TIP}px,${y - TIP}px)`;
  const dpr = Math.min(2, devicePixelRatio || 1);
  if (arrowCanvas.width != SIDE * dpr) arrowCanvas.width = arrowCanvas.height = SIDE * dpr;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, SIDE, SIDE);
  c.globalCompositeOperation = 'lighter';
  // pulls back a little before touching
  const size = view.W < 600 ? 0.62 : 1,
    back = 9 - Math.sin(tap * Math.PI) * 13;
  for (const p of points) {
    let q = Math.max(0, Math.min(1, formed * 1.45 - p.delay));
    q = q * q * (3 - 2 * q);
    if (q < 0.01) continue;
    const s = calm ? 1 : q,
      turn = (1 - s) * 1.1,
      vx = p.sx + (p.x + back - p.sx) * s + Math.sin(now / 420 + p.f) * 0.9,
      vy = p.sy + (p.y + back - p.sy) * s + Math.cos(now / 380 + p.f) * 0.9,
      px = TIP + side * (vx - Math.sin(turn) * (vy - 28)) * size,
      py = TIP + (vy + Math.sin(turn) * (vx - 28)) * size;
    c.globalAlpha = q * (0.75 + 0.25 * Math.sin(now / 240 + p.f));
    c.drawImage(p.color, px - p.d / 2, py - p.d / 2, p.d, p.d);
  }
  // the ring of the tap starts at the tip
  if (tap > 0.4 && tap < 1) {
    const o = (tap - 0.4) / 0.6;
    c.globalAlpha = (1 - o) * 0.9;
    c.strokeStyle = '#ff5436';
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(TIP, TIP, (6 + o * 34) * size, 0, 7);
    c.stroke();
  }
  id = formed || wanted || tap < 1 ? requestAnimationFrame(frame) : 0;
}
const start = () => {
  if (id) return;
  before = performance.now();
  id = requestAnimationFrame(frame);
};
export const arrow = {
  // dissolved, it is born in place; formed, it slides to the next target
  aim(nx, ny, mirrored) {
    toSide = mirrored ? -1 : 1;
    ax = nx;
    ay = ny;
    if (formed < 0.15) {
      x = nx;
      y = ny;
      side = toSide;
    }
    wanted = 1;
    start();
  },
  touch() {
    tap = 0;
    start();
  },
  release() {
    wanted = 0;
  },
};
