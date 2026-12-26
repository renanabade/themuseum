// Turing machine: a program is nothing but a table of rules.
import { t, translate } from '../i18n/index.js';
import { plural } from '../ui/text.js';

const BITS = { re: /^[01]{1,12}$/, hint: t`Use only 0 and 1.` };
// rule: 'state,symbol': [write, move, next]. move: 1 right, -1 left, 0 stay.
// State names stay in English here and are translated only on screen.
export const PROGRAMS = [
  {
    ...BITS,
    n: t`Add 1 in binary`,
    in: '1011',
    start: 'go to end',
    r: {
      'go to end,0': ['0', 1, 'go to end'],
      'go to end,1': ['1', 1, 'go to end'],
      'go to end,_': ['_', -1, 'add'],
      'add,1': ['0', -1, 'add'],
      'add,0': ['1', 0, 'done'],
      'add,_': ['1', 0, 'done'],
    },
    end: (s) => t`Read the tape: <b>${s}</b>. That is the abacus carry again, written down as rules.`,
  },
  {
    ...BITS,
    n: t`Flip the bits`,
    in: '110100',
    start: 'flip',
    r: {
      'flip,0': ['1', 1, 'flip'],
      'flip,1': ['0', 1, 'flip'],
      'flip,_': ['_', 0, 'done'],
    },
    end: (s) => t`Final tape: <b>${s}</b>. One state and three rules did it.`,
  },
  {
    n: t`Add tally marks`,
    in: '111+11',
    re: /^1+\+1+$/,
    hint: t`Put marks on both sides, like 111+11.`,
    start: 'join',
    r: {
      'join,1': ['1', 1, 'join'],
      'join,+': ['1', 1, 'join'],
      'join,_': ['_', -1, 'erase'],
      'erase,1': ['_', 0, 'done'],
    },
    end: (s) =>
      t`<b>${plural(s.length, t`mark`, t`marks`)}</b> left. The machine turned the + into a mark and erased the last one.`,
  },
  {
    ...BITS,
    n: t`Is it a palindrome?`,
    in: '10101',
    start: 'look',
    r: {
      'look,0': ['_', 1, 'carry 0'],
      'look,1': ['_', 1, 'carry 1'],
      'look,_': ['_', 0, 'yes'],
      'carry 0,0': ['0', 1, 'carry 0'],
      'carry 0,1': ['1', 1, 'carry 0'],
      'carry 0,_': ['_', -1, 'check 0'],
      'carry 1,0': ['0', 1, 'carry 1'],
      'carry 1,1': ['1', 1, 'carry 1'],
      'carry 1,_': ['_', -1, 'check 1'],
      'check 0,0': ['_', -1, 'go back'],
      'check 0,1': ['1', 0, 'no'],
      'check 0,_': ['_', 0, 'yes'],
      'check 1,1': ['_', -1, 'go back'],
      'check 1,0': ['0', 0, 'no'],
      'check 1,_': ['_', 0, 'yes'],
      'go back,0': ['0', -1, 'go back'],
      'go back,1': ['1', -1, 'go back'],
      'go back,_': ['_', 1, 'look'],
    },
    end: (s, e) =>
      e == 'yes'
        ? t`<b>Yes</b>, a palindrome. Both ends matched every time.`
        : t`<b>No</b>, the two ends did not match.`,
  },
  {
    n: t`Busy beaver`,
    in: '',
    re: /^$/,
    hint: t`This program starts on an empty tape.`,
    start: 'A',
    r: {
      'A,_': ['1', 1, 'B'],
      'A,1': ['1', 1, 'done'],
      'B,_': ['_', 1, 'C'],
      'B,1': ['1', 1, 'B'],
      'C,_': ['1', -1, 'C'],
      'C,1': ['1', -1, 'A'],
    },
    end: (s) =>
      t`It stopped with <b>${s.replace(/[^1]/g, '').length} ones</b> on the tape. No 3-state machine can leave more than 6 and still stop. For 5 states, the proof of the record only came in 2024.`,
  },
];
export const symbolName = (s) => (s == '_' ? t`blank` : s);
export const stateName = (e) => (e.length > 1 ? translate(e) : e);
export function steps(p, input) {
  const tape = {},
    S = [];
  let pos = 0,
    e = p.start,
    changed = null;
  [...input].forEach((c, i) => (tape[i] = c));
  for (let n = 0; n < 400; n++) {
    const s = tape[pos] ?? '_',
      k = e + ',' + s,
      r = p.r[k];
    if (!r) {
      const u = Object.keys(tape)
        .map(Number)
        .sort((a, b) => a - b)
        .map((i) => tape[i])
        .join('')
        .replace(/_/g, '');
      S.push({ t: { ...tape }, pos, e, k: '', changed, say: p.end(u, e) });
      S.tape = u;
      return S;
    }
    const writes = r[0] == s ? t`leave it` : r[0] == '_' ? t`erase it` : t`write ${r[0]}`,
      moves = r[1] == 0 ? t`stay put` : r[1] > 0 ? t`step right` : t`step left`,
      turns = r[2] == e ? t`keep the same state` : t`change to <b>${stateName(r[2])}</b>`;
    S.push({
      t: { ...tape },
      pos,
      e,
      k,
      changed,
      say: t`In state <b>${stateName(e)}</b>, the head reads <b>${symbolName(s)}</b>. The rule says ${writes}, ${moves} and ${turns}.`,
    });
    changed = r[0] != s ? pos : null;
    tape[pos] = r[0];
    pos += r[1];
    e = r[2];
  }
  return S;
}
export const machine = (i, e) => steps(PROGRAMS[i], e);
