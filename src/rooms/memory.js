// The memory room: sorting, searching, a linked list, the call stack and a tree.
import { t, translate } from '../i18n/index.js';
import { $, $$, escapeHtml, twoSizes } from '../ui/dom.js';
import { Player } from '../ui/player.js';
import { Picker } from '../ui/picker.js';
import {
  bubble,
  insertion,
  quick,
  binarySearch,
  linkedList,
  factorial,
  tree,
  hx,
} from '../machines/algorithms.js';

const stage = $('#me-stage');
let small = false,
  fresh = true;

// ---------- drawings ----------
function bars(s) {
  const n = s.a.length,
    w = 100 / n,
    max = Math.max(...s.a.map((x) => x.v));
  if (fresh || !$('.bars', stage))
    stage.innerHTML = `<div class="bars">${[...s.a]
      .sort((a, b) => a.id - b.id)
      .map(
        (x) =>
          `<div style="width:${w}%"><b>${x.v}</b><i style="height:${(8 + (x.v / max) * 84).toFixed(1)}%"></i></div>`,
      )
      .join('')}</div><div class="cells">${s.a
      .map((_, i) => `<small>${n > 8 ? i : hx(16 + i * 4)}</small>`)
      .join('')}</div><div class="marks"></div>`;
  const B = $$('.bars>div', stage);
  s.a.forEach((x, i) => {
    B[x.id].style.transform = `translateX(${i * 100}%)`;
    B[x.id].className =
      (s.on.includes(i) ? 'on ' : '') +
      (s.ok.includes(i) ? 'done ' : '') +
      (s.off && (i < s.off[0] || i > s.off[1]) ? 'off' : '');
  });
  const at = {};
  for (const [k, i] of Object.entries(s.pt)) (at[i] ??= []).push(translate(k));
  $('.marks', stage).innerHTML = Object.entries(at)
    .map(([i, k]) => `<b style="left:${i * w}%;width:${w}%">${k.join('<br>')}</b>`)
    .join('');
}
const NIL = '∅';
function linked(s) {
  const nodes = Object.entries(s.node).map(([a, n]) => [+a, n]),
    slots = Math.max(small ? 4 : 5, ...nodes.map(([, n]) => n.s + 1)),
    at = small ? (n) => [118, 34 + n.s * 92] : (n) => [24 + n.s * 146, 122];
  const link = (a, b, on) => {
    const [x, y] = at(a),
      c = `pointer ${on ? 'on' : ''}`,
      m = `marker-end="url(#tip${on ? 1 : 0})"`;
    if (!b) return `<text x="${x + 93}" y="${y + 34}" font-size="24">${NIL}</text>`;
    const [X, Y] = at(b),
      d = b.s - a.s;
    if (small)
      return d == 1
        ? `<path class="${c}" ${m} d="M${x + 93} ${y + 28}V${Y - 5}"/>`
        : `<path class="${c}" ${m} d="M${x + 93} ${y + 25}H${x + 150}C${x + 205} ${y + 25} ${x + 205} ${Y + 25} ${X + 126} ${Y + 25}"/>`;
    return d == 1
      ? `<path class="${c}" ${m} d="M${x + 94} ${y + 25}H${X - 6}"/>`
      : `<path class="${c}" ${m} d="M${x + 94} ${y + 30}C${x + 94} ${y + 112} ${X + 46} ${y + 114} ${X + 52} ${y + 56}"/>`;
  };
  let h = '';
  for (const [a, n] of nodes) {
    const [x, y] = at(n);
    h += `<g class="${s.on.includes(a) ? 'on' : ''}"><rect class="box" x="${x}" y="${y}" width="66" height="50"/><text x="${x + 33}" y="${y + 34}" font-size="26">${n.v}</text></g><rect class="box" x="${x + 66}" y="${y}" width="54" height="50"/>${link(n, n.p === null ? null : s.node[n.p], s.on.includes(a + 1))}<text class="addr" x="${x + (small ? 33 : 0)}" y="${y + (small ? 68 : 72)}" font-size="15">${hx(a)}</text>`;
  }
  const named = {};
  for (const [k, a] of Object.entries(s.P)) if (a !== null && s.node[a]) (named[a] ??= []).push(translate(k));
  for (const a in named) {
    const [x, y] = at(s.node[a]);
    if (small)
      h +=
        named[a]
          .map(
            (k, i) =>
              `<text class="label" x="82" y="${y + 31 + (i - (named[a].length - 1) / 2) * 20}" font-size="18" style="text-anchor:end">${k}</text>`,
          )
          .join('') + `<path class="pointer on thin" marker-end="url(#tip1)" d="M88 ${y + 25}H${x - 6}"/>`;
    else {
      named[a].forEach(
        (k, i) =>
          (h += `<text class="label" x="${x + 33}" y="${y - 36 - i * 21}" font-size="19">${k}</text>`),
      );
      h += `<path class="pointer on thin" marker-end="url(#tip1)" d="M${x + 33} ${y - 30}V${y - 6}"/>`;
    }
  }
  const M = { 0: s.P.head };
  for (const [a, n] of nodes) {
    M[a] = n.v;
    M[a + 1] = n.p;
  }
  const tip = (i) =>
    `<marker id="tip${i}" class="tip${i}" viewBox="0 0 10 10" refX="7" refY="5" markerUnits="userSpaceOnUse" markerWidth="16" markerHeight="16" orient="auto"><path d="M0 0L10 5L0 10z"/></marker>`;
  stage.innerHTML = `<svg viewBox="0 0 ${small ? 340 : 26 + 146 * slots} ${small ? 20 + 92 * slots : 236}"><defs>${tip(0)}${tip(1)}</defs>${h}</svg>
  <p class="caption">${t`The same list as it sits in memory`}</p><div class="ram">${Array.from(
    { length: 16 },
    (_, i) => {
      const used = i in M,
        v = M[i],
        kind = i == 0 ? 'head' : i in s.node ? 'value' : i - 1 in s.node ? 'next' : 'free';
      return `<div class="${used ? 'used' : ''} ${s.on.includes(i) ? 'on' : ''}"><small>${hx(i)}</small>${!used ? '·' : kind == 'value' ? v : v === null ? NIL : hx(v)}<small>${translate(kind)}</small></div>`;
    },
  ).join('')}</div>`;
}
function calls(s) {
  stage.innerHTML = `<div class="frames">${
    s.q
      .map(
        (q, i) =>
          `<div class="${i == s.on ? 'on' : ''} ${i == s.q.length - 1 ? 'new' : ''}"><b>factorial(${q.n})</b><span>${q.t}</span></div>`,
      )
      .join('') || `<p class="caption">${t`The stack is empty.`}</p>`
  }</div>`;
}
function drawTree(s) {
  const n = s.ord.length,
    W = small ? 372 : 760,
    r = small ? 19 : 25,
    x = (k) => r + 12 + s.ord.indexOf(+k) * ((W - 2 * r - 24) / Math.max(1, n - 1)),
    y = (k) => r + 14 + s.T[k].y * 60;
  let lines = '',
    nodes = '';
  for (const k in s.T) {
    for (const side of ['left', 'right']) {
      const f = s.T[k][side];
      if (f === undefined) continue;
      const on = s.path.includes(+k) && (s.path.includes(f) || f == s.on);
      lines += `<path class="pointer ${on ? 'on' : ''}" d="M${x(k)} ${y(k)}L${x(f)} ${y(f)}"/>`;
    }
    nodes += `<g class="${+k == s.on ? 'on' : ''}"><circle class="box" cx="${x(k)}" cy="${y(k)}" r="${r}"/><text x="${x(k)}" y="${y(k) + 7}" font-size="${small ? 18 : 22}">${k}</text></g>`;
  }
  const deep = Math.max(3, ...Object.values(s.T).map((q) => q.y));
  stage.innerHTML = `<svg viewBox="0 0 ${W} ${2 * r + 28 + deep * 60}">${lines}${nodes}</svg>`;
}

