import { AZ, ROTORS, path, encrypt, advance, through } from '../../machines/enigma.js';
import { setPieces, addPieces, move, gust, view } from '../particles.js';
import { ball, box, wire } from '../pieces.js';
import { note } from '../sound.js';
import { buttons, tell, drawing, say, sleep, breath, clear, narrate, put, tag, run } from '../script.js';
import { amount, message, secret, startKey } from '../choices.js';
import { num, t } from '../../i18n/index.js';
import { label, photo, upright } from './common.js';

const RX = [-190, 0, 190], // slow, middle, fast wheel
  GAPS = [300, 95, -95, -292], // where the letter shows between one wheel and the next
  OUT = -35,
  BACK = 65;
const x26 = (i) => (i - 12.5) * 29.5;

// a wheel laid open: letters going in on top, letters coming out below, 26 wires between
function openWheel(turn, letter) {
  const size = Math.max(19, 11 / view.scale),
    out = through(ROTORS[2], letter, turn);
  let wires = '',
    letters = '';
  for (let i = 0; i < 26; i++) {
    const o = through(ROTORS[2], i, turn),
      on = i == letter ? ' class="on"' : '';
    wires += on ? '' : `<line x1="${x26(i)}" y1="-125" x2="${x26(o)}" y2="105"/>`;
    letters += `<text x="${x26(i)}" y="-150" font-size="${size * (on ? 1.8 : 1)}"${on}>${AZ[i]}</text>`;
    letters += `<text x="${x26(i)}" y="130" font-size="${size * (i == out ? 1.8 : 1)}"${i == out ? ' class="on"' : ''}>${AZ[i]}</text>`;
  }
  drawing(wires + `<line class="on" x1="${x26(letter)}" y1="-125" x2="${x26(out)}" y2="105"/>` + letters);
  tag(0, -205, t`letter going in`, 'small');
  tag(0, 190, t`letter coming out`, 'small');
  return AZ[out];
}
// the little window shows the wheel's current letter with its neighbours
const windowAt = (x, y, v, turned) => {
  const d = document.createElement('div');
  d.className = 'dial' + (turned ? ' turned' : '');
  d.innerHTML = `<i>${AZ[(v + 25) % 26]}</i><b>${AZ[v]}</b><i>${AZ[(v + 1) % 26]}</i>`;
  return put(d, x, y);
};
// a word spread across the stage, one crisp letter at a time
const spell = (text, y, size, cls) => {
  const gap = Math.min(72, 740 / text.length);
  return [...text].map((l, i) =>
    label((i - (text.length - 1) / 2) * gap, y, l, Math.min(size, gap * 1.15), { min: 16, cls }),
  );
};
const letters = (p) => p.map((v) => AZ[v]);
// tries every start position from AAA on, as the Bombe did, until the guess fits
function crack(guess, target) {
  for (let i = 0; i < 17576; i++) if (encrypt(guess, position(i)) == target) return i;
  return 0;
}
const position = (i) => [((i / 676) | 0) % 26, ((i / 26) | 0) % 26, i % 26];

