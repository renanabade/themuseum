// What the Portuguese model reads, for the Portuguese version of the site.
export default {
  openings: ['', '', '', 'hoje ', 'de noite '],
  subjects: {
    'o gato': { 'dorme no telhado': 4, 'dorme no sofá': 2, 'bebe leite': 3, 'caça o rato': 3 },
    'o peixe': { 'nada no rio': 4, 'nada no aquário': 2, 'dorme no rio': 1 },
    'o pássaro': { 'voa no céu': 4, 'dorme no ninho': 3, 'canta no jardim': 2 },
    'a abelha': { 'voa no jardim': 4, 'dorme no ninho': 1 },
    'a menina': { 'lê um livro': 4, 'come um bolo': 3, 'dorme no sofá': 2, 'canta uma música': 2 },
    'a programadora': { 'escreve um programa': 5, 'lê um livro': 2, 'come um bolo': 1 },
    'o computador': { 'executa um programa': 5, 'toca uma música': 2 },
    'o cozinheiro': { 'prepara um bolo': 5, 'prova um bolo': 2, 'lê um livro': 1 },
    'o músico': { 'toca um violão': 4, 'toca uma música': 3, 'escreve uma música': 3 },
    'o escritor': { 'escreve um livro': 5, 'lê um livro': 2, 'dorme no sofá': 1 },
  },
  check: [
    'o gato dorme no',
    'o peixe nada no',
    'de noite a abelha voa no',
    'a programadora escreve um',
    'o músico escreve uma',
    'o gato',
  ],
};
