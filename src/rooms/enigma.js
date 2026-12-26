// The Enigma room: follow one letter through the rotors, then break a message.
import { t, num } from '../i18n/index.js';
import { $, $$, calm, onceVisible, twoSizes } from '../ui/dom.js';
import { plural } from '../ui/text.js';
import { AZ, ROTORS, advance, through, path, encrypt } from '../machines/enigma.js';

const NAMES = ['I', 'II', 'III'];
let pos = [0, 0, 0],
  typed = '',
  out = '',
  last = null,
  small = false;
const stage = $('#en-stage');

function draw(animate) {
  // x of the keyboard, both sides of rotors III, II and I, and the reflector
  const X = small ? [16, 58, 128, 156, 226, 254, 324] : [60, 170, 280, 330, 440, 490, 600],
    W = small ? 384 : 720,
    ref = X[6] + (small ? 28 : 40),
    pitch = small ? 18 : 16,
    Y = (i) => 40 + i * pitch,
    H = Y(26) + 4,
    pad = small ? 8 : 14;
  let h = `<svg viewBox="0 0 ${W} ${H}">`;
  [
    [2, X[1], X[2]],
    [1, X[3], X[4]],
    [0, X[5], X[6]],
  ].forEach(([r, a, b]) => {
    h += `<rect class="rotor" x="${a - pad}" y="24" width="${b - a + 2 * pad}" height="${H - 28}"/><text x="${(a + b) / 2}" y="16" font-size="15">${small ? NAMES[r] : t`rotor ${NAMES[r]}`}</text><path class="wiring" d="${ROTORS[r].map((_, c) => `M${a} ${Y(c)}L${b} ${Y(through(ROTORS[r], c, pos[r]))}`).join('')}"/>`;
  });
  h += `<text x="${small ? 362 : 660}" y="16" font-size="15">${small ? t`mirror` : t`reflector`}</text>`;
  if (last) {
    const c = last,
      mid = (Y(c[3]) + Y(c[4])) / 2,
      from = X[0] + (small ? 10 : 14);
    const go = `M${from} ${Y(c[0])}H${X[1]}L${X[2]} ${Y(c[1])}H${X[3]}L${X[4]} ${Y(c[2])}H${X[5]}L${X[6]} ${Y(c[3])}H${ref}V${mid}`,
      back = `M${ref} ${mid}V${Y(c[4])}H${X[6]}L${X[5]} ${Y(c[5])}H${X[4]}L${X[3]} ${Y(c[6])}H${X[2]}L${X[1]} ${Y(c[7])}H${from}`;
    h += `<path pathLength="1" class="signal ${animate ? 'run' : ''}" d="${go}"/><path pathLength="1" class="signal back ${animate ? 'run' : ''}" d="${back}"/>`;
  }
  for (let i = 0; i < 26; i++) {
    const c = last && (i == last[0] ? 'in' : i == last.at(-1) ? 'out' : '');
    h += `<text class="key ${c || ''}" x="${X[0]}" y="${Y(i) + 5}" font-size="${c ? 21 : 14}">${AZ[i]}</text>`;
  }
  stage.innerHTML = h + '</svg>';
  $('#en-pos').innerHTML = pos
    .map(
      (p, i) =>
        `<div><span>${t`rotor ${NAMES[i]}`}</span><button type="button" data-r="${i}" data-d="25" aria-label="${t`Rotor ${NAMES[i]}, previous letter`}">−</button><b>${AZ[p]}</b><button type="button" data-r="${i}" data-d="1" aria-label="${t`Rotor ${NAMES[i]}, next letter`}">+</button></div>`,
    )
    .join('');
  $('#en-in').textContent = typed;
  $('#en-out').textContent = out;
  for (const b of $$('#en-keys button')) {
    b.classList.toggle('in', !!last && AZ[last[0]] == b.textContent);
    b.classList.toggle('out', !!last && AZ[last.at(-1)] == b.textContent);
  }
}
$('#en-keys').innerHTML = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']
  .map((row) => `<div>${[...row].map((c) => `<button type="button">${c}</button>`).join('')}</div>`)
  .join('');
const key = (l) => {
  advance(pos);
  last = path(AZ.indexOf(l), pos);
  const s = AZ[last.at(-1)];
  typed = (typed + l).slice(-60);
  out = (out + s).slice(-60);
  draw(true);
  $('#en-say').innerHTML =
    t`A rotor turned, so the wiring changed. Then <b>${l}</b> crossed three rotors, hit the reflector, came back another way and lit up <b>${s}</b>. Press ${l} again and you get a different letter.`;
};
$('#en-keys').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) key(b.textContent);
});
$('#en-pos').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const { r, d } = b.dataset;
  pos[r] = (pos[r] + +d) % 26;
  last = null;
  draw();
  $(`#en-pos [data-r="${r}"][data-d="${d}"]`).focus({ preventScroll: true });
});
$('#en-clear').addEventListener('click', () => {
  pos = [0, 0, 0];
  typed = out = '';
  last = null;
  draw();
  $('#en-say').textContent =
    t`Rotors back at AAA. Type the scrambled text you got before: from the same starting position, Enigma also unscrambles.`;
});
[...t`SUN`].forEach(key);
twoSizes(stage, 560, (n) => {
  small = n;
  draw();
});

// ---------- the attack ----------
const letters = (s) =>
  s
    .normalize('NFD')
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase();
const say = $('#bo-say'),
  drums = $('#bo-drums');
