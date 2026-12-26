export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

// calls back once, the first time the element is really on screen
export function onceVisible(el, threshold, cb) {
  const io = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      // the exhibition covers the whole page: wait until it closes
      if (document.documentElement.classList.contains('in-show'))
        addEventListener('museum:open', () => io.observe(el), { once: true });
      else cb();
    },
    { threshold },
  );
  io.observe(el);
}
// Pictures with two drawings, one for wide boxes and one for narrow ones.
// Calls draw(narrow) only when the box crosses the line.
export function twoSizes(el, limit, draw) {
  let narrow;
  const check = () => {
    if (!el.clientWidth) return;
    const now = el.clientWidth < limit;
    if (now !== narrow) draw((narrow = now));
  };
  new ResizeObserver(check).observe(el);
  check();
}
// lets a click handler on SVG shapes answer to the keyboard too
export const press = (host, f) => {
  host.addEventListener('click', f);
  host.addEventListener('keydown', (e) => {
    if (e.key != ' ' && e.key != 'Enter') return;
    e.preventDefault();
    f(e);
  });
};
