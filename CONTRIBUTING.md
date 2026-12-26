# Contributing

Everything in this repository is in English: code, comments, commits, issues. Other languages live only in `src/i18n/`.

Before you send a pull request, run `npm test` and `npm run lint`. For anything bigger than a fix, open an issue first so nobody works twice.

## Correct a fact

Send a link to the source with the correction. The sources of the exhibition are at the end of [docs/exhibition.md](docs/exhibition.md).

## Translate

Sentences are written in English inside ``t`…` `` in the code, or inside elements marked `data-t` in `index.html`. The dictionary takes the English sentence to its translation:

```js
'{0} fish': '{0} peixes',
```

`{0}`, `{1}` are the values, and they can change order. A test fails when a sentence has no translation, so a new sentence needs its Portuguese in the same pull request. If you don't speak Portuguese, say so and someone will add it.

Portuguese is the only translation today. To add another language, copy `src/i18n/pt/`, load it in `src/i18n/index.js`, and give the language model something to read in `tools/corpus/`. Then run `npm run train -- xx` to teach it.

## Add a chapter to the exhibition

```js
import { t } from '../../i18n/index.js';
import { shape } from '../particles.js';
import { ball } from '../strokes.js';
import { buttons, say } from '../script.js';

export default {
  title: t`My chapter`,
  when: t`1950`,
  room: '#abacus', // where “See it up close” leads
  async play() {
    shape((c) => ball(c, 0, 0, 80)); // draw on an 800 × 500 stage with 0,0 in the middle
    await say(t`A sentence that shows up, waits to be read and leaves.`);
    await buttons([[t`Go on`, true]]);
  },
};
```

Add it to `src/exhibition/scenes/index.js` and give it a mood in `src/exhibition/sound.js`. [docs/exhibition.md](docs/exhibition.md) explains the vocabulary and how we write a line.

To move fast while working on a scene, use the browser console in development: `__show.play(4)` starts the fifth chapter and `__show.setSpeed(8)` hurries it up.

## Add a room

1. Write the machine in `src/machines/` as functions that return a list of steps, each one with the whole state. Test it.
2. Write the room in `src/rooms/`. `Player` plays the steps, forwards and backwards.
3. Add its section to `index.html` and import it in `src/main.js`.

## Check on a phone

Plenty of visitors come on a phone. Look at your change at 360 × 640, 390 × 844, 844 × 390 and 1440 × 900 before sending it. Interface text never goes below 12 px, and targets for fingers are at least 44 px.
