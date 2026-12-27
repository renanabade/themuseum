import { M, V, id, think, softmax } from '../../machines/llm.js';
import { stage, line } from '../elements.js';
import { setPieces, shape, move, view } from '../particles.js';
import { box, gear, letter } from '../pieces.js';
import { note } from '../sound.js';
import { buttons, tell, say, sleep, breath, clear, narrate, tag } from '../script.js';
import { HOT } from '../strokes.js';
import { S, thing } from '../choices.js';
import { num, t } from '../../i18n/index.js';
import { label } from './common.js';

const percent = (v) => (v < 0.01 ? t`under 1%` : num(Math.round(v * 100)) + '%'),
  spoken = (i) => (M.vocab[i] == '.' ? t`end of sentence` : M.vocab[i]);
// bars with the chance of each word; `mark` is highlighted
const bars = (list, mark) => {
  line.innerHTML = `<div class="chances">${list
    .map(
      ([v, i]) =>
        `<p class="${i == mark ? 'on' : ''}"><b>${spoken(i)}</b><i style="--v:${v}"></i>${percent(v)}</p>`,
    )
    .join('')}</div>`;
};

// the sentence so far, with a box over the word that comes next; returns what is written in the box
function covered(words) {
  const COVER = 210,
    widths = words.map((w) => w.length * 36 + 34),
    total = widths.reduce((a, w) => a + w, COVER);
  let x = -total / 2;
  words.forEach((w, i) => {
    label(x + widths[i] / 2, -20, w, 66, { min: 26 });
    x += widths[i];
  });
  setPieces([box('cover', x + COVER / 2, -20, COVER, 104, 4, { q: 1 })]);
  return label(x + COVER / 2, -20, '?', 50, { min: 20, cls: 'on' });
}
// a five-digit sum on five of Pascal's wheels
function wheels(a, b) {
  const at = (i) => (i - 2) * 152;
  tag(0, -150, `${num(a)} + ${num(b)}`, 'big');
  setPieces([0, 1, 2, 3, 4].map((i) => gear('g' + i, at(i), 0, 128, { s: 0.52, q: 0 })));
  [...String(a + b)].forEach((d, i) => {
    label(at(i), 120, d, 60, { min: 24 });
    move('g' + i, { r: -d * (Math.PI / 5) }, 1500, { delay: (4 - i) * 180 });
  });
}

export default {
  title: t`The next word`,
  when: t`2017–today`,
  room: '#llm',
  async play() {
    let words = thing().start.split(' ');
    clear();
    const blank = covered(words);
    await say(t`With text, you cover up the next word and guess it.`);

    // the visitor plays first. Options: the model's favourite and two words it finds unlikely
    const chances = softmax(think(words).l),
      ranked = chances.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]),
      odd = [t`reads`, t`flies`, t`runs`, t`eats`]
        .map((w) => id[w])
        .filter((i) => i !== undefined && chances[i] < 0.02)
        .slice(0, 2),
      options = [ranked[0][1], ...odd].sort((a, b) => a - b);
    await say(t`“${words.join(' ')}…” What comes next?`, true);
    const pick = await buttons(
      options.map((i) => [M.vocab[i], i]),
      options.indexOf(ranked[0][1]),
      t`Pick a word`,
    );
    const table = ranked.slice(0, 3);
    if (!table.some(([, i]) => i == pick)) table.push([chances[pick], pick]);
    blank.textContent = M.vocab[pick];
    bars(table, pick);
    note(4, 0.08);
    await sleep(3000);
    await say(t`Those are the chances our own model gives. It's tiny, with ${num(M.params)} weights.`);

    clear();

    // the real calculation, word after word
    const narrow = view.W < 700,
      at = (i, n) => [(i - (n - 1) / 2) * Math.min(150, 740 / n), 130 + (narrow && i % 2 ? 60 : 0)];
    const show = (fresh) => {
      stage.innerHTML = '';
      words.forEach((w, i) => {
        const isNew = fresh && i == words.length - 1,
          r = tag(...at(i, words.length), w, isNew ? 'new' : '');
        if (!isNew) r.style.animation = 'none';
      });
    };
    for (let step = 0; step < 8 && words.length <= M.T; step++) {
      show(step > 0);
      const r = think(words),
        n = words.length,
        top = r.a.indexOf(Math.max(...r.a));
      shape(
        (c) =>
          r.a.forEach((a, i) => {
            if (a < 0.02) return;
            const [x0] = at(n - 1, n),
              [x1] = at(i, n);
            c.strokeStyle = i == top ? HOT : '#fff';
            c.lineWidth = 2 + a * 22;
            c.beginPath();
            if (i == n - 1) c.arc(x0, 60, 16 + a * 16, 0, 7);
            else {
              const h = 95 + (n - i) * 42;
              c.moveTo(x0, 95);
              c.bezierCurveTo(x0, 95 - h, x1, 95 - h, x1, 95);
            }
            c.stroke();
          }),
        0.8,
      );
      note(step, 0.07);
      if (!step)
        await tell(
          t`This is attention, the heart of the 2017 Transformer: it weighs the words so far, and the thicker the line, the more a word counts.`,
        );
      else {
        narrate(t`Now “${words[top]}” counts most.`);
        await sleep(step < 3 ? 1300 : 700);
      }
      const chance = softmax(r.l);
      let u = Math.random(),
        drawn = chance.findIndex((v) => (u -= v) < 0);
      if (drawn < 0 || drawn >= V) drawn = chance.indexOf(Math.max(...chance));
      const best = chance
        .map((v, i) => [v, i])
        .sort((a, b) => b[0] - a[0])
        .slice(0, 3);
      if (!best.some(([, i]) => i == drawn)) best.push([chance[drawn], drawn]);
      if (!step) await tell(t`Then every word it knows gets a chance, and one is drawn.`);
      bars(best, drawn);
      await sleep(!step ? 2200 : step < 3 ? 1300 : 800);
      if (M.vocab[drawn] == '.') break;
      words.push(M.vocab[drawn]);
    }
    await breath();
    S.sentence = words.join(' ');
    show(false);
    note(7, 0.1);
    await say(thing().unseen);
    clear();
    setPieces([letter('weights', num(175e9), 0, -20, 88)]);
    note(1, 0.07);
    await say(t`GPT-3 did the same in 2020, with 175 billion weights and a big chunk of the web.`);
    clear();
    wheels(48295, 36417);
    note(3, 0.08);
    await say(t`On its own it got nine in ten five-digit sums wrong. Pascal's wheels got them right.`);
  },
};
