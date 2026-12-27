// What several scenes share.
import { line } from '../elements.js';
import { recompose, breathing, wordsHeight } from '../compose.js';
import { setPieces, move, addPieces, gust, view } from '../particles.js';
import { ball, dotted } from '../pieces.js';
import { portrait, hasPortrait } from '../volume.js';
import { note } from '../sound.js';
import { say, sleep, after, until, breath, clear, put, tag, reposition } from '../script.js';
import { PHOTOS, creditOf } from '../../ui/photos.js';

// phone held upright: little width, a lot of height
export const upright = () => view.W < 600 && view.H > view.W;

// crisp text on the stage: size in stage units, with a floor in pixels
export const label = (x, y, text, size, { min = 14, cls = '', on, polar } = {}) => {
  const r = tag(x, y, text, 'digit ' + cls, on, polar);
  r._size = () => r.style.setProperty('--t', Math.max(min, size * view.scale) + 'px');
  r._size();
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
    pitch = Math.min(narrow ? 16.5 : 11, 760 / (String(year).length * 6)),
    sentences = [...lines],
    // the year is quieter than the photo it introduces
    YEAR = { a: 0.72 };
  // whoever has a portrait gets the first line made of light; then comes the real photo
  if (hasPortrait(name)) {
    const r = await until((ok) => portrait('portrait', name, narrow ? 440 : 400).then(ok));
    if (r) {
      note(0, 0.05);
      setPieces([dotted('year', year, narrow ? 0 : -290, narrow ? -300 - pitch * 3.5 : 0, pitch, YEAR), r]);
      recompose();
      await sleep(800);
      await say(lines.shift());
      gust(7);
    }
  }
  const [title] = PHOTOS[name],
    f = document.createElement('figure');
  f.className = 'photo';
  f.innerHTML = `<img src="./photos/${name}.webp" alt="${title}"><figcaption>${title}<br><small>${creditOf(name)}</small></figcaption>`;
  const [img, caption] = f.children;
  // its size is needed to place it, but a slow network must not hold the visit
  await until((ok) => {
    img.decode().then(ok, ok);
    after(1500, ok);
  });
  let top = 0;
  // year and photo stand together around the centre; runs again when the screen changes size
  f._place = () => {
    const phone = view.W < 600,
      gap = view.side ? 16 : breathing(),
      letters = pitch * 7 * view.scale,
      spare =
        view.bottom -
        view.top -
        letters -
        caption.offsetHeight -
        wordsHeight(sentences) -
        gap * (view.side ? 2 : 3.4);
    f.style.setProperty('--l', (phone ? view.W * 0.88 : 740 * view.scale) + 'px');
    f.style.setProperty('--h', Math.min(phone ? 300 : 400, Math.max(100, spare)) + 'px');
    const tall = letters + gap + f.offsetHeight,
      half = Math.max(f.offsetWidth, String(year).length * 6 * pitch * view.scale) / 2;
    top = (letters - tall) / 2 / view.scale;
    f._y = (tall - f.offsetHeight) / 2 / view.scale;
    view.quiet = [-half, -tall / 2, half, tall / 2];
    move('year', { y: top }, 0);
  };
  put(f, 0, 0);
  f._place();
  put(f, 0, f._y);
  img.onload = reposition;
  setPieces([dotted('year', year, 0, top, pitch, YEAR)]);
  recompose();
  note(0, 0.05);
  // the eye finds the photo first; only then comes the text
  await sleep(800);
  for (const x of lines) await say(x);
  clear();
}
