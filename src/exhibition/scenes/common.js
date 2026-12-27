// What several scenes share.
import { line } from '../elements.js';
import { setPieces, move, addPieces, gust, view } from '../particles.js';
import { ball, dotted } from '../pieces.js';
import { portrait, hasPortrait } from '../volume.js';
import { note } from '../sound.js';
import { say, sleep, until, breath, clear, put, tag } from '../script.js';
import { PHOTOS, creditOf } from '../../ui/photos.js';

// phone held upright: little width, a lot of height
export const upright = () => view.W < 600 && view.H > view.W;

// crisp text on the stage: size in stage units, with a floor in pixels
export const label = (x, y, text, size, { min = 14, cls = '', on, polar } = {}) => {
  const r = tag(x, y, text, 'digit ' + cls, on, polar);
  r.style.setProperty('--t', Math.max(min, size * view.scale) + 'px');
  return r;
};

// a pulse of light travelling along a path of wires
let pulses = 0;
export function pulse(path, ms, delay = 0) {
  const id = 'pulse' + (pulses = (pulses + 1) % 8);
  addPieces([ball(id, ...path[0], 9, { q: 1, a: delay ? 0 : 1 })]);
  if (delay) move(id, { a: 1 }, 60, { delay });
  move(id, { pts: path }, ms, { delay });
  move(id, { a: 0 }, 200, { delay: delay + ms });
}

// opens a chapter with a real photo and the year in light above it
export async function photo(year, name, ...lines) {
  await breath();
  clear();
  line.textContent = '';
  const narrow = view.W < 600,
    short = narrow && view.H < 720,
    top = short ? -290 : -330,
    pitch = Math.min(narrow ? 19 : 11, 760 / (String(year).length * 6));
  // whoever has a portrait gets the first line made of light; then comes the real photo
  if (hasPortrait(name)) {
    const r = await until((ok) => portrait('portrait', name, narrow ? 440 : 400, { y: 25 }).then(ok));
    if (r) {
      note(0, 0.05);
      setPieces([dotted('year', year, narrow ? 0 : -290, narrow ? top : 0, pitch), r]);
      await sleep(800);
      await say(lines.shift());
      gust(7);
    }
  }
  setPieces([dotted('year', year, 0, narrow ? top : -185, pitch)]);
  const [title] = PHOTOS[name],
    f = document.createElement('figure');
  f.className = 'photo';
  f.style.setProperty('--h', (short ? 155 : narrow ? 200 : 255 * view.scale) + 'px');
  f.style.setProperty('--l', (narrow ? view.W * 0.88 : 740 * view.scale) + 'px');
  f.innerHTML = `<img src="./photos/${name}.webp" alt="${title}"><figcaption>${title}<br>${creditOf(name)}</figcaption>`;
  put(f, 0, short ? 50 : narrow ? 15 : 42);
  note(0, 0.05);
  // the eye finds the photo first; only then comes the text
  await sleep(800);
  for (const x of lines) await say(x);
  clear();
}
