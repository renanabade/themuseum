// Ready-made pieces for setPieces() and addPieces(). Each returns { id, d, b, k, x, y, … }:
// d draws around the piece's own 0,0, and k lets the drawing be reused.
import * as T from './strokes.js';
import { dotsOf } from '../ui/dots.js';

const p = (id, k, b, x, y, d, more) => ({ id, k, b, x, y, d, ...more });

export const letter = (id, t, x, y, s, m) =>
  p(id, `t${t}|${s}`, [String(t).length * s * 0.4 + 12, s * 0.62], x, y, (c) => T.text(c, t, 0, 0, s), m);
// years, numbers and names use the lettering of the museum, one square of light per dot
export const dotted = (id, text, x, y, pitch, m) => {
  const { dots, width } = dotsOf(String(text)),
    side = pitch * 0.66;
  return p(
    id,
    `d${text}|${pitch}`,
    [(width * pitch) / 2 + 4, pitch * 5.2],
    x,
    y,
    (c) => {
      for (const [i, j] of dots)
        c.fillRect((i - (width - 1) / 2) * pitch - side / 2, (j - 3) * pitch - side / 2, side, side);
    },
    m,
  );
};
export const ball = (id, x, y, r, m) => p(id, 'b' + r, [r + 3, r + 3], x, y, (c) => T.ball(c, 0, 0, r), m);
export const ring = (id, x, y, r, l = 4, m = {}) =>
  p(id, `a${r}|${l}`, [r + l + 2, r + l + 2], x, y, (c) => T.ring(c, 0, 0, r, false, l), m);
export const box = (id, x, y, w, h, l = 3, m = {}) =>
  p(
    id,
    `c${w}|${h}|${l}`,
    [w / 2 + l + 2, h / 2 + l + 2],
    x,
    y,
    (c) => {
      c.lineWidth = l;
      c.beginPath();
      c.roundRect(-w / 2, -h / 2, w, h, Math.min(10, w / 4, h / 4));
      c.stroke();
    },
    m,
  );
export const bar = (id, x, y, w, h, m) =>
  p(
    id,
    `r${w}|${h}`,
    [w / 2 + 2, h / 2 + 2],
    x,
    y,
    (c) => {
      c.beginPath();
      c.roundRect(-w / 2, -h / 2, w, h, Math.min(8, w / 3, h / 3));
      c.fill();
    },
    m,
  );
// wires and arrows are drawn lying down and rotated: flipping an arrow is half a turn
const lying = (id, kind, a, b, l, draw, m) => {
  const L = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]));
  return p(id, `${kind}${L}|${l}`, [L / 2 + 8, 26], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (c) => draw(c, L), {
    r: Math.atan2(b[1] - a[1], b[0] - a[0]),
    ...m,
  });
};
export const wire = (id, a, b, l = 3, m = {}) =>
  lying(id, 'f', a, b, l, (c, L) => T.segment(c, -L / 2, 0, L / 2, 0, false, l), m);
export const arrow = (id, a, b, gap = 60, m = {}) =>
  lying(id, 's' + gap, a, b, 5, (c, L) => T.arrow(c, -L / 2, 0, L / 2, 0, false, gap), m);
export const bead = (id, x, y, m) => p(id, 'bead', [62, 23], x, y, (c) => T.bead(c, 0, 0), m);
export const pointer = (id, x, y, m) =>
  p(
    id,
    'pont',
    [38, 32],
    x,
    y,
    (c) => {
      c.beginPath();
      c.moveTo(-32, -27);
      c.lineTo(32, -27);
      c.lineTo(0, 27);
      c.fill();
    },
    m,
  );
// a ten-toothed wheel; its digits are tags attached to it
export const gear = (id, x, y, r, m) =>
  p(
    id,
    'g' + r,
    [r + 24, r + 24],
    x,
    y,
    (c) => {
      c.lineWidth = 4;
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const g = ((i + 0.5) / 10) * Math.PI * 2 - Math.PI / 2;
        for (const [d, R] of [
          [-0.19, r],
          [-0.1, r + 19],
          [0.1, r + 19],
          [0.19, r],
        ])
          c.lineTo(Math.cos(g + d) * R, Math.sin(g + d) * R);
      }
      c.closePath();
      c.stroke();
      T.ring(c, 0, 0, r * 0.3, false, 3);
    },
    m,
  );
export const tube = (id, x, y, m) =>
  p(
    id,
    'valv',
    [90, 160],
    x,
    y,
    (c) => {
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(-42, 95);
      c.lineTo(-42, 62);
      c.bezierCurveTo(-84, 30, -76, -132, 0, -140);
      c.bezierCurveTo(76, -132, 84, 30, 42, 62);
      c.lineTo(42, 95);
      c.closePath();
      c.stroke();
      for (const x of [-28, 0, 28]) T.segment(c, x, 100, x, 145, false, 5);
      T.segment(c, -34, -70, 34, -70, false, 7);
      for (let i = -3; i < 4; i++) T.segment(c, i * 10, -22, i * 10 + 4, -22, false, 5);
      c.strokeStyle = T.HOT;
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(-28, 60);
      c.lineTo(-14, 18);
      c.lineTo(0, 46);
      c.lineTo(14, 18);
      c.lineTo(28, 60);
      c.stroke();
    },
    m,
  );
export const transistor = (id, x, y, m) =>
  p(
    id,
    'trans',
    [80, 130],
    x,
    y,
    (c) => {
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(-58, 20);
      c.lineTo(-58, -30);
      c.arc(0, -30, 58, Math.PI, 0);
      c.lineTo(58, 20);
      c.closePath();
      c.stroke();
      for (const x of [-32, 0, 32]) T.segment(c, x, 24, x, 118, false, 5);
    },
    m,
  );
// logic gates as drawn in catalogues, 150 wide
export const gate = (id, kind, x, y, m) =>
  p(
    id,
    'p' + kind,
    [90, 62],
    x,
    y,
    (c) => {
      c.lineWidth = 5;
      c.beginPath();
      if (kind == 'E') {
        c.moveTo(-65, -52);
        c.lineTo(8, -52);
        c.arc(8, 0, 52, -Math.PI / 2, Math.PI / 2);
        c.lineTo(-65, 52);
        c.closePath();
      } else {
        c.moveTo(-65, -52);
        c.quadraticCurveTo(32, -54, 68, 0);
        c.quadraticCurveTo(32, 54, -65, 52);
        c.quadraticCurveTo(-34, 0, -65, -52);
      }
      c.stroke();
      if (kind == 'XOU') {
        c.beginPath();
        c.moveTo(-82, -52);
        c.quadraticCurveTo(-51, 0, -82, 52);
        c.stroke();
      }
    },
    m,
  );

// ---------- abacus with three rods ----------
export const RODS = [-200, 0, 200]; // hundreds, tens, ones
const digits = (n) => [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
export const abacus = (n) => [
  wire('ab-bar', [-300, -70], [300, -70], 8),
  ...RODS.map((x, i) => wire('ab-h' + i, [x, -215], [x, 200], 2, { a: 0.6 })),
  ...RODS.flatMap((x, i) => [-1, 0, 1, 2, 3].map((k) => bead(`ab${i}${k}`, x, T.yc(digits(n)[i], k)))),
];
// beads that change place between two numbers: [piece, new y]
export const beadsThatMove = (from, to) => {
  const a = digits(from),
    b = digits(to);
  return [0, 1, 2].flatMap((i) =>
    [-1, 0, 1, 2, 3].filter((k) => T.yc(a[i], k) != T.yc(b[i], k)).map((k) => [`ab${i}${k}`, T.yc(b[i], k)]),
  );
};
