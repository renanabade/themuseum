// Trains the tiny language model of the LLM room and writes its weights.
// Usage: npm run train -- en|pt
import fs from 'node:fs';

const language = process.argv[2] ?? 'en',
  { subjects, openings, check } = (await import(`./corpus/${language}.js`)).default,
  file = language == 'en' ? '../src/machines/weights.js' : `../src/i18n/${language}/weights.js`;

// always the same draw, so the same corpus gives the same weights
let sd = 7;
const rnd = () => {
  sd = (sd * 1664525 + 1013904223) >>> 0;
  return sd / 2 ** 32;
};
const pick = (o) => {
  let t = 0;
  for (const k in o) t += o[k];
  let r = rnd() * t;
  for (const k in o) if ((r -= o[k]) < 0) return k;
  return Object.keys(o)[0];
};
const people = Object.keys(subjects);
const sentence = () => {
  const s = people[(rnd() * people.length) | 0];
  return openings[(rnd() * openings.length) | 0] + s + ' ' + pick(subjects[s]) + ' .';
};
const vocab = [
  ...new Set([
    ...openings.join('').trim().split(' '),
    ...people
      .flatMap((s) => [s, ...Object.keys(subjects[s])])
      .join(' ')
      .split(' '),
    '.',
  ]),
];
const id = Object.fromEntries(vocab.map((w, i) => [w, i]));
const V = vocab.length,
  d = 16,
  H = 32,
  T = 9;
const mk = (r, c, s) => ({
  r,
  c,
  w: Float64Array.from({ length: r * c }, () => (rnd() + rnd() + rnd() - 1.5) * s),
});
const P = {
  E: mk(V, d, 0.5),
  P: mk(T, d, 0.5),
  Q: mk(d, d, 0.4),
  K: mk(d, d, 0.4),
  V: mk(d, d, 0.4),
  A: mk(d, H, 0.4),
  a: mk(1, H, 0),
  B: mk(H, d, 0.2),
  U: mk(d, V, 0.3),
  u: mk(1, V, 0),
};
const names = Object.keys(P),
  g = {},
  m1 = {},
  m2 = {};
for (const n of names) {
  const l = P[n].w.length;
  g[n] = new Float64Array(l);
  m1[n] = new Float64Array(l);
  m2[n] = new Float64Array(l);
}
const mul = (x, W) =>
  x.map((r) => {
    const o = new Float64Array(W.c);
    for (let i = 0; i < W.r; i++) {
      const a = r[i];
      if (a) for (let j = 0; j < W.c; j++) o[j] += a * W.w[i * W.c + j];
    }
    return o;
  });
const mulT = (y, W) =>
  y.map((r) => {
    const o = new Float64Array(W.r);
    for (let i = 0; i < W.r; i++) {
      let s = 0;
      for (let j = 0; j < W.c; j++) s += r[j] * W.w[i * W.c + j];
      o[i] = s;
    }
    return o;
  });
const acc = (G, x, dy, c) =>
  x.forEach((r, t) => {
    for (let i = 0; i < r.length; i++) if (r[i]) for (let j = 0; j < c; j++) G[i * c + j] += r[i] * dy[t][j];
  });
