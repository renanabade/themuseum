import { setPieces, move, addPieces } from '../particles.js';
import { box, wire as straightWire, gate } from '../pieces.js';
import { note } from '../sound.js';
import { tell, after, say, sleep, clear, light as spot, narrate, ask, tag } from '../script.js';
import { S, binary } from '../choices.js';
import { t } from '../../i18n/index.js';
import { label, pulse } from './common.js';
import { OPEN, battery, bulb, coil, knife, lever } from './extra-pieces.js';

const WORTH = [8, 4, 2, 1],
  BULB_X = [-270, -90, 90, 270];
const light = (id, on) => move(id, { a: on ? 1 : 0 }, 160);
// a wire through several corners, one straight piece per stretch. A piece that stays on stage keeps
// its glow, and the circuits share names, so every wire starts by switching it off
const wire = (id, ...corners) =>
  corners.slice(1).map((c, i) => straightWire(id + i, corners[i], c, 3, { a: 0.6, q: 0 }));

// what a relay does: current in the coil pulls the lever, and the lever lights the bulb
async function relay() {
  const swing = (angle) => move('blade', lever(-190, -60, 170, angle), 260);
  clear();
  setPieces([
    ...wire('main', [-340, -60], [-190, -60]),
    ...knife('blade', -190, -60, 170),
    ...wire('out', [-20, -60], [212, -60]),
    ...bulb('relay', 262, -60),
    coil('coil', -105, 80),
    ...wire('feed', [-340, 80], [-200, 80]),
  ]);
  tag(-105, 150, t`relay`, 'small');
  note(1, 0.05);
  await say(t`George Stibitz, from Bell Labs, took two scrapped relays home to his kitchen table.`);
  for (const start of [700, 3100]) {
    after(start, () => {
      move('coil', { q: 1 }, 200);
      move('feed0', { q: 1 }, 200);
    });
    after(start + 350, () => swing(0));
    after(start + 620, () => light('relay', 1));
    after(start + 1700, () => {
      move('coil', { q: 0 }, 200);
      move('feed0', { q: 0 }, 200);
      swing(OPEN);
      light('relay', 0);
    });
  }
  await say(t`A relay is a switch that electricity flips. It has two positions, where a wheel needs ten.`);
}

// four bulbs that have to add up to the visitor's number
async function bulbs() {
  const on = [0, 0, 0, 0];
  clear();
  setPieces(BULB_X.flatMap((x, i) => bulb('b' + i, x, -20, 62)));
  const worth = WORTH.map((v, i) => tag(BULB_X[i], 85, t`worth ${v}`));
  await say(t`Each bulb is worth twice the one on its right. Make your ${S.n}.`, true);
  const targets = [];
  await ask(
    t`Light up ${S.n}`,
    (ok) => {
      let done = false;
      BULB_X.forEach((x, i) => {
        const b = (targets[i] = spot(x, -20, '', t`Bulb worth ${WORTH[i]}`, 140));
        b.setAttribute('aria-pressed', false);
        b.onclick = () => {
          if (done) return;
          on[i] ^= 1;
          b.setAttribute('aria-pressed', !!on[i]);
          worth[i].classList.toggle('new', !!on[i]);
          note(on[i] ? 7 - i : 0);
          light('b' + i, on[i]);
          const lit = WORTH.filter((_, j) => on[j]),
            sum = lit.reduce((a, v) => a + v, 0),
            line = lit.join(' + ') + (lit.length > 1 ? ' = ' + sum : '');
          if (sum == S.n) {
            done = true;
            targets.forEach((x) => x.remove());
            narrate(`${line}.`);
            after(1300, ok);
          } else if (!sum) narrate(t`Looking for ${S.n}.`);
          else if (sum < S.n) narrate(t`${line}. Still ${S.n - sum} to go.`);
          else narrate(t`${line}. That's ${sum - S.n} too many.`);
        };
      });
    },
    () => targets.find((_, i) => !!on[i] != !!(S.n & WORTH[i])),
  );
  [...binary()].forEach((b, i) => label(BULB_X[i], 150, b, 64, { min: 26 }));
  await say(t`Write 1 for on and 0 for off, and ${S.n} is ${binary()}. That's binary.`);
}

