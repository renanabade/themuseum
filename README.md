# The Museum of Computing

A museum of computing where the machines work. They run in your browser and you can use all of them.

**[themuseum.dev](https://themuseum.dev)** · English and Portuguese

![The entrance: the name of the museum written in light](docs/images/entrance.jpg)

It opens with an exhibition made of light. You pick a number and something to count, say 7 fish, and that count travels through 20,000 years: a notched bone, an abacus, Pascal's wheels, punched cards, a logic gate on a kitchen table, Turing's tape, Enigma, the first program kept in memory, the network and a language model. It takes about 12 minutes. You can work the machines yourself or just watch.

| ![A circuit with two switches, a lit bulb and the name AND](docs/images/gate.jpg) | ![The rotors of Enigma sending a letter back through the wires](docs/images/enigma.jpg) |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |

Then come the rooms, where every machine is the real thing in small:

| Room           | What you can do there                                                                           |
| -------------- | ----------------------------------------------------------------------------------------------- |
| Abacus         | Add and subtract, and see every carry                                                           |
| Logic gates    | Flip the inputs of five gates and add with a 4-bit adder                                        |
| Turing machine | Run five programs on the tape, or follow one step by step                                       |
| Enigma         | Encrypt a message, follow the current through the rotors, and break it like the Bombe did       |
| Memory         | Watch sorting, searching, linked lists, trees, stacks and recursion move data around in memory  |
| Language model | Open a tiny Transformer and see the attention, the odds and the draw behind each word it writes |

## Run it

You need [Node](https://nodejs.org) 22 or newer.

```sh
npm install
npm run dev      # http://localhost:8124
npm test         # checks the machines and the translation
npm run lint
npm run build    # writes the site to dist/
```

The result is a folder of static files. Any host will do, in any subfolder. `npm run deploy` tests, builds and publishes to Cloudflare with the settings in `wrangler.jsonc`.

## Find your way

| Folder            | What is in it                                                                                                                        |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `src/machines/`   | The machines as plain functions, with nothing about the screen. This is what tests cover                                             |
| `src/rooms/`      | One file per room: drawing and controls                                                                                              |
| `src/exhibition/` | The exhibition. `scenes/` has one file per chapter                                                                                   |
| `src/ui/`         | What the rooms share: the step player, the dot-matrix lettering, the punched cards, the frames of light                              |
| `src/i18n/`       | The translation. Everything is written in English, and `pt/` holds the Portuguese                                                    |
| `src/styles/`     | One stylesheet for the museum and one for the exhibition                                                                             |
| `tools/`          | Training the language model, taking the pictures, listing the licences                                                               |
| `docs/`           | [The exhibition](docs/exhibition.md): story, sources, how to write a scene. [The particles](docs/particles.md): how the engine works |

The site opens in Portuguese for browsers set to Portuguese and in English for the rest. The button at the top changes it and remembers the choice.

It is plain JavaScript with [Vite](https://vite.dev). [three.js](https://threejs.org) draws the particles, and it only loads with the exhibition. Without WebGL, or for people who ask for less motion, a lighter 2D engine takes over.

## Join in

Corrections of facts are as welcome as code. [CONTRIBUTING.md](CONTRIBUTING.md) shows how to add a translation, a chapter or a room.

## Licences

The code is under the [MIT licence](LICENSE). The photographs come from Wikimedia Commons and the space recordings from NASA, each under its own terms, listed in [licenses.txt](public/licenses.txt).
