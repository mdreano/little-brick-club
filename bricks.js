/* Shared brick kit: each model gets its own piece list and the helpers that fill it.
   x, z are in studs; y is height in plates. */
(function (root) {
  "use strict";

  const HEIGHT = { brick: 3, plate: 1, tile: 1 };
  const WIDTHS = { brick: [2, 1], plate: [4, 2, 1], tile: [2, 1] };
  const LENGTHS = {
    brick: { 1: [8, 6, 4, 3, 2, 1], 2: [8, 6, 4, 3, 2] },
    plate: { 1: [8, 6, 4, 3, 2, 1], 2: [12, 10, 8, 6, 4, 3, 2], 4: [10, 8, 6, 4] },
    tile: { 1: [8, 6, 4, 2, 1], 2: [4, 2] }
  };
  const Kind = { brick: "Brick", plate: "Plate", tile: "Tile" };

  function inPolygon(u, v, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [ax, ay] = poly[i], [bx, by] = poly[j];
      if ((ay > v) !== (by > v) && u < (bx - ax) * (v - ay) / (by - ay) + ax) inside = !inside;
    }
    return inside;
  }

  function cellCentres(x0, x1, z0, z1) {
    const cells = [];
    for (let x = x0 + .5; x < x1; x++) for (let z = z0 + .5; z < z1; z++) cells.push([x, z]);
    return cells;
  }

  const lowY = p => p.shape.t === "top" ? p.shape.y0 : p.shape.t === "side" ? Math.min(...p.shape.profile.map(q => q[1])) : p.shape.c[1];
  const frontX = p => p.shape.t === "top" ? Math.min(...p.shape.poly.map(q => q[0])) : p.shape.t === "side" ? (p.shape.axis === "x" ? Math.min(p.shape.a0, p.shape.a0 + p.shape.s) : p.shape.b0) : p.shape.c[0];

  function BrickKit(currentSection) {
    const pieces = [];

    function add(piece) {
      const entry = Object.assign({ section: currentSection(), studs: [], hold: [] }, piece);
      pieces.push(entry);
      return entry;
    }

    function box(kind, color, x0, x1, z0, z1, y, extra) {
      const w = x1 - x0, d = z1 - z0, size = `${Math.min(w, d)} × ${Math.max(w, d)}`;
      return add(Object.assign({
        name: `${Kind[kind]} ${size}`,
        color,
        shape: { t: "top", poly: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0: y, y1: y + HEIGHT[kind] },
        studs: kind === "tile" ? [] : cellCentres(x0, x1, z0, z1)
      }, extra));
    }

    /* Covers a rectangle with standard parts; `stag` shifts the seams so courses lock together. */
    function fill(kind, color, x0, x1, z0, z1, y, options = {}) {
      if (x1 <= x0 || z1 <= z0) return;
      const long = options.long || (x1 - x0 >= z1 - z0 ? "x" : "z");
      const [a0, a1] = long === "x" ? [x0, x1] : [z0, z1];
      let [b, bEnd] = long === "x" ? [z0, z1] : [x0, x1];
      while (b < bEnd) {
        let width = WIDTHS[kind].find(w => w <= bEnd - b && w <= (options.maxWidth || 4));
        if (!LENGTHS[kind][width].some(n => n <= a1 - a0)) width = WIDTHS[kind].find(w => w < width && LENGTHS[kind][w].some(n => n <= a1 - a0)) || 1;
        let a = a0, first = !!options.stag;
        while (a < a1) {
          const left = a1 - a;
          let length = LENGTHS[kind][width].find(n => n <= left);
          if (first && left > 3) length = LENGTHS[kind][width].find(n => n <= 3) || length;
          first = false;
          if (!length) {
            for (let i = 0; i < width; i++) {
              const [bx0, bx1] = [b + i, b + i + 1];
              if (long === "x") box(kind, color, a, a1, bx0, bx1, y); else box(kind, color, bx0, bx1, a, a1, y);
            }
            break;
          }
          if (long === "x") box(kind, color, a, a + length, b, b + width, y);
          else box(kind, color, b, b + width, a, a + length, y);
          a += length;
        }
        b += width;
      }
    }

    function wedge(kind, color, y, poly) {
      const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]);
      const w = Math.ceil(Math.max(...xs) - Math.min(...xs)), d = Math.ceil(Math.max(...zs) - Math.min(...zs));
      const studs = kind === "tile" ? [] : cellCentres(Math.floor(Math.min(...xs)), Math.ceil(Math.max(...xs)), Math.floor(Math.min(...zs)), Math.ceil(Math.max(...zs)))
        .filter(([x, z]) => [[-.2, 0], [.2, 0], [0, -.2], [0, .2]].every(([i, j]) => inPolygon(x + i, z + j, poly)));
      return add({ name: `Wedge ${kind} ${Math.min(w, d)} × ${Math.max(w, d)}`, color, shape: { t: "top", poly, y0: y, y1: y + HEIGHT[kind] }, studs });
    }

    /* `dir` is the direction the slope falls; (x, z) is the min corner of the footprint. */
    function slope(color, x, z, y, length, width, dir, options = {}) {
      const h = options.h || 3, axis = dir[1], s = dir[0] === "+" ? 1 : -1;
      const along = axis === "x" ? x : z, across = axis === "x" ? z : x;
      const a0 = s > 0 ? along : along + length;
      let profile, studRows = [];
      if (options.inverted) {
        profile = [[0, 0], [1, 0], [length, h - .3], [length, h], [0, h]];
        for (let u = .5; u < length; u++) studRows.push(u);
      } else if (options.curve) {
        profile = [[0, 0], [length, 0], [length, .5]];
        for (let i = 1; i <= 8; i++) {
          const t = i / 8;
          profile.push([(1 - t) * (1 - t) * length + 2 * (1 - t) * t * length, (1 - t) * (1 - t) * .5 + 2 * (1 - t) * t * h + t * t * h]);
        }
      } else {
        profile = [[0, 0], [length, 0], [length, .3], [1, h], [0, h]];
        studRows = [.5];
      }
      const studs = [];
      for (const u of studRows) for (let b = across + .5; b < across + width; b++) {
        const a = a0 + s * u;
        studs.push(axis === "x" ? [a, b] : [b, a]);
      }
      const angle = length === 2 ? "45°" : length === 3 ? "33°" : "18°";
      const family = options.curve ? "Curved slope" : options.inverted ? `Inverted slope ${angle}` : `Slope ${angle}`;
      return add({
        name: `${options.glass ? "Windscreen " : ""}${family} ${length} × ${width}`,
        color, shape: { t: "side", axis, a0, s, b0: across, b1: across + width, profile: profile.map(([u, v]) => [u, v + y]) }, studs
      });
    }

    function axial(name, color, axis, x, y, z, profile, hold) {
      return add({ name, color, shape: { t: "axial", axis, c: [x, y, z], profile }, hold });
    }

    function circle(cx, cz, radius, sides = 16) {
      const poly = [];
      for (let i = 0; i < sides; i++) poly.push([cx + radius * Math.cos(i * 2 * Math.PI / sides), cz + radius * Math.sin(i * 2 * Math.PI / sides)]);
      return poly;
    }

    function round(kind, color, x, z, y, extra) {
      return add(Object.assign({ name: `Round ${kind} 1 × 1`, color, shape: { t: "top", poly: circle(x + .5, z + .5, .47), y0: y, y1: y + HEIGHT[kind] }, studs: [[x + .5, z + .5]] }, extra));
    }

    /* A round part centred on (cx, cz), `size` studs across. */
    function disc(kind, color, size, cx, cz, y, extra) {
      const studs = cellCentres(cx - size / 2, cx + size / 2, cz - size / 2, cz + size / 2)
        .filter(([x, z]) => Math.hypot(x - cx, z - cz) < size / 2 - .2);
      return add(Object.assign({ name: `Round ${kind} ${size} × ${size}`, color, shape: { t: "top", poly: circle(cx, cz, size / 2 - .06, 24), y0: y, y1: y + HEIGHT[kind] }, studs }, extra));
    }

    function mirrored(piece) {
      const flip = ([x, z]) => [x, -z];
      const copy = Object.assign({}, piece, { studs: piece.studs.map(flip), hold: piece.hold.map(([x, y, z]) => [x, y, -z]) });
      const shape = Object.assign({}, piece.shape);
      if (shape.t === "top") shape.poly = shape.poly.map(flip).reverse();
      else if (shape.t === "axial") {
        shape.c = [shape.c[0], shape.c[1], -shape.c[2]];
        if (shape.axis === "z") shape.profile = shape.profile.map(([t, r]) => [-t, r]);
      }
      else if (shape.axis === "z") { shape.a0 = -shape.a0; shape.s = -shape.s; }
      else [shape.b0, shape.b1] = [-shape.b1, -shape.b0];
      copy.shape = shape;
      return copy;
    }

    /* Draws one side (z > 0), then adds its reflection. */
    function symmetric(draw) {
      const from = pieces.length;
      draw();
      pieces.slice(from).forEach(piece => pieces.push(mirrored(piece)));
    }

    /* Bottom-up, front-to-back, a handful of parts at a time (top-down for sections hung from below). */
    function stepper(topDown = []) {
      return id => {
        const down = topDown.includes(id);
        const list = pieces.filter(p => p.section === id).sort((a, b) => (down ? lowY(b) - lowY(a) : lowY(a) - lowY(b)) || frontX(a) - frontX(b));
        const steps = [];
        let level = null;
        for (const piece of list) {
          const y = Math.floor(lowY(piece));
          const last = steps[steps.length - 1];
          if (!last || y !== level || last.length >= 8) steps.push([piece]);
          else last.push(piece);
          level = y;
        }
        return steps;
      };
    }

    return { pieces, add, box, fill, wedge, slope, axial, round, disc, circle, mirrored, symmetric, stepper };
  }

  BrickKit.inPolygon = inPolygon;
  if (typeof module !== "undefined") module.exports = BrickKit;
  else root.BrickKit = BrickKit;
})(typeof window !== "undefined" ? window : this);