export default {
  title: t`Enigma`,
  when: '1940',
  room: '#enigma',
  async play() {
    const plain = message(),
      code = secret(),
      first = plain[0];
    await photo(
      '1940',
      'enigma',
      t`The German army gave orders by radio, and anyone can listen in. So it used this.`,
    );
    setPieces([]);
    spell(plain, -20, 84);
    note(3, 0.06);
    await say(t`Enigma only has letters, so ${amount()} goes out as ${plain}.`);

    // 1. what a wheel does
    clear();
    let out = openWheel(0, AZ.indexOf(first));
    note(3);
    await say(t`Inside are wheels of crossed wires. In this one ${first} goes in and ${out} comes out.`);
    await say(t`Every key press turns the wheel one notch.`, true);
    await buttons([[t`Turn it one notch`, 1]]);
    clear();
    out = openWheel(1, AZ.indexOf(first));
    note(5);
    await say(t`Every wire has moved. The same ${first} now comes out as ${out}.`);

    // 2. the whole machine, with the letter visible at every stage
    clear();
    setPieces([
      ...RX.map((x, i) => box('wheel' + i, x, 10, 112, 230, 4)),
      box('mirror', -366, 15, 44, 190, 4),
      ...[0, 1, 2].flatMap((i) => [
        wire('go' + i, [RX[i] + 50, OUT], [RX[i] - 50, OUT], 2, { a: 0.35 }),
        wire('come' + i, [RX[i] - 50, BACK], [RX[i] + 50, BACK], 2, { a: 0.35 }),
      ]),
    ]);
    for (const [i, x] of [t`slow wheel`, t`middle wheel`, t`fast wheel`].entries()) {
      const name = tag(RX[i], upright() ? 165 : 150, x, 'small');
      if (upright()) name.style.maxWidth = '3.6rem'; // two lines, or the three names touch
    }
    tag(-366, 150, t`mirror`, 'small');
    const p = startKey();
    let windows = p.map((v, i) => windowAt(RX[i], -158, v));
    await say(
      t`Three wheels, and a mirror that sends the letter back. Yours start at ${letters(p).join(', ')}.`,
      true,
    );
    const typed = label(0, 212, '', 40, { min: 18, cls: 'on' });
    await buttons([[t`Press ${first}`, 1]]);
    let sent = '';
    for (const l of plain) {
      const slow = !sent,
        before = [...p];
      advance(p);
      windows.forEach((e) => e.remove());
      windows = p.map((v, i) => windowAt(RX[i], -158, v, v != before[i]));
      note(1, 0.05);
      const h = path(AZ.indexOf(l), p);
      if (!slow) {
        // the rest of the message goes through at typing speed
        move('wheel2', { q: 0.8 }, 80);
        move('wheel2', { q: 0 }, 160, { delay: 90 });
        sent += AZ[h[7]];
        typed.textContent = `${plain.slice(0, sent.length)} → ${sent}`;
        note(sent.length % 8, 0.05);
        await sleep(260);
        continue;
      }
      // eight stops: four on the way out, four on the way back
      const stops = h.map((_, k) => (k < 4 ? [GAPS[k], OUT] : [GAPS[7 - k], BACK])),
        marks = [],
        mark = (k) => marks.push(label(...stops[k], AZ[h[k]], 44, { min: 20, cls: k % 7 ? '' : 'on' }));
      addPieces([ball('spark', ...stops[0], 13, { q: 1, a: 1 })]);
      mark(0);
      narrate(t`The letter changes at every wheel.`);
      for (let k = 1; k < 8; k++) {
        const mirror = k == 4,
          piece = mirror ? 'mirror' : 'wheel' + (k < 4 ? 3 - k : k - 5);
        if (mirror) {
          await breath();
          narrate(t`The mirror sends it back along another route.`);
        }
        move(piece, { q: 0.9 }, 100);
        move(
          'spark',
          { pts: mirror ? [stops[3], [-362, OUT], [-362, BACK], stops[4]] : [stops[k - 1], stops[k]] },
          560,
        );
        await sleep(600);
        move(piece, { q: 0 }, 500);
        mark(k);
        note(k, 0.05);
        await sleep(180);
      }
      sent = AZ[h[7]];
      typed.textContent = `${l} → ${sent}`;
      note(6, 0.09);
      await tell(t`${l} went in, ${sent} came out. The rest goes the same way.`);
      marks.forEach((m) => m.remove());
      move('spark', { a: 0 }, 150);
    }
    await sleep(500);
    clear();
    setPieces([]);
    gust(5);
    spell(code, -20, 84, 'on');
    note(0, 0.1);
    await say(t`To read it back you need the start position. The wheels have 17,576 of them.`);

    // 3. breaking it
    await photo(
      '1940',
      'bombe',
      t`Polish codebreakers got in first. In England, Turing and Gordon Welchman designed the Bombe.`,
      t`It needed a guess at a word in the message. Weather reports were great for that.`,
    );
    setPieces([]);
    const found = crack(plain, code);
    let dials = position(0).map((v, i) => windowAt((i - 1) * 130, -180, v));
    spell(code, -70, 60);
    let tryout = spell(encrypt(plain, position(0)), 20, 60);
    const count = tag(0, 110, '', 'small');
    tag(0, 150, t`above: the message. below: the guess, at this position`, 'small');
    await say(t`Your guess is ${plain}. Find the position that fits.`, true);
    let last = -1;
    await run(t`Run the Bombe`, 5200, (q) => {
      // a few tries at reading speed, then full steam up to the right one
      const slow = Math.min(8, found),
        i =
          q < 0.3
            ? Math.floor((q / 0.3) * slow)
            : Math.round(slow + (found - slow) * ((q - 0.3) / 0.7) ** 1.6);
      if (i == last) return;
      last = i;
      const at = position(i),
        now = encrypt(plain, at);
      dials.forEach((e) => e.remove());
      dials = at.map((v, k) => windowAt((k - 1) * 130, -180, v));
      tryout.forEach((e, k) => {
        e.textContent = now[k];
        e.classList.toggle('on', now[k] == code[k]);
      });
      count.textContent = t`try ${num(i + 1)}`;
      if (q < 0.3 || i % 7 == 0) note(i % 8, 0.04);
    });
    note(7, 0.12);
    await say(
      t`There it is, at ${letters(position(found)).join(', ')}, on try ${num(found + 1)}. You're reading someone else's mail.`,
    );
    await say(t`Navy women ran about 200 Bombes, day and night. The machines could do nothing else.`);
  },
};
