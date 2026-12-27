import { setPieces, addPieces, move } from '../particles.js';
import { ring, ball, box } from '../pieces.js';
import { note } from '../sound.js';
import { buttons, say, sleep, clear, light, narrate } from '../script.js';
import { S } from '../choices.js';
import { t } from '../../i18n/index.js';
import { photo, upright } from './common.js';
import { cloth } from './extra-pieces.js';
import { DIGITS } from './digits.js';

const COLS = 5,
  ROWS = 5,
  SMALL = 0.3;

export default {
  title: t`The cards`,
  when: '1804',
  room: '#turing',
  async play() {
    await photo(
      '1804',
      'loom',
      t`In Lyon, Jacquard's loom reads cards. Where there's a hole, a thread goes up.`,
    );
    const tall = upright(),
      gapX = tall ? 130 : 88,
      gapY = tall ? 112 : 78,
      r = tall ? 34 : 24,
      X = (i) => (i - 2) * gapX,
      Y = (j) => (j - 2) * gapY - 6;
    // the visitor's digit, 3 by 5, with a blank column on each side
    const holes = Array.from({ length: ROWS }, (_, j) => [0, ...DIGITS[S.n].slice(j * 3, j * 3 + 3), 0]);
    const spot = (i, j) =>
      holes[j][i]
        ? ball(`h${j}${i}`, X(i), Y(j), r, { q: 1 })
        : ring(`h${j}${i}`, X(i), Y(j), r, 3, { q: 0 });
    setPieces([
      ...holes.map((_, j) => box('card' + j, 0, Y(j), COLS * gapX + 14, gapY - 10, 3, { a: 0.8 })),
      ...holes.flatMap((row, j) => row.map((_, i) => spot(i, j))),
    ]);
    await say(t`Five cards, one per row of cloth. They spell your ${S.n}. Change it if you like.`, true);
    holes.forEach((row, j) =>
      row.forEach((_, i) => {
        const b = light(X(i), Y(j), '', t`Hole in card ${j + 1}, column ${i + 1}`, gapY - 6);
        b.setAttribute('aria-pressed', !!holes[j][i]);
        b.onclick = () => {
          holes[j][i] ^= 1;
          b.setAttribute('aria-pressed', !!holes[j][i]);
          note(holes[j][i] ? i + j : 0, 0.06);
          addPieces([spot(i, j)]);
        };
      }),
    );
    await buttons([[t`Weave`, 1]], 0, t`Tap to punch or patch a hole`);
    clear();
    // small cards need less light: what they let go weaves the cloth
    const lighter = (p) => ({ ...p, k: p.k + 'small' });
    setPieces(
      [
        ...holes.map((_, j) => box('card' + j, 0, Y(j), COLS * gapX + 14, gapY - 10, 3, { a: 0.8 })),
        ...holes.flatMap((row, j) => row.map((_, i) => spot(i, j))),
      ].map(lighter),
      { frac: 0.36 },
    );
    // the chain moves up and shrinks; the cloth grows below it, one row per card
    for (let j = 0; j < ROWS; j++) {
      move('card' + j, { s: SMALL, y: -190 + (Y(j) + 6) * SMALL }, 700);
      for (let i = 0; i < COLS; i++)
        move(`h${j}${i}`, { s: SMALL, x: X(i) * SMALL, y: -190 + (Y(j) + 6) * SMALL }, 700);
    }
    narrate(t`One card, one row. Then the next card.`);
    await sleep(900);
    for (let v = 0; v < 10; v++) {
      const j = v % ROWS;
      move('card' + j, { q: 1 }, 100);
      addPieces([cloth('row' + v, holes[j], -78 + v * 29 + (v >= ROWS ? 18 : 0), { q: 1, most: 0.055 })]);
      move('row' + v, { q: 0 }, 800, { delay: 300 });
      note(v, 0.05);
      await sleep(v < 3 ? 700 : 260);
      move('card' + j, { q: 0 }, 300);
    }
    await sleep(500);
    await say(t`To change the pattern you change the cards. Nobody touches the loom.`);
    await photo(
      '1843',
      'ada',
      t`Charles Babbage planned a calculator run by cards. Ada Lovelace published steps for it.`,
      t`She noted its limit. It could do “whatever we know how to order it to perform”.`,
      t`It was never built. It needed thousands of wheels like Pascal's.`,
    );
  },
};
