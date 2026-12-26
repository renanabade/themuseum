// The buttons are made of the same light as the pieces: each one holds a frame of
// particles. The frame follows the element wherever the page puts it, burns while the
// pointer is over it, and its light joins the next piece when the button goes away.
import { root } from './elements.js';
import { addPieces, move, placeOf, removePieces, view } from './particles.js';
import { box } from './pieces.js';

const frames = new Map(); // element → { id, w, h }
let count = 0;

export function frame(el, { thick = 2.4, most = 520 } = {}) {
  const id = 'ui:' + count++;
  frames.set(el, { id, thick, most, w: 0, h: 0 });
  const heat = (q) => () => move(id, { q }, 180);
  el.addEventListener('pointerenter', heat(1));
  el.addEventListener('pointerleave', heat(0));
  el.addEventListener('focus', () => el.matches(':focus-visible') && heat(1)());
  el.addEventListener('blur', heat(0));
  return el;
}
export function followFrames() {
  if (!frames.size) return;
  const o = root.getBoundingClientRect();
  for (const [el, f] of frames) {
    const r = el.isConnected && el.getBoundingClientRect();
    if (!r) {
      removePieces(f.id);
      frames.delete(el);
      continue;
    }
    const k = view.scale,
      w = Math.round(r.width / k),
      h = Math.round(r.height / k),
      x = (r.left - o.left + r.width / 2 - view.cx) / k,
      y = (r.top - o.top + r.height / 2 - view.cy) / k,
      a = !w || getComputedStyle(el).visibility == 'hidden' ? 0 : 1;
    if (!w) {
      if (placeOf(f.id)) removePieces(f.id);
      f.w = 0;
      continue;
    }
    if (w != f.w || h != f.h || !placeOf(f.id)) {
      if (!a) continue;
      addPieces([box(f.id, x, y, w, h, f.thick, { most: f.most, a })]);
      f.w = w;
      f.h = h;
    }
    const p = placeOf(f.id);
    p.x = x;
    p.y = y;
    p.a = a;
  }
}
