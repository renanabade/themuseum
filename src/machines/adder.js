// 4-bit adder, one full adder per column. Index 0 is the ones column.
import { t } from '../i18n/index.js';

export const toNumber = (x) => x.reduce((s, b, i) => s + (b << i), 0);
export function steps(A, B) {
  const S = [],
    R = [],
    C = [0];
  S.push({
    c: -1,
    f: 0,
    R: [],
    C: [0],
    say: t`${toNumber(A)} + ${toNumber(B)} in binary. Start at the 1s column, with nothing coming in from the right.`,
  });
  for (let i = 0; i < 4; i++) {
    const a = A[i],
      b = B[i],
      k = C[i],
      p = a ^ b,
      s = p ^ k,
      o = (a & b) | (p & k),
      x = { a, b, k, p, s, o, g1: p & k, g2: a & b, c: i };
    S.push({
      ...x,
      f: 1,
      R: [...R],
      C: [...C],
      say: k
        ? t`The ${1 << i}s column gets A = ${a}, B = ${b} and <b>the carry from the last column</b>.`
        : t`The ${1 << i}s column gets A = ${a}, B = ${b} and <b>no carry</b>.`,
    });
    S.push({
      ...x,
      f: 2,
      R: [...R],
      C: [...C],
      say:
        a == b
          ? t`The first XOR compares A and B: same, so 0. The bottom AND checks if both are 1: ${a & b}.`
          : t`The first XOR compares A and B: different, so 1. The bottom AND checks if both are 1: ${a & b}.`,
    });
    R[i] = s;
    C[i + 1] = o;
    S.push({
      ...x,
      f: 3,
      R: [...R],
      C: [...C],
      say: o
        ? t`This column gives <b>${s}</b> and <b>carries 1</b>. (${a} + ${b} + ${k} = ${a + b + k}, which is ${o}${s} in binary.)`
        : t`This column gives <b>${s}</b>, nothing to carry. (${a} + ${b} + ${k} = ${a + b + k}, which is ${o}${s} in binary.)`,
    });
  }
  R[4] = C[4];
  S.push({
    c: 4,
    f: 0,
    R: [...R],
    C: [...C],
    say: t`${[...R].reverse().join('')} in binary is <b>${toNumber(R)}</b>. Your processor does the same kind of sum with 64 columns.`,
  });
  return S;
}
