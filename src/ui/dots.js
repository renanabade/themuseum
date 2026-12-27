// The museum's own lettering: a 5×7 dot matrix, like the one a keypunch printed
// along the top edge of a card. Titles are drawn with it, one dot per hole.
const ROWS = {
  A: '0e11111f111111',
  B: '1e11111e11111e',
  C: '0e11101010110e',
  D: '1e11111111111e',
  E: '1f10101e10101f',
  F: '1f10101e101010',
  G: '0e11101711110f',
  H: '1111111f111111',
  I: '0e04040404040e',
  J: '0702020202120c',
  K: '11121418141211',
  L: '1010101010101f',
  M: '111b1515111111',
  N: '11111915131111',
  O: '0e11111111110e',
  P: '1e11111e101010',
  Q: '0e11111115120d',
  R: '1e11111e141211',
  S: '0f10100e01011e',
  T: '1f040404040404',
  U: '1111111111110e',
  V: '11111111110a04',
  W: '1111111515150a',
  X: '11110a040a1111',
  Y: '11110a04040404',
  Z: '1f01020408101f',
  0: '0e11111111110e',
  1: '040c040404040e',
  2: '0e11010204081f',
  3: '1f02040201110e',
  4: '02060a121f0202',
  5: '1f101e0101110e',
  6: '0608101e11110e',
  7: '1f010204080808',
  8: '0e11110e11110e',
  9: '0e11110f01020c',
  '.': '00000000000c0c',
  ',': '000000000c0408',
  '-': '0000001f000000',
  '+': '0004041f040400',
  '=': '00001f001f0000',
  "'": '0c040800000000',
  ':': '000c0c000c0c00',
  '?': '0e110102040004',
  '!': '04040404040004',
  '&': '0c12140815120d',
  '/': '00010204081000',
};
// combining accents: two rows above the letter; the cedilla goes below
const MARKS = { '\u0301': '0204', '\u0300': '0804', '\u0303': '0d16', '\u0302': '040a', '\u0327': 'c' };
const bits = (hex, y) =>
  hex
    .match(/../g)
    .flatMap((h, r) =>
      [0, 1, 2, 3, 4].filter((c) => (parseInt(h, 16) >> (4 - c)) & 1).map((c) => [c, y + r]),
    );

// [column, row] of every dot; row 0 is the top of the capitals
export function dotsOf(text) {
  const out = [];
  let x = 0;
  for (const c of text.toUpperCase().normalize('NFD')) {
    if (c in MARKS) {
      const m =
        MARKS[c] == 'c'
          ? [
              [2, 7],
              [1, 8],
            ]
          : bits(MARKS[c], -3);
      out.push(...m.map(([a, b]) => [x - 6 + a, b]));
      continue;
    }
    if (ROWS[c]) out.push(...bits(ROWS[c], 0).map(([a, b]) => [x + a, b]));
    x += c == ' ' ? 4 : 6;
  }
  return { dots: out, width: Math.max(1, x - 1) };
}
const R = 0.44;
const circle = (x, y) => `M${(x - R).toFixed(2)} ${y}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0`;
// the words as an SVG that scales with the font size: seven dots tall per line
export function dotText(text) {
  return text
    .split(' ')
    .map((word) => {
      const { dots, width } = dotsOf(word),
        up = dots.some(([, y]) => y < 0) ? 3 : 0, // rows for the accents
        down = dots.some(([, y]) => y > 6) ? 2 : 0, // and for the cedilla
        top = -0.5 - up,
        h = 7 + up + down;
      return `<svg aria-hidden="true" viewBox="-.5 ${top} ${width} ${h}" style="--w:${width};--h:${h};--up:${up};--down:${down}"><path d="${dots.map(([x, y]) => circle(x, y)).join('')}"/></svg>`;
    })
    .join('');
}