// ---------- catalogue ----------
const LIST = '34, 8, 51, 23, 12, 45, 5';
const ALL = [
  {
    name: t`Bubble sort`,
    draw: bars,
    run: (o) => bubble(o.v),
    fields: { v: LIST },
    code: t`for i in range(n - 1):
    # the biggest one drifts to the end
    for j in range(n - 1 - i):
        if a[j] > a[j + 1]:
            a[j], a[j + 1] = a[j + 1], a[j]
    if not swapped: break`,
    note: t`With 1,000 numbers, bubble sort may need 499,500 comparisons. Twice the list, four times the work: O(n²).`,
  },
  {
    name: t`Insertion sort`,
    draw: bars,
    run: (o) => insertion(o.v),
    fields: { v: LIST },
    code: `for i in range(1, n):
    j = i
    while j > 0 and a[j - 1] > a[j]:
        a[j - 1], a[j] = a[j], a[j - 1]
        j -= 1`,
    note: t`The worst case is O(n²) too, but a list that is almost sorted goes by nearly for free. Python's own sort uses it on small pieces for that reason.`,
  },
  {
    name: t`Quicksort`,
    draw: bars,
    run: (o) => quick(o.v),
    fields: { v: LIST },
    code: `def quick(lo, hi):
    if lo >= hi: return
    pivot = a[hi]
    i = lo
    for j in range(lo, hi):
        if a[j] < pivot:
            a[i], a[j] = a[j], a[i]
            i += 1
    a[i], a[hi] = a[hi], a[i]
    quick(lo, i - 1)
    quick(i + 1, hi)`,
    note: t`About 11,000 comparisons for 1,000 shuffled numbers: O(n log n). Now feed it a list that is already sorted. With this pivot, it loses its edge.`,
  },
  {
    name: t`Binary search`,
    draw: bars,
    run: (o) => binarySearch(o.v, o.x),
    fields: { v: LIST + ', 60', x: 45 },
    xLabel: t`Look for`,
    code: `lo, hi = 0, n - 1
while lo <= hi:
    mid = (lo + hi) // 2
    if a[mid] == target: return mid
    if a[mid] < target: lo = mid + 1
    else: hi = mid - 1
return -1`,
    note: t`Each comparison throws away half of what is left. A million sorted items take 20 comparisons: O(log n).`,
  },
  {
    name: t`Linked list`,
    draw: linked,
    run: (o) => linkedList(o.op, o.v, o.x),
    fields: { v: '7, 3, 9, 4', x: 5, op: ['reverse', 'insert', 'remove'] },
    xLabel: t`Value`,
    max: 4,
    code: {
      insert: `def insert(x):
    new = Node(x)
    new.next = head
    head = new`,
      reverse: t`def reverse():
    prev, curr = None, head
    while curr:
        # three pointers, one arrow at a time
        next = curr.next
        curr.next = prev
        prev, curr = curr, next
    head = prev`,
      remove: `def remove(x):
    prev, curr = None, head
    while curr and curr.value != x:
        prev, curr = curr, curr.next
    if not curr: return
    if not prev: head = curr.next
    else: prev.next = curr.next`,
    },
    note: t`Inserting at the front costs the same with 4 nodes or 4 million: O(1). The bill comes later: to reach the middle you have to follow every arrow. Addresses are shortened here.`,
  },
  {
    name: t`Stack and recursion`,
    draw: calls,
    run: (o) => factorial(o.x),
    fields: { x: 5 },
    xLabel: t`Factorial of`,
    maxX: 7,
    code: `def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)`,
    note: t`Every call keeps its own n. Without a base case the stack grows until it runs out of room, and that is the original stack overflow.`,
  },
  {
    name: t`Search tree`,
    draw: drawTree,
    run: (o) => tree(o.v, o.x),
    fields: { v: '40, 20, 60, 10, 30, 50, 70', x: 50 },
    xLabel: t`Then look for`,
    code: `def insert(node, x):
    if node is None: return Node(x)
    if x < node.value:
        node.left = insert(node.left, x)
    else:
        node.right = insert(node.right, x)
    return node`,
    note: t`Well spread out, a million items fit in 20 levels. Now insert 10, 20, 30, 40, 50 in that order. You get one long line, which is why self-balancing trees exist.`,
  },
];
let A;
const player = Player(
  $('#me-player'),
  (s, i) => {
    A.draw(s);
    fresh = false;
    [...$('#me-code').children].forEach((l, j) => l.classList.toggle('on', j == s.l));
    const before = i ? player.steps[i - 1].vars : s.vars;
    $('#me-vars').innerHTML = Object.entries(s.vars)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `<span class="${before[k] !== v ? 'on' : ''}">${translate(k)} = <b>${v}</b></span>`)
      .join('');
  },
  1250,
);
function run() {
  const o = {};
  if (A.fields.v !== undefined) {
    const max = A.max || 10;
    o.v = $('#me-v')
      .value.split(/[\s,;]+/)
      .filter(Boolean)
      .map(Number);
    if (o.v.length < 2 || o.v.length > max || o.v.some((x) => !Number.isInteger(x) || x < 1 || x > 99))
      return player.error(t`Write 2 to ${max} whole numbers from 1 to 99, separated by commas.`);
  }
  if (A.fields.x !== undefined) {
    const max = A.maxX || 99;
    o.x = +$('#me-x').value;
    if (!Number.isInteger(o.x) || o.x < 1 || o.x > max)
      return player.error(t`Use a whole number from 1 to ${max}.`);
  }
  if (A.fields.op) o.op = $('#me-op').value;
  $('#me-code').innerHTML = (A.code[o.op] ?? A.code)
    .split('\n')
    .map((l) => `<span>${escapeHtml(l)}</span>`)
    .join('');
  fresh = true;
  stage.innerHTML = '';
  player.load(A.run(o));
}
const form = $('#me-form');
Picker(
  $('#me-pick'),
  ALL.map((a) => a.name),
  (i) => {
    A = ALL[i];
    const { v, x, op } = A.fields;
    $('#me-note').textContent = A.note;
    form.innerHTML =
      (op
        ? `<label>${t`Operation`}<select id="me-op">${op.map((o) => `<option value="${o}">${translate(o)}</option>`).join('')}</select></label>`
        : '') +
      (v ? `<label class="big">${t`Numbers`}<input id="me-v" value="${v}" autocomplete="off"></label>` : '') +
      (x !== undefined
        ? `<label>${A.xLabel}<input id="me-x" inputmode="numeric" value="${x}" autocomplete="off"></label>`
        : '') +
      (v ? `<button type="button" id="me-shuffle">${t`Shuffle`}</button>` : '') +
      `<button class="go">${t`Run`}</button>`;
    run();
  },
)(4);
form.addEventListener('submit', (e) => {
  e.preventDefault();
  run();
});
form.addEventListener('change', (e) => {
  if (e.target.id == 'me-op') run();
});
form.addEventListener('click', (e) => {
  if (e.target.id != 'me-shuffle') return;
  const set = new Set();
  while (set.size < (A.max || 8)) set.add((1 + Math.random() * (A.max ? 9 : 98)) | 0);
  const v = [...set];
  $('#me-v').value = v.join(', ');
  if (!A.max && $('#me-x')) $('#me-x').value = v[(Math.random() * v.length) | 0];
  run();
});
twoSizes(stage, 520, (n) => {
  small = n;
  fresh = true;
  player.redraw();
});
