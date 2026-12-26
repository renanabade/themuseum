// Algorithms that return their list of steps, each one holding the whole state.
import { t } from '../i18n/index.js';
import { plural } from '../ui/text.js';

const arr = (v) => v.map((x, i) => ({ id: i, v: x }));
function record(v) {
  const a = arr(v),
    S = [];
  let c = 0,
    swaps = 0;
  const ok = new Set();
  return {
    a,
    S,
    ok,
    cmp() {
      c++;
    },
    swap(i, j) {
      [a[i], a[j]] = [a[j], a[i]];
      swaps++;
    },
    p(l, say, on = [], pt = {}, ex = {}) {
      S.push({
        l,
        say,
        a: [...a],
        on,
        pt,
        ok: [...ok],
        off: ex.off,
        vars: { ...ex.vars, comparisons: c, ...(ex.noSwaps ? {} : { swaps: swaps }) },
      });
    },
  };
}
export function bubble(v) {
  const g = record(v),
    a = g.a,
    n = a.length;
  g.p(0, t`${n} numbers to sort, comparing neighbours.`);
  for (let i = 0; i < n - 1; i++) {
    let m = false;
    for (let j = 0; j < n - 1 - i; j++) {
      g.cmp();
      const M = a[j].v > a[j + 1].v;
      g.p(
        3,
        M
          ? t`Is ${a[j].v} bigger than ${a[j + 1].v}? <b>Yes, swap.</b>`
          : t`Is ${a[j].v} bigger than ${a[j + 1].v}? <b>No, leave them.</b>`,
        [j, j + 1],
        { j, 'j+1': j + 1 },
        { vars: { i, j } },
      );
      if (M) {
        g.swap(j, j + 1);
        m = true;
        g.p(
          4,
          t`They traded places in memory: ${a[j].v}, then ${a[j + 1].v}.`,
          [j, j + 1],
          { j, 'j+1': j + 1 },
          { vars: { i, j } },
        );
      }
    }
    g.ok.add(n - 1 - i);
    g.p(1, t`${a[n - 1 - i].v}, the biggest one left, has reached its final place.`, [], {}, { vars: { i } });
    if (!m) {
      g.p(5, t`A whole pass without a single swap, so the list is in order.`, [], {}, { vars: { i } });
      break;
    }
  }
  for (let i = 0; i < n; i++) g.ok.add(i);
  g.p(-1, t`<b>Sorted.</b>`);
  return g.S;
}
export function insertion(v) {
  const g = record(v),
    a = g.a;
  g.ok.add(0);
  g.p(0, t`Like sorting a hand of cards. The first number counts as already sorted.`, [0]);
  for (let i = 1; i < a.length; i++) {
    let j = i;
    g.p(1, t`Pick up ${a[i].v} and look for its place in the sorted part.`, [i], { i }, { vars: { i, j } });
    while (j > 0) {
      g.cmp();
      const M = a[j - 1].v > a[j].v;
      g.p(
        2,
        M
          ? t`Is ${a[j - 1].v} bigger than ${a[j].v}? <b>Yes, move back one.</b>`
          : t`Is ${a[j - 1].v} bigger than ${a[j].v}? <b>No. This is the place.</b>`,
        [j - 1, j],
        { j },
        { vars: { i, j } },
      );
      if (!M) break;
      g.swap(j, j - 1);
      j--;
      g.p(3, t`${a[j].v} moved to position ${j}.`, [j], { j }, { vars: { i, j } });
    }
    g.ok.add(i);
  }
  g.p(-1, t`<b>Sorted.</b>`);
  return g.S;
}
export function quick(v) {
  const g = record(v),
    a = g.a;
  g.p(0, t`Pick a pivot and split: smaller to the left, bigger to the right. Then do the same on each side.`);
  const q = (lo, hi) => {
    const off = [lo, hi];
    if (lo > hi) return;
    if (lo == hi) {
      g.ok.add(lo);
      g.p(
        1,
        t`Only ${a[lo].v} left here. A list of one is always sorted.`,
        [lo],
        {},
        { off, vars: { lo, hi } },
      );
      return;
    }
    const pv = a[hi].v;
    let i = lo;
    g.p(
      2,
      t`Positions ${lo} to ${hi}. The pivot is the last one: <b>${pv}</b>.`,
      [hi],
      { pivot: hi, i },
      { off, vars: { lo, hi, pivot: pv, i } },
    );
    for (let j = lo; j < hi; j++) {
      g.cmp();
      const M = a[j].v < pv;
      g.p(
        5,
        M
          ? t`Is ${a[j].v} smaller than the pivot, ${pv}? <b>Yes, it goes left.</b>`
          : t`Is ${a[j].v} smaller than the pivot, ${pv}? <b>No, it stays.</b>`,
        [j],
        { pivot: hi, i, j },
        { off, vars: { lo, hi, pivot: pv, i, j } },
      );
      if (M) {
        if (i != j) {
          g.swap(i, j);
          g.p(
            6,
            t`${a[i].v} went to position ${i}.`,
            [i, j],
            { pivot: hi, i, j },
            { off, vars: { lo, hi, pivot: pv, i, j } },
          );
        }
        i++;
      }
    }
    if (i != hi) g.swap(i, hi);
    g.ok.add(i);
    g.p(
      8,
      t`The pivot, ${pv}, takes position ${i} and never moves again.`,
      [i],
      { pivot: i },
      { off, vars: { lo, hi, pivot: pv, i } },
    );
    q(lo, i - 1);
    q(i + 1, hi);
  };
  q(0, a.length - 1);
  g.p(-1, t`<b>Sorted.</b>`);
  return g.S;
}
export function binarySearch(v, x) {
  const g = record([...v].sort((a, b) => a - b)),
    a = g.a;
  let lo = 0,
    hi = a.length - 1;
  const e = (o) => ({ noSwaps: true, off: [lo, hi], vars: { target: x, lo, hi, ...o } });
  g.p(
    0,
    t`This only works on a sorted list, so it was sorted first. We are looking for <b>${x}</b>.`,
    [],
    { lo, hi },
    e(),
  );
  while (lo <= hi) {
    const m = (lo + hi) >> 1;
    g.p(
      2,
      t`Halfway between ${lo} and ${hi} is position ${m}, which holds ${a[m].v}.`,
      [m],
      { lo, mid: m, hi },
      e({ mid: m }),
    );
    g.cmp();
    if (a[m].v == x) {
      g.ok.add(m);
      g.p(3, t`<b>Found</b> ${x} at position ${m}.`, [m], { mid: m }, e({ mid: m }));
      return g.S;
    }
    if (a[m].v < x) {
      const f = m - lo + 1;
      lo = m + 1;
      g.p(
        4,
        t`${a[m].v} is smaller than ${x}. Throw away ${plural(f, t`position`, t`positions`)} on the left in one go.`,
        [],
        { lo, hi },
        e({ mid: m }),
      );
    } else {
      const f = hi - m + 1;
      hi = m - 1;
      g.p(
        5,
        t`${a[m].v} is bigger than ${x}. Throw away ${plural(f, t`position`, t`positions`)} on the right in one go.`,
        [],
        { lo, hi },
        e({ mid: m }),
      );
    }
  }
  g.p(6, t`Nowhere left to look: <b>${x} is not in the list</b>.`, [], {}, e());
  return g.S;
}
// linked list: nodes scattered in RAM, two cells each: value and next
const ADDRESSES = [6, 2, 12, 8, 4],
  FRESH = 14;
