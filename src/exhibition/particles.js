// The cloud of light. Scenes only know these functions; the engine behind them can change.
import { $, calm } from '../ui/dom.js';
import { root, stage } from './elements.js';

// Scenes draw on an 800×500 stage with 0,0 in the middle; `scale` turns that into pixels.
// `pace` multiplies the speed of the scene (0 = paused); `onFrame` runs on every frame.
export const view = { W: 0, H: 0, cx: 0, cy: 0, scale: 1, side: false, pace: 1, onFrame: null };
let engine = null;

export async function prepare() {
  if (engine) return;
  let canvas = $('#show-cloud');
  // ?engine=canvas forces the fallback, for testing
  if (!calm && !location.search.includes('engine=canvas')) {
    try {
      const { create } = await import('./engine-gpu.js');
      engine = create(canvas, view, root);
    } catch (e) {
      console.info('No WebGL, using Canvas 2D:', e.message);
      const fresh = canvas.cloneNode();
      canvas.replaceWith(fresh);
      canvas = fresh;
    }
  }
  if (!engine) engine = (await import('./engine-canvas.js')).create(canvas, view, root);
}
// The piece stands in the middle and the text right under it, so the eye never has to jump.
// Only a phone lying down, which has no height for that, puts them side by side.
export function measure() {
  const W = (view.W = root.clientWidth),
    H = (view.H = root.clientHeight),
    side = (view.side = H < 480 && W / H > 1.3),
    top = side ? 34 : 60,
    foot = side ? 44 : 76;
  let text; // where the text starts
  root.classList.toggle('side', side);
  view.cx = W / 2;
  if (side) {
    const free = H - top - foot;
    view.scale = Math.min((W * 0.58) / 800, free / 500);
    view.cx = W * 0.32;
    view.cy = top + free / 2;
    text = top;
  } else if (W < 560) {
    const short = H < 720;
    view.scale = Math.min((W * 0.95) / 800, (H * (short ? 0.44 : 0.5)) / 500);
    view.cy = H * (short ? 0.33 : 0.37);
    text = H * (short ? 0.57 : 0.64);
  } else {
    const words = Math.min(265, Math.max(185, H * 0.27)),
      free = H - top - foot;
    view.scale = Math.min((W * 0.94) / 800, (free - words) / 500);
    view.cy = top + (free - words) / 2;
    // generous breathing room between the stage artwork/photo and the narration below
    text = view.cy + 250 * view.scale + 26;
  }
  root.style.setProperty('--text', text + 'px');
  stage.style.left = view.cx + 'px';
  stage.style.top = view.cy + 'px';
  engine?.measure();
}
export function wake() {
  measure();
  engine.wake();
}
export const shut = () => engine?.shut();
// replaces what is on stage with this list of pieces (see pieces.js)
export const setPieces = (list, op) => engine.cast.set(list, op);
// adds or redraws pieces without touching the others
export const addPieces = (list) => engine.cast.set(list, { add: true });
export const removePieces = (...ids) => {
  ids.forEach((id) => engine.cast.remove(id));
  engine.cast.set([], { add: true });
};
export const move = (id, to, ms, op) => [id].flat().forEach((i) => engine.cast.move(i, to, ms, op));
export const placeOf = (id) => engine?.cast.pieces.get(id);
// one single drawing over the whole stage; null lets everything go
export const shape = (d, frac) => setPieces(d ? [{ id: '_', d }] : [], { frac });
// a push in a spiral; negative pulls to the centre
export const gust = (f) => engine.gust(f);
// a wave that starts at a point of the stage
export const ripple = (x, y, force) => engine.ripple(x, y, force);
// a flight into the cloud
export const flyThrough = (ms) => engine.flyThrough(ms);
// the tint of the dark behind each chapter
export const tint = (i) => engine.tint(i);
