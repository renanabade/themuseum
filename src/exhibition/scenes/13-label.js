import { calm, escapeHtml } from '../../ui/dom.js';
import { line } from '../elements.js';
import { setPieces, removePieces, gust } from '../particles.js';
import { dotted } from '../pieces.js';
import { recompose } from '../compose.js';
import { frame } from '../frames.js';
import { note } from '../sound.js';
import { buttons, say, sleep, breath, clear } from '../script.js';
import { S, V, amount, binary, message, secret, word } from '../choices.js';
import { t } from '../../i18n/index.js';
import { upright } from './common.js';
import { notches } from './extra-pieces.js';

export default {
  title: t`The label`,
  when: t`today`,
  room: '#abacus',
  async play() {
    const n = S.n,
      tall = upright();
    clear();
    gust(8);
    setPieces([
      dotted('num', n, 0, tall ? -190 : -115, 27, { q: 1 }),
      notches('mine', n, 0, tall ? 90 : 90, { s: tall ? 1.8 : 1.2 }),
    ]);
    note(4, 0.1);
    await say(t`Nobody left a label with the bone from Ishango. Your ${n} gets one.`);
    await breath();
    const lines = [
      t`${amount()}, counted by you`,
      n == 1
        ? t`one notch on a bone, and beads on an abacus`
        : t`${n} notches on a bone, and beads on an abacus`,
      t`${binary()} on four logic bulbs`,
      t`${(n + 1).toString(2)} on Turing's tape, after adding 1`,
      t`${message()}, scrambled by Enigma as ${secret()}`,
      t`${word()}, spelled out by pointers and sent over a network in packets`,
    ];
    if (S.sentence) lines.push(`“${S.sentence}”`);
    // the label says the number again, and needs the height
    removePieces('num');
    recompose();
    line.classList.remove('leaving');
    line.innerHTML = `<ul id="show-label">${lines
      .map((x, i) => `<li style="animation-delay:${i * 420}ms">${escapeHtml(x)}</li>`)
      .join('')}</ul>`;
    frame(line.firstChild, { most: 900 });
    await sleep((calm ? 0 : lines.length * 420) + 4600);
    recompose(300);
    await say(
      t`Six of these machines are running in the rooms outside. Step in and put your hands on them.`,
      true,
    );
    // at the end the choice is always the visitor's: the automatic visit doesn't leave by itself
    V.auto = false;
    return buttons([
      [t`Explore the six rooms`, 'museum', 'main'],
      [t`Start over with another number`, 'again'],
    ]);
  },
};
