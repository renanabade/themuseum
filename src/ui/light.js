// The rooms share the look of the exhibition without its 3D engine: a sky of still
// stars behind the page, and frames of light around whatever you handle. Both are
// drawn once, here, and used from the stylesheet as --sky, --frame and --frame-hot.
const canvas = (size, scale) => {
  const c = document.createElement('canvas');
  c.width = c.height = size * scale;
  const g = c.getContext('2d');
  g.scale(scale, scale);
  return [c, g];
};
// a number near zero, sometimes further away
const drift = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

// A rounded square with a line of particles 14 px inside its edge. border-image cuts it
// in nine and repeats the sides, so it fits a box of any size.
const sharp = Math.min(3, Math.ceil(devicePixelRatio || 1));
function frame(colour) {
  const size = 200,
    inset = 14,
    corner = 9,
    side = size - 2 * (inset + corner),
    turn = (Math.PI / 2) * corner,
    [c, g] = canvas(size, sharp);
  g.fillStyle = g.shadowColor = colour;
  for (let i = 0; i < 1250; i++) {
    const across = drift() * (Math.random() < 0.15 ? 5 : 1.4),
      d = Math.random() * (side + turn);
    // one side and the corner after it, then turned to the other three
    let x, y;
    if (d < side) [x, y] = [inset + corner + d, inset + across];
    else {
      const angle = (d - side) / corner,
        r = corner - across;
      [x, y] = [inset + corner + side + Math.sin(angle) * r, inset + corner - Math.cos(angle) * r];
    }
    for (let k = i % 4; k > 0; k--) [x, y] = [size - y, x];
    g.globalAlpha = 0.15 + Math.random() ** 2 * 0.85;
    g.shadowBlur = (i % 3 ? 3 : 10) * sharp;
    g.beginPath();
    g.arc(x, y, 0.35 + Math.random() ** 3 * 0.9, 0, 7);
    g.fill();
  }
  return `url(${c.toDataURL()})`;
}

function sky() {
  const size = 900,
    [c, g] = canvas(size, 1);
  for (let i = 0; i < 330; i++) {
    const near = Math.random() < 0.07,
      r = near ? 1.5 + Math.random() * 2.5 : 0.3 + Math.random() * 0.7,
      x = r + Math.random() * (size - 2 * r),
      y = r + Math.random() * (size - 2 * r);
    g.globalAlpha = near ? 0.1 + Math.random() * 0.22 : 0.2 + Math.random() * 0.6;
    g.fillStyle = Math.random() < 0.12 ? '#e8c890' : '#d5dcf2';
    if (near) {
      const blur = g.createRadialGradient(x, y, 0, x, y, r);
      blur.addColorStop(0, g.fillStyle);
      blur.addColorStop(1, 'transparent');
      g.fillStyle = blur;
    }
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  }
  return `url(${c.toDataURL()})`;
}

const root = document.documentElement.style;
root.setProperty('--slice', 28 * sharp);
root.setProperty('--frame', frame('#e3e6f0'));
root.setProperty('--frame-hot', frame('#ff5436'));
root.setProperty('--sky', sky());
