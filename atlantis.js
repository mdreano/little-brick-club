/* The sunken temple of Atlantis: three tiers, a colonnade round a crystal, and the sea floor. y is in plates. */
(function (root) {
  "use strict";
  const node = typeof module !== "undefined";
  const BrickKit = node ? require("./bricks.js") : root.BrickKit;
  let section = "base";
  const kit = BrickKit(() => section);
  const { pieces, add, box, fill, slope, round, disc, axial, circle, stepper } = kit;

  const custom = (name, color, poly, y0, y1, extra) => add(Object.assign({ name, color, shape: { t: "top", poly, y0, y1 } }, extra));
  const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

  /* ---------- Sea floor ---------- */
  fill("plate", "tan", -20, 20, -16, 18, 0, { long: "z" });
  fill("plate", "tan", -20, 20, -16, 18, 1, { long: "x", stag: true });

  /* ---------- Tiers and stairs ---------- */
  section = "tiers";
  [[14, 10, "darkTan"], [12, 8, "tan"], [10, 6, "white"]].forEach(([w, d, color], i) => {
    fill("brick", color, -w, w, -d, d, 2 + 3 * i, { long: i % 2 ? "z" : "x", stag: true });
  });
  // Gold studs mark the corners of each ledge.
  [[14, 10, 5], [12, 8, 8]].forEach(([w, d, y]) => {
    for (const x of [-w, w - 1]) for (const z of [-d, d - 1]) { round("brick", "gold", x, z, y); round("plate", "transBlue", x, z, y + 3); }
  });
  [[10, 2], [8, 5], [6, 8]].forEach(([z, y]) => {
    fill("plate", "white", -3, 3, z, z + 2, y, { long: "x" });
    fill("tile", "white", -3, 3, z + 1, z + 2, y + 1);
    fill("plate", "white", -3, 3, z, z + 1, y + 1);
  });

  /* ---------- Colonnade ---------- */
  section = "columns";
  const column = (x, z, height, color = "white") => {
    for (let i = 0; i < height; i++) disc("brick", color, 2, x + 1, z + 1, 11 + 3 * i);
  };
  for (const [x, z] of [[-10, 4], [-6, 4], [4, 4], [8, 4], [-10, -6], [-6, -6], [-1, -6], [4, -6], [8, -6], [-10, -1], [8, -1]]) {
    column(x, z, 5);
    disc("plate", "gold", 2, x + 1, z + 1, 26);
  }

  /* ---------- The crystal ---------- */
  section = "crystal";
  disc("brick", "gold", 4, 0, 0, 11);
  disc("plate", "darkBlue", 4, 0, 0, 14);
  custom("Crystal prism", "transBlue", circle(0, 0, 1.4, 6), 15, 22, { studs: [[0, 0]] });
  custom("Crystal point", "transClear", circle(0, 0, .8, 6), 22, 25, { studs: [[0, 0]] });
  round("plate", "transBlue", -.5, -.5, 25);
  for (const [x, z] of [[-4, -3], [3, -3], [-4, 2], [3, 2]]) {
    round("brick", "gold", x, z, 11);
    round("brick", "transBlue", x, z, 14);
  }

  /* ---------- Roof ---------- */
  section = "roof";
  fill("plate", "white", -11, 11, -7, 7, 27, { long: "z" });
  fill("plate", "white", -11, 11, -7, 7, 28, { long: "x", stag: true });
  // Gold frieze round the edge.
  for (const z of [-7, 6]) fill("tile", "gold", -11, 11, z, z + 1, 29);
  for (const x of [-11, 10]) fill("tile", "gold", x, x + 1, -6, 6, 29, { long: "z" });
  const ROOF = 29;
  [[3, 0], [1, 1]].forEach(([inner, row]) => {
    for (const [z, dir] of [[inner, "+z"], [-inner - 3, "-z"]]) {
      for (let x = -10; x < 10; x += 4) slope("sandGreen", x, z, ROOF + 3 * row, 3, 4, dir);
    }
    for (const x of [-10, 9]) fill("brick", "white", x, x + 1, -inner, inner, ROOF + 3 * row, { long: "z", stag: row % 2 === 0 });
  });
  for (let x = -10; x < 10; x += 2) for (const [z, dir] of [[0, "+z"], [-2, "-z"]]) slope("gold", x, z, ROOF + 6, 2, 2, dir, { curve: true });
  // Ornaments on the gable ends.
  for (const x of [-11, 10]) for (const z of [-7, 6]) round("brick", "gold", x, z, 30, { hold: [[x + .5, 29.5, z + .5]] });

  /* ---------- Poseidon's tridents ---------- */
  section = "tridents";
  for (const x of [-12.5, 12.5]) {
    const z = 12.5;
    disc("brick", "darkGray", 3, x, z, 2);
    disc("plate", "gold", 3, x, z, 5);
    custom("Trident shaft", "gold", circle(x, z, .35, 10), 6, 22, { studs: [[x, z]] });
    custom("Trident yoke", "gold", rect(x - 1.5, x + 1.5, z - .3, z + .3), 22, 23, { studs: [[x - 1.2, z], [x, z], [x + 1.2, z]] });
    for (const dx of [-1.2, 0, 1.2]) custom("Trident prong", "gold", circle(x + dx, z, .25, 8), 23, dx ? 27 : 29);
  }

  /* ---------- Ruins ---------- */
  section = "ruins";
  [[-18, 4, 3], [-18, -4, 2], [-18, -12, 4], [16, -12, 2], [16, -3, 4], [16, 5, 1]].forEach(([x, z, height]) => {
    disc("plate", "lightGray", 2, x + 1, z + 1, 2);
    for (let i = 0; i < height; i++) disc("brick", i % 2 ? "lightGray" : "white", 2, x + 1, z + 1, 3 + 3 * i);
  });
  axial("Fallen column", "lightGray", "x", -10, 4.5, -13.5, [[0, 1], [7, 1]], [[-7, 1.5, -13.5]]);
  axial("Fallen column drum", "white", "x", -1.5, 4.5, -13, [[0, 1], [2, 1]], [[-.5, 1.5, -13]]);

  /* ---------- Coral, weed and fish ---------- */
  section = "reef";
  const coral = (x, z, color) => {
    round("brick", color, x, z, 2);
    round("brick", color, x, z, 5);
    box("plate", color, x - 1, x + 2, z, z + 1, 8);
    round("brick", color, x - 1, z, 9);
    round("brick", color, x + 1, z, 9);
    round("brick", color, x + 1, z, 12);
    round("plate", "yellow", x - 1, z, 12);
  };
  coral(-17, 13, "red");
  coral(17, 12, "orange");
  coral(8, -14, "red");
  coral(-17, -9, "orange");
  [[-8, 13, 3], [-7, 15, 2], [7, 14, 4], [9, 12, 2], [17, 0, 3], [5, -14, 2], [-18, 9, 4], [13, -14, 3]].forEach(([x, z, height]) => {
    for (let i = 0; i < height; i++) round("brick", i % 2 ? "green" : "darkGreen", x, z, 2 + 3 * i);
    round("plate", "transGreen", x, z, 2 + 3 * height);
  });
  for (const [x, z] of [[-6, 11], [5, 16], [-14, 15], [14, 16], [-16, 0], [11, -12], [-13, -14]]) box("tile", "transBlue", x, x + 2, z, z + 2, 2);

  section = "fish";
  [[-16, 6, 20, "orange"], [16, 8, 26, "yellow"], [-16, -7, 30, "yellow"], [15, -8, 18, "orange"]].forEach(([x, z, y, color]) => {
    custom("Clear rod", "transClear", circle(x + .5, z + .5, .2, 8), 2, y, { studs: [[x + .5, z + .5]] });
    add({ name: "Fish", color, shape: { t: "side", axis: "x", a0: x - 1.5, s: 1, b0: z, b1: z + 1, profile: [[0, 1.5], [1, 0], [2.6, 0], [3.3, 1.2], [4.2, 0], [4.2, 3.5], [3.3, 2.3], [2.6, 3.5], [1, 3.5]].map(([u, v]) => [u, v + y]) } });
  });

  const SECTIONS = [
    ["base", "Sea floor", "Sand-coloured plates in two crossed layers."],
    ["tiers", "Tiers", "Three stepped terraces and the grand stair."],
    ["columns", "Colonnade", "Eleven marble columns with gold capitals."],
    ["crystal", "Crystal", "The power of Atlantis on a golden stand."],
    ["roof", "Temple roof", "A sea-green pediment with a gold ridge."],
    ["tridents", "Tridents", "Poseidon's marks guard the stair."],
    ["ruins", "Ruins", "Broken and fallen columns."],
    ["reef", "Reef", "Coral, weed and pools of light."],
    ["fish", "Fish", "Carried on clear rods."]
  ].map(([id, name, note]) => ({ id, name, note }));

  const assembly = SECTIONS.map((sec, i) => Object.assign({ add: [sec.id], text: sec.note }, i ? { from: [0, 24, 0] } : null));

  const api = {
    id: "atlantis", name: "Atlantis", icon: "🔱", title: "The lost temple of Atlantis.",
    intro: "A marble temple on the sea floor, ringed by ruins and reef. Lift the roof to see the crystal.",
    pieces, sections: SECTIONS, assembly, stepsFor: stepper(),
    open: { label: ["Lift the roof", "Close the temple"], sections: ["roof"], shift: [0, 26, 0] },
    view: { azimuth: -.45, elevation: .34 }
  };
  if (node) module.exports = api;
  else root.Atlantis = api;
})(typeof window !== "undefined" ? window : this);
