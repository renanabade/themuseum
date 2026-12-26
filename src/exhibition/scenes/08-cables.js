import { setPieces, move, addPieces, view } from '../particles.js';
import { ball, box as boxAt } from '../pieces.js';
import { note } from '../sound.js';
import { buttons, tell, say, sleep, clear, light, guess, ask, tag } from '../script.js';
import { S } from '../choices.js';
import { t } from '../../i18n/index.js';
import { label, photo, upright } from './common.js';

export default {
  title: t`The cables`,
  when: '1946',
  room: '#memory',
  async play() {
    await photo(
      '1946',
      'eniac',
      t`ENIAC could do any calculation. The US Army wanted it to work out where shells land.`,
      t`Six women programmed it. A new problem meant days of moving cables.`,
      t`The Army gave a dinner to celebrate. The six weren't invited.`,
    );

    // orders in boxes 1 to 4, numbers in boxes 5 to 8
    const tall = upright(),
      W = tall ? 330 : 172,
      H = tall ? 92 : 104,
      at = (i) =>
        tall
          ? [i < 5 ? -190 : 190, -255 + ((i - 1) % 4) * 138]
          : [(((i - 1) % 4) - 1.5) * 190, i < 5 ? -140 : 45],
      HAND = tall ? [0, 285] : [0, 190];
    const values = { 5: S.n, 6: 1, 7: '', 8: '' },
      orders = { 1: t`TAKE ${5}`, 2: t`ADD ${6}`, 3: t`STORE IN ${7}`, 4: t`STOP` },
      cells = {};
    setPieces(Array.from({ length: 8 }, (_, i) => boxAt('m' + (i + 1), ...at(i + 1), W, H, 3, { a: 0.7 })));
    for (let i = 1; i < 9; i++) {
      const [x, y] = at(i);
      tag(x, y - H / 2 - Math.max(17, 11 / view.scale), t`box ${i}`, 'small');
      cells[i] = label(x, y, orders[i] ?? values[i], i < 5 ? 25 : 52, { min: i < 5 ? 13 : 22 });
    }
    note(2, 0.06);
    await say(t`In Manchester, in 1948, the list of steps moved into memory, next to the numbers.`);
    await say(t`Memory is numbered boxes. The steps are in 1 to 4, your ${S.n} is in 5.`);
    move('m2', { q: 1 }, 300);
    await guess(
      t`Box 2 says ADD 6. How much does it add?`,
      ['6', '1'],
      1,
      t`The 6 is a box number. Inside box 6 there's a 1, so it adds 1.`,
    );
    move('m2', { q: 0 }, 300);

    // carries a value from one place to another
    const fly = async (from, to, ms) => {
      addPieces([ball('value', ...from, 12, { q: 1, a: 1 })]);
      move('value', { pts: [from, to] }, ms);
      await sleep(ms);
      move('value', { a: 0 }, 150);
    };
    const hand = label(...HAND, '', 56, { min: 24, cls: 'on' });
    const run = async (source, teach) => {
      const ms = teach ? 700 : 420,
        step = async (box, line, act) => {
          move('m' + box, { q: 1 }, 150);
          if (teach) await tell(line);
          await act?.();
          move('m' + box, { q: 0 }, 300);
          await sleep(teach ? 200 : 250);
        };
      cells[7].textContent = hand.textContent = '';
      let sum = 0;
      await step(1, t`Take what's in box 5.`, async () => {
        await fly(at(5), HAND, ms);
        hand.textContent = sum = values[5];
        note(2, 0.07);
      });
      await step(2, t`Add what's in box 6.`, async () => {
        await fly(at(source), HAND, ms);
        hand.textContent = sum += values[source];
        note(4, 0.07);
      });
      await step(3, t`Store the result in box 7.`, async () => {
        await fly(HAND, at(7), ms);
        cells[7].textContent = sum;
        cells[7].classList.add('on');
        note(6, 0.09);
      });
      return sum;
    };
    await say(t`Run it and keep an eye on box 7.`, true);
    await buttons([[t`Run the steps`, 1]]);
    const once = await run(6, true);
    await say(t`Box 7 has ${once}. Now make box 2 say ADD 5.`, true);
    let target;
    await ask(
      t`Tap box 2`,
      (ok) => {
        target = light(...at(2), '', t`Change the step in box 2`, 110);
        target.onclick = () => {
          target.remove();
          cells[2].textContent = t`ADD ${5}`;
          cells[2].classList.add('on');
          note(5, 0.09);
          ok();
        };
      },
      () => target,
    );
    await sleep(700);
    const twice = await run(5, false);
    await say(t`It added your ${S.n} to itself and got ${twice}. That's a new job, and no cable moved.`);
    await say(t`A number that says where to look, like that 5, is an address.`);
    clear();
  },
};
