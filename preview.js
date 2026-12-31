// Quick look at a model without a browser: `node preview.js silo.js out.png [azimuth] [elevation] [hidden,sections]`
"use strict";
const fs = require("fs"), path = require("path"), zlib = require("zlib");

const COLORS = require("./palette.js").COLORS;
const PLATE = .4;

function rings(piece) {
  const s = piece.shape;
  if (s.t === "top") return [s.poly.map(([x, z]) => [x, s.y0 * PLATE, z]), s.poly.map(([x, z]) => [x, s.y1 * PLATE, z])];
  if (s.t === "side") {
    const ring = b => s.profile.map(([u, y]) => s.axis === "x" ? [s.a0 + s.s * u, y * PLATE, b] : [b, y * PLATE, s.a0 + s.s * u]);
    return [ring(s.b0), ring(s.b1)];
  }
  return s.profile.map(([t, r]) => Array.from({ length: 16 }, (_, i) => {
    const a = i * Math.PI / 8, u = r * Math.cos(a), v = r * Math.sin(a) + s.c[1] * PLATE;
    return s.axis === "x" ? [s.c[0] + t, v, s.c[2] + u] : [s.c[0] + u, v, s.c[2] + t];
  }));
}

/* Side walls as quads plus the two end caps as polygons. */
function faces(piece) {
  const r = rings(piece), out = [];
  for (let k = 0; k + 1 < r.length; k++) for (let i = 0; i < r[k].length; i++) {
    const j = (i + 1) % r[k].length;
    out.push([r[k][i], r[k][j], r[k + 1][j], r[k + 1][i]]);
  }
  out.push(r[0], r[r.length - 1]);
  return out;
}

/* Ear clipping on the face's dominant plane, so concave profiles fill correctly. */
function triangles(face) {
  const n = [0, 0, 0];
  face.forEach((p, i) => {
    const q = face[(i + 1) % face.length];
    n[0] += (p[1] - q[1]) * (p[2] + q[2]);
    n[1] += (p[2] - q[2]) * (p[0] + q[0]);
    n[2] += (p[0] - q[0]) * (p[1] + q[1]);
  });
  const axis = [0, 1, 2].reduce((a, b) => Math.abs(n[b]) > Math.abs(n[a]) ? b : a);
  const [i, j] = [0, 1, 2].filter(a => a !== axis);
  const cross = (a, b, c) => (b[i] - a[i]) * (c[j] - a[j]) - (b[j] - a[j]) * (c[i] - a[i]);
  let area = 0;
  face.forEach((p, k) => { const q = face[(k + 1) % face.length]; area += p[i] * q[j] - q[i] * p[j]; });
  const sign = Math.sign(area), left = face.slice(), out = [];
  while (left.length > 3) {
    const ear = left.findIndex((b, k) => {
      const a = left[(k + left.length - 1) % left.length], c = left[(k + 1) % left.length];
      return cross(a, b, c) * sign > 0 && !left.some(p => p !== a && p !== b && p !== c && cross(a, b, p) * sign >= 0 && cross(b, c, p) * sign >= 0 && cross(c, a, p) * sign >= 0);
    });
    if (ear < 0) break;
    out.push([left[(ear + left.length - 1) % left.length], left[ear], left[(ear + 1) % left.length]]);
    left.splice(ear, 1);
  }
  for (let k = 1; k + 1 < left.length; k++) out.push([left[0], left[k], left[k + 1]]);
  return { normal: n, list: out };
}

