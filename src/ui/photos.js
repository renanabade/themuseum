// Real photographs, from Wikimedia Commons: title, author, licence and page.
import { t } from '../i18n/index.js';

const PD = t`public domain`,
  CC0 = 'CC0',
  BYSA3 = 'CC BY-SA 3.0',
  BYSA4 = 'CC BY-SA 4.0';
export const LICENCES = {
  [CC0]: 'https://creativecommons.org/publicdomain/zero/1.0/',
  [BYSA3]: 'https://creativecommons.org/licenses/by-sa/3.0/',
  [BYSA4]: 'https://creativecommons.org/licenses/by-sa/4.0/',
};
export const PHOTOS = {
  ishango: [t`The Ishango bone`, 'Ben2', BYSA3, 'Os_d%27Ishango_IRSNB.JPG'],
  abacus: [t`Chinese abacus and soroban`, 'Nanami Kamimura', PD, 'Suanpan_and_soroban.jpg'],
  pascal: [
    t`Replica of Pascal's calculator`,
    'Daderot',
    CC0,
    'Calculating_machine_replica,_Blaise_Pascal,_c._1642,_TM21265_-_Tekniska_museet_-_Stockholm,_Sweden_-_DSC01564.JPG',
  ],
  loom: [t`Jacquard loom`, 'Alf van Beem', CC0, 'Jacquard_loom,_photo_2.JPG'],
  ada: [t`Ada Lovelace`, 'Alfred Edward Chalon', PD, 'Ada_Lovelace_portrait.jpg'],
  turing: [
    t`Alan Turing's file at Princeton`,
    '',
    PD,
    'Alan_Turing_(1912-1954)_at_Princeton_University_in_1936.jpg',
  ],
  enigma: [t`Enigma rotors`, 'TedColes', CC0, 'Enigma_rotors_with_alphabet_rings.jpg'],
  bombe: [t`A Bombe during the war`, '', PD, 'Wartime_picture_of_a_Bletchley_Park_Bombe.jpg'],
  eniac: [
    t`Two of the ENIAC programmers`,
    'U.S. Army',
    PD,
    'Two_women_operating_ENIAC_(full_resolution).jpg',
  ],
  transistor: [
    t`Replica of the first transistor`,
    'Mister rf',
    BYSA4,
    'A_replica_of_the_first_working_transistor.jpg',
  ],
  arpanet: [t`Map of the ARPANET in 1977`, 'ARPANET', PD, 'Arpanet_logical_map,_march_1977.png'],
  web: [t`The first web server`, 'Coolcaesar', BYSA3, 'First_Web_Server.jpg'],
  perceptron: [t`The Mark I Perceptron`, 'U.S. Navy', PD, '330-PSA-80-60_(USN_710739)_(20897323365).jpg'],
};
// the line under a photo: who made it and under which licence
export const creditOf = (id) => PHOTOS[id].slice(1, 3).filter(Boolean).join(', ');
