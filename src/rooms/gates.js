// The gates room: five gates to try, then a 4-bit adder made of them.
import { t } from '../i18n/index.js';
import { $, press, twoSizes } from '../ui/dom.js';
import { Player } from '../ui/player.js';
import { Picker } from '../ui/picker.js';
import { toNumber, steps } from '../machines/adder.js';

const AND = 'M0 0H38A30 30 0 0 1 38 60H0Z',
  OR = 'M0 0Q46 0 80 30Q46 60 0 60Q20 30 0 0Z',
  extra = '<path class="gate-line" d="M-11 0Q9 30 -11 60"/>',
  bubble = (x) => `<circle class="gate" cx="${x}" cy="30" r="8"/>`;
// name, label on the key, function, drawing in an 80×60 box, x of the output, x of the name, what it does
const GATES = [
  [
    'AND',
    t`AND`,
    (a, b) => a & b,
    `<path class="gate" d="${AND}"/>`,
    68,
    33,
    t`is on only when both inputs are on`,
  ],
  [
    'OR',
    t`OR`,
    (a, b) => a | b,
    `<path class="gate" d="${OR}"/>`,
    80,
    40,
    t`is on when at least one input is on`,
  ],
  [
    'NOT',
    t`NOT`,
    (a) => 1 - a,
    `<path class="gate" d="M0 0L64 30L0 60Z"/>${bubble(72)}`,
    80,
    22,
    t`flips its input: on becomes off, off becomes on`,
  ],
  [
    'XOR',
    t`XOR`,
    (a, b) => a ^ b,
    extra + `<path class="gate" d="${OR}"/>`,
    80,
    40,
    t`is on when the inputs are different`,
  ],
  [
    'NAND',
    t`NAND`,
    (a, b) => 1 - (a & b),
    `<path class="gate" d="${AND}"/>${bubble(76)}`,
    84,
    33,
    t`is AND upside down. With enough of these alone you can build all the others`,
  ],
];
const stage = $('#gt-stage');
let which = 0,
  input = [1, 0],
  small = false;
const lever = (x, y, name, on, i) =>
  `<g class="switch v${on}" data-i="${i}" tabindex="0" role="button" aria-pressed="${!!on}" aria-label="${t`Input ${name}`}"><rect class="hit" x="${x - 34}" y="${y - 62}" width="68" height="96"/><circle cx="${x}" cy="${y}" r="27"/><text x="${x}" y="${y + 9}" font-size="26">${on}</text><text class="name" x="${x}" y="${y - 38}" font-size="20">${name}</text></g>`;
function drawGate() {
  const [name, , f, shape, outX, nameX, what] = GATES[which],
    one = name == 'NOT',
    out = f(...input),
    ys = one ? [150] : [92, 212],
    k = small ? 2 : 2.4,
    gx = small ? 128 : 230,
    top = 150 - 30 * k,
    W = small ? 400 : 640,
    lamp = W - 62,
    inX = name == 'OR' || name == 'XOR' ? gx + 9 * k : gx + 2,
    bend = small ? 104 : 170;
  stage.innerHTML = `<svg viewBox="0 0 ${W} 290">${ys
    .map(
      (y, i) =>
        `<path class="wire v${input[i]}" d="M68 ${y}H${bend}V${one ? 150 : top + (i ? 45 : 15) * k}H${inX}"/>`,
    )
    .join('')}<path class="wire v${out}" d="M${gx + outX * k - 4} 150H${lamp - 30}"/>
  <g transform="translate(${gx} ${top}) scale(${k})">${shape}<text class="gate-name" x="${nameX}" y="34.5" font-size="${name.length > 3 ? 12.5 : 14}">${name}</text></g>
  ${ys.map((y, i) => lever(42, y, 'AB'[i], input[i], i)).join('')}
  <circle class="lamp v${out}" cx="${lamp}" cy="150" r="40"/><text class="on${out}" x="${lamp}" y="162" font-size="36">${out}</text><text x="${lamp}" y="222" font-size="19">${t`output`}</text></svg>`;
  $('#gt-say').innerHTML = one
    ? t`<b>${name}</b> ${what}. Right now ${input[0]} goes in and <b>${out}</b> comes out.`
    : t`<b>${name}</b> ${what}. Right now ${input[0]} and ${input[1]} go in and <b>${out}</b> comes out.`;
  const rows = one
    ? [[0], [1]]
    : [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ];
  $('#gt-table').innerHTML =
    `<tr><th>A</th>${one ? '' : '<th>B</th>'}<th>${name}</th></tr>` +
    rows
      .map(
        (r) =>
          `<tr class="${r.every((x, i) => x == input[i]) ? 'on' : ''}">${r.map((x) => `<td>${x}</td>`).join('')}<td>${f(...r)}</td></tr>`,
      )
      .join('');
}
press(stage, (e) => {
  const s = e.target.closest('.switch');
  if (!s) return;
  const i = +s.dataset.i;
  input[i] = 1 - input[i];
  drawGate();
  $(`[data-i="${i}"]`, stage).focus({ preventScroll: true });
});
Picker(
  $('#gt-pick'),
  GATES.map((x) => x[1]),
  (i) => {
    which = i;
    drawGate();
  },
)(0);
twoSizes(stage, 520, (n) => {
  small = n;
  drawGate();
});

