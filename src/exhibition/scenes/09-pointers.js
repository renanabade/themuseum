import { setPieces, addPieces, move } from '../particles.js';
import { bar, box as boxAt, arrow, transistor } from '../pieces.js';
import * as T from '../strokes.js';
import { note } from '../sound.js';
import { say, sleep, clear, light, narrate, ask, tag, run } from '../script.js';
import { word } from '../choices.js';
import { t } from '../../i18n/index.js';
import { label, photo, upright } from './common.js';

// where each letter of the word lives, box numbers from 1 to 12, up to eight letters
const HOMES = [2, 10, 5, 12, 7, 1, 9, 4],
  // what the other boxes hold: letters of somebody else's data
  OTHERS = 'QXJKVWZYQXJK';

const wafer = (m) => ({
  id: 'thousand',
  k: 'thousand',
  b: [400, 250],
  d(c) {
    for (let x = 0; x < 40; x++) for (let y = 0; y < 25; y++) T.ball(c, (x - 19.5) * 19, (y - 12) * 18, 4);
  },
  ...m,
});

async function shrinking() {
  await photo(
    '1947',
    'transistor',
    t`At best, ENIAC lost a tube every two days. A transistor has no filament to burn, and it can shrink.`,
  );
  setPieces([transistor('first', 0, -20, { s: 1.1 })]);
  note(4);
  const MILESTONES = [
    [0, '1947', t`1 transistor on a lab bench.`],
    [0.22, '1971', t`2,300 on one chip.`],
    [0.48, '1989', t`1.2 million on one chip.`],
    [0.74, '2020', t`16 billion on one chip.`],
  ];
  const year = tag(0, -225, '1947', 'big');
  let last = -1;
  narrate(MILESTONES[0][2]);
  await run(t`Skip ahead seventy years`, 6200, (p) => {
    if (p > 0.1 && last == 0) {
      last = 0.5;
      setPieces([wafer()]);
    }
    if (p > 0.1)
      move('thousand', { s: 1 - 0.8 * Math.sqrt((p - 0.1) / 0.9), q: p * 0.8 }, 60, { straight: true });
    const i = MILESTONES.findLastIndex((m) => p >= m[0]);
    if (i <= last) return;
    last = i;
    year.textContent = MILESTONES[i][1];
    narrate(MILESTONES[i][2]);
    note(i + 2, 0.08);
  });
  clear();
  const pins = [];
  for (let i = 0; i < 6; i++)
    for (const l of [-1, 1]) {
      pins.push(bar(`h${l}${i}`, l * 132, (i - 2.5) * 30, 34, 9));
      pins.push(bar(`v${l}${i}`, (i - 2.5) * 30, l * 132, 9, 34));
    }
  setPieces([wafer({ s: 0.2, q: 0.8 }), boxAt('body', 0, 0, 210, 210, 5), ...pins]);
  note(7, 0.1);
  await say(t`The phone in your pocket has billions of those boxes. Good luck finding anything.`);
}

export default {
  title: t`The pointer`,
  when: '1947–1956',
  room: '#memory',
  async play() {
    await shrinking();

    const text = [...word()],
      homes = HOMES.slice(0, text.length),
      tall = upright(),
      COLS = tall ? 3 : 6,
      W = tall ? 236 : 116,
      H = tall ? 104 : 112,
      at = (box) => {
        const i = box - 1,
          col = i % COLS,
          row = (i / COLS) | 0;
        return tall ? [(col - 1) * 262, -235 + row * 152] : [(col - 2.5) * 130, row ? 105 : -105];
      };
    clear();
    setPieces(Array.from({ length: 12 }, (_, i) => boxAt('m' + (i + 1), ...at(i + 1), W, H, 3, { a: 0.5 })));
    const cells = {};
    for (let box = 1; box < 13; box++) {
      const [x, y] = at(box),
        k = homes.indexOf(box),
        next = k < 0 ? ((box * 5) % 12) + 1 : homes[k + 1];
      tag(x, y - H / 2 - 15, box, 'small');
      const dx = tall ? 55 : 0,
        dy = tall ? 0 : 20;
      cells[box] = [
        label(x - dx, y - dy, k < 0 ? OTHERS[box - 1] : text[k], 50, { min: 20 }),
        label(x + dx, y + dy + (tall ? 0 : 10), next ? '→ ' + next : t`end`, 26, { min: 13 }),
      ];
      if (k < 0) cells[box].forEach((e) => (e.style.color = '#86857f'));
    }
    const lightUp = (box) => {
      cells[box].forEach((e) => e.classList.add('on'));
      move('m' + box, { q: 1, a: 1 }, 200);
    };
    note(3, 0.06);
    await say(t`Boxes hold numbers, so letters got numbers too. ${text[0]} is ${text[0].charCodeAt(0)}.`);
    lightUp(homes[0]);
    await say(
      t`${word()} is scattered in here, starting in box ${homes[0]}. Each box says where the next letter is.`,
      true,
    );
    const link = (i) => {
      const a = at(homes[i]),
        b = at(homes[i + 1]);
      addPieces([arrow('link' + i, a, b, tall ? 66 : 62, { q: 1 })]);
      move('link' + i, { q: 0 }, 900, { delay: 500 });
      lightUp(homes[i + 1]);
      note(i + 1, 0.09);
    };
    // the visitor follows the first three; the rest of the word plays by itself
    let i = 0;
    for (; i < Math.min(3, text.length - 1); i++) {
      const goal = homes[i + 1],
        targets = {};
      await ask(
        t`Go to box ${goal}`,
        (ok) => {
          for (let box = 1; box < 13; box++) {
            if (homes.slice(0, i + 1).includes(box)) continue;
            targets[box] = light(...at(box), '', t`Box ${box}`, 100);
            targets[box].onclick = () => {
              if (box != goal) {
                note(0, 0.05);
                return narrate(t`That's box ${box}. The arrow says ${goal}.`);
              }
              Object.values(targets).forEach((b) => b.remove());
              ok();
            };
          }
        },
        () => targets[goal],
      );
      link(i);
      narrate(t`Box ${goal} has ${text[i + 1]}.`);
      await sleep(700);
    }
    for (; i < text.length - 1; i++) {
      link(i);
      await sleep(520);
    }
    await sleep(500);
    await say(t`An address kept in a box is called a pointer. It only works inside one machine.`);
    clear();
  },
};
