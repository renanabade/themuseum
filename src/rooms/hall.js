// The entrance: a real 80-column card, the doors to the rooms, the timeline, the credits.
import { t } from '../i18n/index.js';
import { $, $$, calm } from '../ui/dom.js';
import { dotsOf } from '../ui/dots.js';
import { ROWS, plain, punches, strip } from '../ui/card.js';
import { PHOTOS, LICENCES } from '../ui/photos.js';

// Card measures in thousandths of an inch: 7.375 × 3.25, 80 columns, 12 rows.
const W = 7375,
  H = 3250,
  X = (c) => 251 + c * 87,
  Y = (r) => 250 + r * 250,
  COLUMNS = Array.from({ length: 80 }, (_, c) => X(c)).join(' ');
const card = $('#hero-card');
card.insertAdjacentHTML(
  'beforeend',
  `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="edge" d="M250 8H${W - 8}V${H - 8}H8V433Z"/>${ROWS.slice(
    2,
  )
    .map((n, i) => `<text class="digits" y="${Y(i + 2) + 34}" x="${COLUMNS}">${String(n).repeat(80)}</text>`)
    .join(
      '',
    )}<path class="holes-glow"/><path class="holes"/><text class="typed" y="142" x="${COLUMNS}"></text></svg>`,
);
const glow = $('.holes-glow', card),
  apertures = $('.holes', card),
  typed = $('.typed', card);
// Operators used to punch “banner” cards, with the holes drawing big letters.
const name = dotsOf(t`THE MUSEUM`),
  left = Math.round((80 - name.width) / 2),
  banner = name.dots.map(([c, r]) => [c + left, r + 3]);
const input = $('#punch-text'),
  say = $('#punch-say'),
  hint = t`One column per character, in the code of the IBM 029 keypunch, from 1964.`;
function drawCard() {
  const text = plain(input.value);
  typed.textContent = text;
  if (!text) {
    put(banner);
    say.textContent = hint;
    return;
  }
  put([...text].flatMap((ch, c) => punches(ch).map((n) => [c, ROWS.indexOf(n)])));
  const last = text.at(-1),
    rows = punches(last);
  say.innerHTML =
    rows.length == 0
      ? t`A space is a column with no holes.`
      : rows.length == 1
        ? t`<b>${last}</b> is one hole, in row ${rows[0]}.`
        : rows.length == 2
          ? t`<b>${last}</b> is two holes, in rows ${rows[0]} and ${rows[1]}.`
          : t`<b>${last}</b> is three holes, in rows ${rows[0]}, ${rows[1]} and ${rows[2]}.`;
}
input.addEventListener('input', drawCard);
$('#punch').addEventListener('submit', (e) => e.preventDefault());

// ---------- the holes are light: points that gather wherever the card is punched ----------
const sky = $('#hero-light'),
  g = sky.getContext('2d'),
  POINTS = innerWidth < 700 ? 2600 : 6000,
  points = Array.from({ length: POINTS }, () => {
    const home = [Math.random() * W, Math.random() * H];
    return { home, at: [...home], to: home, size: 0.4 + Math.random() ** 3, pace: 2 + Math.random() * 5 };
  });
let w = 0,
  dpr = 1,
  on = false,
  last = 0;
function put(holes) {
  const each = Math.min(48, Math.floor(POINTS / Math.max(1, holes.length)));
  points.forEach((p, i) => {
    const hole = i < holes.length * each && holes[i % holes.length];
    p.free = !hole; // the ones left over float around as stars
    p.to = hole
      ? [X(hole[0]) + (Math.random() - 0.5) * 44, Y(hole[1]) + (Math.random() - 0.5) * 102]
      : p.home;
  });
  const path = holes
    .map(([c, r]) => {
      const x = X(c) - 25,
        y = Y(r) - 56;
      return `M${x + 8} ${y}h34a8 8 0 0 1 8 8v96a8 8 0 0 1-8 8h-34a8 8 0 0 1-8-8v-96a8 8 0 0 1 8-8z`;
    })
    .join('');
  glow.setAttribute('d', path);
  apertures.setAttribute('d', path);
  if (calm) paint(1e4, 0);
}
function sizeSky() {
  dpr = Math.min(2, devicePixelRatio || 1);
  w = sky.clientWidth;
  if (!w) return;
  sky.width = w * dpr;
  sky.height = sky.clientHeight * dpr;
  paint(calm ? 1e4 : 0, 0);
}
function paint(seconds, now) {
  const k = (w * dpr) / W;
  g.clearRect(0, 0, sky.width, sky.height);
  g.fillStyle = '#f3efe6';
  for (const p of points) {
    const ease = 1 - Math.exp(-p.pace * seconds);
    p.at[0] += (p.to[0] - p.at[0]) * ease;
    p.at[1] += (p.to[1] - p.at[1]) * ease;
    const r = p.size * dpr * (p.free ? 0.5 : 0.95);
    g.globalAlpha = (p.free ? 0.16 : 0.55) + 0.15 * Math.sin(now / 700 + p.home[0]);
    g.fillRect(p.at[0] * k - r, p.at[1] * k - r, 2 * r, 2 * r);
  }
}
function frame(now) {
  if (!on) return;
  paint(Math.min(0.2, (now - last) / 1000), now);
  last = now;
  requestAnimationFrame(frame);
}
drawCard();
new ResizeObserver(sizeSky).observe(sky);
new IntersectionObserver(([e]) => {
  const start = e.isIntersecting && !on && !calm;
  on = e.isIntersecting;
  if (!start) return;
  last = performance.now();
  requestAnimationFrame(frame);
}).observe(sky);

