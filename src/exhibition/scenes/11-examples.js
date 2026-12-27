import { setPieces, move } from '../particles.js';
import { ball, box } from '../pieces.js';
import { note } from '../sound.js';
import { say, sleep, breath, clear, narrate, tag, run } from '../script.js';
import { S } from '../choices.js';
import { t } from '../../i18n/index.js';
import { label, photo, upright } from './common.js';
import { DIGITS, learn } from './digits.js';

const SQUARES = 15;

// a network with several layers, with activity running through it
async function layers() {
  const sizes = [4, 6, 6, 3],
    X = (c) => (c - 1.5) * 200,
    Y = (c, i) => (i - (sizes[c] - 1) / 2) * 68;
  clear();
  setPieces([
    {
      id: 'wires',
      k: 'layers',
      a: 0.45,
      d(c) {
        c.lineWidth = 1.6;
        for (let k = 0; k < 3; k++)
          for (let i = 0; i < sizes[k]; i++)
            for (let j = 0; j < sizes[k + 1]; j++) {
              c.beginPath();
              c.moveTo(X(k) + 20, Y(k, i));
              c.lineTo(X(k + 1) - 20, Y(k + 1, j));
              c.stroke();
            }
      },
    },
    ...sizes.flatMap((n, c) => Array.from({ length: n }, (_, i) => ball(`u${c}${i}`, X(c), Y(c, i), 15))),
  ]);
  for (let wave = 0; wave < 4; wave++)
    sizes.forEach((n, c) => {
      for (let i = 0; i < n; i++)
        if ((i * 7 + wave * 3 + c) % 5 < 2) {
          const start = 1500 * wave + c * 280;
          move(`u${c}${i}`, { q: 1, s: 1.35 }, 300, { delay: start });
          move(`u${c}${i}`, { q: 0, s: 1 }, 700, { delay: start + 240 });
        }
    });
  tag(X(0), 215, t`photo goes in`, 'small');
  tag(X(3), 215, t`“cat” comes out`, 'small');
  await say(t`In 2012, 60 million weights studied 1.2 million web photos and won a contest at naming them.`);
}

export default {
  title: t`The examples`,
  when: '1958–2012',
  room: '#llm',
  async play() {
    clear();
    await photo(
      '1958',
      'perceptron',
      t`A photo is just numbers from 0 to 255, and nobody ever wrote a good hand-coded rule to find a face in them.`,
      t`To solve it, researchers returned to a 1958 idea: Frank Rosenblatt's perceptron, which guesses and gets corrected.`,
      t`The Navy expected it to be conscious one day, said The New York Times. It could tell left from right.`,
    );

    // one weight per square of the card, written right on it
    const n = S.n,
      steps = learn(n),
      tall = upright(),
      gapX = tall ? 116 : 88,
      gapY = tall ? 104 : 84,
      X = (i) => ((i % 3) - 1) * gapX,
      LEFT = -185,
      Y = (i) => (((i / 3) | 0) - 2) * gapY - 10,
      RIGHT = 205;
    setPieces(
      Array.from({ length: SQUARES }, (_, i) =>
        box('w' + i, X(i), Y(i), gapX - 14, gapY - 14, 5, { a: 0.35 }),
      ),
    );
    const weights = steps[0].before.map((v, i) => {
      const e = label(0, 0, v, 40, { min: 17, on: 'w' + i });
      e._solid = true; // the number stays readable on a square that is off
      return e;
    });
    const card = (s, on) => {
      for (let i = 0; i < SQUARES; i++) {
        const lit = DIGITS[s.digit][i];
        move('w' + i, { q: lit && on ? 1 : 0, a: lit ? 1 : 0.25 }, 120);
      }
    };
    card({ digit: n }, true);
    note(2, 0.06);
    await say(t`Teach it to spot a ${n}. Every square on the card has a weight, random at first.`);
    // the card starts in the middle and makes room for the sum
    await breath();
    for (let i = 0; i < SQUARES; i++) move('w' + i, { x: X(i) + LEFT }, 900);
    await sleep(700);
    const what = tag(RIGHT, tall ? -155 : -120, t`sum of the lit squares`, 'small');
    const sum = label(RIGHT, -60, steps[0].sum, 70, { min: 28 }),
      verdict = label(RIGHT, 30, '', 40, { min: 17 }),
      tally = tag(RIGHT, 120, '', 'small');
    // on a narrow screen the two notes break into lines instead of running over the card
    if (tall)
      for (const e of [what, tally])
        e.style.cssText += 'white-space:normal;width:8.5rem;text-align:center;line-height:1.3';
    await say(t`It adds the weights under the lit squares. Above zero, it says “${n}”.`, true);
    // slow for the first cards, then fast: each step has its own share of the time
    const pace = steps.map((s, i) => (i < 4 ? 14 : s.wrong ? 3 : 1)),
      total = pace.reduce((a, b) => a + b, 0),
      ends = pace.map(
        (
          (a) => (v) =>
            (a += v) / total
        )(0),
      );
    let last = -1,
      mistakes = 0;
    await run(t`Show it some digits`, 8800, (p) => {
      const i = ends.findIndex((e) => p <= e);
      if (i == last || i < 0) return;
      for (let k = last + 1; k <= i; k++) if (steps[k].wrong) mistakes++;
      last = i;
      const s = steps[i],
        says = s.sum > 0;
      card(s, true);
      sum.textContent = s.sum;
      verdict.textContent = says ? t`says “${n}”` : t`says “not ${n}”`;
      verdict.classList.toggle('on', s.wrong);
      tally.textContent = t`card ${i + 1}, mistakes so far: ${mistakes}`;
      s.w.forEach((v, j) => {
        weights[j].textContent = v;
        weights[j].classList.toggle('on', v != s.before[j]);
      });
      if (s.wrong) note(i % 8, 0.06);
      if (i < 4 || s.wrong)
        narrate(
          !s.wrong
            ? t`Right, so nothing changes.`
            : says
              ? t`Wrong, that was a ${s.digit}. Every weight under it goes down by 1.`
              : t`Wrong, that was a ${n}. Every weight under it goes up by 1.`,
        );
    });
    await breath();
    weights.forEach((e) => e.classList.remove('on'));
    // back to the visitor's digit, with the sum the trained weights give it
    const trained = steps.at(-1).w;
    card({ digit: n }, true);
    sum.textContent = trained.reduce((a, v, i) => a + v * DIGITS[n][i], 0);
    verdict.textContent = t`says “${n}”`;
    note(7, 0.12);
    await say(t`Now it gets all ten digits right. All it knows about ${n} is in these 15 weights.`);
    await sleep(200);
    await layers();
  },
};