drums.innerHTML = NAMES.map(
  (n) =>
    `<svg viewBox="-100 -100 200 200" role="img" aria-label="${t`Drum for rotor ${n}`}"><circle class="drum-rim" r="96"/><g class="drum">${[
      ...AZ,
    ]
      .map(
        (l, i) => `<text transform="rotate(${(i * 360) / 26}) translate(0 -76)" font-size="16">${l}</text>`,
      )
      .join(
        '',
      )}</g><circle class="drum-hub" r="62"/><path class="drum-hand" d="M0 -40V-60"/><text class="drum-at" y="16" font-size="46"></text><text y="50" font-size="15">${n}</text></svg>`,
).join('');
const spin = (p) =>
  p.forEach((x, i) => {
    $$('.drum', drums)[i].setAttribute('transform', `rotate(${(-x * 360) / 26})`);
    $$('.drum-at', drums)[i].textContent = AZ[x];
  });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const line = (text, f = () => '') =>
  `<div class="letters">${[...text].map((c, i) => `<span class="${f(c, i)}">${c == ' ' ? '&nbsp;' : c}</span>`).join('')}</div>`;
let turn = 0;
async function crack() {
  const me = ++turn,
    msg = letters($('#bo-msg').value),
    crib = letters($('#bo-crib').value),
    gone = () => me != turn,
    rate = +$('#bo-speed').value;
  $('#bo-bar').style.width = 0;
  $('#bo-count').textContent = '';
  $('#bo-text').innerHTML = '';
  if (crib.length < 5) {
    say.innerHTML = `<span class="error">${t`The guess needs at least 5 letters. Shorter ones turn up by accident in too many wrong positions.`}</span>`;
    return;
  }
  if (!msg.includes(crib)) {
    say.innerHTML = `<span class="error">${t`The guess has to be somewhere in the message. During the war, a bad guess wasted hours of machine time.`}</span>`;
    return;
  }
  const secret = [0, 0, 0].map(() => (Math.random() * 26) | 0),
    cipher = encrypt(msg, secret),
    L = cipher.length,
    K = crib.length,
    fits = [];
  spin([0, 0, 0]);
  for (let o = 0; o <= L - K; o++) {
    const clash = [...crib].map((c, i) => c == cipher[o + i]);
    if (!clash.includes(true)) fits.push(o);
    say.innerHTML =
      t`Slide “${crib}” under the intercepted text. Where a letter lands on itself, the guess <b>can't be there</b>.` +
      ' ' +
      (clash.includes(true) ? t`<b>Not here.</b>` : t`This spot is possible.`);
    $('#bo-text').innerHTML =
      line(cipher) +
      line(' '.repeat(o) + crib + ' '.repeat(L - K - o), (c, i) =>
        c == ' ' ? '' : clash[i - o] ? 'bad' : 'try',
      );
    await wait(calm ? 0 : rate < 999 ? 650 : rate > 9999 ? 15 : 170);
    if (gone()) return;
  }
  const TOTAL = 26 ** 3;
  let n = 0,
    fakes = 0,
    before = performance.now();
  while (n < TOTAL) {
    // advances by elapsed time, so it lasts the same on any screen
    const now = performance.now(),
      end = Math.min(TOTAL, n + Math.max(1, Math.min(6000, Math.round(((now - before) / 1000) * rate))));
    before = now;
    let best = 0,
      text = '',
      at = 0;
    for (; n < end; n++) {
      const d = encrypt(cipher, [(n / 676) | 0, ((n / 26) | 0) % 26, n % 26]);
      best = 0;
      for (const o of fits) {
        let k = 0;
        for (let i = 0; i < K; i++) k += d[o + i] == crib[i];
        if (k > best || !text) {
          best = k;
          text = d;
          at = o;
        }
      }
      if (best == K) {
        n++;
        break;
      }
    }
    const m = n - 1,
      p = [(m / 676) | 0, ((m / 26) | 0) % 26, m % 26],
      d = best == K ? text : encrypt(cipher, p);
    spin(p);
    $('#bo-bar').style.width = (n / TOTAL) * 100 + '%';
    $('#bo-count').innerHTML = t`<b>${num(n)}</b> of ${num(TOTAL)} positions tried`;
    if (best == K && d == msg) {
      say.innerHTML =
        t`<b>Broken.</b> With the rotors at <b>${p.map((x) => AZ[x]).join('')}</b>, “${crib}” shows up whole and the rest reads like a sentence.` +
        (fakes
          ? ' ' +
            t`${plural(fakes, t`other position`, t`other positions`)} also passed the test, with gibberish around the word.`
          : '');
      $('#bo-text').innerHTML = line(cipher) + line(d, (c, i) => (i >= at && i < at + K ? 'ok' : 'try'));
      return;
    }
    if (best == K) fakes++;
    say.innerHTML = t`<b>${fits.length}</b> of ${L - K + 1} spots are still possible. Now turn the drums, decode with every position and look for “${crib}”.`;
    const [o] = fits.reduce(
      (b, x) => {
        const k = [...crib].filter((c, i) => d[x + i] == c).length;
        return k > b[1] ? [x, k] : b;
      },
      [fits[0], -1],
    );
    $('#bo-text').innerHTML =
      line(cipher) + line(d, (c, i) => (i >= o && i < o + K ? (c == crib[i - o] ? 'ok' : 'try') : ''));
    await (document.hidden ? wait(16) : new Promise((r) => requestAnimationFrame(r)));
    if (gone()) return;
  }
  say.textContent = t`No position worked.`;
}
$('#bo-form').addEventListener('submit', (e) => {
  e.preventDefault();
  crack();
});
spin([0, 0, 0]);
say.innerHTML = t`Nothing intercepted yet. Press <b>Scramble and break</b>.`;
onceVisible($('#bo-stage'), 0.5, () => {
  if (!turn && !calm) crack();
});
