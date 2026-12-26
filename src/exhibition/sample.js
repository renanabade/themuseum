// Turns a drawing into evenly spread points.
// Each cell of a grid gets one random point (a jittered grid): that gives the even
// spacing of Poisson-disc sampling, without the clumps of pure chance.

// lit: Uint8Array of width*height holding 0 (empty), 1 (light) or 2 (hot)
export function spread(lit, width, height, most, smallestStep = 1.8, random = Math.random) {
  let area = 0;
  for (let k = 0; k < lit.length; k++) if (lit[k]) area++;
  if (!area || most < 1) return { points: [], step: smallestStep };
  const step = Math.max(smallestStep, Math.sqrt(area / most)),
    points = [];
  for (let y = 0; y < height; y += step)
    for (let x = 0; x < width; x += step)
      for (let tries = 0; tries < 3; tries++) {
        const px = x + random() * step,
          py = y + random() * step;
        if (px >= width || py >= height) continue;
        const tone = lit[(py | 0) * width + (px | 0)];
        if (tone) {
          points.push({ x: px, y: py, tone });
          break;
        }
      }
  // edges can push it slightly over the limit: drop points at random
  while (points.length > most) {
    const i = (random() * points.length) | 0;
    points[i] = points.at(-1);
    points.pop();
  }
  return { points, step };
}
