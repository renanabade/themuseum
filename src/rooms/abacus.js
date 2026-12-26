// The abacus room: beads you can push, and sums worked out rod by rod.
import { t } from '../i18n/index.js';
import { $, $$, press, twoSizes } from '../ui/dom.js';
import { Player } from '../ui/player.js';
import { N, PLACES, total, show, gesture, steps } from '../machines/abacus.js';

const stage = $('#ab-stage');
let D = [],
  g; // geometry of the current drawing
// k = -1 is the bead worth 5; 0 to 3 are worth 1 each
const up = (v, k) => (k < 0 ? v >= 5 : k < v % 5);
const y = (v, k) => {
  const { bar, h, gap } = g;
  if (k < 0) return v >= 5 ? bar - 8 - h / 2 : bar - 8 - h / 2 - gap;
  return bar + 8 + h / 2 + k * (h + 1) + (up(v, k) ? 0 : gap);
};
function build(narrow) {
  g = narrow
    ? { W: 372, H: 430, pitch: 59, w: 54, h: 40, gap: 30, bar: 108 }
    : { W: 760, H: 400, pitch: 118, w: 100, h: 40, gap: 34, bar: 112 };
  const { W, H, pitch, w, h, gap, bar } = g,
    floor = bar + 16 + 4 * (h + 1) + gap,
    cx = (c) => W / 2 + ((N - 1) / 2 - c) * pitch;
  g.cx = cx;
  const a = w / 2,
    b = w * 0.27,
    e = h / 2;
  let s = `<svg viewBox="0 0 ${W} ${H - 50}" role="group" aria-label="${t`Abacus`}">`;
  for (let c = 0; c < N; c++) s += `<path class="rod" d="M${cx(c)} 12V${floor}"/>`;
  s += `<path class="frame" d="M8 8H${W - 8}V${floor + 6}H8Z"/><path class="beam" d="M8 ${bar}H${W - 8}"/>`;
  for (let c = 0; c < N; c++) {
    for (let k = -1; k < 4; k++)
      s += `<g class="bead" data-c="${c}" data-k="${k}" tabindex="0" role="button" aria-label="${t`Bead worth ${k < 0 ? 5 : 1}, ${PLACES[c]}`}"><path d="M${-b} ${-e}H${b}L${a} 0L${b} ${e}H${-b}L${-a} 0Z"/><path class="edge" d="M${-a} 0H${a}"/></g>`;
    s += `<text x="${cx(c)}" y="${floor + 40}" data-n="${c}"></text>`;
  }
  stage.innerHTML = s.replace(`${W} ${H - 50}`, `${W} ${floor + 50}`) + '</svg>';
  if (D.length) draw(D);
}
function draw(now, before) {
  if (g)
    for (const b of $$('.bead', stage)) {
      const c = +b.dataset.c,
        k = +b.dataset.k;
      b.style.transform = `translate(${g.cx(c)}px,${y(now[c], k)}px)`;
      b.classList.toggle('hot', !!before && up(now[c], k) != up(before[c], k));
      b.setAttribute('aria-pressed', up(now[c], k));
    }
  $$('[data-n]', stage).forEach((n, c) => {
    n.textContent = now[c];
    n.classList.toggle('hot', !!before && before[c] != now[c]);
  });
  D = [...now];
}
twoSizes(stage, 520, build);

const player = Player(
  $('#ab-player'),
  (s) => {
    const before = [...s.D];
    if (s.c >= 0) before[s.c] = s.from;
    draw(s.D, before);
  },
  2100,
);
press(stage, (e) => {
  const b = e.target.closest('.bead');
  if (!b) return;
  const c = +b.dataset.c,
    k = +b.dataset.k,
    v = D[c],
    next = [...D];
  next[c] = k < 0 ? (v + 5) % 10 : (v >= 5 ? 5 : 0) + (up(v, k) ? k : k + 1);
  draw(next, D);
  player.tell(
    t`Now it reads <b>${show(total(next))}</b>. On the ${PLACES[c]} rod you did this: ${gesture(v, next[c])}.`,
  );
});
$('#ab-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const a = $('#ab-a').value.trim(),
    b = $('#ab-b').value.trim(),
    op = $('#ab-op').value;
  if (!/^\d{1,5}$/.test(a) || !/^\d{1,5}$/.test(b))
    return player.error(t`Use whole numbers, up to 5 digits.`);
  if (op == '-' && +a < +b)
    return player.error(t`This abacus has no way to show a negative number. Put the bigger one first.`);
  player.load(steps(+a, +b, op));
});
player.load(steps(278, 145, '+'));
