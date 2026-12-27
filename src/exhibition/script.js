// The vocabulary of the scenes: say, wait, choose, hold.
import { $, calm, escapeHtml } from '../ui/dom.js';
import { root, stage, line, choices, nextKey, request } from './elements.js';
import { view, placeOf, move } from './particles.js';
import { arrow } from './arrow.js';
import { followFrames, frame } from './frames.js';
import { compose, recompose } from './compose.js';
import { focusPiece, releaseFocus } from './keyboard.js';
import { note } from './sound.js';
import { t } from '../i18n/index.js';
import { V } from './choices.js';

// END is thrown at every wait when the person changes chapter or leaves
export const END = Symbol('finish');
let cancels = new Set(),
  skipLine = null;

// the clock of the exhibition: every wait goes through here, so pausing, speeding up and
// skipping apply to everything at once
const timers = new Set();
let paused = false,
  speed = 1, // chosen by the person
  rushing = false, // rushing to the next sentence
  factor = 1,
  clock = 0, // exhibition time: stops when paused and runs with the speed
  seen = performance.now();
const now = () => {
  const t = performance.now();
  clock += (t - seen) * factor;
  seen = t;
  return clock;
};
const arm = (t) => {
  t.start = performance.now();
  t.id = setTimeout(() => {
    timers.delete(t);
    t.f();
  }, t.left / factor);
};
function adjust() {
  const next = paused ? 0 : speed * (rushing ? 8 : 1);
  if (next == factor) return;
  now();
  for (const t of timers)
    if (factor) {
      clearTimeout(t.id);
      t.left = Math.max(0, t.left - (performance.now() - t.start) * factor);
    }
  view.pace = factor = next;
  if (factor) for (const t of timers) arm(t);
}
export const after = (ms, f) => {
  const t = { left: ms, f };
  timers.add(t);
  if (factor) arm(t);
};
export const isPaused = () => paused;
export function pause(q) {
  paused = q;
  adjust();
  root.classList.toggle('paused', q);
}
export const setSpeed = (v) => {
  speed = v;
  adjust();
};
const rush = (q) => {
  rushing = q;
  adjust();
};

export function interrupt() {
  for (const t of timers) clearTimeout(t.id);
  timers.clear();
  rushing = false;
  pause(false);
  endRequest();
  [...cancels].forEach((f) => f(END));
  cancels.clear();
  skipLine = null;
  wasRead = true;
  root.classList.remove('ready');
}
// goes to the next sentence; in the middle of an animation, rushes to it
export const skip = () => {
  if (root.classList.contains('acting')) return false;
  if (paused) pause(false);
  // a tap left over from the last sentence must not eat this one
  if (skipLine) performance.now() - shownAt > 500 && skipLine();
  else rush(true);
  return true;
};
export const until = (f) => {
  let rj;
  return new Promise((ok, no) => {
    rj = no;
    cancels.add(no);
    f(ok);
  }).finally(() => cancels.delete(rj));
};
export const sleep = (ms) => until((ok) => after(ms, ok));
// moves pieces and waits for them to arrive
export const glide = (id, to, ms = 900, opts) => {
  move(id, to, ms, opts);
  return sleep(calm ? Math.min(ms, 700) : ms + (opts?.delay ?? 0));
};

// ---------- the lines ----------
// Nobody is rushed: in the interactive visit a sentence stays until the person moves on, and
// the button only shows up after there was time to read. On automatic, reading time rules.
const readingTime = (txt) => 1300 + txt.length * 62;
let wasRead = true, // has the line on screen had its time?
  since = 0,
  shownAt = 0;
