import { expect, test } from 'vitest';
import * as abacus from '../src/machines/abacus.js';
import * as adder from '../src/machines/adder.js';
import * as algorithms from '../src/machines/algorithms.js';
import { AZ, advance, encrypt, path } from '../src/machines/enigma.js';
import { M, V, think } from '../src/machines/llm.js';
import { WIRES, route, send } from '../src/machines/network.js';
import { machine } from '../src/machines/turing.js';

const below = (n) => Math.floor(Math.random() * n);

test('the abacus adds and subtracts, and every rod stays between 0 and 9', () => {
  for (let i = 0; i < 3000; i++) {
    const [b, a] = [below(1e5), below(1e5)].sort((x, y) => x - y);
    const sum = abacus.steps(a, b, '+');
    expect(abacus.total(sum.at(-1).D)).toBe(a + b);
    expect(sum.every((p) => p.D.every((d) => d >= 0 && d <= 9))).toBe(true);
    expect(abacus.total(abacus.steps(a, b, '-').at(-1).D)).toBe(a - b);
  }
});

test('the 4-bit adder gets all 256 sums right', () => {
  const bits = (n) => [0, 1, 2, 3].map((i) => (n >> i) & 1);
  for (let a = 0; a < 16; a++)
    for (let b = 0; b < 16; b++) expect(adder.toNumber(adder.steps(bits(a), bits(b)).at(-1).R)).toBe(a + b);
});

test('the Turing machine programs', () => {
  for (let n = 0; n < 300; n++) {
    const s = n.toString(2);
    expect(parseInt(machine(0, s).tape, 2)).toBe(n + 1);
    expect(machine(3, s).at(-1).e).toBe(s === [...s].reverse().join('') ? 'yes' : 'no');
  }
  expect(machine(1, '110100').tape).toBe('001011');
  expect(machine(2, '111+11').tape).toBe('11111');
  // the 3-state busy beaver: six ones in 14 steps
  expect(machine(4, '').length - 1).toBe(14);
  expect(machine(4, '').tape).toBe('111111');
});

test('Enigma matches the known vector, reads its own code and never repeats a letter', () => {
  const text = 'THEMUSEUMOFCOMPUTING';
  expect(encrypt('AAAAA', [0, 0, 0])).toBe('BDZGO');
  for (let i = 0; i < 200; i++) {
    const start = [below(26), below(26), below(26)],
      code = encrypt(text, start);
    expect(encrypt(code, start)).toBe(text);
    expect([...code].some((l, j) => l === text[j])).toBe(false);
  }
});

test('the path drawn on screen ends in the encrypted letter', () => {
  for (const word of ['LIGHT', 'SEA', 'ECHO'])
    for (let n = 1; n < 10; n++) {
      const p = [n, n, n],
        out = [...word].map((l) => {
          advance(p);
          const stops = path(AZ.indexOf(l), p);
          expect(stops).toHaveLength(8);
          return AZ[stops[7]];
        });
      expect(out.join('')).toBe(encrypt(word, [n, n, n]));
    }
});

test('sorting and searching', () => {
  for (let i = 0; i < 300; i++) {
    const v = Array.from({ length: 2 + below(9) }, () => 1 + below(99)),
      sorted = [...v].sort((a, b) => a - b);
    for (const f of ['bubble', 'insertion', 'quick'])
      expect(
        algorithms[f](v)
          .at(-1)
          .a.map((x) => x.v),
      ).toEqual(sorted);
    expect(algorithms.binarySearch(v, v[0]).at(-1).say).toMatch('Found');
    expect(algorithms.binarySearch(v, 100).at(-1).say).toMatch('is not in the list');
    expect(algorithms.tree(v, v[0]).at(-1).say).toMatch(/found/i);
  }
});

test('the linked list rewires its pointers', () => {
  const read = (steps) => {
    const { P, node } = steps.at(-1),
      out = [];
    for (let p = P.head; p !== null; p = node[p].p) out.push(node[p].v);
    return out;
  };
  expect(read(algorithms.linkedList('reverse', [7, 3, 9, 4]))).toEqual([4, 9, 3, 7]);
  expect(read(algorithms.linkedList('insert', [7, 3, 9, 4], 5))).toEqual([5, 7, 3, 9, 4]);
  expect(read(algorithms.linkedList('remove', [7, 3, 9, 4], 7))).toEqual([3, 9, 4]);
  expect(read(algorithms.linkedList('remove', [7, 3, 9, 4], 4))).toEqual([7, 3, 9]);
});

test('the language model looks at “cat” and predicts “roof”', () => {
  const r = think('the cat sleeps on the'.split(' '));
  expect(r.a.reduce((s, x) => s + x)).toBeCloseTo(1);
  expect(r.a.indexOf(Math.max(...r.a))).toBe(1);
  expect(r.l).toHaveLength(V);
  expect(M.vocab[r.l.indexOf(Math.max(...r.l))]).toBe('roof');
});

test('any machine in the middle of the network can fail and the message arrives', () => {
  expect(route()).toHaveLength(4);
  for (const n of 'bcdef')
    for (const p of send(3, new Set([n]))) {
      expect(p[0] + p.at(-1)).toBe('ag');
      expect(p).not.toContain(n);
      for (let i = 1; i < p.length; i++)
        expect(WIRES.some((w) => w.includes(p[i]) && w.includes(p[i - 1]))).toBe(true);
    }
  expect(new Set(send(3).map(String)).size).toBeGreaterThan(1);
});
