// A small network where every packet finds its own way.
export const NODES = {
  a: [-330, 10],
  b: [-175, -130],
  c: [-165, 130],
  d: [0, 5],
  e: [170, -135],
  f: [175, 125],
  g: [330, 0],
};
export const WIRES = ['ab', 'ac', 'bd', 'cd', 'be', 'cf', 'de', 'df', 'eg', 'fg'];

// cheapest route from a to g; `used` counts the packets that already took each wire
export function route(down = new Set(), used = {}, from = 'a', to = 'g') {
  const cost = { [from]: 0 },
    cameFrom = {},
    open = new Set([from]);
  while (open.size) {
    const n = [...open].reduce((x, y) => (cost[x] <= cost[y] ? x : y));
    if (n == to) break;
    open.delete(n);
    for (const f of WIRES) {
      if (!f.includes(n)) continue;
      const m = f.replace(n, '');
      if (down.has(m)) continue;
      const c = cost[n] + 1 + (used[f] ?? 0) * 1.5;
      if (c < (cost[m] ?? Infinity)) {
        cost[m] = c;
        cameFrom[m] = n;
        open.add(m);
      }
    }
  }
  if (cost[to] === undefined) return null;
  const path = [to];
  while (path[0] != from) path.unshift(cameFrom[path[0]]);
  return path;
}
// sends n packets, each one avoiding what is already busy
export function send(n, down) {
  const used = {};
  return Array.from({ length: n }, () => {
    const path = route(down, used);
    path?.slice(1).forEach((m, i) => {
      const f = WIRES.find((x) => x.includes(m) && x.includes(path[i]));
      used[f] = (used[f] ?? 0) + 1;
    });
    return path;
  });
}
