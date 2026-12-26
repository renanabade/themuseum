// Finds every sentence that goes through t`…` or data-t, as the key the dictionary uses.
import { readFileSync, globSync } from 'node:fs';

// the text of a template literal that starts at s[i], with {0}, {1}… for the values
function readTemplate(s, i) {
  let key = '',
    n = 0,
    j = i + 1;
  while (s[j] != '`') {
    if (s[j] == '\\') {
      key += s[j + 1] == 'n' ? '\n' : s[j + 1];
      j += 2;
    } else if (s[j] == '$' && s[j + 1] == '{') {
      key += `{${n++}}`;
      j = skipValue(s, j + 2);
    } else key += s[j++];
  }
  return [key, j + 1];
}
function skipValue(s, j) {
  for (let depth = 1; depth;) {
    if (s[j] == '`') {
      j = readTemplate(s, j)[1];
      continue;
    }
    if (s[j] == '{') depth++;
    if (s[j] == '}') depth--;
    j++;
  }
  return j;
}
export function keysIn(pattern) {
  const keys = new Set();
  for (const file of globSync(pattern)) {
    const s = readFileSync(file, 'utf8');
    if (file.endsWith('.html')) {
      for (const m of s.matchAll(/<(\w+)([^>]*\sdata-t(?=[\s>])[^>]*)>([\s\S]*?)<\/\1\s*>/g))
        keys.add(m[3].trim().replace(/\s+/g, ' '));
      for (const m of s.matchAll(/<[^>]*data-t-attr="([\w-]+)"[^>]*>/g))
        keys.add(m[0].match(new RegExp('\\s' + m[1] + '="([^"]*)"'))[1]);
      continue;
    }
    for (const m of s.matchAll(/(?<![\w$.]|\/\/.*)t`/g)) keys.add(readTemplate(s, m.index + 1)[0]);
    for (const m of s.matchAll(/\.\.\.t`/g)) keys.add(readTemplate(s, m.index + 4)[0]);
  }
  return keys;
}
