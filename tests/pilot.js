// A pilot for the browser console, with `npm run dev`. It drives the automatic visit.
// const p = await import('/tests/pilot.js'); p.start(8); __show.play(0)
export const log = { errors: [], times: [], lines: [] };
const $ = (s) => document.querySelector(s),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let loop = 0,
  engine = 0,
  listening = false;
// Hidden tabs slow timers down to one per second. A worker doesn't, so it keeps time.
export function steadyClock() {
  if (window.__steady) return;
  window.__steady = true;
  const worker = new Worker(
      URL.createObjectURL(
        new Blob([
          'const T={};onmessage=({data:[k,id,ms]})=>{if(k=="x"){clearTimeout(T[id]);clearInterval(T[id])}else T[id]=(k=="t"?setTimeout:setInterval)(()=>postMessage(id),ms)}',
        ]),
      ),
    ),
    jobs = new Map();
  let next = 1e6;
  worker.onmessage = ({ data }) => {
    const j = jobs.get(data);
    if (!j) return;
    if (j.once) jobs.delete(data);
    j.f();
  };
  const on =
    (k, once) =>
    (f, ms = 0) => {
      const id = next++;
      jobs.set(id, { f, once });
      worker.postMessage([k, id, ms]);
      return id;
    };
  window.setTimeout = on('t', true);
  window.setInterval = on('i', false);
  window.clearTimeout = window.clearInterval = (id) => {
    jobs.delete(id);
    worker.postMessage(['x', id]);
  };
}
export const stop = () => clearInterval(loop);
export function start(speed = 8, auto = true) {
  const X = window.__show;
  X.setMode(auto);
  X.setSpeed(speed);
  if (!listening) {
    listening = true;
    addEventListener('error', (e) => log.errors.length < 9 && log.errors.push(e.message));
    addEventListener('unhandledrejection', (e) => log.errors.push(String(e.reason?.stack ?? e.reason)));
  }
  let chapter = '',
    since = performance.now(),
    said = '';
  clearInterval(loop);
  loop = setInterval(() => {
    const t = $('#show-title').textContent;
    if (t != chapter) {
      if (chapter) log.times.push([chapter, Math.round(((performance.now() - since) * speed) / 1000)]);
      chapter = t;
      since = performance.now();
    }
    const f = $('#show-line').innerText.replace(/\s+/g, ' ').trim();
    if (f && f != said) log.lines.push((said = f));
  }, 40);
}
// moves the particles by hand, since hidden tabs draw no frames
export const animate = () => {
  clearInterval(engine);
  engine = setInterval(() => window.__engine?.jump(0.1), 100);
};
export const text = () =>
  $('#show-line').innerText.replace(/\s+/g, ' ') +
  ' ' +
  $('#show-stage').innerText +
  ' ' +
  $('#show-choices').innerText;
// goes to a chapter and slows down once the text on screen matches
export async function reach(chapter, pattern, extra = 0, speed = 6) {
  steadyClock();
  animate();
  window.__show.setMode(true);
  if (chapter !== null) window.__show.play(chapter);
  start(speed);
  for (let i = 0; i < 1500 && !pattern.test(text()); i++) await sleep(25);
  window.__show.setSpeed(1);
  await sleep(extra);
  return text();
}
// plays like an impatient visitor: goes on as soon as it can and taps targets at random
let hand = 0;
export function visitor(every = 120) {
  clearInterval(hand);
  hand = setInterval(() => {
    const show = $('#show');
    if (show.classList.contains('acting')) {
      const keys = [...document.querySelectorAll('#show-choices button')],
        lights = [...document.querySelectorAll('#show-stage .light')],
        all = lights.length && Math.random() < 0.85 ? lights : keys.length ? keys : lights;
      all[(Math.random() * all.length) | 0]?.click();
    } else if (show.classList.contains('ready')) $('#show-next').click();
  }, every);
}
export const rest = () => clearInterval(hand);
