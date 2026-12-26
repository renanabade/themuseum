// The Canvas 2D fallback: used without WebGL or when the person asks for less motion.
import { calm } from '../ui/dom.js';
import { MAX, createCast } from './cast.js';

// light adds up where particles overlap, so only pale ones may start near white
const glow = (r, g, b, white = 0.4) => {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d'),
    q = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  q.addColorStop(0, `rgba(${[r, g, b].map((c) => (c + (255 - c) * white) | 0)},1)`);
  q.addColorStop(0.2, `rgba(${r},${g},${b},.95)`);
  q.addColorStop(0.42, `rgba(${r},${g},${b},.13)`);
  q.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = q;
  x.fillRect(0, 0, 32, 32);
  return c;
};

export function create(canvas, view, root) {
  const pen = canvas.getContext('2d'),
    N = innerWidth < 700 ? 3000 : 6000,
    cast = createCast(N, calm),
    PALE = glow(226, 228, 240),
    HOT = glow(255, 46, 12, 0),
    DUST = glow(150, 152, 168),
    P = Array.from({ length: N }, () => ({ x: 0, y: 0, vx: 0, vy: 0, a: 0, s: Math.random() })),
    mouse = { x: -999, y: -999 };
  let running = false,
    frame = 0,
    before = 0;
  function paint(dt) {
    const { W, H, scale } = view,
      { A, T } = cast,
      ox = view.cx,
      oy = view.cy,
      f = Math.min(3, dt * 60),
      t = performance.now();
    cast.advance(dt, dt * view.pace);
    cast.write(scale);
    pen.globalCompositeOperation = 'destination-out';
    pen.fillStyle = `rgba(0,0,0,${calm ? 1 : 1 - 0.55 ** f})`;
    pen.fillRect(0, 0, W, H);
    pen.globalCompositeOperation = 'lighter';
    for (let i = 0; i < N; i++) {
      const p = P[i],
        w = A[i * 4 + 3];
      if (w) {
        const v = (Math.floor(w) - 1) * 4,
          c = Math.cos(T[v + 2]) * T[v + 3],
          s = Math.sin(T[v + 2]) * T[v + 3],
          ry = T[MAX * 8 + v + 1],
          ax = A[i * 4] * Math.cos(ry) + A[i * 4 + 2] * Math.sin(ry),
          gx = ox + (ax * c - A[i * 4 + 1] * s + T[v]) * scale,
          gy = oy - (ax * s + A[i * 4 + 1] * c + T[v + 1]) * scale,
          l = MAX * 4 + v;
        if (calm) {
          p.x = gx;
          p.y = gy;
        } else {
          const k = (0.012 + 0.03 * p.s) * f;
          p.vx = (p.vx + (gx - p.x) * k) * 0.8 ** f;
          p.vy = (p.vy + (gy - p.y) * k) * 0.8 ** f;
        }
        const r = Math.max(1.6, T[l + 2] * 1.15);
        pen.globalAlpha = 0.8 * T[l + 1];
        pen.drawImage(w % 1 || T[l] > 0.5 ? HOT : PALE, p.x - r, p.y - r, r * 2, r * 2);
      } else {
        p.vx = (p.vx + Math.sin(p.y * 0.004 + t * 0.0002 + p.s * 6) * 0.03 * f) * 0.985 ** f;
        p.vy = (p.vy + (Math.cos(p.x * 0.004 + t * 0.0002 + p.s * 5) * 0.03 - 0.004) * f) * 0.985 ** f;
        if (p.x < -20) p.x = W + 10;
        if (p.x > W + 20) p.x = -10;
        if (p.y < -20) p.y = H + 10;
        if (p.y > H + 20) p.y = -10;
        if (i % 12 == 0) {
          const r = 2 + p.s * 5;
          pen.globalAlpha = 0.45;
          pen.drawImage(i % 120 ? DUST : HOT, p.x - r, p.y - r, r * 2, r * 2);
        }
      }
      if (calm) continue;
      const dx = p.x - mouse.x,
        dy = p.y - mouse.y,
        q = dx * dx + dy * dy;
      if (q < 4900) {
        p.vx += ((dx * (1 - q / 4900)) / Math.sqrt(q + 1)) * 0.7 * f;
        p.vy += ((dy * (1 - q / 4900)) / Math.sqrt(q + 1)) * 0.7 * f;
      }
      p.x += p.vx * f;
      p.y += p.vy * f;
    }
    pen.globalAlpha = 1;
    view.onFrame?.();
  }
  // with reduced motion pieces change place without travelling: redrawing now and then is enough
  const loop = () => {
    if (!running) return;
    const now = performance.now(),
      dt = Math.min(0.1, (now - before) / 1000);
    before = now;
    paint(dt);
    if (calm) frame = setTimeout(loop, 120);
    else frame = requestAnimationFrame(loop);
  };
  const gust = (f) => {
    if (calm) return;
    for (const p of P) {
      const a = Math.atan2(p.y - view.cy, p.x - view.cx) + 1.2;
      p.vx += Math.cos(a) * f * (0.4 + Math.random());
      p.vy += Math.sin(a) * f * (0.4 + Math.random());
    }
  };
  root.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });
  root.addEventListener('pointerleave', () => (mouse.x = -999));
  const nothing = () => {};
  return {
    cast,
    gust,
    ripple: nothing,
    tint: nothing,
    flyThrough: () => gust(14),
    measure() {
      const r = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = view.W * r;
      canvas.height = view.H * r;
      pen.setTransform(r, 0, 0, r, 0, 0);
    },
    wake() {
      cast.clear();
      for (const p of P) {
        p.x = Math.random() * view.W;
        p.y = Math.random() * view.H;
        p.vx = p.vy = 0;
      }
      running = true;
      before = performance.now();
      loop();
    },
    shut() {
      running = false;
      cancelAnimationFrame(frame);
      clearTimeout(frame);
    },
  };
}
