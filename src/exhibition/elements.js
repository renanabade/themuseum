// The page parts of the exhibition, created here so index.html stays readable.
import { t } from '../i18n/index.js';
import { $ } from '../ui/dom.js';

const ICONS = {
  pause: 'M4 3h4v14H4zM12 3h4v14h-4z',
  play: 'M5 2v16l13-8z',
  sound: 'M2 7h4l5-4v14l-5-4H2zM13 6.2a5 5 0 0 1 0 7.6M15.2 3.4a9 9 0 0 1 0 13.2',
  close: 'M4 4l12 12M16 4L4 16',
};
export const icon = (name) => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;

export const root = $('#show');
root.innerHTML = `<canvas id="show-cloud" aria-hidden="true"></canvas>
<div id="show-stage"></div>
<div id="show-text">
  <div id="show-line" aria-live="polite"></div>
  <p id="show-ask" hidden></p>
  <div id="show-choices"></div>
  <button type="button" id="show-next">${t`Next`}</button>
  <p id="show-hint" hidden></p>
</div>
<div id="show-top">
  <p id="show-title" hidden></p>
  <a id="show-room" href="#abacus" hidden>${t`See it up close`}</a>
  <button type="button" id="show-lang"></button>
  <button type="button" id="show-exit">${icon('close')}<span>${t`Leave`}</span></button>
</div>
<canvas id="show-arrow" aria-hidden="true"></canvas>
<div id="show-foot">
  <div id="show-chapters" role="group" aria-label="${t`Chapters`}"></div>
  <button type="button" id="show-pause"></button>
  <button type="button" id="show-speed">1×</button>
  <button type="button" id="show-sound" aria-pressed="false">${icon('sound')}</button>
  <button type="button" id="show-mode"></button>
</div>`;

const get = (id) => $('#show-' + id);
export const stage = get('stage'),
  line = get('line'),
  choices = get('choices'),
  chapters = get('chapters'),
  roomLink = get('room'),
  soundKey = get('sound'),
  pauseKey = get('pause'),
  speedKey = get('speed'),
  modeKey = get('mode'),
  nextKey = get('next'),
  langKey = get('lang'),
  exitKey = get('exit'),
  request = get('ask'),
  hint = get('hint'),
  arrowCanvas = get('arrow'),
  title = get('title');
