// The cast: which piece each particle belongs to, and where each piece is.
// A piece is a drawing with its own position, rotation, size and heat. Moving the
// piece carries its particles along; changing the drawing only moves what changed.
// Stage coordinates: 800x500, centred on 0,0, y pointing down.
import { spread } from './sample.js';

export const MAX = 72; // pieces at the same time
const DEFAULTS = { x: 0, y: 0, r: 0, s: 1, q: 0, a: 1, z: 0, spin: 0, ry: 0, spinY: 0, sway: 0, depth: 0 };
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const sheet = document.createElement('canvas'),
  pencil = sheet.getContext('2d', { willReadFrequently: true }),
  kept = new Map();

// b: half the width and height of the drawing; k: its name, so it can be reused
function mask({ d, b = [400, 250], k, points, weight }) {
  if (points) return { points, area: weight, width: 0, height: 0 };
  if (k && kept.has(k)) return kept.get(k);
  const width = Math.ceil(b[0] * 2),
    height = Math.ceil(b[1] * 2);
  if (sheet.width < width) sheet.width = width;
  if (sheet.height < height) sheet.height = height;
  pencil.setTransform(1, 0, 0, 1, 0, 0);
  pencil.clearRect(0, 0, width, height);
  pencil.translate(width / 2, height / 2);
  pencil.setLineDash([]);
  pencil.fillStyle = pencil.strokeStyle = '#fff';
  pencil.lineCap = pencil.lineJoin = 'round';
  pencil.textAlign = 'center';
  pencil.textBaseline = 'middle';
  d(pencil);
  const px = pencil.getImageData(0, 0, width, height).data,
    lit = new Uint8Array(width * height);
  let area = 0,
    first = -1,
    last = 0;
  for (let i = 0; i < lit.length; i++)
    if (px[i * 4 + 3] > 120) {
      if (first < 0) first = i;
      last = i;
      lit[i] = px[i * 4 + 1] < 150 ? 2 : 1;
      area++;
    }
  // the rows really drawn on, from the middle of the drawing
  const rows = [Math.floor(first / width) - height / 2, Math.floor(last / width) + 1 - height / 2],
    m = { lit, width, height, area, rows: area ? rows : [0, 0] };
  if (k) {
    if (kept.size > 240) kept.clear();
    kept.set(k, m);
  }
  return m;
}
// ties each point to the nearest neighbours that still have room
const LINKS = 5;
function weave(A, mine, reach, most) {
  const cells = new Map(),
    name = (x, y, z) => x + ',' + y + ',' + z,
    cell = (i) => [0, 1, 2].map((c) => Math.floor(A[i * 4 + c] / reach)),
    uses = new Map(),
    pairs = [];
  for (const i of mine) {
    const k = name(...cell(i));
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(i);
  }
  for (const i of mine) {
    const [x, y, z] = cell(i),
      near = [];
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++)
        for (let c = -1; c < 2; c++)
          for (const j of cells.get(name(x + a, y + b, z + c)) ?? []) {
            if (j <= i) continue;
            const d = Math.hypot(
              A[i * 4] - A[j * 4],
              A[i * 4 + 1] - A[j * 4 + 1],
              A[i * 4 + 2] - A[j * 4 + 2],
            );
            if (d < reach) near.push([d, j]);
          }
    near.sort((p, q) => q[0] - p[0]); // longest first: the web covers more space
    for (const [, j] of near) {
      if ((uses.get(i) ?? 0) >= LINKS || pairs.length >= most) break;
      if ((uses.get(j) ?? 0) >= LINKS) continue;
      uses.set(i, (uses.get(i) ?? 0) + 1);
      uses.set(j, (uses.get(j) ?? 0) + 1);
      pairs.push(i, j);
    }
  }
  return pairs;
}
function shuffle(v) {
  for (let i = v.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [v[i], v[j]] = [v[j], v[i]];
  }
  return v;
}

