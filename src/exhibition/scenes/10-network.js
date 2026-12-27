import { WIRES, NODES, send } from '../../machines/network.js';
import { setPieces, addPieces, move, gust, removePieces } from '../particles.js';
import { ball, wire, ring } from '../pieces.js';
import { globe } from '../volume.js';
import { note } from '../sound.js';
import { buttons, tell, after, say, sleep, clear, light, narrate, ask, tag } from '../script.js';
import { amount } from '../choices.js';
import { t } from '../../i18n/index.js';
import { photo } from './common.js';

const PIECES = 3;

export default {
  title: t`The network`,
  when: '1969–1989',
  room: '#memory',
  async play() {
    await photo(
      '1969',
      'arpanet',
      t`At the Pentagon, Bob Taylor needed three terminals to use three computers.`,
      t`He got a million dollars to link them up. By 1977 the network looked like this.`,
    );
    const down = new Set(),
      text = amount(),
      size = Math.ceil(text.length / PIECES),
      pieces = Array.from({ length: PIECES }, (_, i) => text.slice(i * size, (i + 1) * size));
    setPieces([
      ...WIRES.map((w) => wire('f' + w, NODES[w[0]], NODES[w[1]], 2, { a: 0.45 })),
      ...Object.entries(NODES).map(([n, [x, y]]) =>
        'ag'.includes(n) ? ball('n' + n, x, y, 28) : ring('n' + n, x, y, 24, 4),
      ),
    ]);
    const ends = () => {
      tag(NODES.a[0], NODES.a[1] + 58, t`you`, 'small');
      tag(NODES.g[0], NODES.g[1] + 58, t`them`, 'small');
    };
    ends();
    const deliver = async () => {
      const paths = send(PIECES, down),
        tags = pieces.map((p, i) => {
          addPieces([ball('k' + i, ...NODES.a, 13, { q: 1, a: 1 })]);
          return tag(0, 0, `${i + 1} “${p.trim()}”`, 'chip', 'k' + i);
        });
      pieces.forEach((_, i) => {
        const pts = paths[i].map((n) => NODES[n]);
        move('k' + i, { pts }, 700 * (pts.length - 1), { delay: i * 500 });
        paths[i].slice(1).forEach((n, j) =>
          after(i * 500 + 700 * (j + 1), () => {
            move('n' + n, { s: 1.25 }, 150);
            after(200, () => move('n' + n, { s: 1 }, 500));
            note(i * 2 + j, 0.04);
          }),
        );
      });
      await sleep(Math.max(...paths.map((c, i) => i * 500 + 700 * (c.length - 1))) + 300);
      tags.forEach((l) => l.remove());
      removePieces('k0', 'k1', 'k2');
      note(7, 0.1);
    };
    await say(t`A long message would hog the line, so it gets cut into numbered pieces.`, true);
    await buttons([[t`Send “${text}”`, 1]]);
    narrate(t`Each piece finds its own way.`);
    await deliver();
    await tell(t`The numbers put it back in order. ${text}.`);
    await say(t`Now switch off a machine in the middle.`, true);
    const targets = {};
    const broken = await ask(
      t`Tap a machine to switch it off`,
      (ok) => {
        for (const n of 'bcdef') {
          targets[n] = light(...NODES[n], '', t`Switch off machine ${n.toUpperCase()}`, 80);
          targets[n].onclick = () => ok(n);
        }
      },
      () => targets.d,
    );
    clear();
    ends();
    tag(...NODES[broken], '✕', 'big new');
    down.add(broken);
    note(0, 0.12);
    move('n' + broken, { s: 0.4, a: 0.25, q: 1 }, 400);
    WIRES.filter((w) => w.includes(broken)).forEach((w) => move('f' + w, { a: 0.06 }, 500));
    narrate(t`Sent again, the pieces go around the hole.`);
    await sleep(900);
    await deliver();
    await say(t`In October 1969 a student typed LOGIN. The system crashed after LO.`);
    await photo(
      '1989',
      'web',
      t`At CERN people left after two years or so, and what they knew left with them.`,
      t`Tim Berners-Lee proposed pages that point to pages. “Vague but exciting”, wrote his boss.`,
    );
    gust(9);
    setPieces([globe('world', 0, 0, 215)]);
    note(5, 0.08);
    await say(t`A link is a pointer whose box can be on another continent.`);
    await say(t`By now it holds more text and photos than anyone could sort by hand.`);
  },
};
