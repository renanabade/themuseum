// Strokes that turn into light. Whatever is drawn with HOT glows red.

export const HOT = '#f00';
export const ball = (c, x, y, r, q) => {
  c.fillStyle = q ? HOT : '#fff';
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};
export const ring = (c, x, y, r, q, l = 5) => {
  c.strokeStyle = q ? HOT : '#fff';
  c.lineWidth = l;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.stroke();
};
export const segment = (c, a, b, x, y, q, l = 4) => {
  c.strokeStyle = q ? HOT : '#fff';
  c.lineWidth = l;
  c.beginPath();
  c.moveTo(a, b);
  c.lineTo(x, y);
  c.stroke();
};
export const text = (c, t, x, y, s, q) => {
  c.fillStyle = q ? HOT : '#fff';
  c.font = `700 ${s}px "Archivo Variable",sans-serif`;
  c.fillText(t, x, y);
};
export const arrow = (c, a, b, x, y, q, fol = 60) => {
  const g = Math.atan2(y - b, x - a),
    X = Math.cos(g),
    Y = Math.sin(g);
  const x1 = x - X * fol,
    y1 = y - Y * fol;
  segment(c, a + X * fol, b + Y * fol, x1, y1, q, 5);
  for (const d of [2.6, -2.6]) segment(c, x1, y1, x1 + Math.cos(g + d) * 22, y1 + Math.sin(g + d) * 22, q, 6);
};
export const bead = (c, x, y, q) => {
  c.fillStyle = q ? HOT : '#fff';
  c.beginPath();
  c.moveTo(x - 58, y);
  c.lineTo(x - 30, y - 19);
  c.lineTo(x + 30, y - 19);
  c.lineTo(x + 58, y);
  c.lineTo(x + 30, y + 19);
  c.lineTo(x - 30, y + 19);
  c.fill();
};
export const yc = (v, k) => (k < 0 ? (v >= 5 ? -100 : -180) : (k < v % 5 ? -38 : 20) + k * 48);
// only the bead that moved since (dz0,un0) turns red
export const abacus =
  (dz, un, dz0 = dz, un0 = un) =>
  (c) => {
    segment(c, -230, -70, 230, -70, false, 8);
    [
      [-110, dz, dz0],
      [110, un, un0],
    ].forEach(([x, v, a]) => {
      segment(c, x, -215, x, 225, false, 2);
      for (let k = -1; k < 4; k++) bead(c, x, yc(v, k), yc(v, k) != yc(a, k));
    });
  };
