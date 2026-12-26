// What the English model reads: subject → continuations, with how often each one comes up.
export default {
  openings: ['', '', '', 'today ', 'at night '],
  subjects: {
    'the cat': {
      'sleeps on the roof': 4,
      'sleeps on the sofa': 2,
      'drinks the milk': 3,
      'chases the mouse': 3,
    },
    'the fish': { 'swims in the river': 4, 'swims in the tank': 2, 'sleeps in the river': 1 },
    'the bird': { 'flies in the sky': 4, 'sleeps in the nest': 3, 'sings in the garden': 2 },
    'the bee': { 'flies in the garden': 4, 'sleeps in the nest': 1 },
    'the girl': { 'reads a book': 4, 'eats a cake': 3, 'sleeps on the sofa': 2, 'sings a song': 2 },
    'the programmer': { 'writes a program': 5, 'reads a book': 2, 'eats a cake': 1 },
    'the computer': { 'runs a program': 5, 'plays a song': 2 },
    'the cook': { 'bakes a cake': 5, 'eats a cake': 2, 'reads a book': 1 },
    'the musician': { 'plays a guitar': 4, 'plays a song': 3, 'writes a song': 3 },
    'the writer': { 'writes a book': 5, 'reads a book': 2, 'sleeps on the sofa': 1 },
  },
  check: [
    'the cat sleeps on the',
    'the fish swims in the',
    'the bird flies in the',
    'at night the bee flies in the',
    'the programmer writes a',
    'the musician writes a',
    'today the cook bakes a',
    'the cat',
    'the writer writes a',
    'the musician plays a',
  ],
};
