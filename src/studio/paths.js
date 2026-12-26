const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function createFloor(bounds, blocks) {
  const [left, back, right, front] = bounds;
  // Keep a wall and a flush obstacle from leaving a zero-width passage.
  const obstacles = blocks.map(([x0, z0, x1, z1]) => [
    x0 === left ? left - 1 : x0, z0 === back ? back - 1 : z0,
    x1 === right ? right + 1 : x1, z1 === front ? front + 1 : z1,
  ]);

  function walkable(x, z) {
    return x >= left && x <= right && z >= back && z <= front
      && !obstacles.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
  }

  function slide(x, z, dx, dz) {
    const next = [clamp(x + dx, left, right), clamp(z + dz, back, front)];
    for (const [x0, z0, x1, z1] of obstacles) {
      if (z > z0 && z < z1) next[0] = x <= x0 ? Math.min(next[0], x0) : Math.max(next[0], x1);
    }
    for (const [x0, z0, x1, z1] of obstacles) {
      if (next[0] > x0 && next[0] < x1) next[1] = z <= z0 ? Math.min(next[1], z0) : Math.max(next[1], z1);
    }
    return next;
  }

  function nearest([x, z]) {
    const point = [clamp(x, left, right), clamp(z, back, front)];
    if (walkable(...point)) return point;
    let best;
    let cost = Infinity;
    const xs = [point[0], ...obstacles.flatMap(b => [b[0], b[2]])];
    const zs = [point[1], ...obstacles.flatMap(b => [b[1], b[3]])];
    for (const u of xs) {
      for (const v of zs) {
        const d = Math.hypot(u - x, v - z);
        if (d < cost && walkable(u, v)) {
          best = [u, v];
          cost = d;
        }
      }
    }
    return best;
  }

  function clear(a, b) {
    // Intersect the segment with each open rectangle, allowing tangents.
    return obstacles.every(rect => {
      let enter = 0, exit = 1;
      for (let i = 0; i < 2; i++) {
        const delta = b[i] - a[i];
        if (delta === 0) {
          if (a[i] <= rect[i] || a[i] >= rect[i + 2]) return true;
          continue;
        }
        const t0 = (rect[i] - a[i]) / delta;
        const t1 = (rect[i + 2] - a[i]) / delta;
        enter = Math.max(enter, Math.min(t0, t1));
        exit = Math.min(exit, Math.max(t0, t1));
      }
      return enter >= exit;
    });
  }

  const corners = obstacles.flatMap(([x0, z0, x1, z1]) => [
    [x0, z0], [x0, z1], [x1, z0], [x1, z1],
  ]).filter(point => walkable(...point));

  function route(start, end) {
    const target = nearest(end);
    if (!target || !walkable(...start) || !distance(start, target)) return [];
    if (clear(start, target)) return [target];

    // Find the shortest chain of mutually visible furniture corners.
    const nodes = [start, target, ...corners];
    const costs = nodes.map(() => Infinity);
    const previous = [];
    const visited = new Set();
    costs[0] = 0;
    while (true) {
      let i = -1, cost = Infinity;
      for (let j = 0; j < nodes.length; j++) {
        if (!visited.has(j) && costs[j] < cost) {
          i = j;
          cost = costs[j];
        }
      }
      if (i === -1) return [];
      if (i === 1) break;
      visited.add(i);
      for (let j = 1; j < nodes.length; j++) {
        const total = cost + distance(nodes[i], nodes[j]);
        if (total < costs[j] && clear(nodes[i], nodes[j])) {
          costs[j] = total;
          previous[j] = i;
        }
      }
    }
    const path = [];
    for (let i = 1; i !== 0; i = previous[i]) path.push(nodes[i]);
    return path.reverse();
  }

  return { walkable, slide, route };
}
