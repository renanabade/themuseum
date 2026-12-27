// The visit without a mouse. When there is something to do, the focus goes to the pieces by
// itself; the arrows walk between them, the digits answer directly and Enter presses.
import { root, stage, choices } from './elements.js';
import { V } from './choices.js';

// is the person using the keyboard now? Nobody else gets a focus they didn't ask for
let typing = false,
  last = null;
addEventListener(
  'keydown',
  (e) => {
    if (!e.ctrlKey && !e.metaKey && !e.altKey) typing = true;
  },
  true,
);
addEventListener('pointerdown', () => (typing = false), true);
export const onKeys = () => typing;

// what can be pressed now, on stage and under the sentence
export const targets = () =>
  V.auto || (root.classList.contains('tour') && !root.classList.contains('acting'))
    ? []
    : [...stage.querySelectorAll('.light'), ...choices.querySelectorAll('button')];

const inScene = (e) => stage.contains(e) || choices.contains(e);
// the focus is free when it is nowhere, or on a piece whose turn is over
const isFree = (e) => !e || e == document.body || e == root || inScene(e) || !root.contains(e);
root.addEventListener('focusin', (e) => {
  if (inScene(e.target)) last = e.target;
});

// goes to the piece the person was on or, if it is gone, to the first one. A lone button is
// the way forward, so it comes before the pieces that are there to play with
export function focusPiece() {
  if (!typing || !isFree(document.activeElement)) return;
  const list = targets(),
    way = choices.querySelectorAll('button');
  if (list.length) (list.includes(last) ? last : way.length == 1 ? way[0] : list[0]).focus();
}
// the turn is over: Enter must move the visit on, not press an old piece again
export const releaseFocus = () => {
  if (typing && inScene(document.activeElement)) root.focus({ preventScroll: true });
};

const STEPS = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
const centre = (e) => {
  const r = e.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
};
// true when the key was used
export function walk(key) {
  const list = targets(),
    here = document.activeElement;
  if (key >= '1' && key <= '9') {
    const written = list.find((b) => b.textContent.trim() == key),
      answer = choices.children.length > 1 && choices.querySelectorAll('button')[key - 1];
    (written ?? (answer || null))?.click();
    return !!(written || answer);
  }
  const step = STEPS[key];
  if (!step || !list.length) return false;
  if (!list.includes(here)) {
    if (!isFree(here)) return false;
    focusPiece();
    return true;
  }
  if (list.length == 1) return false;
  // the nearest one that way; being out of line costs more than being far
  const [x, y] = centre(here);
  let best = null,
    least = Infinity;
  for (const b of list) {
    const [bx, by] = centre(b),
      along = (bx - x) * step[0] + (by - y) * step[1],
      aside = Math.abs((bx - x) * step[1]) + Math.abs((by - y) * step[0]);
    if (b == here || along < 4) continue;
    // sideways never jumps to another row while there is something in this one
    const cost = along + aside * (step[0] ? 4 : 2);
    if (cost < least) [best, least] = [b, cost];
  }
  best?.focus();
  return true;
}
