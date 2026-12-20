// Both the cloth cover and the cross-section viewer use this mixture.
const terrain = (() => {
  const peaks = [
    [-0.85, 0.34, 132, 0.44, 0.38],
    [0.05, -0.35, 240, 0.42, 0.46],
    [0.8, 0.36, 94, 0.38, 0.34],
  ];
  function density(x, y, components = peaks, spread = 1) {
    let z = 0;
    for (const [cx, cy, a, sx, sy] of components)
      z += a * Math.exp(-0.5 * (((x - cx) / (sx * spread)) ** 2 + ((y - cy) / (sy * spread)) ** 2));
    return z;
  }
  // Linearly interpolate edge crossings. Split a saddle at the center value.
  function contours(grid, levels) {
    const n = grid.length - 1;
    const paths = levels.map(() => new Path2D());
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = grid[j][i],
          b = grid[j][i + 1],
          c = grid[j + 1][i + 1],
          d = grid[j + 1][i];
        const low = Math.min(a, b, c, d),
          high = Math.max(a, b, c, d);
        for (let k = 0; k < levels.length; k++) {
          const h = levels[k];
          if (h <= low || h > high) continue;
          const edge = [];
          if (a < h !== b < h) edge.push([i + (h - a) / (b - a), j]);
          if (b < h !== c < h) edge.push([i + 1, j + (h - b) / (c - b)]);
          if (c < h !== d < h) edge.push([i + (h - d) / (c - d), j + 1]);
          if (d < h !== a < h) edge.push([i, j + (h - a) / (d - a)]);
          if (edge.length === 4 && a < h === (a + b + c + d) / 4 < h) edge.push(edge.shift());
          for (let l = 0; l < edge.length; l += 2) {
            paths[k].moveTo(...edge[l]);
            paths[k].lineTo(...edge[l + 1]);
          }
        }
      }
    return paths;
  }
  return { peaks, density, contours };
})();
