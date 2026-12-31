/* A timber-framed cottage with a garden. The front faces +z; y is in plates. */
(function (root) {
  "use strict";
  const node = typeof module !== "undefined";
  const BrickKit = node ? require("./bricks.js") : root.BrickKit;
  const Sculpt = node ? require("./sculpt.js") : root.Sculpt;
  let section = "base";
  const kit = BrickKit(() => section);
  const { pieces, add, box, fill, slope, round, axial, stepper } = kit;

  const custom = (name, color, x0, x1, y0, y1, z0, z1, extra) => add(Object.assign({ name, color, shape: { t: "top", poly: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1 } }, extra));

  /* ---------- Garden ---------- */
  fill("plate", "green", -12, 26, -12, 14, 0, { long: "z" });
  // The top layer leaves a plank floor inside the house.
  fill("plate", "tan", 1, 19, -7, 7, 1, { long: "x", stag: true });
  for (const [x0, x1, z0, z1] of [[-12, 26, -12, -7], [-12, 26, 7, 14], [-12, 1, -7, 7], [19, 26, -7, 7]]) fill("plate", "green", x0, x1, z0, z1, 1, { long: "x", stag: true });

  /* ---------- Walls ---------- */
  const GLASS = [
    // [x0, x1, z0, z1, y0, courses]
    [3, 6, 7, 8, 8, 3], [14, 17, 7, 8, 8, 3], [0, 1, -2, 2, 8, 3], [4, 8, -8, -7, 8, 3], [12, 16, -8, -7, 8, 3],
    [3, 6, 7, 8, 25, 3], [8, 12, 7, 8, 25, 3], [14, 17, 7, 8, 25, 3], [0, 1, -2, 2, 25, 3], [8, 12, -8, -7, 25, 3]
  ];
  const ring = (s, y0, y1, color) => {
    s.box(0, 20, y0, y1, -8, 8).fill(color);
    s.box(1, 19, y0, y1, -7, 7).carve();
    for (const [x0, x1, z0, z1, wy, courses] of GLASS) s.box(x0, x1, wy, wy + 3 * courses, z0, z1).carve();
  };

  section = "walls";
  custom("Front door", "reddishBrown", 9, 11, 2, 17, 7, 8, { studs: [[9.5, 7.5], [10.5, 7.5]] });
  axial("Door knob", "gold", "z", 10.5, 9, 8, [[0, .2], [.35, .3]], [[10.5, 9.5, 7.7]]);
  const ground = Sculpt(kit);
  ring(ground, 2, 20, "lightGray");
  ground.box(9, 11, 2, 17, 7, 8).carve();
  ground.box(0, 20, 2, 5, -8, 8).paint("darkGray");
  ground.build(() => "walls", { slopes: false });

  section = "upper";
  fill("plate", "reddishBrown", 0, 20, -8, 8, 20, { long: "z" });
  fill("plate", "tan", 0, 20, -8, 8, 21, { long: "x" });
  const first = Sculpt(kit);
  ring(first, 22, 37, "white");
  first.box(0, 20, 22, 37, -8, 8).paint("reddishBrown", (x, y, z, c) => {
    if (c.y < 25 || c.y >= 34) return true;
    if ((c.z === 7 || c.z === -8) && (c.x === 0 || c.x === 19 || c.x === 7 || c.x === 12)) return true;
    return (c.x === 0 || c.x === 19) && (c.z === -8 || c.z === 7 || c.z === -3 || c.z === 2);
  });
  first.build(() => "upper", { slopes: false });

  for (const [x0, x1, z0, z1, y, courses] of GLASS) {
    section = y < 20 ? "walls" : "upper";
    for (let i = 0; i < courses; i++) box("brick", "transClear", x0, x1, z0, z1, y + 3 * i);
  }
  // Window boxes with flowers.
  for (const [x0, y, name] of [[3, 7, "walls"], [14, 7, "walls"], [3, 24, "upper"], [14, 24, "upper"]]) {
    section = name;
    box("plate", "darkBrown", x0, x0 + 3, 8, 9, y, { hold: [[x0 + 1.5, y + .5, 7.7]] });
    ["red", "yellow", "red"].forEach((color, i) => round("plate", color, x0 + i, 8, y + 1));
  }

  /* ---------- Furniture ---------- */
  section = "walls";
  // Table, stools and a rug.
  fill("tile", "darkRed", 3, 11, -4, 3, 2);
  for (const x of [5, 8]) round("brick", "reddishBrown", x, -1, 3, { hold: [[x + .5, 1.6, -.5]] });
  box("plate", "tan", 4, 10, -2, 1, 6);
  round("plate", "white", 6, -1, 7);
  for (const x of [2, 11]) { round("brick", "darkBrown", x, -1, 2); round("plate", "tan", x, -1, 5); }
  // Fireplace against the chimney wall.
  box("brick", "darkGray", 17, 19, -3, -2, 2);
  box("brick", "darkGray", 17, 19, 2, 3, 2);
  box("brick", "darkGray", 17, 19, -3, -2, 5);
  box("brick", "darkGray", 17, 19, 2, 3, 5);
  box("plate", "darkBrown", 17, 19, -3, 3, 8);
  for (const [z, color] of [[-1, "orange"], [0, "yellow"]]) round("brick", color, 18, z, 2);
  section = "upper";
  // Bed, chest and a candle.
  box("brick", "reddishBrown", 2, 9, -6, -2, 22);
  box("plate", "white", 2, 4, -6, -2, 25);
  box("plate", "blue", 4, 9, -6, -2, 25);
  box("brick", "darkBrown", 14, 17, -6, -4, 22);
  box("tile", "gold", 14, 17, -6, -4, 25);
  round("brick", "white", 11, -6, 22);
  round("plate", "orange", 11, -6, 25);

  /* ---------- Roof ---------- */
  section = "roof";
  const ROOF = 37;
  for (let row = 0; row < 8; row++) {
    const y = ROOF + 3 * row, inner = 7 - row;
    for (const [z, dir] of [[inner, "+z"], [-inner - 2, "-z"]]) {
      for (let x = -1; x < 20;) {
        const width = Math.min(x === -1 && row % 2 ? 2 : 4, 20 - x);
        slope(row === 7 ? "darkBrown" : "darkRed", x, z, y, 2, width, dir);
        x += width;
      }
    }
    if (inner > 0) for (const x of [0, 19]) fill("brick", "white", x, x + 1, -inner, inner, y, { long: "z", stag: row % 2 === 0 });
  }
  for (let x = -1; x < 20; x += 3) box("plate", "darkBrown", x, x + 3, -1, 1, ROOF + 24);
  for (let x = 0; x < 19; x += 2) box("tile", "darkGray", x, x + 2, -1, 1, ROOF + 25);

  /* ---------- Chimney ---------- */
  section = "chimney";
  for (let i = 0; i < 22; i++) {
    const y = 2 + 3 * i, color = i % 5 === 3 ? "darkGray" : "lightGray";
    if (i % 2) { box("brick", color, 20, 22, -2, 0, y); box("brick", color, 20, 22, 0, 2, y); }
    else box("brick", color, 20, 22, -2, 2, y);
  }
  box("plate", "darkGray", 20, 22, -2, 2, 68);
  for (const z of [-2, 1]) round("brick", "darkRed", 20, z, 69);

  /* ---------- Tree, path and fence ---------- */
  section = "tree";
  for (let i = 0; i < 6; i++) box("brick", "reddishBrown", -8, -6, -5, -3, 2 + 3 * i);
  const crown = Sculpt(kit);
  crown.ellipsoid([-7, 11.6, -4], [4.6, 5, 4.6]).fill("green");
  crown.ellipsoid([-7, 14, -4], [3.4, 3.4, 3.4]).fill("darkGreen");
  crown.box(-8, -6, 0, 20, -5, -3).carve();
  crown.build(() => "tree", { slopes: false });

  section = "garden";
  for (let z = 8; z < 14; z += 1) box("tile", z % 2 ? "tan" : "darkTan", 9, 11, z, z + 1, 2);
  for (const [x0, x1] of [[-11, 8], [12, 25]]) {
    for (let x = x0; x < x1; x += 3) { round("brick", "white", x, 12, 2); round("brick", "white", x, 12, 5); }
    round("brick", "white", x1, 12, 2);
    round("brick", "white", x1, 12, 5);
    for (let x = x0; x < x1; x += 4) box("plate", "white", x, Math.min(x + 4, x1 + 1), 12, 13, 8);
  }
  [[-5, 7, "red"], [-3, 9, "yellow"], [-8, 6, "orange"], [15, 10, "red"], [18, 9, "white"], [22, 7, "yellow"], [23, -6, "red"], [-4, -9, "white"]].forEach(([x, z, color]) => {
    round("brick", "darkGreen", x, z, 2);
    round("plate", color, x, z, 5);
  });

  const SECTIONS = [
    ["base", "Garden plate", "Two crossed layers of green."],
    ["walls", "Ground floor", "Stone walls, door, windows, table and fireplace."],
    ["upper", "Upper floor", "Timber frame and a bedroom."],
    ["roof", "Roof", "Forty-five degree tiles and two gables."],
    ["chimney", "Chimney", "A stone stack up the side."],
    ["tree", "Tree", "A round-crowned tree."],
    ["garden", "Path and fence", "Stepping tiles, white fence and flowers."]
  ].map(([id, name, note]) => ({ id, name, note }));

  const assembly = SECTIONS.map((sec, i) => Object.assign({ add: [sec.id], text: sec.note }, i ? { from: [0, 24, 0] } : null));

  const api = {
    id: "house", name: "Cottage", icon: "🏠", title: "The timber cottage.",
    intro: "Stone below, timber frame above and a red roof. Lift the top to find the fireplace and the bedroom.",
    pieces, sections: SECTIONS, assembly, stepsFor: stepper(),
    open: { label: ["Lift the roof floor", "Close the house"], sections: ["upper", "roof"], shift: [0, 32, 0] },
    view: { azimuth: -.45, elevation: .3 }
  };
  if (node) module.exports = api;
  else root.House = api;
})(typeof window !== "undefined" ? window : this);