function newLine() {
  rush(false);
  line.classList.remove('leaving');
  wasRead = false;
  since = now();
  shownAt = performance.now();
}
const remaining = () => (wasRead ? 0 : Math.max(0, readingTime(line.textContent) - (now() - since)));
// waits for the current line to be read, asking nothing
export const breath = async () => {
  const ms = remaining();
  if (ms) await sleep(ms);
  wasRead = true;
};
// waits for the person to read and move on
export async function read() {
  const total = readingTime(line.textContent),
    ms = remaining();
  let gone = false;
  await until((ok) => {
    const follow = (skipLine = () => {
      gone = true;
      ok();
    });
    // only on automatic; checked every time, since the mode can change midway
    const finish = () => gone || (V.auto ? follow() : after(200, finish));
    after(Math.max(0, ms - total * 0.45), () => gone || root.classList.add('ready'));
    after(ms, finish);
  }).finally(() => {
    gone = true;
    root.classList.remove('ready');
  });
  skipLine = null;
  wasRead = true;
}
// shows a sentence; with stay=true it remains during the interaction
export async function say(txt, stay = false) {
  await breath();
  newLine();
  line.innerHTML = txt
    .split(' ')
    .map((w, i) => `<span style="animation-delay:${i * 45}ms">${escapeHtml(w)}</span>`)
    .join(' ');
  return stay ? sleep(calm ? 0 : 350) : read();
}
// changes the line at once, without waiting: to explain a step under way
export const narrate = (txt) => {
  if (line.textContent == txt) return;
  newLine();
  line.textContent = txt;
};
// narrates and gives time to read
export const tell = async (txt, extra = 0) => {
  await breath();
  narrate(txt);
  await breath();
  if (extra) await sleep(extra);
};
root.addEventListener('click', (e) => {
  if (!e.target.closest('button,a')) skip();
});
nextKey.addEventListener('click', skip);
frame(nextKey);

// ---------- the person's turn ----------
// Every gesture goes through ask(): a note says what to do, the targets pulse and, if the
// person takes long, the arrow of light comes, taps and dissolves. On automatic its tap is real.
let turn = 0,
  idle = 0;
for (const e of ['pointerdown', 'pointermove', 'keydown']) root.addEventListener(e, () => (idle = 0));
function endRequest() {
  turn++;
  root.classList.remove('acting');
  request.hidden = true;
  arrow.release();
}
function guide(next, options) {
  const me = turn,
    reading = Math.min(5200, 900 + line.textContent.length * 50);
  let taps = 0,
    flying = false,
    last = null;
  idle = 0;
  const valid = () => me == turn;
  const tick = () => {
    if (!valid()) return;
    after(150, tick);
    if (flying) return;
    idle += 150;
    request.hidden = V.auto || !request.textContent;
    // in the interactive visit each new hint takes a little longer than the last
    const limit = V.auto ? (taps ? 300 : reading) : (options ? reading : 6000) + Math.min(taps, 4) * 1800;
    if (idle < limit) return;
    // with several possible answers, the arrow wanders among them instead of giving one away
    const list = [...(options?.() ?? [])].filter((e) => e != last),
      wanders = list.length && (!V.auto || (list.length > 3 && taps < 2)),
      el = wanders ? list[(Math.random() * list.length) | 0] : next();
    if (!el?.isConnected) return;
    flying = true;
    last = el;
    const r = el.getBoundingClientRect(),
      o = root.getBoundingClientRect(),
      first = !taps++ || !V.auto;
    const edge = r.right - o.left + 60 > view.W,
      dx = r.width > 90 ? 0.6 : 0.78;
    arrow.aim(r.left - o.left + r.width * (edge ? 1 - dx : dx), r.top - o.top + r.height * 0.8, edge);
    after(first ? 850 : 420, () => {
      if (!valid()) return;
      arrow.touch();
      after(200, () => {
        if (!valid()) return;
        flying = false;
        idle = 0;
        if (V.auto && !wanders) return el.click();
        el.onpointerenter?.();
        after(450, () => el.onpointerleave?.());
      });
      // on automatic it can go straight to the next target
      const n = taps;
      after(V.auto ? 900 : 500, () => valid() && n == taps && arrow.release());
    });
  };
  tick();
}
// next: the following target. options: the targets, when any of them will do
export async function ask(txt, f, next, options) {
  rush(false);
  endRequest();
  const me = turn;
  request.textContent = txt;
  root.classList.add('acting');
  guide(next, options);
  try {
    const answer = until(f);
    focusPiece();
    return await answer;
  } finally {
    wasRead = true;
    if (me == turn) {
      endRequest();
      releaseFocus();
    }
  }
}
export const put = (el, x, y) => {
  el._x = x;
  el._y = y;
  if (el._wide) el.style.width = el._wide * view.scale + 'px';
  el.style.left = x * view.scale + 'px';
  el.style.top = y * view.scale + 'px';
  stage.append(el);
  return el;
};
export const light = (x, y, t, name, d = 70) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'light';
  b.textContent = t;
  b.setAttribute('aria-label', name);
  b._size = () => b.style.setProperty('--d', d * view.scale + 'px');
  b._size();
  return put(b, x, y);
};
// a label on stage. follow: id of the piece it goes with, offset by x,y
export const tag = (x, y, t, c = '', follow, polar = false) => {
  const s = document.createElement('span');
  s.className = 'tag ' + c;
  s.textContent = t;
  if (follow) {
    s._follows = follow;
    s._polar = polar;
    s._dx = x;
    s._dy = y;
    const p = placeOf(follow);
    return put(s, x + (p?.x ?? 0), y + (p?.y ?? 0));
  }
  return put(s, x, y);
};
// a block of text on stage, for rules and counts
export const board = (x, y, lines, c = '') => {
  const s = document.createElement('div');
  s.className = 'board ' + c;
  s.innerHTML = lines.map((l) => `<p>${escapeHtml(l)}</p>`).join('');
  return put(s, x, y);
};
view.onFrame = () => {
  followFrames();
  compose();
  for (const e of stage.children) {
    if (!e._follows) continue;
    const p = placeOf(e._follows);
    if (!p) continue;
    // polar: the label turns with the piece but stays upright
    const [c, n] = e._polar ? [Math.cos(p.r), Math.sin(p.r)] : [1, 0];
    e._x = p.x + (e._dx * c - e._dy * n) * p.s;
    e._y = p.y + (e._dx * n + e._dy * c) * p.s;
    e.style.left = e._x * view.scale + 'px';
    e.style.top = e._y * view.scale + 'px';
    if (!e._solid && e._a !== p.a) e.style.opacity = e._a = p.a;
  }
};
export const clear = () => {
  view.quiet = null;
  recompose(300);
  stage.innerHTML = '';
  choices.innerHTML = '';
};
// target: which button the automatic visit presses
export const buttons = (opts, target = 0, txt = '') =>
  ask(
    txt,
    (ok) => {
      choices.innerHTML = '';
      opts.forEach(([t, v, c], i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = t;
        if (c || opts.length == 1) b.className = c ?? 'main';
        b.style.animationDelay = i * 90 + 'ms';
        b.onclick = () => {
          note(i * 2);
          choices.innerHTML = '';
          ok(v);
        };
        choices.append(b);
        frame(b, c ? { thick: 4, most: 800 } : {});
      });
    },
    () => choices.children[target],
    opts.length > 1 ? () => choices.children : undefined,
  );
