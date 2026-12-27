// The cloud of light. Scenes only know these functions; the engine behind them can change.
import { $, calm } from '../ui/dom.js';
import { root, stage } from './elements.js';

// Scenes draw on an 800×500 stage with 0,0 in the middle; `scale` turns that into pixels.
// `top` and `bottom` are the pixels between the top bar and the text.
// `quiet` is a box [left, top, right, bottom], in pixels from the centre of the stage, where the loose dust dims.
// `pace` multiplies the speed of the scene (0 = paused); `onFrame` runs on every frame.
export const view = {
  W: 0,
  H: 0,
  cx: 0,
  cy: 0,
  top: 0,
  bottom: 0,
  text: 0,
  quiet: null,
  scale: 1,
  side: false,
  pace: 1,
  onFrame: null,
};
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
// Sizes only: compose.js decides how high the scene and the words stand. A phone lying down
// has no height for one under the other, so there they go side by side.
export function measure() {
  const W = (view.W = root.clientWidth),
    H = (view.H = root.clientHeight),
    side = (view.side = H < 480 && W / H > 1.3);
  root.classList.toggle('side', side);
  view.cx = side ? W * 0.32 : W / 2;
  view.top = side ? 34 : 54;
  view.bottom = side ? H - 44 : root.querySelector('#show-foot').offsetTop - 8;
  const free = view.bottom - view.top;
  if (side) view.scale = Math.min((W * 0.58) / 800, free / 500);
  else if (W < 560) view.scale = Math.min((W * 0.95) / 800, (H * (H < 720 ? 0.44 : 0.5)) / 500);
  else view.scale = Math.min((W * 0.94) / 800, (free - Math.max(185, H * 0.23)) / 500);
  if (side || !view.cy) view.cy = view.top + free * (side ? 0.5 : 0.4);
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
// how high and how low the pieces on stage reach
export const extent = () => engine?.cast.extent() ?? [Infinity, -Infinity];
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