// ---------- the doors: each one carries its name, punched in card code ----------
for (const a of $$('#doors a'))
  a.insertAdjacentHTML('beforeend', strip(($('.sr', a) ?? $('h3', a)).textContent, 20));

// ---------- the timeline ----------
const EVENTS = [
  [t`c. 2500 BC`, t`Counting boards in Mesopotamia: lines on a table, pebbles for numbers.`, 'abacus'],
  ['1642', t`Blaise Pascal builds a calculator in which gears do the carrying.`],
  ['1804', t`Jacquard's loom reads the pattern of the cloth from punched cards.`],
  ['1843', t`Ada Lovelace publishes, step by step, a calculation for Babbage's Analytical Engine.`],
  ['1854', t`George Boole turns logic into algebra.`, 'gates'],
  ['1890', t`Herman Hollerith's cards count the United States census.`],
  ['1936', t`Alan Turing describes a machine that follows any table of rules.`, 'turing'],
  ['1940', t`The first Bombe starts working against Enigma.`, 'enigma'],
  ['1946', t`ENIAC is shown to the public, with about 18,000 vacuum tubes.`],
  ['1947', t`The transistor: a switch with no moving parts.`],
  ['1956', t`Newell, Shaw and Simon chain data together with pointers.`, 'memory'],
  ['1961', t`Tony Hoare publishes quicksort.`, 'memory'],
  ['1971', t`Intel's 4004 puts a whole processor on one chip, with about 2,300 transistors.`],
  ['1989', t`Tim Berners-Lee proposes the web.`],
  ['2012', t`AlexNet wins an image recognition contest and brings neural networks back.`],
  ['2017', t`The Transformer paper puts attention at the centre.`, 'llm'],
  ['2022', t`ChatGPT puts language models in everyone's hands.`, 'llm'],
];
$('#timeline').innerHTML = EVENTS.map(
  ([when, what, room]) =>
    `<li><b>${when}</b><span>${what}${room ? ` <a href="#${room}">${t`See the room`}</a>` : ''}</span></li>`,
).join('');

// ---------- credits ----------
const link = (url, text) => `<a href="${url}">${text}</a>`,
  list = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul>`;
$('#credits').innerHTML =
  `<div><h3>${t`Explanations`}</h3>${list([
    link('https://cryptomuseum.com/crypto/enigma/working.htm', t`Crypto Museum: how Enigma works`),
    link('https://www.csunplugged.org/', 'CS Unplugged, University of Canterbury'),
    link(
      'https://distill.pub/2020/communicating-with-interactive-articles/',
      'Distill: Communicating with Interactive Articles',
    ),
    link(
      'https://blog.ncase.me/explorable-explanations-4-more-design-patterns/',
      'Nicky Case: Explorable Explanations',
    ),
    link('https://poloclub.github.io/transformer-explainer/', 'Transformer Explainer, Georgia Tech'),
  ])}</div>` +
  `<div><h3>${t`Sound`}</h3><p>${t`The exhibition uses recordings from space by NASA: radio waves from Saturn, lightning on Jupiter, the vibration of stars and the Van Allen belts. NASA does not endorse this site.`} ${link('https://www.nasa.gov/historical-sounds/', 'nasa.gov')}</p></div>` +
  `<div><h3>${t`Photographs`}</h3><p>${t`From Wikimedia Commons, reduced and sometimes cropped.`}</p>${list(
    Object.values(PHOTOS).map(
      ([title, by, licence, file]) =>
        link('https://commons.wikimedia.org/wiki/File:' + file, title) +
        ', ' +
        (by ? by + ', ' : '') +
        (LICENCES[licence] ? link(LICENCES[licence], licence) : licence),
    ),
  )}</div>` +
  `<div><h3>${t`Built with`}</h3><p>${link('https://threejs.org', 'three.js')} (MIT), Archivo ${t`and`} IBM Plex Mono (SIL Open Font License). ${link('./licenses.txt', t`Full licences`)}</p></div>`;
