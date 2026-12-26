import { escapeHtml } from './dom.js';

// A row of keys where one stays down. Returns a function that presses one.
export function Picker(host, items, onPick) {
  host.innerHTML = items
    .map((x, i) => `<button type="button" data-i="${i}">${escapeHtml(x)}</button>`)
    .join('');
  const set = (i) => {
    [...host.children].forEach((b, j) => b.setAttribute('aria-pressed', j == i));
    onPick(i);
  };
  host.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) set(+b.dataset.i);
  });
  return set;
}
