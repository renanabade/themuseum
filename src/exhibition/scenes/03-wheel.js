import { setPieces, move } from '../particles.js';
import { gear, pointer } from '../pieces.js';
import { note } from '../sound.js';
import { say, sleep, narrate, tag, run } from '../script.js';
import { S } from '../choices.js';
import { t } from '../../i18n/index.js';
import { label, photo } from './common.js';
import { weightedArm } from './extra-pieces.js';

const STEP = Math.PI / 5,
  R = 128,
  X = 200,
  LOW = 75,
  HIGH = -55;
// the arm climbs with the ones wheel. (On the real machine it only starts climbing at 4.)
const armAt = (c) => LOW + ((HIGH - LOW) * (c % 10)) / 9;

export default {
  title: t`The wheel`,
  when: '1642',
  room: '#abacus',
  async play() {
    const from = S.n;
    await photo(
      '1642',
      'pascal',
      t`Étienne Pascal ran the taxes of Rouen, and he was up all night adding.`,
      t`His son Blaise, 18, set out to build a machine that remembers the carry.`,
    );
    setPieces([
      gear('tens', -X, 20, R),
      gear('ones', X, 20, R, { r: -from * STEP }),
      weightedArm('arm', 0, armAt(from)),
      pointer('mark0', -X, -168, { s: 0.6, q: 1 }),
      pointer('mark1', X, -168, { s: 0.6, q: 1 }),
    ]);
    // the digits are real text, pinned to the teeth
    for (const id of ['tens', 'ones'])
      for (let i = 0; i < 10; i++) {
        const g = i * STEP - Math.PI / 2;
        label(Math.cos(g) * R * 0.72, Math.sin(g) * R * 0.72, i, 34, { on: id, polar: true });
      }
    tag(-X, 208, t`tens`, 'small');
    tag(X, 208, t`ones`, 'small');
    const display = tag(0, -200, String(from).padStart(2, '0'), 'big');
    note(2);
    await say(t`The right wheel shows your ${from}. As it turns, it lifts the arm with the weight.`, true);
    let last = from;
    await run(t`Add ten, tooth by tooth`, 6200, (p) => {
      const c = from + p * 10,
        n = Math.floor(c + 0.02);
      move('ones', { r: -c * STEP }, 40, { straight: true });
      if (n == last) return;
      last = n;
      display.textContent = String(n).padStart(2, '0');
      note(n % 10, n % 10 ? 0.025 : 0.1);
      if (n % 10 == 0) {
        // the arm drops and kicks the wheel next door
        move('arm', { y: LOW, x: -16, q: 1 }, 130);
        move('arm', { x: 0, q: 0 }, 700, { delay: 260 });
        move('tens', { r: -STEP, q: 1 }, 260, { delay: 90 });
        move('tens', { q: 0 }, 900, { delay: 700 });
        narrate(t`Past nine, the arm drops and kicks the next wheel over by one.`);
      } else move('arm', { y: armAt(n) }, 420);
    });
    await sleep(300);
    await say(t`The right wheel is back on ${from} and the left one moved once. That's ${from + 10}.`);
    await say(
      t`He sold about twenty machines. And someone still had to stand there deciding what to do next.`,
    );
  },
};
