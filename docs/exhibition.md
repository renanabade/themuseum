# The exhibition

## The story

A bone from the Congo kept a count for 20,000 years and lost what was being counted. The visitor picks a number and a thing (7 fish), and every machine in the exhibition does the same small job with them, usually adding one. What changes is the chore the machine takes over from a tired person: remembering the count, remembering the carry, following the steps, trying every key, keeping the list of steps, finding things again, sorting examples nobody could write rules for. Each fix creates the next problem. At the end the visitor's number gets the one thing the bone never had, a label saying what it was.

15 chapters. The times are for the automatic visit at 1×; the ones marked ~ are still to be measured. The visitor works the machines or just watches, and can switch at any time.

| Chapter              | Problem it starts from                           | What gets invented                              | Problem it leaves                                 | What the visitor does                            | Concept                                | Time  |
| -------------------- | ------------------------------------------------ | ----------------------------------------------- | ------------------------------------------------- | ------------------------------------------------ | -------------------------------------- | ----- |
| 1. The bone          | remembering how many                             | one notch per thing                             | the count survives, the subject doesn't           | pick a number and what it counts                 | a mark stands for a thing              | 0:33  |
| 2. The abacus        | a hundred notches must be recounted              | a bead's place sets its value                   | you have to remember to carry                     | fill the rod and make it overflow                | place value, carry                     | 0:36  |
| 3. The wheel         | Pascal's father adds all night                   | a falling arm that carries by itself            | someone still decides the next step               | add ten, tooth by tooth                          | a mechanism that remembers             | 0:39  |
| 4. The cards         | who gives the steps?                             | Jacquard's cards, Babbage's plan, Ada's note    | thousands of ten-position wheels, unbuilt         | punch the cards and weave                        | a program is separate from the machine | 0:45  |
| 5. The kitchen table | ten positions are hard to make                   | on and off: binary, AND, OR, XOR, an adder      | the wiring can only add                           | light the number, close switches, add 1 and 1    | binary, gates, 1 + 1 = 10              | 1:26  |
| 6. The tape          | one machine per job                              | Turing's machine that follows any list          | it's only on paper                                | run one list, then another                       | algorithm, universal machine           | 1:00  |
| 7. Enigma            | orders sent by radio                             | Enigma, then the Bombe                          | a fast machine that does one job                  | turn a wheel, press a key, search                | encryption, brute force with a hint    | 1:31  |
| 8. The cables        | any job, after days of moving cables             | the steps go into memory (Manchester, 1948)     | you need to know which box                        | guess what ADD 6 adds, edit a step               | stored program, address                | 1:13  |
| 9. The pointer       | tubes burn out, then there are billions of boxes | the transistor, addresses kept in boxes         | it only works inside one machine                  | follow the arrows from box to box                | letters as numbers, pointer            | 0:53  |
| 10. Order and stack  | searching without order is slow                  | quicksort, and a stack for the halves that wait | machines still work alone                         | tap the pivot, sort the halves, unwind the stack | divide and conquer, recursion          | ~1:00 |
| 11. The network      | three terminals for three computers              | packets, then links                             | more text and photos than anyone can sort         | send, break a machine                            | packets, a link is a pointer           | 1:07  |
| 12. The algorithm    | the same steps, on faster and faster hardware    | many cores doing one step at the same time      | nobody can write the rule for a face              | double 24 numbers on one core, then in parallel  | serial and parallel                    | ~1:00 |
| 13. The examples     | no rule finds a face                             | weights corrected by mistakes                   | words?                                            | show digits                                      | learning from examples                 | ~1:00 |
| 14. The next word    | the same trick with text                         | attention and a chance for each word            | it gets sums wrong that Pascal's wheels got right | guess the covered word                           | language model                         | 1:00  |
| 15. The label        | the bone never had one                           | the visitor's label                             |                                                   | leave for the rooms or start again               | every form the number took             | 0:15  |

### Planted early, used later

- The carry: abacus, falling arm, AND gate, Turing's list.
- “Whatever we know how to order it to perform” (chapter 4) is the limit that chapter 13 runs into.
- “Someone still had to stand there deciding what to do next” (3) is solved by the cards (4), the tape (6) and memory (8).
- The address (8) becomes the pointer (9) and then the link (10).
- Pascal's wheels come back in chapter 14, doing the sum a language model gets wrong.

## How to write a line

- One idea per line, at most about 110 characters in both languages. Reading time is 1300 ms plus 62 ms per character, so every extra word is paid for.
- Let people see it, then name it. The gate gets its name after the bulb lights.
- A person, a place or a number beats an adjective. If a line would fit any museum, cut it.
- A guess is only worth asking for when the likely mistake teaches something (ADD 6 adds what is in box 6).
- The gesture has to be the idea of the chapter. A button that only moves the page along is `read`, not a gesture.
- Dry humour is welcome. Closing maxims, rhetorical questions, praise for the visitor and loose metaphors are not.
- Portuguese lives in the dictionary and is written to be spoken. It doesn't follow the English word order.
- Never promise which word the model will pick. It draws one every time.

## How a scene is written

- A scene is `{ title, when, room, play }`. The order is the list in `scenes/index.js`.
- `setPieces`, `addPieces` and `move` handle the pieces of light. A piece that stays on stage keeps its glow and opacity, so set `q` and `a` when a name is reused.
- `say` shows a line and waits; with `true` it stays on screen during the interaction. `tell` narrates and gives time to read. `narrate` swaps the line at once, for steps that are already moving.
- `ask(hint, f, next, options)` is the visitor's turn. `next()` returns the next target: the arrow points at it and, in automatic mode, taps it. For an explanation between two taps, use two `ask` calls. `buttons`, `guess` and `run` are built on it.
- Every wait goes through `sleep` or `after`, which obey pause and speed.
- Letters and digits are real text (`label`, `tag`, `drawing`), never only particles.
- Every visible string goes through `t`. The Portuguese dictionary uses the English sentence as its key, with `{0}`, `{1}` for the values.
- The stage is 800 × 500 with 0,0 in the middle. `upright()` tells a phone held upright, where some scenes use a taller layout.