// a real circuit with two switches; the gate's name only shows up once it has worked
async function circuit({ name, symbol, line, hint, half, solved, wires, switches, down, enough }) {
  const closed = {},
    targets = {};
  clear();
  setPieces([
    battery('cell', -345, -60),
    ...wires,
    ...switches.flatMap(([id, x, y]) => knife(id, x, y)),
    ...bulb('lamp', 290, -60),
    ...wire('back', [290, -10], [290, down], [-345, down], [-345, -18]),
  ]);
  switches.forEach(([id, x, y]) => tag(x + 55, y + 32, id, 'small'));
  note(2, 0.05);
  await say(line, true);
  for (let left = enough; left; left--) {
    await ask(
      hint,
      (ok) => {
        for (const [id, x, y] of switches) {
          if (closed[id]) continue;
          targets[id] = spot(x + 55, y - 18, '', t`Switch ${id}`, 125);
          targets[id].onclick = () => {
            closed[id] = true;
            Object.values(targets).forEach((b) => b.remove());
            note(3, 0.07);
            move(id, lever(x, y, 110, 0), 200);
            ok();
          };
        }
      },
      () => targets[switches.find(([id]) => !closed[id])[0]],
    );
    if (left > 1) narrate(half);
  }
  await sleep(300);
  // the loop is complete: everything on the path lights up
  for (const w of wires) if (!w.only || closed[w.only]) move(w.id, { q: 1 }, 200);
  for (const [id] of switches) if (closed[id]) move(id, { q: 1 }, 200);
  for (const i of [0, 1, 2]) move('back' + i, { q: 1 }, 200);
  light('lamp', 1);
  note(6, 0.1);
  await sleep(500);
  addPieces([gate('symbol', symbol, -85, down + 95, { s: 0.78, q: 1 })]);
  tag(95, down + 95, name, 'big');
  await say(solved);
}
const only = (id, list) => list.map((w) => ({ ...w, only: id }));

// 1 + 1 with two gates fed by the same two switches
async function halfAdder() {
  clear();
  setPieces([
    ...bulb('a', -330, -80, 32),
    ...bulb('b', -330, 70, 32),
    straightWire('a1', [-296, -80], [-62, -118], 3, { a: 0.5 }),
    straightWire('b1', [-296, 70], [-62, -82], 3, { a: 0.5 }),
    straightWire('a2', [-296, -80], [-62, 92], 3, { a: 0.5 }),
    straightWire('b2', [-296, 70], [-62, 128], 3, { a: 0.5 }),
    gate('xor', 'XOU', 0, -100, { s: 0.85 }),
    gate('and', 'E', 0, 110, { s: 0.85 }),
    straightWire('sx', [66, -100], [258, -100], 3, { a: 0.5 }),
    straightWire('sa', [58, 110], [258, 110], 3, { a: 0.5 }),
    ...bulb('one', 300, -100, 38),
    ...bulb('two', 300, 110, 38),
  ]);
  tag(-330, -138, '1', 'big');
  tag(-330, 128, '+ 1', 'big');
  tag(0, -172, t`XOR`, 'small');
  tag(0, 182, t`AND`, 'small');
  tag(300, -40, t`worth 1`, 'small');
  tag(300, 170, t`worth 2`, 'small');
  await say(t`Stibitz ran two switches into two gates at once. Add 1 and 1.`, true);
  const targets = {},
    on = {},
    turnOn = (hint) =>
      ask(
        hint,
        (ok) => {
          for (const [id, y] of [
            ['a', -80],
            ['b', 70],
          ]) {
            if (on[id]) continue;
            targets[id] = spot(-330, y, '', id == 'a' ? t`The first 1` : t`The second 1`, 90);
            targets[id].onclick = () => {
              on[id] = 1;
              Object.values(targets).forEach((b) => b.remove());
              light(id, 1);
              note(3, 0.07);
              const [x0, y0, y1, y2] = id == 'a' ? [-296, -80, -118, 92] : [-296, 70, -82, 128];
              pulse(
                [
                  [x0, y0],
                  [-62, y1],
                ],
                600,
              );
              pulse(
                [
                  [x0, y0],
                  [-62, y2],
                ],
                600,
              );
              ok();
            };
          }
        },
        () => (on.a ? targets.b : targets.a),
      );
  await turnOn(t`Switch on the first 1`);
  await sleep(650);
  move('xor', { q: 1 }, 200);
  move('sx', { q: 1 }, 200);
  light('one', 1);
  note(5, 0.09);
  narrate(t`One is on, so XOR lights. Think of a stairway light with a switch at each end.`);
  await turnOn(t`Switch on the second 1`);
  await sleep(650);
  move('xor', { q: 0 }, 200);
  move('sx', { q: 0 }, 200);
  light('one', 0);
  move('and', { q: 1 }, 200);
  move('sa', { q: 1 }, 200);
  light('two', 1);
  note(6, 0.1);
  await tell(t`XOR goes dark, like the stairs. AND wanted both, so it lights. That's the carry.`);
  await say(t`The 2 is on and the 1 is off. A kitchen table just added 1 and 1.`);
}

