// What the visitor chose. Everything in the exhibition grows from these values.
import { encrypt, toNumbers } from '../machines/enigma.js';
import { t } from '../i18n/index.js';

// Enigma has no digits, so the number goes out spelled in letters (A to Z only)
const SPELLED = [t`ONE`, t`TWO`, t`THREE`, t`FOUR`, t`FIVE`, t`SIX`, t`SEVEN`, t`EIGHT`, t`NINE`];
// What is being counted. `start` has to be a sentence opening the mini language model knows.
export const THINGS = [
  {
    button: t`fish`,
    count: (n) => (n == 1 ? t`1 fish` : t`${n} fish`),
    letters: t`FISH`,
    single: t`ONEFISH`,
    start: t`the fish`,
    unseen: t`It wrote that without ever having seen a fish.`,
    ending: t`If someone digs this up in 20,000 years, at least it says fish.`,
  },
  {
    button: t`cats`,
    count: (n) => (n == 1 ? t`1 cat` : t`${n} cats`),
    letters: t`CATS`,
    single: t`ONECAT`,
    start: t`the cat`,
    unseen: t`It wrote that without ever having seen a cat.`,
    ending: t`If someone digs this up in 20,000 years, at least it says cats.`,
  },
  {
    button: t`birds`,
    count: (n) => (n == 1 ? t`1 bird` : t`${n} birds`),
    letters: t`BIRDS`,
    single: t`ONEBIRD`,
    start: t`the bird`,
    unseen: t`It wrote that without ever having seen a bird.`,
    ending: t`If someone digs this up in 20,000 years, at least it says birds.`,
  },
];

export const S = {
  n: 7, // the number
  what: 0, // index in THINGS
  sentence: '', // what the language model wrote
};
// automatic: the visit moves on its own, without asking for taps
export const V = { auto: false };

export const thing = () => THINGS[S.what],
  amount = () => thing().count(S.n), // “7 fish”
  // FISH. The singular is whatever follows ONE in ONEFISH
  word = () => (S.n == 1 ? thing().single.slice(SPELLED[0].length) : thing().letters),
  // SEVENFISH, the message for Enigma
  message = () => (S.n == 1 ? thing().single : SPELLED[S.n - 1] + thing().letters),
  binary = (n = S.n) => n.toString(2).padStart(4, '0'),
  // the start position is simply the first three letters of the message
  startKey = () => toNumbers(message().slice(0, 3)),
  secret = () => encrypt(message(), startKey());