const soft = (a) => {
  const m = Math.max(...a),
    e = Array.from(a, (v) => Math.exp(v - m)),
    s = e.reduce((x, y) => x + y);
  return e.map((v) => v / s);
};
const sq = Math.sqrt(d);
function fwd(ids) {
  const n = ids.length;
  const x = ids.map((w, t) =>
    Float64Array.from({ length: d }, (_, j) => P.E.w[w * d + j] + P.P.w[t * d + j]),
  );
  const q = mul(x, P.Q),
    k = mul(x, P.K),
    v = mul(x, P.V);
  const a = q.map((r, t) => soft(k.slice(0, t + 1).map((c) => c.reduce((s, e, j) => s + e * r[j], 0) / sq)));
  const h = x.map((r, t) => r.map((e, j) => e + a[t].reduce((s, w, i) => s + w * v[i][j], 0)));
  const m = mul(h, P.A).map((r) => r.map((e, j) => Math.max(0, e + P.a.w[j])));
  const mb = mul(m, P.B),
    o = h.map((r, t) => r.map((e, j) => e + mb[t][j]));
  const l = mul(o, P.U).map((r) => r.map((e, j) => e + P.u.w[j]));
  return { x, q, k, v, a, h, m, o, l };
}
function back(ids) {
  const inp = ids.slice(0, -1),
    n = inp.length,
    f = fwd(inp);
  let loss = 0;
  const dl = f.l.map((r, t) => {
    const p = soft(r);
    loss -= Math.log(p[ids[t + 1]]);
    p[ids[t + 1]] -= 1;
    return p;
  });
  acc(g.U, f.o, dl, V);
  dl.forEach((r) => r.forEach((e, j) => (g.u[j] += e)));
  const dO = mulT(dl, P.U);
  acc(g.B, f.m, dO, d);
  const dm = mulT(dO, P.B).map((r, t) => r.map((e, j) => (f.m[t][j] > 0 ? e : 0)));
  acc(g.A, f.h, dm, H);
  dm.forEach((r) => r.forEach((e, j) => (g.a[j] += e)));
  const da = mulT(dm, P.A),
    dh = dO.map((r, t) => r.map((e, j) => e + da[t][j]));
  const z = () => Array.from({ length: n }, () => new Float64Array(d)),
    dq = z(),
    dk = z(),
    dv = z();
  for (let t = 0; t < n; t++) {
    const s = f.a[t].map((w, i) => {
      let c = 0;
      for (let j = 0; j < d; j++) {
        c += dh[t][j] * f.v[i][j];
        dv[i][j] += w * dh[t][j];
      }
      return c;
    });
    const mean = s.reduce((c, e, i) => c + e * f.a[t][i], 0);
    s.forEach((e, i) => {
      const ds = (f.a[t][i] * (e - mean)) / sq;
      for (let j = 0; j < d; j++) {
        dq[t][j] += ds * f.k[i][j];
        dk[i][j] += ds * f.q[t][j];
      }
    });
  }
  acc(g.Q, f.x, dq, d);
  acc(g.K, f.x, dk, d);
  acc(g.V, f.x, dv, d);
  const b = [mulT(dq, P.Q), mulT(dk, P.K), mulT(dv, P.V)];
  inp.forEach((w, t) => {
    for (let j = 0; j < d; j++) {
      const e = dh[t][j] + b[0][t][j] + b[1][t][j] + b[2][t][j];
      g.E[w * d + j] += e;
      g.P[t * d + j] += e;
    }
  });
  return loss / n;
}
// ---------- training: Adam, 9000 rounds of 24 sentences ----------
const N = 9000,
  BS = 24;
let av = 0;
for (let it = 1; it <= N; it++) {
  for (const n of names) g[n].fill(0);
  for (let b = 0; b < BS; b++)
    av +=
      back(
        sentence()
          .split(' ')
          .map((w) => id[w]),
      ) / BS;
  const lr = 0.004 * Math.min(1, it / 200) * (1 - it / N) + 1e-5;
  for (const n of names) {
    const w = P[n].w,
      G = g[n];
    for (let i = 0; i < w.length; i++) {
      const e = G[i] / BS;
      m1[n][i] = 0.9 * m1[n][i] + 0.1 * e;
      m2[n][i] = 0.999 * m2[n][i] + 0.001 * e * e;
      w[i] -=
        lr * (m1[n][i] / (1 - 0.9 ** it) / (Math.sqrt(m2[n][i] / (1 - 0.999 ** it)) + 1e-8) + 0.002 * w[i]);
    }
  }
  if (it % 1500 == 0) {
    console.log(it, (av / 1500).toFixed(4));
    av = 0;
  }
}
// three decimal places are enough to give the same answers
const out = {
  vocab,
  d,
  T,
  ...Object.fromEntries(names.map((n) => [n, Array.from(P[n].w, (v) => +v.toFixed(3))])),
};
const np = names.reduce((s, n) => s + P[n].w.length, 0);
out.params = np;
fs.writeFileSync(
  new URL(file, import.meta.url),
  `// Generated by tools/train.js. Do not edit by hand.
export const WEIGHTS = ${JSON.stringify(out)};
`,
);
console.log('V', V, 'params', np);
for (const s of check) {
  const w = s.split(' '),
    f = fwd(w.map((x) => id[x])),
    p = soft(f.l.at(-1));
  console.log(
    s,
    '=>',
    p
      .map((e, i) => [e, vocab[i]])
      .sort((a, b) => b[0] - a[0])
      .slice(0, 3)
      .map((e) => e[1] + ' ' + e[0].toFixed(2))
      .join(', '),
    '| att',
    f.a
      .at(-1)
      .map((e, i) => w[i] + ' ' + e.toFixed(2))
      .join(' '),
  );
}
