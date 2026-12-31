/* Sculpting with real parts: describe solid shapes, get them back as bricks, plates, tiles and slopes.
   Cells are 1 stud × 1 plate × 1 stud. Shape coordinates are in world units, so a plate is 0.4 high. */
(function (root) {
  "use strict";

  const PLATE = .4;
  const BRICKS = [[2, 8], [2, 6], [2, 4], [2, 3], [2, 2], [1, 8], [1, 6], [1, 4], [1, 3], [1, 2], [1, 1]];
  const PLATES = [[4, 10], [4, 8], [4, 6], [4, 4], [2, 10], [2, 8], [2, 6], [2, 4], [2, 3], [2, 2], [1, 8], [1, 6], [1, 4], [1, 3], [1, 2], [1, 1]];
  const TILES = [[2, 4], [2, 2], [1, 8], [1, 6], [1, 4], [1, 2], [1, 1]];
  const DIRS = [["-x", -1, 0], ["+x", 1, 0], ["-z", 0, -1], ["+z", 0, 1]];
  const key = (x, y, z) => `${x},${y},${z}`;

  function Sculpt(kit) {
    const cells = new Map();

    const put = (x, y, z, color) => cells.set(key(x, y, z), { x, y, z, color });

    /* Visits the cells whose centre passes `test`. Bounds are world units. */
    function scan(x0, x1, Y0, Y1, z0, z1, test, visit) {
      for (let x = Math.floor(x0); x < x1; x++) for (let z = Math.floor(z0); z < z1; z++) {
        for (let y = Math.floor(Y0 / PLATE); y * PLATE < Y1; y++) {
          if (test(x + .5, (y + .5) * PLATE, z + .5)) visit(x, y, z);
        }
      }
    }

    const shape = (bounds, test) => ({
      fill: color => scan(...bounds, test, (x, y, z) => put(x, y, z, color)),
      carve: () => scan(...bounds, test, (x, y, z) => cells.delete(key(x, y, z))),
      paint: (color, where) => scan(...bounds, test, (x, y, z) => {
        const cell = cells.get(key(x, y, z));
        if (cell && (!where || where(x + .5, (y + .5) * PLATE, z + .5, cell))) cell.color = color;
      })
    });

    /* Box in studs (x, z) and plates (y). */
    const box = (x0, x1, y0, y1, z0, z1) => shape([x0, x1, y0 * PLATE, y1 * PLATE, z0, z1], () => true);

    const ellipsoid = ([cx, cy, cz], [rx, ry, rz]) => shape([cx - rx, cx + rx, cy - ry, cy + ry, cz - rz, cz + rz],
      (x, y, z) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 <= 1);

    /* A tapered limb from a to b; `flat` narrows it sideways. */
    function limb(a, b, r0, r1, flat = 1) {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], length = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], r = Math.max(r0, r1);
      return shape([Math.min(a[0], b[0]) - r, Math.max(a[0], b[0]) + r, Math.min(a[1], b[1]) - r, Math.max(a[1], b[1]) + r, Math.min(a[2], b[2]) - r, Math.max(a[2], b[2]) + r], (x, y, z) => {
        const t = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / length));
        return Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, (z - a[2] - d[2] * t) / flat) <= r0 + (r1 - r0) * t;
      });
    }

    /* A side view polygon [[X, Y], …] given a thickness from z0 to z1. */
    function profile(poly, z0, z1) {
      const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
      return shape([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys), z0, z1],
        (x, y, z) => z > z0 && z < z1 && inPolygon(x, y, poly));
    }

    /* Turns the cells into parts. `section(x, y, z, color)` names the build section of each cell. */
    function build(section, options = {}) {
      const smooth = new Set(options.smooth || []);
      const owner = new Map();
      let parts = [];
      cells.forEach(cell => { cell.section = section(cell.x, cell.y, cell.z, cell.color); });

      // A fixed seed, so that the browser and the tools lay exactly the same parts.
      let seed = 7;
      const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

      const at = (x, y, z) => cells.get(key(x, y, z));
      const free = (x, y, z) => { const k = key(x, y, z), c = cells.get(k); return c && !owner.has(k) ? c : null; };
      // A cell buried on all sides can be any colour, so its part may tie two colours together.
      cells.forEach(c => { c.hidden = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].every(([dx, dy, dz]) => cells.has(key(c.x + dx, c.y + dy, c.z + dz))); });

      /* Union-find over the parts that are joined stud to stud. */
      function components() {
        const parent = parts.map((_, i) => i);
        const find = i => parent[i] === i ? i : (parent[i] = find(parent[i]));
        parts.forEach((part, i) => part && part.cells.forEach(([x, y, z]) => {
          const under = owner.get(key(x, y - 1, z));
          if (under !== undefined && under !== i && parts[under].type !== "tile") parent[find(i)] = find(under);
        }));
        const roots = new Set();
        parts.forEach((part, i) => part && roots.add(find(i)));
        return { find, parent, count: roots.size };
      }

      function claim(part, list) {
        part.cells = list;
        const index = parts.push(part) - 1;
        list.forEach(([x, y, z]) => owner.set(key(x, y, z), index));
        return index;
      }
      const column = (x, y, z) => [[x, y, z], [x, y + 1, z], [x, y + 2, z]];

      /* Lays parts over the free cells of `pool`, preferring parts that tie separate stacks together.
         `noise` shuffles the choices, for the repair passes. */
      function lay(pool, noise) {
        const groups = components(), { find, parent } = groups;
        const tileable = c => smooth.has(c.color) && !at(c.x, c.y + 1, c.z) && !!at(c.x, c.y - 1, c.z);

        function place(y, height, sizes, type, turn) {
          /* The colour of this column: null if any colour will do, false if it cannot be used. */
          const usable = (x, z, color) => {
            for (let i = 0; i < height; i++) {
              const c = free(x, y + i, z);
              if (!c) return false;
              if (height === 1 && tileable(c) !== (type === "tile")) return false;
              if (c.hidden) continue;
              if (color !== null && c.color !== color) return false;
              color = c.color;
            }
            return color;
          };
          const seeds = pool.filter(c => c.y === y).map(c => [c, noise ? random() : turn ? c.z * 1e4 + c.x : c.x * 1e4 + c.z]).sort((a, b) => a[1] - b[1]);
          for (const [first] of seeds) {
            const { x, z, section: sec } = first;
            const own = usable(x, z, null);
            if (own === false) continue;
            let best = null;
            for (const [w, l] of sizes) {
              for (const [sx, sz] of w === l ? [[w, l]] : turn ? [[w, l], [l, w]] : [[l, w], [w, l]]) {
                // The part may start before the seed cell, as far as it still covers it.
                for (let ox = x; ox > x - sx; ox--) for (let oz = z; oz > z - sz; oz--) {
                  let color = own;
                  const ties = new Set();
                  for (let i = 0; color !== false && i < sx; i++) for (let j = 0; color !== false && j < sz; j++) {
                    color = usable(ox + i, oz + j, color);
                    if (color === false) break;
                    const under = owner.get(key(ox + i, y - 1, oz + j)), over = owner.get(key(ox + i, y + height, oz + j));
                    if (under !== undefined && parts[under].type !== "tile") ties.add(find(under));
                    if (over !== undefined && type !== "tile") ties.add(find(over));
                  }
                  if (color === false) continue;
                  const score = sx * sz + ties.size * 40 + (ties.size ? 20 : 0) + (noise ? random() * noise : 0);
                  if (!best || score > best.score) best = { ox, oz, sx, sz, score, ties, color: color || first.color };
                }
              }
            }
            if (!best) continue;
            const color = best.color;
            const list = [];
            for (let i = 0; i < best.sx; i++) for (let j = 0; j < best.sz; j++) {
              list.push(...(height === 3 ? column(best.ox + i, y, best.oz + j) : [[best.ox + i, y, best.oz + j]]));
            }
            const index = claim({ type, color, sec, x: best.ox, z: best.oz, y, sx: best.sx, sz: best.sz }, list);
            parent[index] = index;
            best.ties.forEach(other => { parent[find(other)] = find(index); });
          }
        }

        for (const y of [...new Set(pool.map(c => c.y))].sort((a, b) => a - b)) {
          const turn = y % 2 === 0;
          if (!noise || random() < .5) place(y, 3, BRICKS, "brick", Math.floor(y / 3) % 2 === 0);
          place(y, 1, PLATES, "plate", turn);
          place(y, 1, TILES, "tile", turn);
        }
      }

      const ordered = [...cells.values()].sort((a, b) => a.y - b.y || a.x - b.x || a.z - b.z);

      // Curved slopes round off the steps on top; inverted slopes do the same underneath.
      if (options.slopes !== false) {
        const stack = (x, y, z, color) => [0, 1, 2].every(i => {
          const c = free(x, y + i, z);
          return c && (c.color === color || c.hidden);
        });
        for (const { x, y, z, color, section: sec } of ordered) {
          for (const [dir, dx, dz] of DIRS) {
            if (!stack(x, y, z, color) || !stack(x - dx, y, z - dz, color)) continue;
            if ([0, 1, 2].some(i => at(x + dx, y + i, z + dz))) continue;
            const x0 = Math.min(x, x - dx), z0 = Math.min(z, z - dz);
            const top = !at(x, y + 3, z) && !at(x - dx, y + 3, z - dz) && at(x, y - 1, z);
            const under = !at(x, y - 1, z) && at(x - dx, y - 1, z - dz);
            if (!top && !under) continue;
            claim({ type: "slope", color, sec, x: x0, z: z0, y, dir, inverted: !top }, [...column(x, y, z), ...column(x - dx, y, z - dz)]);
            break;
          }
        }
      }
      lay(ordered, 0);

      // Repair: re-lay the neighbourhood of a seam until stacks that stand side by side are tied together.
      let count = components().count;
      for (let pass = 0, stale = 0; count > 1 && pass < 400 && stale < 80; pass++, stale++) {
        const { find } = components();
        const size = new Map();
        parts.forEach((part, i) => part && size.set(find(i), (size.get(find(i)) || 0) + part.cells.length));
        const main = [...size].sort((a, b) => b[1] - a[1])[0][0];
        const seams = [];
        parts.forEach((part, i) => {
          if (!part || find(i) === main) return;
          for (const [x, y, z] of part.cells) {
            const touches = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]].some(([dx, dy, dz]) => {
              const other = owner.get(key(x + dx, y + dy, z + dz));
              return other !== undefined && find(other) !== find(i);
            });
            if (touches) seams.push([x, y, z]);
          }
        });
        if (!seams.length) break;
        const [cx, cy, cz] = seams[Math.floor(random() * seams.length)];
        const reach = 1 + Math.floor(random() * 2), before = parts, owners = new Map(owner);
        const torn = [];
        parts = parts.slice();
        parts.forEach((part, i) => {
          if (!part || (part.type === "slope" && pass < 200)) return;
          if (!part.cells.some(([x, y, z]) => Math.abs(x - cx) <= reach && Math.abs(z - cz) <= reach && Math.abs(y - cy) <= 3)) return;
          part.cells.forEach(([x, y, z]) => { owner.delete(key(x, y, z)); torn.push(at(x, y, z)); });
          parts[i] = null;
        });
        const was = parts.length;
        const removed = before.filter((part, i) => part && !parts[i]).length;
        lay(torn, 4);
        const next = components().count;
        // Equal results are only kept if they do not break the area into more parts.
        if (next < count || (next === count && parts.length - was <= removed)) {
          if (next < count) stale = 0;
          count = next;
        } else {
          parts = before;
          owner.clear();
          owners.forEach((i, k) => owner.set(k, i));
        }
      }

      // Keep only what is joined, stud to stud, to the largest assembly.
      const { find } = components();
      const size = new Map();
      parts.forEach((part, i) => part && size.set(find(i), (size.get(find(i)) || 0) + part.cells.length));
      const main = [...size].sort((a, b) => b[1] - a[1])[0][0];
      let dropped = 0;
      parts.map((part, i) => [part, i]).filter(([part]) => part)
        .sort(([a], [b]) => a.y - b.y || a.x - b.x || a.z - b.z)
        .forEach(([part, i]) => {
          if (find(i) !== main) { dropped++; return; }
          if (part.type === "slope") {
            kit.slope(part.color, part.x, part.z, part.y, 2, 1, part.dir, part.inverted ? { inverted: true } : { curve: true });
            kit.pieces[kit.pieces.length - 1].section = part.sec;
          }
          else kit.box(part.type, part.color, part.x, part.x + part.sx, part.z, part.z + part.sz, part.y, { section: part.sec });
        });
      return dropped;
    }

    return { box, ellipsoid, limb, profile, build, cells, has: (x, y, z) => cells.has(key(x, y, z)) };
  }

  function inPolygon(u, v, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [ax, ay] = poly[i], [bx, by] = poly[j];
      if ((ay > v) !== (by > v) && u < (bx - ax) * (v - ay) / (by - ay) + ax) inside = !inside;
    }
    return inside;
  }

  if (typeof module !== "undefined") module.exports = Sculpt;
  else root.Sculpt = Sculpt;
})(typeof window !== "undefined" ? window : this);
