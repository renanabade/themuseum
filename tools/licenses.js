// Writes public/licenses.txt from the list of photos and from the packages we ship.
// Usage: npm run licenses
import { readFileSync, writeFileSync } from 'node:fs';
import { LICENCES, PHOTOS } from '../src/ui/photos.js';

const COMMONS = 'https://commons.wikimedia.org/wiki/File:',
  NASA = 'https://www.nasa.gov/wp-content/uploads/2015/01/',
  SOUNDS = [
    ['star-hum.mp3', 'Kepler: star KIC 12268220C', '578358main_kepler_star_KIC12268220C.mp3'],
    ['star-pulse.mp3', 'Kepler: star KIC 7671081B', '578359main_kepler_star_KIC7671081B.mp3'],
    ['saturn-voices.mp3', 'Cassini: radio emissions from Saturn', '584791main_spookysaturn.mp3'],
    ['saturn-radio.mp3', 'Cassini: radio waves from Saturn', '584795main_saturn_radio_waves.mp3'],
    ['jupiter-lightning.mp3', 'Voyager: lightning on Jupiter', '603921main_voyager_jupiter_lightning.mp3'],
    ['van-allen-chorus.mp3', 'Van Allen probes: chorus waves', '693857main_emfisis_chorus_1.mp3'],
  ],
  PACKAGES = {
    'three.js (https://threejs.org)': 'three',
    'Archivo (https://github.com/Omnibus-Type/Archivo)': '@fontsource-variable/archivo',
    'IBM Plex Mono (https://github.com/IBM/plex)': '@fontsource/ibm-plex-mono',
  };
const title = (s) => `${'='.repeat(78)}\n${s}\n${'='.repeat(78)}\n`,
  read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8').trim();

const parts = [
  'The Museum of Computing: licences of everything this site is made of.\n',
  title('PHOTOGRAPHS, from Wikimedia Commons, reduced and in some cases cropped') +
    Object.values(PHOTOS)
      .map(
        ([name, by, licence, file]) =>
          `${name}. ${by ? by + ', ' : 'Author unknown, '}${licence}\n  ${COMMONS + file}\n` +
          (LICENCES[licence] ? `  ${LICENCES[licence]}\n` : ''),
      )
      .join(''),
  title('SOUNDS, recorded by NASA, trimmed and slowed down') +
    SOUNDS.map(([file, what, from]) => `${file}. ${what}\n  ${NASA + from}\n`).join('') +
    'NASA material is generally not under copyright in the United States. NASA does not endorse this site.\n  https://www.nasa.gov/nasa-brand-center/images-and-media/\n',
  title('THE CODE OF THIS SITE (https://github.com/renanabade/themuseum)') + read('LICENSE') + '\n',
  ...Object.entries(PACKAGES).map(
    ([name, pack]) => title(name) + read(`node_modules/${pack}/LICENSE`) + '\n',
  ),
];
writeFileSync(new URL('../public/licenses.txt', import.meta.url), parts.join('\n'));
