// The Canvas 2D fallback: used when hardware acceleration / WebGL is unavailable
// or when the visitor prefers reduced motion. Designed to match the depth, warmth
// and luminosity of the WebGL engine without requiring a GPU.
import { calm } from '../ui/dom.js';
import { MAX, createCast } from './cast.js';

// Soft atmospheric chapter tints matching engine-gpu.js
const TINTS = [
  [36, 33, 28],
  [44, 34, 16],
  [44, 29, 16],
  [46, 22, 16],
  [18, 36, 24],
  [46, 22, 16],
  [18, 28, 48],
  [36, 33, 28],
  [18, 36, 24],
  [44, 29, 16],
  [18, 28, 48],
  [18, 36, 24],
  [44, 29, 16],
  [44, 34, 16],
  [36, 33, 28],
];

// Pre-rendered optical glow sprites: bright core + soft airglow halo
const glow = (r, g, b, white = 0.45) => {
  const c = document.createElement('canvas');
  c.width = c.height = 40;
  const x = c.getContext('2d'),
    q = x.createRadialGradient(20, 20, 0, 20, 20, 20);
  q.addColorStop(0, `rgba(${[r, g, b].map((v) => (v + (255 - v) * white) | 0)},1)`);
  q.addColorStop(0.18, `rgba(${r},${g},${b},0.9)`);
  q.addColorStop(0.42, `rgba(${r},${g},${b},0.16)`);
  q.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = q;
  x.fillRect(0, 0, 40, 40);
  return c;
};

export function create(canvas, view, root) {
  const pen = canvas.getContext('2d'),
    N = innerWidth < 700 ? 4000 : 9000,
    cast = createCast(N, calm),
    PALE = glow(242, 238, 228, 0.55),
    WARM = glow(236, 198, 138, 0.35),
    HOT = glow(238, 82, 52, 0.2),
    DUST = glow(185, 192, 214, 0.25),
    P = Array.from({ length: N }, (_, i) => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      s: Math.random(),
      // depth layer for ambient stars (0 = far, 1 = mid-near)
      z: Math.random(),
      warm: i % 9 === 0,
    })),
    mouse = { x: -999, y: -999 };

  let running = false,
    frame = 0,
    before = 0,
    mood = TINTS[0],
    cur = [...TINTS[0]];

  function drawBackdrop(W, H, dt) {
    const m = 1 - Math.exp(-dt * 1.4);
    for (let i = 0; i < 3; i++) cur[i] += (mood[i] - cur[i]) * m;
    const [r, g, b] = cur.map((v) => Math.round(v));
    // Soft architectural nebula glow matching the chapter tint
    const rad = Math.max(W, H) * 0.72,
      bg = pen.createRadialGradient(W * 0.52, H * 0.42, 0, W * 0.52, H * 0.42, rad);
    bg.addColorStop(0, `rgba(${r},${g},${b},0.42)`);
    bg.addColorStop(0.55, `rgba(${r >> 1},${g >> 1},${b >> 1},0.16)`);
    bg.addColorStop(1, 'rgba(8,8,10,0)');
    pen.globalCompositeOperation = 'source-over';
    pen.globalAlpha = 1;
    pen.fillStyle = '#08080a';
    pen.fillRect(0, 0, W, H);
    pen.fillStyle = bg;
    pen.fillRect(0, 0, W, H);
  }

  function paint(dt) {
    const { W, H, scale } = view,
      { A, T } = cast,
      ox = view.cx,
      oy = view.cy,
      f = Math.min(3, dt * 60),
      t = performance.now();
    cast.advance(dt, dt * view.pace);
    cast.write(scale);

    drawBackdrop(W, H, dt);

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
          const k = (0.02 + 0.038 * p.s) * f;
          p.vx = (p.vx + (gx - p.x) * k) * 0.78 ** f;
          p.vy = (p.vy + (gy - p.y) * k) * 0.78 ** f;
        }
        // Crisp, balanced radius so numbers, shapes and portraits stay sharp and luminous
        const r = Math.min(5.2, Math.max(2.1, T[l + 2] * (1.05 + p.s * 0.35)));
        const twinkle = 0.8 + 0.2 * Math.sin(t * 0.002 + p.s * 30);
        pen.globalAlpha = Math.min(1, 0.78 * T[l + 1] * twinkle * (0.65 + 0.55 * p.s));
        const hot = w % 1 || T[l] > 0.5;
        pen.drawImage(hot ? HOT : p.warm ? WARM : PALE, p.x - r, p.y - r, r * 2, r * 2);
      } else {
        const speed = 0.4 + p.z * 0.8;
        p.vx = (p.vx + Math.sin(p.y * 0.0035 + t * 0.00018 + p.s * 6) * 0.025 * speed * f) * 0.985 ** f;
        p.vy = (p.vy + (Math.cos(p.x * 0.0035 + t * 0.00018 + p.s * 5) * 0.025 - 0.003) * speed * f) * 0.985 ** f;
        if (p.x < -20) p.x = W + 10;
        if (p.x > W + 20) p.x = -10;
        if (p.y < -20) p.y = H + 10;
        if (p.y > H + 20) p.y = -10;
        if (i % 10 === 0) {
          const r = (1.4 + p.z * p.z * 3.2) * (0.85 + p.s * 0.35);
          const twinkle = 0.72 + 0.28 * Math.sin(t * (0.001 + p.s * 0.002) + p.z * 25);
          pen.globalAlpha = (0.18 + p.z * 0.42) * twinkle;
          pen.drawImage(p.warm ? WARM : DUST, p.x - r, p.y - r, r * 2, r * 2);
        }
      }
      if (calm) continue;
      const dx = p.x - mouse.x,
        dy = p.y - mouse.y,
        q = dx * dx + dy * dy;
      if (q < 5600) {
        p.vx += ((dx * (1 - q / 5600)) / Math.sqrt(q + 1)) * 0.65 * f;
        p.vy += ((dy * (1 - q / 5600)) / Math.sqrt(q + 1)) * 0.65 * f;
      }
      p.x += p.vx * f;
      p.y += p.vy * f;
    }
    pen.globalAlpha = 1;
    view.onFrame?.();
  }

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
      const a = Math.atan2(p.y - view.cy, p.x - view.cx) + 1.1;
      p.vx += Math.cos(a) * f * (0.4 + Math.random());
      p.vy += Math.sin(a) * f * (0.4 + Math.random());
    }
  };
  const ripple = (x, y, force = 1) => {
    if (calm) return;
    const rx = view.cx + x * view.scale,
      ry = view.cy + y * view.scale;
    for (const p of P) {
      const dx = p.x - rx,
        dy = p.y - ry,
        d = Math.hypot(dx, dy) + 1;
      if (d < 280) {
        const push = (1 - d / 280) * 6.5 * force;
        p.vx += (dx / d) * push;
        p.vy += (dy / d) * push;
      }
    }
  };
  const flyThrough = () => {
    if (calm) return;
    for (const p of P) {
      const dx = p.x - view.cx,
        dy = p.y - view.cy,
        d = Math.hypot(dx, dy) + 1;
      p.vx += (dx / d) * (6 + p.z * 14);
      p.vy += (dy / d) * (6 + p.z * 14);
    }
  };
  const tint = (i) => {
    mood = TINTS[i % TINTS.length];
  };
  root.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });
  root.addEventListener('pointerleave', () => (mouse.x = -999));
  return {
    cast,
    gust,
    ripple,
    tint,
    flyThrough,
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