## Simplifications we accept

- Pascal's arm climbs evenly from 0 to 9 on screen. The real one starts climbing at 4.
- The visitor's Enigma has three wheels and a mirror, without the plugboard or the ring settings. Our Bombe tries positions one by one; the real ones tested wiring contradictions.
- The Turing machine adds one with a short table written for this museum.
- The Manchester program is ours. The real machine had no ADD: it [subtracted and negated](https://en.wikipedia.org/wiki/Manchester_Baby), and sums took four instructions.
- The perceptron looks at 15 squares; Rosenblatt's 1958 demonstration told left-marked cards from right-marked ones. Its starting weights look random but are fixed, so that every digit takes a reasonable time to learn.
- The language model has a few thousand weights and only knows the sentences it was trained on.

## Sources

1. The bone: [Ishango bone](https://en.wikipedia.org/wiki/Ishango_bone), [the middle column](https://arxiv.org/pdf/1204.1019)
2. The abacus: [Roman abacus](https://en.wikipedia.org/wiki/Roman_abacus)
3. The wheel: [Pascaline](https://en.wikipedia.org/wiki/Pascaline), [Pascal's father in Rouen](https://chalkdustmagazine.com/biographies/roots-blaise-pascal)
4. The cards: [Jacquard](https://en.wikipedia.org/wiki/Joseph_Marie_Jacquard), [Ada Lovelace's notes](https://www.fourmilab.ch/babbage/sketch.html), [Analytical Engine](https://en.wikipedia.org/wiki/Analytical_engine)
5. The kitchen table: [George Stibitz](https://history.computer.org/pioneers/stibitz.html), [Model K](<https://en.wikipedia.org/wiki/Model_K_(calculator)>)
6. The tape: [Alan Turing](https://plato.stanford.edu/entries/turing/), [history of computing](https://plato.stanford.edu/entries/computing-history/), [“computer” as a job](https://www.nature.com/articles/482459a)
7. Enigma: [cryptanalysis and cribs](https://en.wikipedia.org/wiki/Cryptanalysis_of_the_Enigma), [the Bombe](https://en.wikipedia.org/wiki/Bombe), [17,576 positions](https://mathworld.wolfram.com/EnigmaMachine.html), [the Polish work](https://www.gchq.gov.uk/information/the-pyry-forest-meeting), [the Bombes and the Wrens](https://www.bcs.org/articles-opinion-and-research/3-bletchley-park-and-the-outstations/)
8. The cables: [the ENIAC programmers](https://spectrum.ieee.org/untold-history-of-ai-invisible-woman-programmed-americas-first-electronic-computer), [the dinner](https://penntoday.upenn.edu/news/eniacs-anniversary-nod-its-female-computers), [days to set up](https://www.computerhistory.org/revolution/birth-of-the-computer/4/78), [Manchester, 1948](https://www.manchester.ac.uk/about/news/how-a-70-year-old-baby-changed-the-face-of-modern-computing/)
9. The pointer: [ENIAC's tubes](https://en.wikipedia.org/wiki/ENIAC), [the first transistor](https://www.computerhistory.org/siliconengine/invention-of-the-point-contact-transistor/), [transistor counts](https://en.wikipedia.org/wiki/Transistor_count)
10. Order and stack: [quicksort](https://en.wikipedia.org/wiki/Quicksort), [the call stack](https://en.wikipedia.org/wiki/Call_stack)
11. The network: [LOGIN and LO](https://www.npr.org/2009/10/29/114280698/lo-and-behold-a-communication-revolution), [ARPANET](https://en.wikipedia.org/wiki/ARPANET), [the 1989 proposal](https://www.w3.org/History/1989/proposal.html), [“Vague but exciting”](https://info.cern.ch/Proposal.html)
12. The algorithm: [microprocessors](https://en.wikipedia.org/wiki/Microprocessor), [computing on graphics chips](https://en.wikipedia.org/wiki/General-purpose_computing_on_graphics_processing_units)
13. The examples: [Rosenblatt's perceptron](https://news.cornell.edu/node/313946), [what the Times printed](https://en.wikipedia.org/wiki/Perceptron), [AlexNet](https://en.wikipedia.org/wiki/AlexNet)
14. The next word: [GPT-3, section 3.9.1](https://arxiv.org/abs/2005.14165)

## Using it

The exhibition was checked against [Nielsen's ten usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/). These are the rules that came out of it:

- **Show where people are.** The bar names the chapter, and a row of lights shows how far along it is. The site never says how many chapters there are or how long they take: a number up front makes the visit sound like homework. Pausing, changing the mode or a sound the browser blocks all leave a message.
- **Let them go back.** Any chapter can be restarted, skipped or picked from the list, and leaving keeps the place.
- **One look for one meaning.** A frame of particles is a button. Red is what is in action now. Nothing else is red.
- **Names, not memory.** Chapters show their names, and the keyboard shortcuts are written in the list of chapters. Whoever uses the keyboard also sees them once, at the start (`keyboard.js`).
- **Black is black.** The colour of a chapter only shows in a few wisps and the glow stays close to the pieces. A veil over everything looks like the backlight of a cheap monitor.
- **Ask in the middle.** The piece, the sentence and the button share one centre line, so the eye and the hand travel little.
