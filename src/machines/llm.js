// One-layer Transformer. There is one trained model per language of the site.
import { lang } from '../i18n/index.js';

const { WEIGHTS } = lang == 'pt' ? await import('../i18n/pt/weights.js') : await import('./weights.js');

export const M = WEIGHTS,
  d = M.d,
  V = M.vocab.length,
  id = Object.fromEntries(M.vocab.map((w, i) => [w, i]));
const mul = (x, W, c) => {
  const o = Array(c).fill(0);
  x.forEach((a, i) => {
    for (let j = 0; j < c; j++) o[j] += a * W[i * c + j];
  });
  return o;
};
export const softmax = (a) => {
  const m = Math.max(...a),
    e = a.map((v) => Math.exp(v - m)),
    s = e.reduce((x, y) => x + y);
  return e.map((v) => v / s);
};
// everything the model computes for the last word of the sentence
export function think(ws) {
  const x = ws.map((w, t) => M.E.slice(id[w] * d, id[w] * d + d).map((e, j) => e + M.P[t * d + j])),
    q = mul(x.at(-1), M.Q, d);
  const score = x.map((r) => mul(r, M.K, d).reduce((s, e, j) => s + e * q[j], 0) / Math.sqrt(d)),
    a = softmax(score);
  const vs = x.map((r) => mul(r, M.V, d)),
    z = Array.from({ length: d }, (_, j) => a.reduce((s, w, i) => s + w * vs[i][j], 0)),
    h = x.at(-1).map((e, j) => e + z[j]);
  const m = mul(h, M.A, M.a.length).map((e, j) => Math.max(0, e + M.a[j])),
    b = mul(m, M.B, d),
    o = h.map((e, j) => e + b[j]);
  return { x, score, a, z, o, l: mul(o, M.U, V).map((e, j) => e + M.u[j]) };
}
