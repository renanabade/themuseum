import { setPieces, move } from '../particles.js';
import { RODS, abacus, beadsThatMove } from '../pieces.js';
import { note } from '../sound.js';
import { tell, say, sleep, clear, light, narrate, ask, tag } from '../script.js';
import { S } from '../choices.js';
import { t } from '../../i18n/index.js';
import { photo } from './common.js';
import { hundredNotches } from './extra-pieces.js';

export default {
  title: t`The abacus`,
  when: t`2,000 years ago`,
  room: '#abacus',
  async play() {
    clear();
    setPieces([hundredNotches('hundred')]);
    note(1, 0.05);
    await say(t`A hundred notches. To be sure it's a hundred, you count them all again.`);
    await photo(
      t`abacus`,
      'abacus',
      t`So people let a pebble's place set its value. The Roman abacus fit in a pocket.`,
    );

    let now = S.n;
    setPieces(abacus(now));
    [t`hundreds`, t`tens`, t`ones`].forEach((x, i) => tag(RODS[i], 225, x, 'small'));
    tag(320, -140, t`worth 5`, 'small');
    tag(320, 60, t`worth 1`, 'small');
    const display = tag(-345, -100, now, 'big');
    note(2);
    // moves only the beads that have to move, red while they travel
    const show = (n, ms = 380) => {
      const moved = beadsThatMove(now, n);
      now = n;
      display.textContent = n;
      moved.forEach(([id, y]) => {
        move(id, { q: 1 }, 80);
        move(id, { y }, ms);
      });
      note(n % 8, 0.08);
      return sleep(ms + 150).then(() => moved.forEach(([id]) => move(id, { q: 0 }, 600)));
    };
    await say(t`Only beads touching the bar count. This rod says ${S.n}. Fill it up.`, true);
    const countUpTo = (goal) => {
      let rod;
      return ask(
        t`Tap the ones rod`,
        (ok) => {
          rod = light(RODS[2], 0, '', t`Add one on the ones rod`, 150);
          rod.classList.add('haste');
          rod.style.height = 'calc(var(--d) * 2.7)';
          rod.onclick = () => {
            show(now + 1, 260);
            if (now < goal) return narrate(String(now));
            rod.remove();
            ok();
          };
        },
        () => rod,
      );
    };
    if (now < 5) {
      await countUpTo(5);
      await tell(t`Five. The top bead comes down and the other four go back.`);
    }
    if (now < 9) {
      await countUpTo(9);
      await say(t`Nine, and it's full. Add one more.`, true);
    }
    await countUpTo(10);
    await tell(t`Ten doesn't fit. The rod clears and one bead goes up next door. Carry the one.`);
    await say(t`Forget that carry late at night, and the whole sum comes out wrong.`);
  },
};