export function createCast(N, calm = false) {
  const A = new Float32Array(N * 4), // x, y, z in the drawing; slot of the piece + 1 (+0.5 when hot)
    T = new Float32Array(MAX * 3 * 4), // state of the pieces, one column each
    pieces = new Map(),
    slots = Array.from({ length: MAX }, (_, i) => MAX - 1 - i);
  let free = Array.from({ length: N }, (_, i) => i),
    loose = [],
    tweens = [],
    now = 0;
  const cast = {
    A,
    T,
    pieces,
    changed: true,
    links: [], // pairs of particles tied together
    linksChanged: false,
    // a list of pieces; add keeps the ones already on stage. Frames of buttons (ui:) belong
    // to frames.js, which takes them away itself
    set(list, { frac = 0.92, add = false } = {}) {
      const names = new Set(list.map((p) => p.id));
      if (!add)
        for (const id of [...pieces.keys()]) if (!names.has(id) && !id.startsWith('ui:')) cast.remove(id);
      const fresh = [];
      let area = 0;
      for (const spec of list) {
        let p = pieces.get(spec.id);
        const { id, d, k, b, points, weight, most, grain, links, ...state } = spec;
        if (p && k && p.k === k) {
          Object.assign(p, state);
          continue;
        }
        const m = mask(spec);
        area += m.area;
        if (!p) {
          if (!slots.length) throw new Error('too many pieces on stage');
          p = { ...DEFAULTS, id, slot: slots.pop(), mine: [], born: now, step: 2 };
          pieces.set(id, p);
        } else if (p.mine.length == 0) p.born = now;
        Object.assign(p, state);
        p.k = k;
        p.rows = m.rows;
        p.half = m.width / 2;
        p.links = links;
        p.most = most < 1 ? most * N : (most ?? Infinity); // below 1 it is a share of all the light
        p.grain = grain;
        fresh.push([p, m]);
      }
      if (fresh.length) {
        let held = 0;
        for (const p of pieces.values()) if (!fresh.some(([q]) => q == p)) held += p.mine.length;
        const room = Math.max(N * 0.12, N * frac - held);
        free = shuffle(free);
        loose = shuffle(loose);
        const missing = fresh.map(([p, m]) => {
          const howMany = Math.min(p.most, Math.floor((room * m.area) / (area || 1)));
          if (m.points) {
            for (const i of p.mine) {
              A[i * 4 + 3] = 0;
              loose.push(i);
            }
            p.mine = [];
            p.step = p.grain;
            return [p, m, new Map(m.points(howMany).entries())];
          }
          const { points, step } = spread(m.lit, m.width, m.height, howMany);
          p.step = step;
          // whoever is on a spot that stays lit stays put: only what changed flies
          const col = Math.ceil(m.width / step) + 1,
            cellOf = (x, y) => ((y / step) | 0) * col + ((x / step) | 0),
            slot = new Map(points.map((q) => [cellOf(q.x, q.y), q])),
            stay = [];
          for (const i of p.mine) {
            const x = Math.floor(A[i * 4] + m.width / 2),
              y = Math.floor(m.height / 2 - A[i * 4 + 1]),
              inside = x >= 0 && y >= 0 && x < m.width && y < m.height,
              tone = inside ? m.lit[y * m.width + x] : 0,
              c = cellOf(x, y);
            if (tone && slot.has(c)) {
              slot.delete(c);
              A[i * 4 + 3] = p.slot + 1 + (tone - 1) * 0.5;
              stay.push(i);
            } else {
              A[i * 4 + 3] = 0;
              loose.push(i);
            }
          }
          p.mine = stay;
          return [p, m, slot];
        });
        // the ones just released fly first, so one shape turns into the next
        for (const [p, m, slot] of missing)
          for (const q of slot.values()) {
            const i = loose.length ? loose.pop() : free.pop();
            if (i === undefined) break;
            p.mine.push(i);
            A[i * 4] = q.x - m.width / 2;
            A[i * 4 + 1] = m.points ? q.y : m.height / 2 - q.y;
            A[i * 4 + 2] = q.z ?? (Math.random() + Math.random() - 1) * 7;
            A[i * 4 + 3] = p.slot + 1 + (q.tone - 1) * 0.5;
          }
        for (const [p] of fresh) p.pairs = p.links ? weave(A, p.mine, p.links, N / 5) : null;
        cast.link();
      }
      free.push(...loose);
      loose = [];
      cast.changed = true;
    },
    // top and bottom of what is on stage; whatever is still on its way doesn't count yet
    extent() {
      let top = Infinity,
        bottom = -Infinity;
      const flying = new Set(tweens.filter((g) => g.pts || 'y' in g.props || 's' in g.props).map((g) => g.p));
      for (const p of pieces.values()) {
        if (!p.mine.length || p.a < 0.05 || flying.has(p)) continue;
        // a cloud of points has no rows until its points are given out
        if (!p.rows) {
          const ys = p.mine.map((i) => -A[i * 4 + 1]);
          p.rows = [ys.reduce((a, b) => Math.min(a, b)), ys.reduce((a, b) => Math.max(a, b))];
        }
        const turned = Math.abs(Math.sin(p.r)) * p.half,
          upright = Math.abs(Math.cos(p.r)),
          [a, b] = p.spin ? [-Math.max(p.half, p.rows[1]), Math.max(p.half, p.rows[1])] : p.rows;
        top = Math.min(top, p.y + (a * (p.spin ? 1 : upright) - (p.spin ? 0 : turned)) * p.s);
        bottom = Math.max(bottom, p.y + (b * (p.spin ? 1 : upright) + (p.spin ? 0 : turned)) * p.s);
      }
      return [top, bottom];
    },
    link() {
      const all = [...pieces.values()].flatMap((p) => p.pairs ?? []);
      if (!all.length && !cast.links.length) return;
      cast.links = all;
      cast.linksChanged = true;
    },
    remove(id) {
      const p = pieces.get(id);
      if (!p) return;
      for (const i of p.mine) {
        A[i * 4 + 3] = 0;
        loose.push(i);
      }
      pieces.delete(id);
      slots.push(p.slot);
      tweens = tweens.filter((g) => g.p != p);
      cast.changed = true;
      if (p.pairs) cast.link();
    },
    // takes properties to a value; pts follows a broken line
    move(id, to, ms = 900, { delay = 0, straight = false } = {}) {
      const p = pieces.get(id);
      if (!p) return;
      const { pts, ...props } = to,
        keys = Object.keys(props).concat(pts ? ['x', 'y'] : []);
      for (const g of tweens) if (g.p == p) for (const c of keys) delete g.props[c];
      tweens = tweens.filter((g) => g.p != p || !g.pts || !keys.includes('x'));
      let trail = null;
      if (pts) {
        const lengths = [0];
        for (let i = 1; i < pts.length; i++)
          lengths.push(lengths[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        trail = { pts, lengths };
      }
      const g = {
        p,
        props,
        from: null,
        pts: trail,
        t: -delay / 1000,
        dur: Math.max(0.001, ms / 1000),
        straight,
      };
      if (calm) step(g, 1);
      else tweens.push(g);
    },
    advance(dt, dtScene = dt) {
      now += dt;
      for (const g of tweens) {
        g.t += dtScene;
        if (g.t >= 0) step(g, Math.min(1, g.t / g.dur));
      }
      tweens = tweens.filter((g) => g.t < g.dur);
      if (!calm)
        for (const p of pieces.values()) {
          p.r += p.spin * dtScene;
          p.ry += p.spinY * dtScene;
          if (p.sway) p.ry = Math.sin((now - p.born) * 0.75 - 0.6) * p.sway;
        }
    },
    // writes the state of the pieces for the engine; y now points up
    write(scale) {
      for (const p of pieces.values()) {
        const v = p.slot * 4;
        T.set([p.x, -p.y, -p.r, p.s], v);
        const radius = Math.min(5.8, p.step * scale * Math.min(p.s, 1.6) * 1.55 + 0.45);
        T.set([p.q, p.a, Math.max(0.9, radius), now - p.born], v + MAX * 4);
        T.set([p.z, p.ry, p.depth, 0], v + MAX * 8);
      }
    },
    clear() {
      for (const id of [...pieces.keys()]) cast.remove(id);
      free.push(...loose);
      loose = [];
    },
  };
  function step(g, t) {
    const { p } = g,
      e = g.straight ? t : ease(t);
    g.from ??= { ...p };
    for (const c in g.props) p[c] = g.from[c] + (g.props[c] - g.from[c]) * e;
    if (g.pts) {
      const { pts, lengths } = g.pts,
        d = e * lengths.at(-1);
      let i = 1;
      while (i < lengths.length - 1 && lengths[i] < d) i++;
      const f = (d - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
      p.x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f;
      p.y = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f;
    }
  }
  return cast;
}
