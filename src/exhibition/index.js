// Opens, closes and conducts the exhibition.
import { lang, t, setLanguage } from '../i18n/index.js';
import { $, calm } from '../ui/dom.js';
import { dotsOf } from '../ui/dots.js';
import { go } from '../ui/page.js';
import {
  root,
  line,
  chapters,
  roomLink,
  soundKey,
  pauseKey,
  speedKey,
  modeKey,
  langKey,
  exitKey,
  hint,
  title,
  icon,
} from './elements.js';
import {
  prepare,
  placeOf,
  setPieces,
  ripple,
  flyThrough,
  tint,
  measure,
  wake,
  shut,
  view,
} from './particles.js';
import { setSound, soundOn, hush, wakeSound, mood, note, travelSound } from './sound.js';
import {
  END,
  interrupt,
  skip,
  setSpeed,
  say,
  sleep,
  until,
  breath,
  put,
  clear,
  buttons,
  light,
  pause,
  isPaused,
  reposition,
  tag,
} from './script.js';
import { ring, ball } from './pieces.js';
import * as T from './strokes.js';
import { S, V } from './choices.js';
import { scenes } from './scenes/index.js';

const MINUTES = 12;
const html = document.documentElement,
  behind = document.querySelectorAll('#bar,main,footer');
const isOpen = () => html.classList.contains('in-show');
const SPEEDS = [1, 1.5, 2];
let turn = 0,
  returnTo = null,
  left = 0, // the chapter the person left at, to be able to go on
  autoBefore = false;

chapters.innerHTML = scenes
  .map(
    (c, i) =>
      `<button type="button" data-c="${i}" aria-label="${c.title}" title="${c.title}"><i></i></button>`,
  )
  .join('');
langKey.textContent = lang == 'en' ? 'Português' : 'English';
langKey.lang = lang == 'en' ? 'pt' : 'en';
langKey.addEventListener('click', () => setLanguage(langKey.lang));

function setMode(auto) {
  V.auto = auto;
  root.classList.toggle('alone', auto);
  modeKey.textContent = auto ? t`Let me do it` : t`Just watch`;
}
function showPause() {
  pauseKey.innerHTML = icon(isPaused() ? 'play' : 'pause');
  pauseKey.setAttribute('aria-label', isPaused() ? t`Go on` : t`Pause`);
}
function newTurn() {
  interrupt();
  clear();
  showPause();
  line.textContent = '';
  return ++turn;
}
const touring = (q) => {
  roomLink.hidden = title.hidden = !q;
  langKey.hidden = q;
  root.classList.toggle('tour', q);
  if (q) hint.hidden = true;
};
// between two chapters the cloud becomes a tunnel, with the destination at its far end
async function travel(c) {
  await breath();
  line.textContent = '';
  setPieces([]);
  const d = document.createElement('div');
  d.className = 'ahead';
  d.innerHTML = `<small>${c.when ?? ''}</small><b>${c.title}</b>`;
  put(d, (view.W / 2 - view.cx) / view.scale, (view.H / 2 - view.cy) / view.scale); // the vanishing point
  travelSound(2300);
  flyThrough(2300);
  await sleep(2100);
  clear();
}
// plays the scenes in order, from the i-th on
async function play(i) {
  const me = newTurn();
  touring(true);
  let first = true; // whoever jumps to a chapter wants to be in it already
  try {
    for (; i < scenes.length; i++) {
      setMode(V.auto);
      const c = scenes[i];
      clear();
      mood(i);
      tint(i);
      left = i;
      title.innerHTML = `<span>${i + 1}/${scenes.length}</span> ${c.title}`;
      roomLink.href = c.room;
      [...chapters.children].forEach((b, j) => {
        b.classList.toggle('seen', j < i);
        if (j == i) b.setAttribute('aria-current', 'step');
        else b.removeAttribute('aria-current');
      });
      if (!first) await travel(c);
      first = false;
      const end = await c.play();
      if (me != turn) return;
      if (end) left = 0;
      if (end == 'museum') return close('#hall');
      if (end == 'again') return play(0);
    }
  } catch (e) {
    if (e !== END) throw e;
  }
}
// The name of the museum as holes in a card, with the light coming through.
const nameInLight = () =>
  t`THE MUSEUM`.split(' ').flatMap((word, row, all) => {
    const { dots, width } = dotsOf(word),
      w = 21,
      h = 31;
    return dots.map(([c, r]) => [
      (c - (width - 1) / 2) * w,
      (r - 3) * h + (row - (all.length - 1) / 2) * 262,
    ]);
  });
