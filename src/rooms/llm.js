// The language model room: tokens, vectors, attention, odds and the draw.
import { t, num } from '../i18n/index.js';
import { $, twoSizes } from '../ui/dom.js';
import { Player } from '../ui/player.js';
import { Picker } from '../ui/picker.js';
import { M, d, V, id, softmax, think } from '../machines/llm.js';

const STARTS = [
  t`the cat sleeps on the`,
  t`the fish swims in the`,
  t`the programmer`,
  t`at night the girl`,
  t`the musician`,
];
let start = STARTS[0],
  temperature = 1,
  small = false;
const pct = (p) => (p > 0.995 ? '100%' : p < 0.01 ? '<1%' : Math.round(p * 100) + '%'),
  two = (n) => num(n, 2).replace('-', '−');

// works out a whole continuation: what the model saw, thought and drew at each word
function build() {
  let words = start.split(' ');
  const S = [];
  for (let n = 0; n < 8 && words.length < M.T + 1 && words.at(-1) != '.'; n++) {
    const r = words.length <= M.T ? think(words) : null;
    if (!r) break;
    const p = softmax(r.l.map((v) => v / temperature)),
      step = { words: [...words], r, p, n },
      strongest = r.a.indexOf(Math.max(...r.a)),
      ranked = p.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
    let u = Math.random(),
      drawn = ranked.at(-1)[1];
    for (const [v, i] of ranked)
      if ((u -= v) < 0) {
        drawn = i;
        break;
      }
    step.top = ranked.slice(0, 6);
    if (!step.top.some((x) => x[1] == drawn)) step.top[5] = [p[drawn], drawn];
    step.drawn = drawn;
    if (!n) {
      S.push({
        ...step,
        f: 0,
        say: t`The text is cut into <b>tokens</b>, and each one is swapped for a catalogue number. Letters never reach the model.`,
      });
      S.push({
        ...step,
        f: 1,
        say: t`Each token becomes a list of <b>${d} numbers</b>. Training put in there what it learned about the word, plus where it sits in the sentence. Red is above zero, white is below.`,
      });
    }
    S.push({
      ...step,
      f: 2,
      strongest,
      say: t`<b>Attention.</b> The last word, “${words.at(-1)}”, scores every word so far, and the scores are turned into percentages. “${words[strongest]}” got <b>${pct(r.a[strongest])}</b>.`,
    });
    if (!n)
      S.push({
        ...step,
        f: 3,
        say: t`The words are blended in those proportions and go through a layer of <b>${M.a.length} neurons</b>. Out comes one list of numbers that sums up the sentence so far.`,
      });
    S.push({
      ...step,
      f: 4,
      say: t`That summary is compared with all ${V} words the model knows, and each one gets a <b>probability</b>. In front: “${M.vocab[ranked[0][1]]}”, with ${pct(ranked[0][0])}.`,
    });
    words = [...words, M.vocab[drawn]];
    S.push({
      ...step,
      f: 5,
      words,
      say:
        t`A weighted draw picks <b>“${M.vocab[drawn]}”</b>.` +
        ' ' +
        (words.at(-1) == '.'
          ? t`The full stop ends the answer.`
          : t`The word joins the sentence and <b>all the arithmetic starts over</b>.`),
    });
  }
  return S;
}
const shade = (v) =>
  `color-mix(in srgb, var(${v > 0 ? '--hot' : '--light'}) ${(Math.min(1, Math.abs(v) / 1.6) * 100).toFixed(0)}%, transparent)`;
const vector = (name, x) =>
  `<span>${name}</span>${x.map((v) => `<i style="background:${shade(v)}" title="${two(v)}"></i>`).join('')}`;
const tokens = (words, on) =>
  `<div class="tokens">${words.map((w, i) => `<span class="${on(i) ? 'on' : ''}">${w}<small>${id[w]}</small></span>`).join('')}</div>`;
const rows = (list) =>
  `<div class="odds">${list.map(([name, p, on, text]) => `<span>${name}</span><i class="${on ? 'on' : ''}" style="--v:${p}"></i><span>${text}</span>`).join('')}</div>`;
