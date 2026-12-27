// Opens, closes and conducts the exhibition.
import { walk, onKeys, focusPiece } from './keyboard.js';
import { lang, num, t, setLanguage } from '../i18n/index.js';
import { $, calm } from '../ui/dom.js';
import { dotsOf, dotText } from '../ui/dots.js';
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
  status,
  backKey,
  onKey,
  index,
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
import { S, THINGS, V } from './choices.js';
import { scenes } from './scenes/index.js';

const SPEEDS = [1, 1.5, 2, 0.75];
let speed = 0;
const html = document.documentElement,
  behind = document.querySelectorAll('#bar,main,footer');
const isOpen = () => html.classList.contains('in-show');
let turn = 0,
  returnTo = null,
  left = 0, // the chapter the person is in or left at, to be able to go on
  began = 0, // when it started
  entered = false, // already been through the entrance on this visit
  autoBefore = false;

// a reload or a closed tab doesn't lose the visit
const remember = () => {
  try {
    localStorage.setItem('visit', JSON.stringify({ left, n: S.n, what: S.what }));
  } catch {
    /* private mode: the visit lasts as long as the page */
  }
};
try {
  const v = JSON.parse(localStorage.getItem('visit'));
  if (v?.left > 0 && v.left < scenes.length && v.n > 0 && v.n < 10 && v.what in THINGS)
    [left, S.n, S.what] = [v.left, v.n, v.what];
} catch {
  /* nothing kept, or not ours */
}

// says what just changed, close to the controls. With stay it waits for the next one
let fading = 0;
function tellStatus(txt, stay = false, ms = 2600) {
  clearTimeout(fading);
  status.textContent = txt;
  status.classList.toggle('on', !!txt);
  if (txt && !stay) fading = setTimeout(() => status.classList.remove('on'), ms);
}

// whoever moves by keyboard learns the keys once, when it matters
let knowsKeys = false;
function tellKeys() {
  if (knowsKeys) return;
  knowsKeys = true;
  tellStatus(t`Enter: next · Arrows: choose a piece · Space: pause`, false, 9000);
}

chapters.innerHTML = scenes
  .map(
    (c, i) =>
      `<button type="button" data-c="${i}" aria-label="${c.title}"><i></i><span>${c.title}</span></button>`,
  )
  .join('');
index.innerHTML = `<header><h2>${t`Chapters`}</h2><button type="button" data-close aria-label="${t`Close`}">${icon('close')}</button></header>
<ol>${scenes
  .map(
    (c, i) =>
      `<li><button type="button" data-c="${i}"><b>${c.title}</b><small>${c.when}</small></button></li>`,
  )
  .join('')}</ol>
<dl>${[
  ['Space', t`pause`],
  ['Enter →', t`next line`],
  ['↑ ↓ ← →', t`choose a piece`],
  ['1–9', t`answer`],
  ['←', t`back`],
  ['M', t`sound`],
  ['Esc', t`leave`],
]
  .map(([k, what]) => `<div><dt>${k == 'Space' ? t`Space` : k}</dt><dd>${what}</dd></div>`)
  .join('')}</dl>`;
langKey.textContent = lang == 'en' ? 'Português' : 'English';
langKey.lang = lang == 'en' ? 'pt' : 'en';
langKey.addEventListener('click', () => setLanguage(langKey.lang));

