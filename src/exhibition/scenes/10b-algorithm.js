import { setPieces, addPieces, move } from '../particles.js';
import { ball, box } from '../pieces.js';
import { note } from '../sound.js';
import { buttons, tell, say, sleep, breath, clear, narrate, tag, run } from '../script.js';
import { t } from '../../i18n/index.js';
import { S } from '../choices.js';
import { label, upright } from './common.js';

export default {
  title: t`The algorithm`,
  when: '1970–2010',
  room: '#memory',
  async play() {
    const tall = upright(),
      COLS = tall ? 4 : 6,
      ROWS = tall ? 6 : 4,
      N = COLS * ROWS,
      gapX = tall ? 132 : 112,
      gapY = tall ? 84 : 92,
      bw = gapX - 24,
      bh = gapY - 24,
      at = (i) => {
        const c = i % COLS,
          r = (i / COLS) | 0;
        return [(c - (COLS - 1) / 2) * gapX, (r - (ROWS - 1) / 2) * gapY - 12];
      };

    clear();
    setPieces(Array.from({ length: N }, (_, i) => box('c' + i, ...at(i), bw, bh, 3, { a: 0.45 })));
    // the job: a list of numbers to double, starting with the visitor's
    const list = Array.from({ length: N }, (_, i) => S.n + ((i * 17) % 41)),
      cells = list.map((v, i) => label(...at(i), v, 34, { min: 15 })),
      double = (i) => (cells[i].textContent = list[i] * 2);
    note(2, 0.06);
    await say(
      t`An algorithm is always the same thing: an exact list of steps, from a clay tablet to a modern chip.`,
    );
    await say(
      t`What changes is the hardware underneath. Here are 24 numbers to double, and one core doing them one at a time.`,
      true,
    );

    // Part 1: Serial execution — one bright spark visiting one box after another
    const above = (i) => [at(i)[0], at(i)[1] - bh / 2]; // the spark rides on the edge, off the number
    addPieces([ball('core', ...above(0), 11, { q: 1, a: 1 })]);
    let last = -1;
    await run(t`Run on one core`, 3600, (p) => {
      const i = Math.min(N - 1, Math.floor(p * N));
      if (i === last) return;
      for (let k = last + 1; k <= i; k++) {
        double(k);
        move('c' + k, { q: 1, a: 1 }, 120);
      }
      last = i;
      move('core', { x: above(i)[0], y: above(i)[1] }, 110);
      if (i % 3 === 0) note(i % 8, 0.04);
      narrate(t`Step ${i + 1} of ${N}. When hardware is scarce, every step has to be clever and frugal.`);
    });
    move('core', { a: 0 }, 200);
    await breath();
    for (let i = 0; i < N; i++) {
      move('c' + i, { q: 0, a: 0.45 }, 400);
      cells[i].textContent = list[i];
    }

    // Part 2: Parallel execution — thousands of cores lighting all boxes at once
    await say(
      t`As transistors shrank, chips stopped getting just faster and started doing thousands of steps at once.`,
      true,
    );
    await buttons([[t`Run in parallel`, 1]]);
    for (let i = 0; i < N; i++) {
      const delay = (i % COLS) * 55;
      move('c' + i, { q: 1, a: 1 }, 180, { delay });
      if (i < COLS) note(2 + i, 0.06);
    }
    for (let c = 0; c < COLS; c++) {
      for (let i = c; i < N; i += COLS) double(i);
      await sleep(55);
    }
    await sleep(400);
    await tell(
      t`Same 24 steps, done in a single wave. Graphics chips turned brute arithmetic into something cheap.`,
    );

    // Part 3: Hardware eras unlocking new families of algorithms
    clear();
    const ERAS = [
      ['1946', t`Vacuum tubes`, t`hand-wired formulas`],
      ['1971', t`Microprocessor`, t`sorting, search and software`],
      ['2010', t`Parallel GPUs`, t`learning from millions of examples`],
    ];
    const yOf = (i) => (i - 1) * (tall ? 150 : 132);
    setPieces(ERAS.map((_, i) => box('e' + i, 0, yOf(i), tall ? 470 : 620, 96, 3, { a: 0.35 })));
    const rows = ERAS.map(([yr, hw, alg], i) => [
      label(tall ? -165 : -235, yOf(i), yr, 34, { min: 16 }),
      tag(tall ? 45 : 35, yOf(i) - 16, hw, ''),
      tag(tall ? 45 : 35, yOf(i) + 18, alg, 'small'),
    ]);

    for (let i = 0; i < ERAS.length; i++) {
      move('e' + i, { q: 1, a: 1 }, 350);
      rows[i][0].classList.add('on');
      note(2 + i * 2, 0.08);
      if (i === 0) await say(t`Every leap in hardware changed which algorithms were worth writing.`);
      else if (i === 1)
        await say(t`Cheap memory and fast processors made structured algorithms rule the world.`);
      else
        await say(
          t`And massive parallel hardware woke up an older idea: instead of writing every rule by hand, let the machine learn them.`,
        );
      move('e' + i, { q: 0, a: 0.65 }, 400);
    }
    clear();
  },
};