export const hx = (n) => '0x' + n.toString(16).toUpperCase().padStart(2, '0');
export function linkedList(op, v, x) {
  const node = {},
    S = [];
  v = v.slice(0, 4);
  v.forEach(
    (q, i) =>
      (node[ADDRESSES[i]] = { v: q, p: i < v.length - 1 ? ADDRESSES[i + 1] : null, s: i + (op == 'insert') }),
  );
  const P = { head: v.length ? ADDRESSES[0] : null };
  const p = (l, say, on = []) =>
    S.push({
      l,
      say,
      on,
      node: JSON.parse(JSON.stringify(node)),
      P: { ...P },
      vars: Object.fromEntries(Object.entries(P).map(([k, q]) => [k, q === null ? 'None' : hx(q)])),
    });
  const nm = (a) => (a === null ? 'None' : t`${node[a].v} (at ${hx(a)})`);
  if (op == 'insert') {
    p(0, t`The nodes are scattered in memory. Only the pointers know the order.`);
    P.new = FRESH;
    node[FRESH] = { v: x, p: null, s: 0 };
    p(1, t`Take two free cells at ${hx(FRESH)} and store <b>${x}</b>. Nothing points to it yet.`, [FRESH]);
    node[FRESH].p = P.head;
    p(
      2,
      t`The new node's next gets the address of the head: <b>${P.head === null ? 'None' : hx(P.head)}</b>.`,
      [FRESH + 1],
    );
    P.head = FRESH;
    p(3, t`The head now holds <b>${hx(FRESH)}</b>. No other node had to move.`, [0]);
  }
  if (op == 'reverse') {
    P.prev = null;
    P.curr = P.head;
    p(1, t`Three pointers walk together: prev, curr and next.`);
    while (P.curr !== null) {
      P.next = node[P.curr].p;
      p(
        4,
        t`Before touching anything, remember who comes next: <b>${nm(P.next)}</b>. Skip this and the rest of the list is lost.`,
      );
      const at = P.curr;
      node[at].p = P.prev;
      p(5, t`Turn the arrow of ${node[at].v} around: it now points to <b>${nm(P.prev)}</b>.`, [at + 1]);
      P.prev = at;
      P.curr = P.next;
      p(6, t`The pointers move along. curr is now ${nm(P.curr)}.`);
    }
    P.head = P.prev;
    delete P.next;
    p(
      7,
      t`The head points to what used to be the last node. <b>List reversed</b>, and no value was moved.`,
      [0],
    );
  }
  if (op == 'remove') {
    P.prev = null;
    P.curr = P.head;
    p(1, t`Follow the arrows until we meet <b>${x}</b>.`);
    while (P.curr !== null && node[P.curr].v != x) {
      p(2, t`${node[P.curr].v} is not ${x}. Keep going.`);
      P.prev = P.curr;
      P.curr = node[P.curr].p;
      p(3, t`curr is now ${nm(P.curr)}.`);
    }
    if (P.curr === null) p(4, t`End of the list and no <b>${x}</b>. Nothing changes.`);
    else {
      const at = P.curr;
      if (P.prev === null) {
        P.head = node[at].p;
        p(5, t`${x} was the first one, so the head skips to <b>${nm(P.head)}</b>.`, [0]);
      } else {
        node[P.prev].p = node[at].p;
        p(6, t`The node before it now points to <b>${nm(node[at].p)}</b>, skipping ${x}.`, [P.prev + 1]);
      }
      delete node[at];
      P.curr = null;
      p(-1, t`Nothing points to ${hx(at)} any more, so that memory is <b>freed</b>.`, [at, at + 1]);
    }
  }
  return S;
}
export function factorial(n) {
  const S = [],
    q = [];
  const p = (l, say, on) =>
    S.push({ l, say, q: q.map((x) => ({ ...x })), on, vars: { 'calls on the stack': q.length } });
  const f = (n) => {
    q.push({ n, t: t`started` });
    p(0, t`Call factorial(${n}). A new frame goes <b>on top of the stack</b> with its own n.`, q.length - 1);
    if (n <= 1) {
      q.at(-1).t = t`returns 1`;
      p(2, t`Base case: n is 1, so return <b>1</b> and call nobody else.`, q.length - 1);
      q.pop();
      return 1;
    }
    q.at(-1).t = t`waiting for factorial(${n - 1})`;
    p(3, t`To work out ${n} × factorial(${n - 1}), this frame <b>stops and waits</b>.`, q.length - 1);
    const r = f(n - 1);
    q.at(-1).t = t`returns ${n} × ${r} = ${n * r}`;
    p(3, t`${r} came back. Now this one can finish: ${n} × ${r} = <b>${n * r}</b>.`, q.length - 1);
    q.pop();
    return n * r;
  };
  const r = f(n);
  p(-1, t`The stack is empty. factorial(${n}) = <b>${r}</b>.`);
  return S;
}
export function tree(v, x) {
  v = [...new Set(v)];
  const T = {},
    S = [],
    ord = [...v].sort((a, b) => a - b);
  let root = null,
    c = 0;
  const p = (l, say, on, path = []) =>
    S.push({
      l,
      say,
      T: JSON.parse(JSON.stringify(T)),
      root,
      on,
      path: [...path],
      ord,
      target: x,
      vars: { comparisons: c },
    });
  for (const n of v) {
    if (root === null) {
      root = n;
      T[n] = { y: 0 };
      p(1, t`${n} comes first and becomes the root.`, n);
      continue;
    }
    let a = root,
      path = [];
    for (;;) {
      path.push(a);
      c++;
      const l = n < a ? 'left' : 'right';
      p(
        l == 'left' ? 2 : 4,
        l == 'left'
          ? t`Insert ${n}: smaller than ${a}, go <b>left</b>.`
          : t`Insert ${n}: bigger than ${a}, go <b>right</b>.`,
        a,
        path,
      );
      if (T[a][l] === undefined) {
        T[a][l] = n;
        T[n] = { y: T[a].y + 1 };
        p(
          1,
          l == 'left'
            ? t`An empty spot. The left pointer of ${a} now points to <b>${n}</b>.`
            : t`An empty spot. The right pointer of ${a} now points to <b>${n}</b>.`,
          n,
          path,
        );
        break;
      }
      a = T[a][l];
    }
  }
  c = 0;
  let a = root,
    path = [];
  while (a !== undefined) {
    path.push(a);
    c++;
    if (a == x) {
      p(
        -1,
        t`Search: <b>found ${x}</b> in ${plural(c, t`comparison`, t`comparisons`)}, out of ${v.length} numbers.`,
        a,
        path,
      );
      return S;
    }
    const l = x < a ? 'left' : 'right';
    p(
      -1,
      l == 'left'
        ? t`Search for ${x}: smaller than ${a}. The whole right side is ignored.`
        : t`Search for ${x}: bigger than ${a}. The whole left side is ignored.`,
      a,
      path,
    );
    a = T[a][l];
  }
  p(-1, t`Reached an empty spot: <b>${x} is not in the tree</b>.`, null, path);
  return S;
}
