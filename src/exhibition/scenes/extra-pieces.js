// Pieces only the scenes use, in the same shape as ../pieces.js.
import * as T from '../strokes.js';
import { ring, ball, wire } from '../pieces.js';

// n notches side by side, slightly uneven, as on the bone
export const notches = (id, n, x, y, m) => ({
  id,
  k: 'notches' + n,
  b: [n * 11 + 14, 66],
  x,
  y,
  d(c) {
    for (let i = 0; i < n; i++) {
      const p = (i - (n - 1) / 2) * 22;
      T.segment(c, p - 3 + ((i * 5) % 4), -54 + ((i * 7) % 11), p + 2, 54 - ((i * 5) % 9), false, 7);
    }
  },
  ...m,
});
// a hundred notches, four rows of twenty-five
export const hundredNotches = (id, m) => ({
  id,
  k: 'hundred',
  b: [360, 190],
  d(c) {
    for (let i = 0; i < 100; i++) {
      const x = ((i % 25) - 12) * 28,
        y = (((i / 25) | 0) - 1.5) * 90;
      T.segment(c, x - 3 + ((i * 5) % 4), y - 32 + ((i * 7) % 9), x + 2, y + 32 - ((i * 5) % 8), false, 6);
    }
  },
  ...m,
});
// Pascal's weighted arm, which sits between two wheels
export const weightedArm = (id, x, y, m) => ({
  id,
  k: 'arm',
  b: [22, 62],
  x,
  y,
  d(c) {
    T.segment(c, 0, -50, 0, 30, false, 9);
    T.segment(c, -15, -50, 0, -50, false, 9);
    T.ball(c, 0, 38, 17);
  },
  ...m,
});
// one row of cloth: a stitch where the card had a hole, plain thread elsewhere
export const cloth = (id, row, y, m) => ({
  id,
  k: 'cloth' + row.join(''),
  b: [360, 13],
  y,
  d(c) {
    for (let n = -12; n <= 12; n++)
      if (row[(n + 12) % 5]) T.ball(c, n * 28, 0, 11);
      else T.segment(c, n * 28 - 7, 0, n * 28 + 7, 0, false, 2);
  },
  ...m,
});

// ---------- the kitchen table ----------
export const battery = (id, x, y, m) => ({
  id,
  k: 'battery',
  b: [26, 46],
  x,
  y,
  d(c) {
    c.lineWidth = 5;
    c.beginPath();
    c.roundRect(-20, -30, 40, 70, 6);
    c.stroke();
    T.segment(c, -8, -39, 8, -39, false, 7);
    T.segment(c, -8, -8, 8, -8, false, 4);
    T.segment(c, 0, -16, 0, 0, false, 4);
  },
  ...m,
});
export const coil = (id, x, y, m) => ({
  id,
  k: 'coil',
  b: [92, 40],
  x,
  y,
  d(c) {
    c.lineWidth = 4;
    for (let i = -4; i <= 4; i++) {
      c.beginPath();
      c.ellipse(i * 17, 0, 11, 32, 0.2, 0, 7);
      c.stroke();
    }
  },
  ...m,
});
// a bulb is a ring plus a ball that shows up when lit, so lighting it moves no other piece
export const bulb = (id, x, y, r = 48, on = 0) => [
  ring(id + 'ring', x, y, r, 4),
  ball(id, x, y, r, { q: 1, a: on }),
];
// a lever hinged on its left end: where its middle goes for a given angle
export const OPEN = -0.55;
export const lever = (x, y, length, angle) => ({
  x: x + (length / 2) * Math.cos(angle),
  y: y + (length / 2) * Math.sin(angle),
  r: angle,
});
export const knife = (id, x, y, length = 110) => [
  ball(id + 'from', x, y, 9),
  ball(id + 'to', x + length, y, 9),
  wire(id, [x, y], [x + length, y], 8, { q: 0, ...lever(x, y, length, OPEN) }),
];
