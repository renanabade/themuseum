// Pieces with volume: instead of a flat drawing, a list of points with x, y and z.
import { calm } from '../ui/dom.js';

const normal = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

// ---------- globe of connected machines ----------
export const globe = (id, x, y, r, m) => ({
  id,
  x,
  y,
  most: 2600,
  weight: 90000,
  grain: 3.4,
  depth: r,
  spinY: 0.16,
  // neighbours are tied by a thread, five per point at most
  links: r * 0.15,
  points(n) {
    const cities = Array.from({ length: 46 }, () => onSphere());
    return Array.from({ length: n }, (_, i) => {
      let p = onSphere();
      if (i % 5 < 3) {
        const c = cities[i % 46],
          e = 0.05 + (i % 7) * 0.022;
        p = c.map((v) => v + normal() * e);
        const l = Math.hypot(...p);
        p = p.map((v) => v / l);
      }
      const k = r * (1 + normal() * 0.02);
      return { x: p[0] * k, y: p[1] * k, z: p[2] * k, tone: i % 5 < 3 && i % 46 == 0 ? 2 : 1 };
    });
  },
  ...m,
});
function onSphere() {
  const z = Math.random() * 2 - 1,
    a = Math.random() * Math.PI * 2,
    k = Math.sqrt(1 - z * z);
  return [Math.cos(a) * k, z, Math.sin(a) * k];
}

