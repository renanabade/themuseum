import { machine } from '../../machines/turing.js';
import { setPieces, move, view } from '../particles.js';
import { box, pointer } from '../pieces.js';
import { note } from '../sound.js';
import { after, say, sleep, narrate, board as textBoard, run as runBar } from '../script.js';
import { S } from '../choices.js';
import { t } from '../../i18n/index.js';
import { label, photo } from './common.js';

const STEP = 112,
  Y = -70;
// on a phone held sideways the text sits on the right: the tape fades before reaching it
const at = (x) => ({ x, a: Math.abs(x) > 400 || (view.deitado && x > 330) ? 0 : 1 });
// the same tables the Turing room uses, in plain words
const LISTS = [
  {
    text: [
      t`Sees 0 or 1: moves right`,
      t`Number is over: turns back`,
      t`Sees 1: writes 0, keeps going`,
      t`Sees 0 or a blank: writes 1, stops`,
    ],
    rule: {
      'go to end,0': 0,
      'go to end,1': 0,
      'go to end,_': 1,
      'add,1': 2,
      'add,0': 3,
      'add,_': 3,
    },
  },
  {
    text: [t`Sees 0: writes 1, moves right`, t`Sees 1: writes 0, moves right`, t`Sees a blank: stops`],
    rule: { 'flip,0': 0, 'flip,1': 1, 'flip,_': 2 },
  },
];

export default {
  title: t`The tape`,
  when: '1936',
  room: '#turing',
  async play() {
    const bits = S.n.toString(2),
      adding = machine(0, bits);
    await photo(
      '1936',
      'turing',
      t`A year before those relays, a “computer” was still a person, paid to do sums with pencil and paper.`,
      t`Alan Turing, 23, stripped the job down to a paper tape and a list of rules.`,
    );
    const read = (s, i) => (s.t[i] ?? '_').replace('_', '');
    const cells = Array.from({ length: 14 }, (_, j) => j - 5);
    setPieces([
      ...cells.map((j) => box('c' + j, 0, Y, 104, 120, 3, at((j - adding[0].pos) * STEP))),
      pointer('head', 0, Y - 98, { q: 1 }),
    ]);
    const symbols = Object.fromEntries(
      cells.map((j) => [j, label(0, 0, read(adding[0], j), 72, { min: 28, on: 'c' + j })]),
    );
    // follows a list from start to end, lighting the rule in use
    const run = async (steps, list, button, ms, tell) => {
      const board = textBoard(0, 120, list.text),
        lines = [...board.children],
        use = (s) => lines.forEach((l, j) => l.classList.toggle('on', j == list.rule[s.k]));
      let last = 0;
      use(steps[0]);
      await runBar(button, steps.length * ms, (p) => {
        const i = Math.min(steps.length - 1, Math.floor(p * steps.length));
        if (i == last) return;
        last = i;
        const s = steps[i];
        if (s.changed !== null && s.changed !== undefined && symbols[s.changed]) {
          const r = symbols[s.changed];
          r.textContent = read(s, s.changed);
          r.classList.add('on');
          after(900, () => r.classList.remove('on'));
        }
        for (const j of cells) move('c' + j, at((j - s.pos) * STEP), ms * 0.4, { delay: ms * 0.12 });
        note(i, 0.05);
        use(s);
        if (s.k) tell?.(s);
      });
      return board;
    };
    await say(t`Your ${S.n} is on the tape as ${bits}. The machine sees one square at a time.`);
    await say(t`An exact list like this is an algorithm. You can follow it without knowing it adds 1.`, true);
    let board = await run(adding, LISTS[0], t`Follow the list`, 900, (s) =>
      narrate(
        s.k.startsWith('go')
          ? t`First it walks to the end of the number.`
          : t`Now it works its way back, carrying as it goes.`,
      ),
    );
    await sleep(500);
    await say(t`${bits} became ${adding.tape}. That's ${S.n} plus 1 again.`);
    board.remove();
    // the second program starts from what the first one left on the tape
    const from = Math.min(...Object.keys(adding.at(-1).t).filter((i) => adding.at(-1).t[i] != '_')),
      flipping = machine(1, adding.tape).map((s) => ({
        ...s,
        t: Object.fromEntries(Object.entries(s.t).map(([i, v]) => [+i + from, v])),
        pos: s.pos + from,
        changed: s.changed === null || s.changed === undefined ? null : s.changed + from,
      }));
    for (const j of cells) move('c' + j, at((j - flipping[0].pos) * STEP), 500);
    await say(t`Same tape and same machine, with a different list. This one flips every 0 and 1.`, true);
    board = await run(flipping, LISTS[1], t`Follow the new list`, 540);
    await sleep(300);
    // the list itself goes onto the tape, in the blank squares to the left
    board.remove();
    const pos = from - 2;
    for (const j of cells) move('c' + j, at((j - pos) * STEP), 700);
    ['0→1', '1→0', '■'].forEach((r, i) => {
      const el = symbols[from - 4 + i];
      if (!el) return;
      el.textContent = r;
      el._size = () => el.style.setProperty('--t', Math.max(13, 34 * view.scale) + 'px');
      el._size();
      el.classList.add('on');
    });
    note(6, 0.09);
    await say(t`A list is symbols too, so it fits on the tape. One machine can run any list.`);
    await say(t`It stayed on paper for twelve years, with a war in the middle.`);
  },
};