function arcs(s) {
  const n = s.words.length,
    line = (path, a, i) =>
      `<path class="arc ${i == s.strongest ? 'on' : ''}" d="${path}" stroke-width="${1.5 + a * 22}" opacity="${0.3 + a * 0.7}"/>`,
    self = (x, y, a, i) =>
      `<circle class="arc-dot ${i == s.strongest ? 'on' : ''}" cx="${x}" cy="${y}" r="${4 + a * 14}"/>`;
  if (small) {
    // on a phone the sentence runs down the page and the arcs go to its left
    const y = (i) => 24 + i * 38,
      from = y(n - 1),
      x = 150;
    return `<svg viewBox="0 0 360 ${y(n) - 8}">${s.r.a
      .map((a, i) => {
        const far = 60 + (n - 1 - i) * 13;
        return i < n - 1
          ? line(`M${x} ${from}C${x - far} ${from} ${x - far} ${y(i)} ${x} ${y(i)}`, a, i)
          : self(x, from, a, i);
      })
      .join(
        '',
      )}${s.words.map((w, i) => `<text class="${i == s.strongest || i == n - 1 ? 'strong' : ''}" x="176" y="${y(i) + 8}" font-size="23" style="text-anchor:start">${w}</text><text x="352" y="${y(i) + 8}" font-size="19" style="text-anchor:end">${pct(s.r.a[i])}</text>`).join('')}</svg>`;
  }
  const w = 700 / n,
    x = (i) => 30 + w * (i + 0.5),
    from = x(n - 1);
  return `<svg viewBox="0 0 760 240">${s.r.a
    .map((a, i) => {
      const up = 90 - (n - 1 - i) * 22;
      return i < n - 1
        ? line(`M${from} 160C${from} ${up} ${x(i)} ${up} ${x(i)} 160`, a, i)
        : self(from, 160, a, i);
    })
    .join(
      '',
    )}${s.words.map((q, i) => `<text class="${i == s.strongest || i == n - 1 ? 'strong' : ''}" x="${x(i)}" y="202" font-size="${n > 6 ? 21 : 26}">${q}</text><text x="${x(i)}" y="230" font-size="18">${pct(s.r.a[i])}</text>`).join('')}</svg>`;
}
const stage = $('#lm-stage');
const player = Player(
  $('#lm-player'),
  (s) => {
    const last = s.words.length - 1,
      head = (text) => `<h4>${text}</h4>`;
    stage.innerHTML =
      s.f == 0
        ? tokens(s.words, () => true) +
          `<p class="caption">${t`The small number is the word's place in the vocabulary.`}</p>`
        : s.f == 1
          ? tokens(s.words, () => false) +
            `<div class="vectors">${s.words.map((w, i) => vector(w, s.r.x[i])).join('')}</div>`
          : s.f == 2
            ? arcs(s)
            : s.f == 3
              ? tokens(s.words, () => false) +
                `<div class="vectors">${vector(t`word`, s.r.x.at(-1))}${vector(t`+ attention`, s.r.z)}${vector(t`= summary`, s.r.o)}</div><p class="caption">${t`The summary already includes what the neurons added.`}</p>`
              : tokens(s.words, (i) => s.f == 5 && i == last) +
                head(s.f == 5 ? t`The word drawn` : t`The next word`) +
                rows(s.top.map(([p, i]) => [M.vocab[i], p, s.f == 5 && i == s.drawn, pct(p)]));
  },
  2600,
);
$('#lm-n').textContent = num(M.params);
$('#lm-v').textContent = V;
const slider = $('#lm-t');
const readTemperature = () => {
  temperature = +slider.value;
  slider.style.setProperty('--p', (temperature - 0.1) / 2.4);
  $('#lm-to').textContent =
    num(temperature, 1) +
    (temperature < 0.5
      ? ', ' + t`almost always the likeliest word`
      : temperature > 1.6
        ? ', ' + t`takes risks and slips more`
        : '');
};
slider.addEventListener('input', () => {
  readTemperature();
  const i = player.i;
  player.load(build(), false);
  player.show(i ? 4 : 0);
});
$('#lm-again').addEventListener('click', () => {
  player.load(build(), false);
  player.show(4);
  player.play();
});
readTemperature();
Picker($('#lm-pick'), STARTS, (i) => {
  start = STARTS[i];
  player.load(build());
})(0);
twoSizes(stage, 520, (n) => {
  small = n;
  player.redraw();
});
