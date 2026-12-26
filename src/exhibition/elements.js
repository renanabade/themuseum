// The page parts of the exhibition, created here so index.html stays readable.
import { t } from '../i18n/index.js';
import { $ } from '../ui/dom.js';

const ICONS = {
  pause: 'M7 4v12M13 4v12',
  play: 'M6 4l10 6-10 6z',
  back: 'M5 4v12M15 4l-7 6 7 6z',
  on: 'M15 4v12M5 4l7 6-7 6z',
  sound: 'M3 8h3l4-3v10l-4-3H3zM13 7.4a4 4 0 0 1 0 5.2M15.3 5a7.4 7.4 0 0 1 0 10',
  mute: 'M3 8h3l4-3v10l-4-3H3zM13.5 8l4 4M17.5 8l-4 4',
  close: 'M5 5l10 10M15 5L5 15',
  list: 'M6 8l4 4 4-4',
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
  <button type="button" id="show-title" aria-haspopup="dialog" hidden></button>
  <a id="show-room" href="#abacus" hidden>${t`See it up close`}</a>
  <button type="button" id="show-lang"></button>
  <button type="button" id="show-exit" aria-label="${t`Leave`}">${icon('close')}<span>${t`Leave`}</span></button>
</div>
<canvas id="show-arrow" aria-hidden="true"></canvas>
<p id="show-status" role="status"></p>
<div id="show-foot">
  <div id="show-chapters" role="group" aria-label="${t`Chapters`}"></div>
  <div id="show-tape">
    <button type="button" id="show-back">${icon('back')}</button>
    <button type="button" id="show-pause"></button>
    <button type="button" id="show-on">${icon('on')}</button>
  </div>
  <div id="show-extras">
    <button type="button" id="show-mode" role="switch"><span>${t`Auto`}</span><i></i></button>
    <button type="button" id="show-speed">1×</button>
    <button type="button" id="show-sound"></button>
  </div>
</div>
<dialog id="show-index" aria-label="${t`Chapters`}"></dialog>`;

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
  title = get('title'),
  status = get('status'),
  backKey = get('back'),
  onKey = get('on'),
  index = get('index');
