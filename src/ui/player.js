import { t } from '../i18n/index.js';
import { $, calm, onceVisible } from './dom.js';

const ICON = {
  first: 'M3 3h3v14H3zM17 3v14L7 10z',
  back: 'M15 3v14L5 10z',
  play: 'M5 2v16l13-8z',
  pause: 'M4 3h4v14H4zM12 3h4v14h-4z',
  next: 'M5 3v14l10-7z',
};
const icon = (n) => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
const SPEEDS = [
  [1, '1×'],
  [0.5, '2×'],
  [2, '½×'],
];

// Plays a list of steps worked out in advance. Every step holds the whole
// state, so going back or jumping is just drawing another step.
export function Player(host, draw, ms = 1300) {
  host.classList.add('player');
  host.innerHTML = `<p class="say" aria-live="polite"></p>
  <div class="transport">
    <input type="range" id="${host.id}-pos" min="0" value="0" aria-label="${t`Step`}"><span></span>
    <button type="button" data-a="first" aria-label="${t`Back to the start`}">${icon('first')}</button>
    <button type="button" data-a="back" aria-label="${t`Previous step`}">${icon('back')}</button>
    <button type="button" data-a="play" class="play"></button>
    <button type="button" data-a="next" aria-label="${t`Next step`}">${icon('next')}</button>
    <button type="button" data-a="speed" class="speed" aria-label="${t`Speed`}">1×</button>
  </div>`;
  const say = $('.say', host),
    range = $('input', host),
    playKey = $('.play', host),
    count = $('span', host),
    speedKey = $('.speed', host);
  let steps = [],
    i = 0,
    timer = null,
    speed = 0,
    seen = false,
    wants = false;
  const show = (n) => {
    i = Math.max(0, Math.min(steps.length - 1, n));
    range.value = i;
    range.style.setProperty('--p', steps.length > 1 ? i / (steps.length - 1) : 0);
    say.innerHTML = steps[i].say;
    count.textContent = `${i + 1}/${steps.length}`;
    draw(steps[i], i);
  };
  const label = () => {
    playKey.innerHTML = icon(timer ? 'pause' : 'play');
    playKey.setAttribute('aria-label', timer ? t`Pause` : t`Play`);
  };
  const stop = () => {
    clearTimeout(timer);
    timer = null;
    label();
  };
  const tick = () => {
    timer = setTimeout(() => {
      if (i < steps.length - 1) show(i + 1);
      if (i < steps.length - 1) tick();
      else stop();
    }, ms * SPEEDS[speed][0]);
    label();
  };
  const play = () => {
    stop();
    if (i >= steps.length - 1) show(0);
    tick();
  };
  host.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (!a) return;
    if (a == 'speed') {
      speed = (speed + 1) % SPEEDS.length;
      speedKey.textContent = SPEEDS[speed][1];
      return;
    }
    if (a == 'play') return timer ? stop() : play();
    stop();
    show(a == 'first' ? 0 : a == 'back' ? i - 1 : i + 1);
  });
  range.addEventListener('input', () => {
    stop();
    show(+range.value);
  });
  // starts by itself the first time the piece is on screen
  onceVisible(host, 0.4, () => {
    seen = true;
    if (wants && !calm) play();
  });
  label();
  return {
    load(list, auto = true) {
      stop();
      steps = list;
      range.max = list.length - 1;
      show(0);
      wants = auto;
      if (auto && seen && !calm) play();
    },
    // a sentence from outside the list of steps
    tell(html) {
      stop();
      say.innerHTML = html;
    },
    error(text) {
      stop();
      say.innerHTML = `<span class="error">${text}</span>`;
    },
    redraw: () => steps.length && draw(steps[i], i),
    stop,
    play,
    show,
    get i() {
      return i;
    },
    get steps() {
      return steps;
    },
  };
}
