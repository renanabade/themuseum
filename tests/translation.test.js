import { expect, test } from 'vitest';
import pt from '../src/i18n/pt/index.js';
import { keysIn } from './keys.js';

const keys = new Set([...keysIn('index.html'), ...keysIn('src/**/*.js')]);
const slots = (s) => [...new Set(s.match(/\{\d\}/g))].sort().join();

test('finds the sentences of the site', () => expect(keys.size).toBeGreaterThan(500));

test('every sentence has a Portuguese translation', () => {
  expect([...keys].filter((k) => !(k in pt))).toEqual([]);
});

test('translations use the same values as the original', () => {
  expect(Object.keys(pt).filter((k) => slots(pt[k]) != slots(k))).toEqual([]);
});
