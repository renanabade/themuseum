// Enigma I with rotors I, II and III and reflector B, checked against AAAAA → BDZGO.

export const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  toNumbers = (s) => [...s].map((c) => AZ.indexOf(c));
export const ROTORS = [
    'EKMFLGDQVZNTOWYHXUSPAIBRCJ',
    'AJDKSIRUXBLHWTMCQGZNPYFVOE',
    'BDFHJLCPRTXVZNYEIWGAKMUSQO',
  ].map(toNumbers),
  NOTCH = [16, 4, 21],
  MIRROR = toNumbers('YRUHQSLDPXNGOKMIEBFZCWVJAT');
const INVERSE = ROTORS.map((r) => {
  const v = [];
  r.forEach((x, i) => (v[x] = i));
  return v;
});
export const advance = (p) => {
  if (p[1] == NOTCH[1]) {
    p[1] = (p[1] + 1) % 26;
    p[0] = (p[0] + 1) % 26;
  } else if (p[2] == NOTCH[2]) p[1] = (p[1] + 1) % 26;
  p[2] = (p[2] + 1) % 26;
};
export const through = (M, c, p) => (M[(c + p) % 26] - p + 26) % 26;
// the whole journey of a letter: eight stops
export const path = (c, p) => {
  const h = [c];
  for (const r of [2, 1, 0]) h.push((c = through(ROTORS[r], c, p[r])));
  h.push((c = MIRROR[c]));
  for (const r of [0, 1, 2]) h.push((c = through(INVERSE[r], c, p[r])));
  return h;
};
export const encrypt = (text, start) => {
  const p = [...start];
  return [...text]
    .map((l) => {
      advance(p);
      return AZ[path(AZ.indexOf(l), p).at(-1)];
    })
    .join('');
};
