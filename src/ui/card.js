// The IBM 029 card code (1964): each column is one character, up to three holes.
// Rows from top to bottom: 12, 11, 0, 1 … 9.
export const ROWS = [12, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const CODE = { ' ': [] };
[...'0123456789'].forEach((c, i) => (CODE[c] = [i]));
[...'ABCDEFGHI'].forEach((c, i) => (CODE[c] = [12, i + 1]));
[...'JKLMNOPQR'].forEach((c, i) => (CODE[c] = [11, i + 1]));
[...'STUVWXYZ'].forEach((c, i) => (CODE[c] = [0, i + 2]));
Object.assign(CODE, {
  '&': [12],
  '-': [11],
  '/': [0, 1],
  '.': [12, 3, 8],
  '(': [12, 5, 8],
  '+': [12, 6, 8],
  '!': [11, 2, 8],
  $: [11, 3, 8],
  '*': [11, 4, 8],
  ')': [11, 5, 8],
  ';': [11, 6, 8],
  ',': [0, 3, 8],
  '%': [0, 4, 8],
  _: [0, 5, 8],
  '>': [0, 6, 8],
  '?': [0, 7, 8],
  ':': [2, 8],
  '#': [3, 8],
  '@': [4, 8],
  "'": [5, 8],
  '=': [6, 8],
  '"': [7, 8],
});
// a card has no accents and no lower case
export const plain = (text) =>
  [
    ...text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase(),
  ]
    .filter((c) => c in CODE)
    .join('');
export const punches = (c) => CODE[c] ?? [];

// a strip of card as SVG: only the holes, one column per character
export function strip(text, cols) {
  const s = plain(text).slice(0, cols);
  let d = '';
  [...s].forEach((c, x) => {
    for (const r of punches(c)) d += `M${(x + cols - s.length) * 14} ${ROWS.indexOf(r) * 9}h8v6h-8z`;
  });
  return `<svg aria-hidden="true" viewBox="0 0 ${cols * 14 - 6} 105"><path d="${d}"/></svg>`;
}
