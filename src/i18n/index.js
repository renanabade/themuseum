// The site is written in English. Every sentence goes through t`…`, and
// Portuguese is a dictionary from the English sentence to its translation.
// A sentence with no translation falls back to English.
// Which language: the address (?lang=pt), then what the visitor chose before, then
// the browser. A browser in Portuguese gets Portuguese and any other gets English.
const wanted = () => {
  if (typeof location == 'undefined') return null;
  const url = new URLSearchParams(location.search).get('lang');
  if (url) return url;
  try {
    const chosen = localStorage.getItem('lang');
    if (chosen) return chosen;
  } catch {
    /* private mode: ask the browser */
  }
  return navigator.language?.toLowerCase();
};
export const lang = wanted()?.startsWith('pt') ? 'pt' : 'en';
export const locale = lang == 'pt' ? 'pt-BR' : 'en-US';
const dict = lang == 'pt' ? (await import('./pt/index.js')).default : null;

const missing = new Set();
// key: the English sentence, with {0}, {1}… where the values go
export function translate(key, values = []) {
  let s = dict?.[key];
  if (dict && s === undefined && import.meta.env?.DEV && !missing.has(key)) {
    missing.add(key);
    console.warn('No Portuguese for:', key);
  }
  s ??= key;
  return values.length ? s.replace(/\{(\d)\}/g, (_, i) => values[i]) : s;
}
export const t = (parts, ...values) =>
  translate(
    parts.reduce((a, p, i) => a + (i ? `{${i - 1}}` : '') + p, ''),
    values,
  );
// 1234.5 → 1,234.5 or 1.234,5
export const num = (n, places) =>
  n.toLocaleString(
    locale,
    places === undefined ? {} : { minimumFractionDigits: places, maximumFractionDigits: places },
  );
export function setLanguage(to) {
  try {
    localStorage.setItem('lang', to);
  } catch {
    /* private mode: the address alone carries it */
  }
  const u = new URL(location.href);
  u.searchParams.set('lang', to);
  location.href = u;
}
