// The scene, the sentence and the buttons are one composition, centred as a whole between the
// top bar and the controls. Scenes never think about it: they draw around 0,0 and this file
// measures what they drew, puts the words right under it and slides everything into place.
import { calm } from '../ui/dom.js';
import { root, stage, line, nextKey } from './elements.js';
import { view, extent } from './particles.js';

const words = line.parentElement;
let box = null, // top and bottom of the drawing, in stage units; only grows within a composition
  height = 0, // of the words, in pixels; the same
  aim = null, // where the centre of the stage and the words are going
  since = 0, // when the next composition may be measured
  ticks = 0,
  before = 0;

// the space between the drawing and the words
export const breathing = () => Math.max(24, view.H * 0.05);

// a new composition: forget the old size. wait: what was on stage is still leaving
export function recompose(wait = 0) {
  since = performance.now() + wait;
  ticks = 0;
  box = null;
  height = 0;
}

function look() {
  let [top, bottom] = extent();
  for (const e of stage.children) {
    if (e.classList.contains('ahead') || e._a < 0.05) continue;
    let y = e._y,
      half = e.offsetHeight / 2 / view.scale;
    if (e.getBBox) {
      const b = e.getBBox();
      y += b.y + b.height / 2;
      half = b.height / 2;
    }
    top = Math.min(top, y - half);
    bottom = Math.max(bottom, y + half);
  }
  // room for a normal sentence even before it arrives, so its arrival moves nothing
  const row = parseFloat(getComputedStyle(line).lineHeight),
    normal = row * (view.W < 600 ? 3 : 2) - line.offsetHeight;
  height = Math.max(height, words.offsetHeight + Math.max(0, normal));
  if (top < bottom) box = box ? [Math.min(box[0], top), Math.max(box[1], bottom)] : [top, bottom];
  if (!box) return;
  const tall = (box[1] - box[0]) * view.scale,
    room = view.bottom - view.top - height - tall,
    gap = Math.max(8, Math.min(breathing(), room)),
    start = view.top + Math.max(0, (room - gap) / 2),
    next = [start - box[0] * view.scale, Math.min(start + tall + gap, view.bottom - height)];
  // a few pixels are not worth moving what someone may be about to touch
  if (!aim || Math.abs(next[0] - aim[0]) > 6 || Math.abs(next[1] - aim[1]) > 6) aim = next;
}
function place(cy, text) {
  view.cy = cy;
  view.text = text;
  stage.style.top = cy + 'px';
  root.style.setProperty('--text', text + 'px');
  // the name at the end of the tunnel stays at the vanishing point
  const far = stage.querySelector('.ahead');
  if (far) far.style.top = view.H / 2 - cy + 'px';
}
// runs on every frame; at once: with no slide, for when the screen changes size
export function compose(atOnce = false) {
  const now = performance.now(),
    dt = Math.min(0.1, (now - before) / 1000);
  before = now;
  if (view.side) return;
  if (atOnce) aim = null;
  const first = !aim;
  if (atOnce || (now >= since && ticks++ % 8 == 0)) look();
  if (!aim) return;
  const k = first || atOnce || calm ? 1 : 1 - Math.exp(-dt * 5),
    [cy, text] = [aim[0] - view.cy, aim[1] - view.text];
  if (!cy && !text) return;
  if (Math.abs(cy) < 0.3 && Math.abs(text) < 0.3) place(...aim);
  else place(view.cy + cy * k, view.text + text * k);
}
// how much height the longest of these sentences takes, with its button
export function wordsHeight(sentences) {
  if (view.side) return 0;
  const { paddingLeft, paddingRight } = getComputedStyle(words),
    width = words.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight),
    copy = line.cloneNode();
  copy.style.cssText = `position:absolute;visibility:hidden;width:max-content;max-width:min(${width}px, var(--measure))`;
  const heights = sentences.map((x) => {
    copy.textContent = x;
    words.append(copy);
    return copy.offsetHeight;
  });
  copy.remove();
  return Math.max(...heights) + nextKey.offsetHeight + parseFloat(getComputedStyle(words).rowGap);
}
