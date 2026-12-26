// The entrance: a real 80-column card, the drawer of rooms, the timeline, the credits.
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
  EDGE = `M250 0H${W}V${H}H0V433Z`;
const hole = ([c, r]) => `M${X(c) - 30} ${Y(r) - 65}h60v130h-60z`;
const card = $('#hero-card');
card.insertAdjacentHTML(
  'beforeend',
  `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><clipPath id="cut"><path clip-rule="evenodd" d="${EDGE}"/></clipPath><g clip-path="url(#cut)"><path class="stock" d="${EDGE}"/>${ROWS.slice(
    2,
  )
    .map(
      (n, i) =>
        `<text class="digits" y="${Y(i + 2) + 38}" x="${Array.from({ length: 80 }, (_, c) => X(c)).join(' ')}">${String(n).repeat(80)}</text>`,
    )
    .join(
      '',
    )}<text class="typed" y="130" x="${Array.from({ length: 80 }, (_, c) => X(c)).join(' ')}"></text></g></svg>`,
);
const cut = $('#cut path'),
  typed = $('.typed', card);
// Operators used to punch “banner” cards, with the holes drawing big letters.
const name = dotsOf(t`THE MUSEUM`),
  left = Math.round((80 - name.width) / 2),
  banner = name.dots.map(([c, r]) => [c + left, r + 3]);
const put = (holes) => cut.setAttribute('d', EDGE + holes.map(hole).join(''));

const input = $('#punch-text'),
  say = $('#punch-say'),
  hint = t`One column per character, in the code of the IBM 029 keypunch, from 1964.`;
let upTo = 80; // columns of the banner already punched
function drawCard() {
  const text = plain(input.value);
  typed.textContent = text;
  if (!text) {
    put(banner.filter(([c]) => c < upTo));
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
drawCard();

// ---------- the sky behind the card ----------
const sky = $('#hero-sky'),
  g = sky.getContext('2d');
let stars = [],
  w = 0,
  h = 0,
  dpr = 1,
  lean = 0,
  to = 0,
  on = false,
  greeted = false,
  last = 0;
function sizeSky() {
  dpr = Math.min(2, devicePixelRatio || 1);
  w = sky.clientWidth;
  h = sky.clientHeight;
  if (!w) return;
  sky.width = w * dpr;
  sky.height = h * dpr;
  // dense, because it is only seen through small holes
  stars = Array.from({ length: Math.round((w * h) / 95) }, () => ({
    x: Math.random(),
    y: Math.random(),
    z: 0.25 + Math.random() ** 3,
    p: Math.random() * 7,
  }));
  paint(0);
}
function paint(now) {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#fff';
  for (const s of stars) {
    const x = (((s.x + (now / 90000 + lean * 0.05) * s.z) % 1) + 1) % 1;
    g.globalAlpha = Math.min(1, s.z * (0.75 + 0.35 * Math.sin(now / 700 + s.p)));
    const r = 0.5 + s.z * 1.1;
    g.fillRect(x * w - r, s.y * h - r, 2 * r, 2 * r);
  }
}
function frame(now) {
  if (!on) return;
  if (upTo < 80) {
    upTo += Math.min(6, ((now - (last || now)) / 1000) * 70);
    if (!input.value) drawCard();
  }
  last = now;
  lean += (to - lean) * 0.05;
  paint(now);
  requestAnimationFrame(frame);
}
new ResizeObserver(sizeSky).observe(sky);
new IntersectionObserver(([e]) => {
  const start = e.isIntersecting && !on && !calm;
  on = e.isIntersecting;
  last = 0;
  if (!start) return;
  if (!greeted) upTo = 0; // the first time, the name is punched column by column
  greeted = true;
  requestAnimationFrame(frame);
}).observe(sky);
$('#hero').addEventListener('pointermove', (e) => (to = e.clientX / innerWidth - 0.5));

// ---------- the drawer: every card carries its own name, really punched ----------
for (const a of $$('#drawer a')) a.insertAdjacentHTML('beforeend', strip($('.sr', a).textContent, 20));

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