// the entrance: a warning about the sound, then the choice of visit
async function entrance() {
  const me = newTurn();
  mood(0);
  tint(0);
  touring(false);
  autoBefore = V.auto;
  setMode(false);
  const holes = nameInLight();
  setPieces(
    [
      {
        id: 'name',
        k: 'name',
        b: [400, 250],
        d(c) {
          c.fillStyle = '#fff';
          for (const [x, y] of holes) c.fillRect(x - 6.5, y - 12, 13, 24);
        },
      },
    ],
    { frac: 0.8 },
  );
  try {
    hint.innerHTML = t`There is sound. Headphones help.`;
    await say(t`A tour of computing, made of light. It starts with a number you choose.`, true);
    hint.hidden = false;
    const how = await buttons([
      [t`Enter with sound`, 'sound', 'main'],
      [t`Enter in silence`, 'silent'],
      [t`Skip to the rooms`, 'museum'],
    ]);
    if (me != turn) return;
    hint.hidden = true;
    if (how == 'museum') return close('#hall');
    setSound(how == 'sound');
    ripple(0, 0, 1.6);
    note(1, 0.1);
    line.textContent = '';
    if (left) {
      await say(t`You stopped at “${scenes[left].title}”.`, true);
      const c = await buttons([
        [t`Go on from there`, 1, 'main'],
        [t`Start again`, 0],
      ]);
      if (me != turn) return;
      if (c) {
        setMode(autoBefore);
        return play(left);
      }
      left = 0;
      line.textContent = '';
    }
    // one ring has beads to touch; the other turns by itself
    const orbit = (id, x, r, spin, dash) => ({
      id,
      k: 'orbit' + r,
      b: [r + 10, r + 10],
      x,
      y: 0,
      spin,
      d(c) {
        c.setLineDash(dash);
        T.ring(c, 0, 0, r, false, 3);
      },
    });
    setPieces([
      ring('A', -200, 0, 104, 4),
      ...Array.from({ length: 8 }, (_, i) => {
        const g = (i / 8) * Math.PI * 2 - Math.PI / 2;
        return ball('a' + i, -200 + Math.cos(g) * 125, Math.sin(g) * 125, 12, { q: i ? 0 : 1 });
      }),
      orbit('B', 200, 104, 0.5, [40, 16]),
      orbit('B2', 200, 128, -0.3, [3, 16]),
    ]);
    await say(t`Do you want to work the machines, or watch?`, true);
    const auto = await until((ok) => {
      const a = light(-200, 0, t`Work them`, t`Interactive visit`, 230),
        b = light(200, 0, t`Watch`, t`Automatic visit`, 230);
      a.classList.add('pick');
      b.classList.add('pick');
      a.onclick = () => ok(false);
      b.onclick = () => ok(true);
      tag(-200, 172, t`you touch the pieces`, 'small');
      tag(200, 172, t`they move by themselves`, 'small');
      hint.textContent = t`${scenes.length} chapters, about ${MINUTES} minutes. You can pause, speed up or change your mind at any point.`;
      hint.hidden = false;
    });
    if (me != turn) return;
    hint.hidden = true;
    setMode(auto);
    clear();
    ripple(auto ? 200 : -200, 0, 1.4);
    line.textContent = '';
    setPieces([]);
    travelSound(1700);
    flyThrough(1700);
    await sleep(1300);
    play(0);
  } catch (e) {
    if (e !== END) throw e;
  }
}

function open() {
  returnTo = document.activeElement;
  html.classList.add('in-show');
  for (const e of behind) e.inert = true;
  hint.hidden = true;
  root.focus({ preventScroll: true });
  // the shapes are drawn with the site's typeface, so wait for it
  const font = (document.fonts?.load('700 100px "Archivo Variable"') ?? Promise.resolve()).catch(() => {});
  Promise.all([prepare(), font]).then(() => {
    if (!isOpen()) return;
    wake();
    wakeSound();
    entrance();
  });
}
function close(to) {
  if (!isOpen()) return;
  newTurn();
  shut();
  hush();
  html.classList.remove('in-show');
  $('#hero').classList.remove('lit');
  for (const e of behind) e.inert = false;
  if (location.hash != to) history.pushState(null, '', to);
  go(to);
  returnTo?.focus?.({ preventScroll: true });
  dispatchEvent(new Event('museum:open'));
}

chapters.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) play(+b.dataset.c);
});
pauseKey.addEventListener('click', () => {
  pause(!isPaused());
  showPause();
});
modeKey.addEventListener('click', () => setMode(!V.auto));
let speed = 0;
speedKey.setAttribute('aria-label', t`Speed`);
speedKey.addEventListener('click', () => {
  const v = SPEEDS[(speed = (speed + 1) % SPEEDS.length)];
  setSpeed(v);
  speedKey.textContent = v + '×';
});
soundKey.addEventListener('click', () => setSound(!soundOn()));
exitKey.addEventListener('click', () => close('#hall'));
roomLink.addEventListener('click', (e) => {
  e.preventDefault();
  close(roomLink.getAttribute('href'));
});
addEventListener('keydown', (e) => {
  if (!isOpen()) return;
  if (e.key == 'Escape') close('#hall');
  else if ((e.key == ' ' || e.key == 'ArrowRight') && !e.target.closest('button,a') && skip()) {
    showPause();
    e.preventDefault();
  } else if (e.key == 'ArrowLeft' && root.classList.contains('tour')) play(left); // once more
});
document.querySelectorAll('[data-show]').forEach((b) =>
  b.addEventListener('click', (e) => {
    e.preventDefault();
    // the card on the front page is held up to the light first
    const hero = $('#hero');
    if (calm || hero.closest('[hidden]') || !b.closest('#hall')) return open();
    hero.classList.add('lit');
    setTimeout(open, 750);
  }),
);
new ResizeObserver(() => {
  if (!isOpen()) return;
  measure();
  reposition();
}).observe(root);
addEventListener('hashchange', () => {
  if (location.hash == '#exhibition') {
    if (!isOpen()) open();
  } else if (location.hash && isOpen()) close(location.hash);
});
showPause();
soundKey.setAttribute('aria-label', t`Turn the sound on`);

// index.html has already marked the page when the address does not point to a room
if (isOpen()) open();

if (import.meta.env.DEV) window.__show = { play, setMode, setSpeed, view, placeOf, S, V };
