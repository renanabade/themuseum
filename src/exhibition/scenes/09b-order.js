import { setPieces, addPieces, move } from '../particles.js';
import { bar, box } from '../pieces.js';
import { note } from '../sound.js';
import { buttons, tell, say, sleep, clear, light, narrate, ask, tag } from '../script.js';
import { S } from '../choices.js';
import { t } from '../../i18n/index.js';
import { label, upright } from './common.js';

// Seven numbers that always include the visitor's own number, out of order
function makeValues(n) {
  const pool = [2, 4, 6, 8, 11, 14, 17].filter((v) => v !== n);
  const picked = pool.slice(0, 6);
  // interleave so the visitor's number sits near the middle, clearly unsorted
  return [picked[4], picked[1], picked[5], n, picked[0], picked[3], picked[2]];
}

export default {
  title: t`Order and stack`,
  when: '1961',
  room: '#memory',
  async play() {
    const values = makeValues(S.n),
      max = Math.max(...values),
      tall = upright(),
      gap = tall ? 104 : 98,
      w = tall ? 66 : 62,
      baseY = 135,
      xOf = (i) => (i - 3) * gap,
      hOf = (v) => 46 + (v / max) * 210;

    clear();
    // Draw each value as a luminous vertical bar anchored on baseY
    const order = values.map((v, id) => ({ id, v }));
    setPieces(
      order.map((item, i) => {
        const h = hOf(item.v);
        return bar('s' + item.id, xOf(i), baseY - h / 2, w, h, { q: item.v === S.n ? 1 : 0, a: 0.85 });
      }),
    );
    const nums = order.map((item, i) => {
      const h = hOf(item.v);
      return label(xOf(i), baseY - h - 26, item.v, 36, {
        min: 16,
        cls: item.v === S.n ? 'on' : '',
      });
    });
    // Helper that moves both bar pieces and their floating labels cleanly
    const syncLabels = () => {
      const labels = new Map();
      order.forEach((item, i) => {
        const h = hOf(item.v);
        labels.set(item.id, [xOf(i), baseY - h - 26]);
      });
      nums.forEach((el) => el.remove());
      order.forEach((item) => {
        const [x, y] = labels.get(item.id);
        nums[item.id] = label(x, y, item.v, 36, {
          min: 16,
          cls: item.v === S.n ? 'on' : '',
        });
      });
    };

    note(2, 0.06);
    await say(t`Pointers find data, but searching millions of unsorted numbers is still painfully slow.`);
    await say(
      t`In 1961 Tony Hoare published quicksort: pick one number as a pivot, and split the rest around it.`,
      true,
    );

    // Let the visitor tap their own number (index 3) as the pivot
    const pivotIdx = 3,
      pivotItem = order[pivotIdx];
    let pivotTarget;
    await ask(
      t`Tap ${S.n} to use it as the pivot`,
      (ok) => {
        const h = hOf(pivotItem.v);
        pivotTarget = light(xOf(pivotIdx), baseY - h / 2, '', t`Choose ${S.n} as pivot`, 120);
        pivotTarget.onclick = () => {
          pivotTarget.remove();
          note(5, 0.09);
          ok();
        };
      },
      () => pivotTarget,
    );

    // Partition around pivotItem.v: smaller on the left, pivot in the middle, larger on the right
    const left = order.filter((it) => it.v < pivotItem.v),
      right = order.filter((it) => it.v > pivotItem.v);
    order.splice(0, order.length, ...left, pivotItem, ...right);
    order.forEach((item, i) => {
      const h = hOf(item.v);
      move('s' + item.id, { x: xOf(i), y: baseY - h / 2, q: item.id === pivotItem.id ? 1 : 0 }, 750);
    });
    syncLabels();
    tag(xOf(left.length), baseY + 34, t`pivot`, 'small on');
    note(6, 0.09);
    await tell(
      t`Everything smaller moves left, everything larger moves right. Your ${S.n} is already in its final spot.`,
    );

    // Finish sorting both halves automatically in one crisp step
    await say(t`Now apply the exact same split to each half.`, true);
    await buttons([[t`Sort both halves`, 1]]);
    left.sort((a, b) => a.v - b.v);
    right.sort((a, b) => a.v - b.v);
    order.splice(0, order.length, ...left, pivotItem, ...right);
    order.forEach((item, i) => {
      const h = hOf(item.v);
      move('s' + item.id, { x: xOf(i), y: baseY - h / 2, q: 1 }, 650, { delay: i * 65 });
    });
    syncLabels();
    note(7, 0.1);
    await sleep(900);
    order.forEach((item) => move('s' + item.id, { q: item.v === S.n ? 1 : 0 }, 500));
    await say(
      t`With a thousand numbers, comparing every pair takes half a million steps. Splitting takes about ten thousand.`,
    );

    // Part 2: Recursion and the call stack
    clear();
    const calls = [t`sort all 7 numbers`, t`sort the left half`, t`sort the first 2`];
    const fw = tall ? 420 : 460,
      fh = 78,
      yOf = (k) => 115 - k * 104;

    setPieces([box('f0', 0, yOf(0), fw, fh, 3, { q: 1 })]);
    const tags = [tag(0, yOf(0), calls[0], 'on')];
    note(2, 0.07);
    await say(t`But how does a machine remember the half it left waiting? It piles tasks onto a stack.`);

    for (let k = 1; k < calls.length; k++) {
      addPieces([box('f' + k, 0, yOf(k), fw, fh, 3, { q: 1 })]);
      move('f' + (k - 1), { q: 0, a: 0.45 }, 300);
      tags[k - 1].classList.remove('on');
      tags.push(tag(0, yOf(k), calls[k], 'on'));
      note(2 + k * 2, 0.08);
      narrate(t`A function calling itself is recursion. Each call waits on top of the last.`);
      await sleep(1100);
    }

    await say(t`When the smallest piece is done, the stack unwinds back down to the start.`, true);
    await buttons([[t`Unwind the stack`, 1]]);
    for (let k = calls.length - 1; k >= 0; k--) {
      move('f' + k, { a: 0, q: 0 }, 420);
      tags[k].style.opacity = 0;
      if (k > 0) {
        move('f' + (k - 1), { q: 1, a: 1 }, 320);
        tags[k - 1].classList.add('on');
      }
      note(6 - k * 2, 0.08);
      await sleep(750);
    }
    // the stack is empty and the job is done: what is left is the row in order
    clear();
    setPieces(
      order.map((item, i) => {
        const h = hOf(item.v);
        return bar('s' + item.id, xOf(i), baseY - h / 2, w, h, { q: item.v === S.n ? 1 : 0, a: 0.85 });
      }),
    );
    syncLabels();
    await say(
      t`Pointers, sorting and the stack turned raw memory into software. Next, machines began to talk to each other.`,
    );
    clear();
  },
};