function render(model, azimuth = -.75, elevation = .42, hidden = [], width = 1000, height = 1000) {
  const ca = Math.cos(azimuth), sa = Math.sin(azimuth), ce = Math.cos(elevation), se = Math.sin(elevation);
  const project = ([x, y, z]) => {
    const u = x * ca - z * sa, d = x * sa + z * ca;
    return [u, y * ce - d * se, d * ce + y * se];
  };
  const studs = piece => {
    const s = piece.shape;
    if (!piece.studs.length || s.t === "axial") return [];
    const top = (s.t === "top" ? s.y1 : Math.max(...s.profile.map(q => q[1]))) * PLATE;
    return piece.studs.map(([x, z]) => {
      const ring = y => Array.from({ length: 8 }, (_, i) => [x + .3 * Math.cos(i * Math.PI / 4), y, z + .3 * Math.sin(i * Math.PI / 4)]);
      return [ring(top + .17)];
    }).flat();
  };
  const drawn = [];
  for (const piece of model.pieces) {
    if (hidden.includes(piece.section)) continue;
    const hex = COLORS[piece.color];
    if (hex === undefined) throw new Error(`Unknown colour ${piece.color}`);
    for (const face of [...faces(piece), ...studs(piece)]) drawn.push({ hex, ...triangles(face.map(p => p)) });
  }
  const all = drawn.flatMap(f => f.list.flat().map(project));
  const min = [0, 1].map(k => all.reduce((m, p) => Math.min(m, p[k]), Infinity));
  const max = [0, 1].map(k => all.reduce((m, p) => Math.max(m, p[k]), -Infinity));
  const scale = Math.min((width - 40) / (max[0] - min[0]), (height - 40) / (max[1] - min[1]));
  const screen = p => [(p[0] - (min[0] + max[0]) / 2) * scale + width / 2, height / 2 - (p[1] - (min[1] + max[1]) / 2) * scale, p[2]];
  const pixels = Buffer.alloc(width * height * 3, 232), depth = new Float64Array(width * height).fill(-Infinity);
  const light = [-.35, .85, .4];
  for (const { hex, normal, list } of drawn) {
    const length = Math.hypot(...normal) || 1;
    const shade = .55 + .45 * Math.abs(normal.reduce((sum, v, k) => sum + v / length * light[k], 0));
    const rgb = [hex >> 16, (hex >> 8) & 255, hex & 255].map(v => Math.min(255, v * shade));
    for (const tri of list) {
      const [a, b, c] = tri.map(p => screen(project(p)));
      const det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (Math.abs(det) < 1e-9) continue;
      for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); y <= Math.min(height - 1, Math.ceil(Math.max(a[1], b[1], c[1]))); y++) {
        for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); x <= Math.min(width - 1, Math.ceil(Math.max(a[0], b[0], c[0]))); x++) {
          const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / det;
          const v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / det;
          if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
          const z = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]), at = y * width + x;
          if (z <= depth[at]) continue;
          depth[at] = z;
          // A darker rim where a triangle edge is a part edge keeps parts readable.
          pixels.set(rgb, at * 3);
        }
      }
    }
  }
  // Outline pixels at depth jumps.
  const out = Buffer.from(pixels);
  for (let y = 1; y < height; y++) for (let x = 1; x < width; x++) {
    const at = y * width + x;
    if (depth[at] === -Infinity) continue;
    if (Math.abs(depth[at] - depth[at - 1]) > .12 || Math.abs(depth[at] - depth[at - width]) > .12) for (let k = 0; k < 3; k++) out[at * 3 + k] = pixels[at * 3 + k] * .6;
  }
  return png(out, width, height);
}

function png(rgb, width, height) {
  const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = buffer => (buffer.reduce((c, byte) => table[(c ^ byte) & 255] ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]), head = Buffer.alloc(4), tail = Buffer.alloc(4);
    head.writeUInt32BE(data.length);
    tail.writeUInt32BE(crc(body));
    return Buffer.concat([head, body, tail]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) rgb.copy(raw, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

const [file, output = "preview.png", azimuth, elevation, hidden] = process.argv.slice(2);
const model = require(path.resolve(file));
const view = model.view || {};
fs.writeFileSync(output, render(model, azimuth === undefined ? view.azimuth : +azimuth, elevation === undefined ? view.elevation : +elevation, hidden ? hidden.split(",") : []));
console.log(output);