// ---------- portraits ----------
// crop: part of the photo; head: ellipse; body: outline. All in pixels of the photo.
// The background is left out, and the light on the face becomes particle density.
const PORTRAITS = {
  turing: {
    crop: [18, 336, 164, 152],
    head: [100, 400, 39, 54],
    body: [
      [14, 502],
      [20, 470],
      [78, 440],
      [128, 440],
      [180, 468],
      [190, 502],
    ],
  },
  ada: {
    crop: [60, 40, 290, 290],
    head: [215, 145, 82, 90],
    body: [
      [140, 215],
      [66, 262],
      [70, 330],
      [96, 460],
      [330, 460],
      [330, 300],
      [310, 180],
      [270, 100],
    ],
  },
};
const loaded = new Map();
export const image = (name) => {
  if (!loaded.has(name))
    loaded.set(
      name,
      new Promise((ok) => {
        const i = new Image();
        i.onload = () => ok(i);
        i.onerror = () => ok(null);
        i.src = `./photos/${name}.webp`;
      }),
    );
  return loaded.get(name);
};
const SIDE = 260;
export async function portrait(id, name, height, m) {
  const r = PORTRAITS[name],
    img = r && (await image(name));
  if (!img) return null;
  const [cx, cy, cw, ch] = r.crop,
    W = Math.round((SIDE * cw) / ch),
    e = SIDE / ch,
    sheet = document.createElement('canvas'),
    c = sheet.getContext('2d', { willReadFrequently: true });
  sheet.width = W;
  sheet.height = SIDE;
  const pixels = () => c.getImageData(0, 0, W, SIDE).data;
  c.drawImage(img, cx, cy, cw, ch, 0, 0, W, SIDE);
  const photo = pixels();
  c.filter = 'blur(5px)';
  c.drawImage(img, cx, cy, cw, ch, 0, 0, W, SIDE);
  const soft = pixels();
  c.clearRect(0, 0, W, SIDE);
  c.filter = 'blur(4px)';
  c.beginPath();
  r.body.forEach(([x, y]) => c.lineTo((x - cx) * e, (y - cy) * e));
  c.closePath();
  c.fill();
  const [ex, ey, rx, ry] = r.head;
  c.beginPath();
  c.ellipse((ex - cx) * e, (ey - cy) * e, rx * e, ry * e, 0, 0, 7);
  c.fill();
  const mask = pixels(),
    light = (d, i) => (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255,
    weight = new Float32Array(W * SIDE),
    relief = new Float32Array(W * SIDE);
  // stretches the contrast using only what is inside the mask
  const tones = [];
  for (let i = 0; i < W * SIDE; i += 7) if (mask[i * 4 + 3] > 200) tones.push(light(photo, i));
  tones.sort((a, b) => a - b);
  const lo = tones[(tones.length * 0.04) | 0],
    hi = tones[(tones.length * 0.97) | 0];
  let highest = 0;
  for (let y = 1; y < SIDE - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x,
        l = Math.max(0, Math.min(1, (light(photo, i) - lo) / (hi - lo))),
        // the bottom of the crop fades out
        foot = Math.min(1, (SIDE - y) / 40);
      weight[i] = (0.02 + l ** 2.4) * (mask[i * 4 + 3] / 255) ** 1.5 * foot;
      highest = Math.max(highest, weight[i]);
      const u = (x / e + cx - ex) / (rx * 1.15),
        v = (y / e + cy - ey) / (ry * 1.15),
        d = 1 - u * u - v * v;
      relief[i] = (d > 0 ? Math.sqrt(d) * 0.2 : 0) + (light(soft, i) - 0.45) * 0.1;
    }
  const k = height / SIDE;
  return {
    id,
    weight: 200000,
    most: 30000,
    grain: 1.3,
    a: 0.34,
    ...(calm ? {} : { sway: 0.26 }),
    points(n) {
      const v = [];
      for (let t = 0; v.length < n && t < n * 40; t++) {
        // the R3 sequence covers the image evenly, without the clumps of pure chance
        const x = ((t * 0.8191725134) % 1) * W,
          y = ((t * 0.6710436067) % 1) * SIDE,
          i = (y | 0) * W + (x | 0);
        if (((t * 0.5497004779) % 1) * highest < weight[i])
          v.push({
            x: (x + (Math.random() - 0.5) * 1.8 - W / 2) * k,
            y: (SIDE / 2 - (y + (Math.random() - 0.5) * 1.8)) * k,
            z: relief[i] * height + normal() * 1.5,
            tone: 1,
          });
      }
      return v;
    },
    ...m,
  };
}
export const hasPortrait = (name) => name in PORTRAITS;

// ---------- the photo as the computer sees it ----------
// A frame that closes in on the photo until each dot becomes its number.
export async function magnifier(name, [x, y, l], [fx, fy], cells = 44) {
  const img = await image(name),
    canvas = document.createElement('canvas'),
    small = document.createElement('canvas'),
    c = canvas.getContext('2d'),
    q = small.getContext('2d', { willReadFrequently: true });
  canvas.width = canvas.height = 900;
  canvas.className = 'magnifier';
  canvas._wide = 390;
  small.width = small.height = cells;
  if (img) q.drawImage(img, x, y, l, l, 0, 0, cells, cells);
  const d = q.getImageData(0, 0, cells, cells).data,
    tone = (i, j) => {
      const k = (j * cells + i) * 4;
      return Math.round(d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11);
    };
  canvas.step = (p) => {
    const e = p * p * (3 - 2 * p),
      shown = cells * (9 / cells) ** e, // how many cells fit in the frame
      ox = Math.max(0, Math.min(cells - shown, fx * cells - shown / 2)) * Math.min(1, e * 1.6),
      oy = Math.max(0, Math.min(cells - shown, fy * cells - shown / 2)) * Math.min(1, e * 1.6),
      t = 900 / shown,
      digits = Math.max(0, Math.min(1, (t - 44) / 30));
    c.fillStyle = '#0b0b0e';
    c.fillRect(0, 0, 900, 900);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `600 ${t * 0.4}px "Archivo Variable", sans-serif`;
    for (let j = oy | 0; j < Math.min(cells, oy + shown + 1); j++)
      for (let i = ox | 0; i < Math.min(cells, ox + shown + 1); i++) {
        const v = tone(i, j),
          px = (i - ox) * t,
          py = (j - oy) * t,
          f = v / 255;
        c.fillStyle = `rgb(${17 + 222 * f},${17 + 220 * f},${20 + 210 * f})`;
        c.fillRect(px, py, t + 0.6 - digits * 3, t + 0.6 - digits * 3);
        if (!digits) continue;
        c.globalAlpha = digits;
        c.fillStyle = v > 120 ? '#14120f' : '#eceae1';
        c.fillText(v, px + t / 2, py + t / 2);
        c.globalAlpha = 1;
      }
  };
  canvas.step(0);
  return canvas;
}
