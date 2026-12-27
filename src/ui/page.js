// Translates and letters the static page, then shows one room at a time.
import { lang, t, translate, setLanguage } from '../i18n/index.js';
import { $, $$ } from './dom.js';
import { dotText } from './dots.js';

const clean = (s) => s.trim().replace(/\s+/g, ' ');
document.documentElement.lang = lang == 'pt' ? 'pt-BR' : 'en';
if (lang != 'en') {
  for (const el of $$('[data-t]')) el.innerHTML = translate(clean(el.innerHTML));
  for (const el of $$('[data-t-attr]'))
    el.setAttribute(el.dataset.tAttr, translate(el.getAttribute(el.dataset.tAttr)));
}
for (const el of $$('[data-dots]')) {
  const text = clean(el.textContent);
  el.innerHTML = `<span class="sr">${text}</span><span class="dots" aria-hidden="true">${dotText(text)}</span>`;
}
for (const b of $$('[data-lang]')) {
  const other = lang == 'en' ? 'pt' : 'en';
  b.textContent = other == 'pt' ? 'Português' : 'English';
  b.lang = other;
  b.addEventListener('click', () => setLanguage(other));
}

// ---------- one room at a time ----------
const views = $$('main > section'),
  rooms = $$('.room'),
  links = $$('#bar-nav a'),
  turn = $('#turn'),
  siteTitle = t`The Museum of Computing`;
const nameOf = (room) => ($('h2 .sr', room) ?? $('h2', room)).textContent;

export function go(hash = location.hash) {
  const target = document.getElementById(hash.slice(1)) ?? $('#hall'),
    view = views.find((v) => v.contains(target)) ?? views[0],
    changed = view.hidden;
  for (const v of views) v.hidden = v != view;
  for (const a of links)
    if (a.hash == '#' + view.id) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  // each room has its own cloud of colour behind it
  document.body.style.setProperty('--tint', view.style.getPropertyValue('--tint') || '#24242e');
  const i = rooms.indexOf(view);
  document.title = i < 0 ? siteTitle : `${nameOf(view)} · ${siteTitle}`;
  turn.hidden = i < 0;
  if (i >= 0)
    turn.innerHTML = [rooms[i - 1], rooms[i + 1]]
      .map((r, j) =>
        r
          ? `<a href="#${r.id}"><small>${j ? t`Next room` : t`Previous room`}</small><b>${nameOf(r)}</b></a>`
          : `<a href="#hall"><small>${t`Back to`}</small><b>${t`The entrance`}</b></a>`,
      )
      .join('');
  menu(false);
  if (target == view) {
    if (changed) scrollTo({ top: 0, behavior: 'instant' });
  } else target.scrollIntoView({ behavior: 'instant' });
}
const menuKey = $('#bar-rooms');
function menu(open) {
  menuKey.setAttribute('aria-expanded', open);
}
menuKey.addEventListener('click', () => menu(menuKey.getAttribute('aria-expanded') != 'true'));
addEventListener('click', (e) => {
  if (!e.target.closest('#bar')) menu(false);
});
addEventListener('keydown', (e) => {
  if (e.key == 'Escape') menu(false);
});
addEventListener('hashchange', () => {
  if (location.hash != '#exhibition') go();
});
go();