function setMode(auto) {
  V.auto = auto;
  root.classList.toggle('alone', auto);
  modeKey.setAttribute('aria-checked', auto);
}
function showPause() {
  const q = isPaused();
  pauseKey.innerHTML = icon(q ? 'play' : 'pause');
  name(pauseKey, q ? t`Go on` : t`Pause`, t`Space`);
}
// a name for whoever can't see the icon, and a tooltip with the shortcut for whoever can
function name(key, what, shortcut) {
  key.setAttribute('aria-label', what);
  key.title = shortcut ? `${what} (${shortcut})` : what;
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
  d.innerHTML = `<small>${c.when}</small><b class="sr">${c.title}</b><span class="dots" aria-hidden="true">${dotText(c.title)}</span>`;
  put(d, (view.W / 2 - view.cx) / view.scale, (view.H / 2 - view.cy) / view.scale); // the vanishing point
  travelSound(2300);
  flyThrough(2300);
  // it arrives in one second and then stays, long enough to read the name and the date
  await sleep(3900);
  d.classList.add('gone');
  await sleep(450);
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
      began = performance.now();
      remember();
      title.innerHTML = `<b>${c.title}</b>${icon('list')}`;
      onKey.disabled = i == scenes.length - 1;
      index.querySelectorAll('[aria-current]').forEach((b) => b.removeAttribute('aria-current'));
      index.querySelector(`[data-c="${i}"]`).setAttribute('aria-current', 'step');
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
      if (end) {
        left = 0;
        remember();
      }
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
      w = 20,
      h = 24;
    return dots.map(([c, r]) => [
      (c - (width - 1) / 2) * w,
      (r - 3) * h + (row - (all.length - 1) / 2) * 212,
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
          for (const [x, y] of holes) {
            c.beginPath();
            c.roundRect(x - 5.5, y - 8.5, 11, 17, 2.5);
            c.fill();
          }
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
    entered = true;
    turnSound(how == 'sound', false);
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
      hint.textContent = t`You can pause, speed up or change your mind at any point.`;
      if (onKeys()) tellKeys();
      focusPiece();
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

// again: straight back to the chapter, for whoever went to see a room
function open(again = false) {
  returnTo = document.activeElement;
  html.classList.add('in-show');
  for (const e of behind) e.inert = true;
  hint.hidden = true;
  root.focus({ preventScroll: true });
  // the shapes are drawn with the site's typeface, so wait for it
  const font = (document.fonts?.load('700 100px "Archivo Variable"') ?? Promise.resolve()).catch(() => {});
  const slow = setTimeout(() => tellStatus(t`Turning on the lights…`, true), 700);
  Promise.all([prepare(), font]).then(() => {
    clearTimeout(slow);
    tellStatus('');
    if (!isOpen()) return;
    wake();
    wakeSound();
    if (again && entered && left) play(left);
    else entrance();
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
  // the way back is where the exhibition link always was
  backLink.textContent = left ? t`Back to the exhibition` : t`Exhibition`;
  dispatchEvent(new Event('museum:open'));
}

const backLink = $('#bar .show');
const small = matchMedia('(max-width: 35rem)');
let pausedBefore = false;
function openIndex() {
  pausedBefore = isPaused();
  pause(true);
  index.showModal();
  index.querySelector('[aria-current]')?.focus();
}
index.addEventListener('close', () => {
  if (!pausedBefore) pause(false);
  showPause();
});
index.addEventListener('click', (e) => {
  const b = e.target.closest('[data-c]');
  if (!b && e.target != index && !e.target.closest('[data-close]')) return;
  index.close();
  if (b) play(+b.dataset.c);
});
title.addEventListener('click', openIndex);
chapters.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  // thirteen targets don't fit under a thumb: on a phone the row opens the list
  if (small.matches) openIndex();
  else if (b) play(+b.dataset.c);
});
// like on any player: back to the start, or to the one before if it has just started
const back = () => play(performance.now() - began > 4000 ? left : Math.max(0, left - 1));
backKey.addEventListener('click', back);
onKey.addEventListener('click', () => play(Math.min(left + 1, scenes.length - 1)));
function togglePause(q = !isPaused()) {
  pause(q);
  showPause();
  tellStatus(q ? t`Paused` : '', q);
}
function changeMode() {
  setMode(!V.auto);
  tellStatus(V.auto ? t`Automatic: the machines move by themselves` : t`Your turn: touch the machines`);
}
async function turnSound(q, tell = true) {
  soundKey.innerHTML = icon(q ? 'sound' : 'mute');
  name(soundKey, q ? t`Turn the sound off` : t`Turn the sound on`, 'M');
  if (await setSound(q)) return tell && tellStatus(q ? t`Sound on` : t`Sound off`);
  soundKey.innerHTML = icon('mute');
  tellStatus(t`This browser didn't let the sound play. The visit goes on without it.`);
}
pauseKey.addEventListener('click', () => togglePause());
modeKey.addEventListener('click', changeMode);
speedKey.addEventListener('click', () => {
  const v = SPEEDS[(speed = (speed + 1) % SPEEDS.length)];
  setSpeed(v);
  speedKey.textContent = num(v) + '×';
  name(speedKey, t`Speed` + ' ' + speedKey.textContent);
  tellStatus(t`Speed` + ' ' + speedKey.textContent);
});
soundKey.addEventListener('click', () => turnSound(!soundOn()));
// touching the scene is a way of saying “go on”
root.addEventListener(
  'click',
  (e) => isPaused() && !e.target.closest('#show-foot, #show-top, dialog') && togglePause(false),
  true,
);
exitKey.addEventListener('click', () => close('#hall'));
roomLink.addEventListener('click', (e) => {
  e.preventDefault();
  close(roomLink.getAttribute('href'));
});
addEventListener('keydown', (e) => {
  if (!isOpen() || index.open || e.ctrlKey || e.metaKey || e.altKey) return;
  const focused = e.target.closest('button,a');
  // a key held down must not press what comes next
  if (e.repeat && (e.key == 'Enter' || e.key == ' ')) return e.preventDefault();
  if (e.key == 'Escape') close('#hall');
  else if (walk(e.key)) isPaused() && togglePause(false);
  else if (!root.classList.contains('tour')) return;
  else if (e.key == ' ' && !focused) togglePause();
  else if (e.key == 'ArrowRight' || (e.key == 'Enter' && !focused)) skip() && showPause();
  else if (e.key == 'ArrowLeft') back();
  else if (e.key.toLowerCase() == 'm') turnSound(!soundOn());
  else return;
  if (root.classList.contains('tour')) tellKeys();
  e.preventDefault();
});
document.querySelectorAll('[data-show]').forEach((b) =>
  b.addEventListener('click', (e) => {
    e.preventDefault();
    // the card on the front page is held up to the light first
    const hero = $('#hero');
    if (calm || hero.closest('[hidden]') || !b.closest('#hall')) return open(b == backLink);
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
setMode(false);
soundKey.innerHTML = icon('mute');
name(soundKey, t`Turn the sound on`, 'M');
name(speedKey, t`Speed`);
name(backKey, t`Back to the start of the chapter`, '←');
name(onKey, t`Next chapter`);
name(modeKey, t`Automatic visit`);

// index.html has already marked the page when the address does not point to a room
if (isOpen()) open();

if (import.meta.env.DEV) window.__show = { play, setMode, setSpeed, view, placeOf, S, V };
