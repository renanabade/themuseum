import { line } from '../elements.js';
import { setPieces, addPieces, move, gust, ripple } from '../particles.js';
import { ring, letter } from '../pieces.js';
import { note } from '../sound.js';
import { buttons, say, sleep, read, light, clear, narrate, ask } from '../script.js';
import { S, THINGS, amount } from '../choices.js';
import { t } from '../../i18n/index.js';
import { label, photo, upright } from './common.js';
import { notches } from './extra-pieces.js';

export default {
  title: t`The bone`,
  when: t`20,000 years ago`,
  room: '#abacus',
  async play() {
    await photo(
      t`how many?`,
      'ishango',
      t`This bone was dug up in 1950, by a lake in the Congo. It's about 20,000 years old.`,
    );
    // four of the groups that are really on the bone's middle column
    const GROUPS = upright()
      ? [
          [3, -220, -200, 1.6],
          [6, 90, -200, 1.6],
          [4, -220, 90, 1.6],
          [8, 120, 90, 1.6],
        ]
      : [
          [3, -303, -20, 1],
          [6, -149, -20, 1],
          [4, 61, -20, 1],
          [8, 248, -20, 1],
        ];
    setPieces([]);
    narrate(t`It has 168 notches, cut in groups. These four have 3, 6, 4 and 8.`);
    await sleep(1200);
    for (const [n, x, y, s] of GROUPS) {
      addPieces([notches('group' + n, n, x, y, { s })]);
      label(x, y + 88 * s, n, 44, { min: 20 });
      note(n % 8, 0.05);
      await sleep(850);
    }
    await read();
    await say(t`Maybe the notches were for grip. If they were a count, nobody knows of what.`);

    clear();
    gust(3);
    const at = (i) => [(i - 5) * 88, i % 2 ? -55 : 55];
    setPieces(Array.from({ length: 9 }, (_, i) => ring('n' + (i + 1), ...at(i + 1), 36, 3, { a: 0.85 })));
    await say(t`Now leave a mark of your own. Pick a number.`, true);
    const targets = [],
      luck = 1 + ((Math.random() * 9) | 0);
    S.n = await ask(
      t`Tap a number`,
      (ok) => {
        for (let i = 1; i < 10; i++) {
          const b = light(...at(i), i, t`Number ${i}`, 80);
          targets[i] = b;
          b.onpointerenter = () => move('n' + i, { s: 1.2 }, 300);
          b.onpointerleave = () => move('n' + i, { s: 1 }, 400);
          b.onclick = () => {
            note(i - 1, 0.1);
            ripple(...at(i), 1.4);
            ok(i);
          };
        }
      },
      () => targets[luck],
      () => targets.slice(1),
    );
    clear();
    line.textContent = '';
    setPieces([letter('num', S.n, 0, -20, 380, { q: 1 })]);
    await say(t`${S.n} what?`, true);
    S.what = await buttons(
      THINGS.map((x, i) => [x.button, i]),
      0,
      t`Choose what you are counting`,
    );
    const tall = upright();
    setPieces([
      letter('num', S.n, 0, tall ? -170 : -95, 250, { q: 1 }),
      notches('mine', S.n, 0, 130, { s: tall ? 2 : 1.35 }),
    ]);
    note(5, 0.08);
    await say(
      S.n == 1
        ? t`${amount()}. On a bone that's one notch, and the next geologist can only guess.`
        : t`${amount()}. On a bone that's ${S.n} notches, and the next geologist can only guess.`,
    );
  },
};