// asks before showing: whoever risks a guess pays more attention to the answer
export async function guess(question, opts, right, answer) {
  await say(question, true);
  const r = await buttons(
    opts.map((t, i) => [t, i]),
    right,
    t`Take a guess`,
  );
  await say((V.auto ? '' : r == right ? t`Yes.` + ' ' : t`Not this time.` + ' ') + answer);
}
// one tap sets the machine going; step receives 0 to 1
export async function run(txt, ms, step) {
  await buttons([[txt, 1]]);
  await until((ok) => {
    choices.innerHTML = '<div class="progress"><i></i></div>';
    const bar = $('i', choices);
    const start = now();
    const turnOn = () => {
      if (!bar.isConnected) return;
      // by the clock of the visit: lasts the same on any device and speeds up with it
      const p = Math.min(1, (now() - start) / ms);
      bar.style.transform = `scaleX(${p})`;
      step(p);
      if (p < 1) return after(30, turnOn);
      choices.innerHTML = '';
      ok();
    };
    turnOn();
  });
}
// a crisp SVG drawing over the stage, in the same coordinates
export const drawing = (markup) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '-400 -250 800 500');
  s.setAttribute('class', 'drawing');
  s._wide = 800;
  s.innerHTML = markup;
  return put(s, 0, 0);
};

export const reposition = () => {
  for (const e of stage.children) {
    e._size?.();
    e._place?.();
    if (e._wide) e.style.width = e._wide * view.scale + 'px';
    e.style.left = e._x * view.scale + 'px';
    e.style.top = e._y * view.scale + 'px';
  }
  recompose();
  compose(true);
};