// four adders in a row pass the carry along and add 1 to the visitor's number
async function chain() {
  const bits = [...binary()].map(Number);
  clear();
  setPieces([
    ...BULB_X.flatMap((x, i) => bulb('in' + i, x, -160, 34, bits[i])),
    ...BULB_X.flatMap((x, i) => [
      straightWire('down' + i, [x, -122], [x, -58], 3, { a: 0.5 }),
      box('box' + i, x, -10, 118, 88, 4),
      straightWire('drop' + i, [x, 38], [x, 92], 3, { a: 0.5 }),
    ]),
    ...BULB_X.flatMap((x, i) => bulb('out' + i, x, 130, 34)),
  ]);
  BULB_X.forEach((x, i) => {
    label(x, -10, '+', 60, { min: 26 });
    tag(x, 190, t`worth ${WORTH[i]}`, 'small');
  });
  label(385, -10, '+1', 44, { min: 18, cls: 'on' });
  note(3, 0.06);
  await say(t`Four of these in a row, each passing its carry along, add 1 to your ${S.n}.`, true);
  await sleep(1200);
  let carry = 1;
  for (let i = 3; i >= 0; i--) {
    if (carry) {
      pulse(
        [
          [i == 3 ? 370 : BULB_X[i + 1] - 62, -10],
          [BULB_X[i] + 60, -10],
        ],
        420,
      );
      await sleep(440);
    }
    move('box' + i, { q: carry ? 1 : 0 }, 150);
    const sum = bits[i] ^ carry;
    carry &= bits[i];
    light('out' + i, sum);
    note(3 + (3 - i), 0.07);
    await sleep(420);
    move('box' + i, { q: 0 }, 500);
  }
  await say(
    t`${binary()} plus 1 is ${binary(S.n + 1)}, which is ${S.n + 1}. But adding is all this wiring can do.`,
  );
}

export default {
  title: t`The kitchen table`,
  when: '1854–1937',
  room: '#gates',
  async play() {
    await relay();
    await bulbs();
    await circuit({
      name: t`AND`,
      symbol: 'E',
      line: t`Two switches on one wire. Light the bulb.`,
      hint: t`Close the switches`,
      half: t`Still dark. The wire is cut at the other switch.`,
      solved: t`It takes both A and B. Engineers call it an AND gate.`,
      down: 50,
      enough: 2,
      switches: [
        ['A', -230, -60],
        ['B', 10, -60],
      ],
      wires: [
        ...wire('w', [-319, -60], [-230, -60]),
        ...wire('mid', [-120, -60], [10, -60]),
        ...wire('end', [120, -60], [240, -60]),
      ],
    });
    await circuit({
      name: t`OR`,
      symbol: 'OU',
      line: t`Now each switch gets its own wire.`,
      hint: t`Close either switch`,
      half: '',
      solved: t`Either A or B will do. That's an OR gate.`,
      down: 95,
      enough: 1,
      switches: [
        ['A', -130, -140],
        ['B', -130, 10],
      ],
      wires: [
        ...wire('w', [-319, -60], [-190, -60]),
        ...only('A', wire('up', [-190, -60], [-190, -140], [-130, -140])),
        ...only('B', wire('low', [-190, -60], [-190, 10], [-130, 10])),
        ...only('A', wire('upOut', [-20, -140], [110, -140], [110, -60])),
        ...only('B', wire('lowOut', [-20, 10], [110, 10], [110, -60])),
        ...wire('end', [110, -60], [240, -60]),
      ],
    });
    await halfAdder();
    await chain();
  },
};
