// The ten digits on a 3 by 5 card, and a perceptron that learns to spot one of them.
export const DIGITS = [
  '111101101101111',
  '010110010010111',
  '111001111100111',
  '111001111001111',
  '101101111001001',
  '111100111001111',
  '111100111101111',
  '111001010010010',
  '111101111101111',
  '111101111001111',
].map((s) => [...s].map(Number));

// One weight per square and nothing else: it says “that is my digit” when the weights
// under the lit squares add up to more than zero. These starting values were drawn at random.
const START = [1, 0, 0, 3, -2, 2, -1, 2, 0, 2, -3, 2, 3, 1, -3];
export function learn(n) {
  let w = [...START];
  const seen = [],
    order = [n, ...DIGITS.keys()].filter((v, i) => !i || v != n);
  for (let perfect = false; !perfect && seen.length < 400;) {
    perfect = true;
    for (const digit of order) {
      const sum = DIGITS[digit].reduce((s, lit, i) => s + lit * w[i], 0),
        wrong = sum > 0 != (digit == n),
        before = w;
      if (wrong) {
        perfect = false;
        w = w.map((v, i) => v + DIGITS[digit][i] * (digit == n ? 1 : -1));
      }
      seen.push({ digit, sum, wrong, before, w });
    }
  }
  return seen;
}
