// Soroban arithmetic: every step is one rod changing.
import { t, num } from '../i18n/index.js';
import { plural } from '../ui/text.js';

export const N = 6,
  PLACES = [t`ones`, t`tens`, t`hundreds`, t`thousands`, t`ten-thousands`, t`hundred-thousands`];
export const total = (D) => D.reduce((s, d, i) => s + d * 10 ** i, 0),
  show = num;
// describes, as finger moves, how a rod goes from v to w
export const gesture = (v, w) => {
  const a = v >= 5,
    b = w >= 5,
    n = (w % 5) - (v % 5),
    g = [];
  if (!a && b) g.push(t`bring down the 5 bead`);
  if (a && !b) g.push(t`push back the 5 bead`);
  if (n > 0) g.push(t`raise ${plural(n, t`bead`, t`beads`)}`);
  if (n < 0) g.push(t`lower ${plural(-n, t`bead`, t`beads`)}`);
  return g.join(t` and `);
};
export function steps(a, b, op) {
  const D = Array(N).fill(0),
    S = [],
    push = (say, c, from) => S.push({ D: [...D], say, c, from });
  String(a)
    .split('')
    .reverse()
    .forEach((d, i) => (D[i] = +d));
  push(
    op == '+'
      ? t`The abacus reads <b>${show(a)}</b>. Now add ${show(b)}, one rod at a time.`
      : t`The abacus reads <b>${show(a)}</b>. Now take away ${show(b)}, one rod at a time.`,
    -1,
  );
  const plus = (c, d, carried) => {
    const v = D[c];
    if (v + d < 10) {
      D[c] += d;
      const g = gesture(v, D[c]);
      push(
        carried
          ? t`<b>Carry the 1.</b> ${d} more on the ${PLACES[c]}: ${g}.`
          : t`${d} more on the ${PLACES[c]}: ${g}.`,
        c,
        v,
      );
    } else {
      const k = 10 - d;
      D[c] -= k;
      push(
        t`${d} more on the ${PLACES[c]} won't fit: ${v} + ${d} goes past 9. So take ${k} off here (${gesture(v, D[c])}) and put 1 on the next rod, because ${d} = 10 − ${k}.`,
        c,
        v,
      );
      plus(c + 1, 1, true);
    }
  };
  const minus = (c, d, borrowed) => {
    const v = D[c];
    if (v >= d) {
      D[c] -= d;
      const g = gesture(v, D[c]);
      push(
        borrowed ? t`<b>Borrow 1.</b> ${d} off the ${PLACES[c]}: ${g}.` : t`${d} off the ${PLACES[c]}: ${g}.`,
        c,
        v,
      );
    } else {
      minus(c + 1, 1, true);
      const k = 10 - d;
      D[c] += k;
      push(
        t`With 10 borrowed, taking ${d} off the ${PLACES[c]} is the same as adding ${k}: ${gesture(v, D[c])}.`,
        c,
        v,
      );
    }
  };
  const s = String(b);
  for (let i = 0; i < s.length; i++) {
    const d = +s[i];
    if (d) (op == '+' ? plus : minus)(s.length - 1 - i, d);
  }
  push(t`Read the rods: ${show(a)} ${op == '+' ? '+' : '−'} ${show(b)} = <b>${show(total(D))}</b>.`, -2);
  return S;
}
