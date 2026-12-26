// The Turing machine room: a tape, a head and a table of rules.
import { t } from '../i18n/index.js';
import { $, $$ } from '../ui/dom.js';
import { Player } from '../ui/player.js';
import { Picker } from '../ui/picker.js';
import { PROGRAMS, stateName, symbolName, steps } from '../machines/turing.js';

let program, first, cells;
const tape = $('#tu-tape');
const player = Player(
  $('#tu-player'),
  (s) => {
    $('span', tape).textContent = stateName(s.e);
    $('div', tape).style.setProperty('--pos', s.pos);
    cells.forEach((c, j) => {
      const i = j + first,
        v = s.t[i] ?? '_';
      c.textContent = v == '_' ? '' : v;
      c.classList.toggle('on', i === s.changed);
      c.classList.toggle('under', i === s.pos);
    });
    for (const r of $$('#tu-rules tr[data-k]')) r.classList.toggle('on', r.dataset.k == s.k);
  },
  1100,
);
function load(text) {
  const run = steps(program, text),
    at = run.map((s) => s.pos),
    last = Math.max(text.length, ...at) + 24;
  first = Math.min(0, ...at) - 24;
  let h = '';
  for (let i = first; i <= last; i++) h += `<i style="--i:${i}"></i>`;
  tape.innerHTML = `<span></span><div>${h}</div>`;
  cells = $$('i', tape);
  player.load(run);
}
Picker(
  $('#tu-pick'),
  PROGRAMS.map((x) => x.n),
  (i) => {
    program = PROGRAMS[i];
    $('#tu-in').value = program.in;
    $('#tu-form').hidden = !program.in;
    $('#tu-rules').innerHTML =
      `<tr><th>${t`State`}</th><th>${t`Reads`}</th><th>${t`Writes`}</th><th>${t`Moves`}</th><th>${t`Next state`}</th></tr>` +
      Object.entries(program.r)
        .map(([k, r]) => {
          const [e, s] = k.split(',');
          return `<tr data-k="${k}"><td>${stateName(e)}</td><td>${symbolName(s)}</td><td>${symbolName(r[0])}</td><td>${r[1] > 0 ? t`right` : r[1] ? t`left` : t`stays`}</td><td>${stateName(r[2])}</td></tr>`;
        })
        .join('');
    load(program.in);
  },
)(0);
$('#tu-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $('#tu-in').value.trim();
  if (!program.re.test(v)) return player.error(t`This program can't read that tape.` + ' ' + program.hint);
  load(v);
});