// ---------- the adder: one full adder, used once per column ----------
let A = [1, 1, 0, 1],
  B = [1, 1, 1, 0]; // index 0 is the ones column
// x of every part in the wide and in the narrow drawing
const WIDE = {
  W: 860,
  in: 70,
  a: 152,
  b: 126,
  g1: 200,
  p: 330,
  k: 390,
  kx: 430,
  g2: 480,
  m: 590,
  or: 620,
  end: 720,
};
const NARROW = {
  W: 470,
  in: 46,
  a: 78,
  b: 60,
  g1: 96,
  p: 186,
  k: 208,
  kx: 218,
  g2: 246,
  m: 328,
  or: 344,
  end: 466,
};
let X = WIDE;
const box = $('#ad-stage');
function drawAdder(s) {
  const f = s.f,
    n = X == NARROW,
    wire = (d, v, phase) => `<path class="wire ${f >= phase ? 'v' + v : 'idle'}" d="${d}"/>`,
    dot = (x, y) => `<circle class="node" cx="${x}" cy="${y}" r="6"/>`,
    put = (i, x, y) => {
      const [name, , , shape, , nx] = GATES[i];
      return `<g transform="translate(${x} ${y})">${shape}<text class="gate-name" x="${nx}" y="36" font-size="17">${name}</text></g>`;
    },
    label = (x, y, name, v, phase, end) =>
      `<text class="tag" x="${x}" y="${y}" font-size="20" ${end ? 'style="text-anchor:end"' : ''}>${name}${f >= phase ? (n ? '=' : ' = ') + v : ''}</text>`,
    { a, b, g1, p, k, kx, g2, m, or, end } = X,
    left = X.in;
  box.innerHTML = `<svg viewBox="0 0 ${X.W} 340">
  ${wire(`M${left} 50H${g1 + 10}`, s.a, 1) + wire(`M${a} 50V270H${g2}`, s.a, 1) + wire(`M${left} 90H${g1 + 10}`, s.b, 1) + wire(`M${b} 90V310H${g2}`, s.b, 1)}
  ${wire(`M${n ? 88 : 20} 150H${kx}V110H${g2 + 10}`, s.k, 1) + wire(`M${k} 150V220H${g2}`, s.k, 1)}
  ${wire(`M${g1 + 76} 70H${g2 + 10}`, s.p, 2) + wire(`M${p} 70V180H${g2}`, s.p, 2) + wire(`M${g2 + 65} 290H${m}V265H${or + 10}`, s.g2, 2)}
  ${wire(`M${g2 + 76} 90H${end}`, s.s, 3) + wire(`M${g2 + 65} 200H${m}V225H${or + 10}`, s.g1, 3) + wire(`M${or + 76} 245H${end}`, s.o, 3)}
  ${dot(a, 50) + dot(b, 90) + dot(p, 70) + dot(k, 150)}
  ${put(3, g1, 40) + put(3, g2, 60) + put(0, g2, 170) + put(0, g2, 260) + put(1, or, 215)}
  ${
    n
      ? label(4, 57, 'A', s.a, 1) +
        label(4, 97, 'B', s.b, 1) +
        label(88, 140, t`carry in`, s.k, 1) +
        label(466, 76, t`sum`, s.s, 3, 1) +
        label(466, 200, t`carry out`, s.o, 3, 1)
      : label(4, 57, 'A', s.a, 1) +
        label(4, 97, 'B', s.b, 1) +
        label(4, 176, t`carry in`, s.k, 1) +
        label(730, 97, t`sum`, s.s, 3) +
        label(730, 252, t`carry out`, s.o, 3)
  }</svg>`;
  const cols = [4, 3, 2, 1, 0],
    cell = (v, i) => `<i class="${v ? 'on' : ''} ${i == s.c ? 'col' : ''}">${v ?? ''}</i>`,
    row = (name, bits) =>
      `<span>${name}</span>` +
      cols
        .map((i) =>
          i > 3
            ? '<i></i>'
            : `<button type="button" data-l="${name}" data-b="${i}" class="${bits[i] ? 'on' : ''} ${i == s.c ? 'col' : ''}" aria-label="${t`${name}, ${1 << i}s column`}">${bits[i]}</button>`,
        )
        .join('') +
      `<b>${toNumber(bits)}</b>`;
  $('#ad-bits').innerHTML =
    `<span></span>${cols.map((i) => `<small>${1 << i}</small>`).join('')}<span></span><span>${t`carry`}</span>${cols.map((i) => cell(i ? s.C[i] : undefined, i)).join('')}<span></span>${row('A', A)}${row('B', B)}<span>${t`sum`}</span>${cols.map((i) => cell(s.R[i], i)).join('')}<b>${s.R.length == 5 ? toNumber(s.R) : ''}</b>`;
}
const player = Player($('#ad-player'), drawAdder, 2000);
$('#ad-bits').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const { l, b: i } = b.dataset;
  (l == 'A' ? A : B)[i] ^= 1;
  player.load(steps(A, B));
  $(`#ad-bits [data-l="${l}"][data-b="${i}"]`).focus({ preventScroll: true });
});
player.load(steps(A, B));
twoSizes(box, 600, (n) => {
  X = n ? NARROW : WIDE;
  player.redraw();
});
