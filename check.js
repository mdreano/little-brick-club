// Run with `node check.js`: rejects overlapping parts and parts that nothing holds.
"use strict";
const { inPolygon } = require("./bricks.js");

function contains(piece, x, y, z) {
  const s = piece.shape;
  if (s.t === "top") return y > s.y0 && y < s.y1 && inPolygon(x, z, s.poly);
  if (s.t === "side") {
    const u = ((s.axis === "x" ? x : z) - s.a0) * s.s, b = s.axis === "x" ? z : x;
    return b > s.b0 && b < s.b1 && inPolygon(u, y, s.profile);
  }
  const t = (s.axis === "x" ? x - s.c[0] : z - s.c[2]);
  const radial = Math.hypot((y - s.c[1]) * .4, s.axis === "x" ? z - s.c[2] : x - s.c[0]);
  for (let i = 0; i + 1 < s.profile.length; i++) {
    const [t0, r0] = s.profile[i], [t1, r1] = s.profile[i + 1];
    if (t >= Math.min(t0, t1) && t <= Math.max(t0, t1) && t1 !== t0) return radial < r0 + (r1 - r0) * (t - t0) / (t1 - t0);
  }
  return false;
}

/* [x0, x1, y0, y1, z0, z1] around one part, so only nearby samples are tested. */
function bounds(piece) {
  const s = piece.shape;
  if (s.t === "top") {
    const xs = s.poly.map(p => p[0]), zs = s.poly.map(p => p[1]);
    return [Math.min(...xs), Math.max(...xs), s.y0, s.y1, Math.min(...zs), Math.max(...zs)];
  }
  if (s.t === "side") {
    const a = s.profile.map(q => s.a0 + s.s * q[0]), ys = s.profile.map(q => q[1]);
    const along = [Math.min(...a), Math.max(...a)];
    const [x0, x1, z0, z1] = s.axis === "x" ? [...along, s.b0, s.b1] : [s.b0, s.b1, ...along];
    return [x0, x1, Math.min(...ys), Math.max(...ys), z0, z1];
  }
  const ts = s.profile.map(q => q[0]), r = Math.max(...s.profile.map(q => q[1]));
  const length = [Math.min(...ts), Math.max(...ts)], [cx, cy, cz] = s.c;
  const [x0, x1, z0, z1] = s.axis === "x" ? [cx + length[0], cx + length[1], cz - r, cz + r] : [cx - r, cx + r, cz + length[0], cz + length[1]];
  return [x0, x1, cy - r / .4, cy + r / .4, z0, z1];
}

// Samples sit every quarter stud (offset off the seams) and in the middle of every plate.
const start = v => Math.ceil((v - .125) / .25) * .25 + .125;

function check(model) {
  const { pieces, sections, stepsFor, assembly } = model;
  const cells = new Map(), overlaps = new Map();
  pieces.forEach((piece, id) => {
    const [x0, x1, y0, y1, z0, z1] = bounds(piece);
    for (let x = start(x0); x < x1; x += .25) for (let z = start(z0); z < z1; z += .25) {
      for (let y = Math.floor(y0) + .5; y < y1; y++) {
        if (!contains(piece, x, y, z)) continue;
        const key = `${x},${y},${z}`, other = cells.get(key);
        if (other === undefined) cells.set(key, id);
        else {
          const pair = `${other}/${id}`;
          overlaps.set(pair, (overlaps.get(pair) || 0) + 1);
        }
      }
    }
  });

  const parent = pieces.map((_, i) => i);
  const find = i => parent[i] === i ? i : (parent[i] = find(parent[i]));
  const join = (a, b) => { parent[find(a)] = find(b); };
  const boxes = pieces.map(bounds);
  const touch = (id, x, y, z) => pieces.forEach((other, o) => {
    const b = boxes[o];
    if (o !== id && x >= b[0] && x <= b[1] && z >= b[4] && z <= b[5] && contains(other, x, y, z)) join(id, o);
  });
  pieces.forEach((piece, id) => {
    const s = piece.shape;
    if (piece.studs.length) {
      const top = s.t === "top" ? s.y1 : Math.max(...s.profile.map(q => q[1]));
      for (const [x, z] of piece.studs) touch(id, x, top + .1, z);
    }
    // A hold is a clip or pin, so it has to be on the part itself, not somewhere across the model.
    const own = boxes[id];
    for (const [x, y, z] of piece.hold) {
      if (x < own[0] - .6 || x > own[1] + .6 || y < own[2] - 1.6 || y > own[3] + 1.6 || z < own[4] - .6 || z > own[5] + .6) continue;
      touch(id, x, y, z);
    }
  });

  const describe = i => `${pieces[i].section}: ${pieces[i].color} ${pieces[i].name} ${JSON.stringify(boxes[i].map(v => +v.toFixed(2)))}`;
  const groups = new Map();
  pieces.forEach((_, i) => { const root = find(i); if (!groups.has(root)) groups.set(root, []); groups.get(root).push(i); });
  const loose = [...groups.values()].sort((a, b) => b.length - a.length).slice(1);

  const listed = new Set(assembly.flatMap(entry => entry.add));
  const missing = pieces.filter(p => !listed.has(p.section)).length;
  const steps = [...listed].reduce((n, id) => n + stepsFor(id).length, 0);
  console.log(`${model.name}: ${pieces.length} pieces, ${new Set(pieces.map(p => p.name)).size} part shapes, ${sections.length} sections, ${steps} build steps`);
  const real = [...overlaps].filter(([, count]) => count > 2);
  console.log(`  overlapping pairs: ${real.length}`);
  real.slice(0, 20).forEach(([pair, count]) => console.log(`    ${count}: ${pair.split("/").map(Number).map(describe).join("  <>  ")}`));
  console.log(`  loose groups: ${loose.length}`);
  loose.slice(0, 20).forEach(group => console.log(`    ${group.length} × e.g. ${describe(group[0])}`));
  if (missing) console.log(`  pieces never assembled: ${missing}`);
  return !real.length && !loose.length && !missing;
}

// `node check.js [file.js ...]` checks only those models.
const ALL = ["silo", "knight", "house", "dinosaur", "car", "atlantis", "galleon", "shuttle"].map(id => `${id}.js`);
const files = process.argv.slice(2).length ? process.argv.slice(2) : ALL.filter(file => require("fs").existsSync(require("path").join(__dirname, file)));
const results = files.map(file => check(require(require("path").resolve(__dirname, file))));
process.exit(results.every(Boolean) ? 0 : 1);
