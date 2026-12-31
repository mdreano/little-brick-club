/* Pirate galleon. x runs bow to stern, z across the beam (studs); y is height in plates. */
(function (root) {
  "use strict";

  const BrickKit = root.BrickKit || require("./bricks.js");
  let section = "";
  const { pieces, add, box, fill, wedge, slope, axial, round, disc, circle, symmetric, stepper } = BrickKit(() => section);

  const WOOD = "reddishBrown";
  // One entry per brick course of the hull: where the bow and stern end, and half the beam.
  const BOW = [9, 8, 7, 6, 5, 4];
  const STERN = [32, 34, 35, 36, 37, 37];
  const HALF = [2, 3, 4, 5, 5, 5];
  const PAINT = ["black", "darkRed", WOOD, WOOD, "black", WOOD];
  const MIDSHIP = 13;
  const PORTS = [15, 19, 23, 27];

  /* The pointed front of one course: a raked stem, then wedges widening to full beam. */
  function prow(k) {
    const y = 3 * k, half = HALF[k], color = PAINT[k];
    const front = BOW[k] + (k ? 2 : 0), end = front + half;
    if (k) slope(color, BOW[k], -1, y, 2, 2, "-x", { inverted: true });
    symmetric(() => {
      wedge("brick", color, y, [[front, 0], [end, 0], [end, half], [front, 1]]);
      // The gun deck walls run forward into the bow, so leave their row free up there.
      fill("brick", color, end, MIDSHIP, 0, k < 4 ? half : half - 1, y, { long: "x" });
    });
  }

  /* Each lower course steps one stud wider on inverted slopes, leaving the hold hollow. */
  function flare(k) {
    const inner = HALF[k] - 2;
    symmetric(() => {
      for (let x = MIDSHIP; x < STERN[k]; x += 2)
        slope(PAINT[k], x, inner, 3 * k, 2, Math.min(2, STERN[k] - x), "+z", { inverted: true });
    });
  }

  /* ---------- 1. Keel and lower hull ---------- */
  function hull() {
    section = "hull";
    prow(0);
    fill("brick", "black", MIDSHIP, STERN[0], -2, 2, 0, { long: "x" });
    prow(1);
    flare(1);
    fill("brick", PAINT[1], MIDSHIP, STERN[1], -1, 1, 3, { long: "x", stag: true });
    for (const k of [2, 3]) {
      prow(k);
      flare(k);
      fill("brick", PAINT[k], STERN[k] - 2, STERN[k], 2 - HALF[k], HALF[k] - 2, 3 * k, { long: "z" });
    }
    add({
      name: "Rudder", color: "black",
      shape: { t: "side", axis: "x", a0: 32, s: 1, b0: -.2, b1: .2, profile: [[0, 0], [1.5, 0], [3.5, 6], [5, 12], [4, 12], [4, 9], [3, 9], [3, 6], [2, 6], [2, 3], [0, 3]] },
      hold: [[31.8, 1.5, 0]]
    });
  }

  /* ---------- 2. Cargo ---------- */
  function cargo() {
    section = "cargo";
    for (const [x, z] of [[15, -1], [15, 1], [17, 1]]) {
      disc("brick", WOOD, 2, x, z, 6, { name: "Barrel 2 × 2" });
      disc("plate", "darkGray", 2, x, z, 9);
    }
    box("brick", "tan", 19, 21, -2, 0, 6);
    box("brick", "tan", 19, 21, 0, 2, 6);
    box("brick", "tan", 19, 21, -1, 1, 9);
    box("brick", WOOD, 23, 27, -1, 1, 6);
    slope(WOOD, 23, -1, 9, 2, 2, "-x", { curve: true });
    slope(WOOD, 25, -1, 9, 2, 2, "+x", { curve: true });
    for (const [x, z] of [[28, -2], [28, 0], [29, -1], [30, 1], [28, 1], [31, -1]]) round("plate", "gold", x, z, 6);
    round("plate", "gold", 29, -1, 7);
  }

  /* ---------- 3. Cannons ---------- */
  function guns() {
    section = "guns";
    symmetric(() => {
      for (const x of PORTS) {
        box("plate", "darkGray", x, x + 2, 3, 5, 12);
        axial("Cannon barrel", "black", "z", x + 1, 14.2, 3.5, [[0, .4], [.3, .42], [2.8, .27], [3.1, .34]], [[x + 1, 12.5, 4]]);
      }
    });
  }

  /* ---------- 4. Gun deck walls and trim ---------- */
  function upper() {
    section = "upper";
    for (const k of [4, 5]) {
      const y = 3 * k;
      prow(k);
      symmetric(() => {
        if (k === 4) {
          let from = BOW[k] + 2 + HALF[k];
          for (const port of [...PORTS, STERN[k]]) {
            fill("brick", PAINT[k], from, port, 4, 5, y, { long: "x" });
            from = port + 2;
          }
        } else fill("brick", PAINT[k], BOW[k] + 2 + HALF[k], STERN[k], 4, 5, y, { long: "x", stag: true });
      });
      fill("brick", PAINT[k], STERN[k] - 1, STERN[k], -4, 4, y, { long: "z" });
    }
    box("plate", "gold", 4, 6, -1, 1, 18);
    symmetric(() => {
      wedge("plate", "gold", 18, [[6, 0], [11, 0], [11, 5], [6, 1]]);
      fill("plate", "gold", 11, MIDSHIP, 0, 5, 18, { long: "x" });
      fill("plate", "gold", MIDSHIP, 37, 4, 5, 18, { long: "x" });
    });
    fill("plate", "gold", 36, 37, -4, 4, 18, { long: "z" });
  }

  /* ---------- 5. Deck ---------- */
  function deck() {
    section = "deck";
    box("plate", "tan", 4, 6, -1, 1, 19);
    symmetric(() => {
      wedge("plate", "tan", 19, [[6, 0], [11, 0], [11, 5], [6, 1]]);
      fill("plate", "tan", 11, MIDSHIP, 0, 5, 19, { long: "x" });
    });
    for (let x = MIDSHIP; x < 37; x += 2) box("plate", "tan", x, x + 2, -5, 5, 19);
    for (const x of [15, 23]) box("tile", "darkGray", x, x + 2, -2, 2, 20, { name: "Grille tile 2 × 4" });
  }

  /* ---------- 6. Stern castle ---------- */
  function castle() {
    section = "castle";
    const glass = { name: "Window 1 × 2" };
    for (const [y, windows] of [[20, false], [23, true], [26, false]]) {
      symmetric(() => {
        if (!windows) return fill("brick", WOOD, 29, 36, 4, 5, y, { long: "x", stag: y > 20 });
        for (const x of [29, 33]) box("brick", WOOD, x, x + 1, 4, 5, y);
        for (const x of [30, 34]) box("brick", "glass", x, x + 2, 4, 5, y, glass);
        box("brick", WOOD, 32, 33, 4, 5, y);
      });
      // Front wall with a door, then the windowed transom.
      for (const [z0, z1] of [[-5, -1], [1, 5]]) box("brick", WOOD, 28, 29, z0, z1, y);
      box("brick", y < 26 ? "tan" : WOOD, 28, 29, -1, 1, y);
      if (!windows) fill("brick", WOOD, 36, 37, -5, 5, y, { long: "z" });
      else {
        for (const z of [-5, -1, 0, 4]) box("brick", "gold", 36, 37, z, z + 1, y);
        for (const z of [-4, -2, 1, 3]) box("brick", "glass", 36, 37, z, z + 1, y, { name: "Window 1 × 1" });
      }
    }
    for (let x = 27; x < 37; x += 2) box("plate", "tan", x, x + 2, -5, 5, 29);
    symmetric(() => {
      for (const x of [27, 30, 33]) round("brick", WOOD, x, 4, 30);
      round("brick", "transYellow", 36, 4, 30, { name: "Lantern 1 × 1" });
      round("plate", "gold", 36, 4, 33);
      fill("tile", WOOD, 27, 34, 4, 5, 33, { long: "x" });
    });
    round("brick", WOOD, 28, 0, 30);
    axial("Ship’s wheel", "gold", "x", 27.8, 33.5, .5, [[0, .7], [.18, .7]], [[28.1, 32.5, .5]]);
  }

  /* ---------- 7–9. Masts, yards and sails ---------- */
  function column(x, base, count) {
    for (let i = 0; i < count; i++) disc("brick", WOOD, 2, x + 1, 0, base + 3 * i, { name: "Mast section 2 × 2" });
  }
  function pole(x, y0, y1) {
    add({ name: `Mast pole ${Math.round((y1 - y0) / 3)} bricks`, color: WOOD, shape: { t: "top", poly: circle(x + 1, 0, .2, 12), y0, y1 }, hold: [[x + 1, y0 - .5, 0]] });
  }
  function yard(at, y, half, holdAt) {
    axial(`Yard ${half * 2} long`, "black", "z", at, y, 0, [[-half, .18], [half, .18]], [[holdAt, y, 0]]);
  }
  /* A sail is a thin curved panel hung between two yards, billowing towards the bow. */
  function sail(at, low, high, panels) {
    const bulge = t => Math.sin(Math.PI * t) * Math.min(1.8, (high - low) * .1);
    const steps = Array.from({ length: 11 }, (_, i) => i / 10);
    const profile = [...steps.map(t => [bulge(t) + .16, low + (high - low) * t]), ...steps.slice().reverse().map(t => [bulge(t), low + (high - low) * t])];
    const a0 = at - .18;
    for (const [z0, z1, color] of panels) {
      add({
        name: `Sail panel ${z1 - z0} × ${Math.round((high - low) / 3)}`, color,
        shape: { t: "side", axis: "x", a0, s: -1, b0: z0, b1: z1, profile },
        hold: [[at - .08, high, (z0 + z1) / 2], [at - .08, low, (z0 + z1) / 2]]
      });
    }
  }
  /* Yards, sail and poles hung in front of a mast whose left edge is x. */
  function rig(x, low, high, half, panels, onPole) {
    const at = onPole ? x + .62 : x - .12;
    for (const y of [low, high]) yard(at, y, half, onPole ? x + .92 : x + .15);
    sail(at, low, high, panels);
  }
  function crowsNest(x, y) {
    disc("plate", WOOD, 4, x + 1, 0, y);
    for (const [dx, z] of [[-1, -1], [-1, 0], [2, -1], [2, 0]]) round("brick", "black", x + dx, z, y + 1);
  }
  const stripes = (half, width, colors) => colors.map((color, i) => [-half + .5 + i * width, -half + .5 + (i + 1) * width, color]);

  function foremast() {
    section = "foremast";
    column(9, 20, 8);
    rig(9, 27, 41, 6, stripes(6, 11 / 3, ["white", "red", "white"]));
    crowsNest(9, 44);
    pole(9, 45, 60);
    rig(9, 49, 57, 3, [[-2.5, 2.5, "white"]], true);
  }

  function mainmast() {
    section = "mainmast";
    column(19, 20, 10);
    rig(19, 28, 46, 7, stripes(7, 13 / 5, ["white", "red", "white", "red", "white"]));
    crowsNest(19, 50);
    pole(19, 51, 69);
    rig(19, 56, 65, 4, [[-3.5, 3.5, "white"]], true);
    add({
      name: "Pirate flag 4 × 2", color: "black", print: "skull", face: 0,
      shape: { t: "top", poly: [[20.2, -.06], [24.2, -.06], [24.2, .06], [20.2, .06]], y0: 62, y1: 69 },
      hold: [[20.1, 65, 0]]
    });
  }

  function mizzen() {
    section = "mizzen";
    column(32, 30, 6);
    rig(32, 37, 47, 4, [[-3.5, 3.5, "white"]]);
    pole(32, 48, 57);
    add({
      name: "Pennant", color: "red",
      shape: { t: "side", axis: "x", a0: 33.2, s: 1, b0: -.06, b1: .06, profile: [[0, 53], [3.5, 55], [0, 57]] },
      hold: [[33.1, 55, 0]]
    });
  }

  /* ---------- 10. Rails and bowsprit ---------- */
  function fittings() {
    section = "fittings";
    symmetric(() => {
      for (const x of [13, 16, 19, 22, 25, 27]) round("brick", "gold", x, 4, 20);
      fill("tile", WOOD, 13, 28, 4, 5, 23, { long: "x" });
      round("brick", "gold", 8, 1, 20);
      for (const x of [11, 12]) round("brick", "gold", x, 4, 20);
      fill("tile", WOOD, 11, 13, 4, 5, 23, { long: "x" });
    });
    axial("Bowsprit", WOOD, "x", 5, 21, 0, [[-9, .14], [0, .28]], [[4.8, 19.5, 0]]);
  }

  /* ---------- 11. The sea ---------- */
  function sea() {
    section = "sea";
    // Two crossed layers so that the plates hold each other together.
    fill("plate", "darkBlue", -2, 42, -10, 10, -2, { long: "z" });
    fill("plate", "blue", -2, 42, -10, 10, -1, { long: "x", stag: true });
    for (const [x, z, dir] of [[-1, -7, "-x"], [3, 5, "-x"], [8, -8, "-x"], [13, 7, "-x"], [18, -6, "-x"], [24, 8, "-x"], [27, -9, "-x"],
      [33, 5, "-x"], [37, -5, "-x"], [1, -3, "-x"], [38, 2, "-x"], [20, 4, "-x"], [30, -5, "-x"], [5, 8, "-x"]])
      slope("transBlue", x, z, 0, 2, 2, dir, { curve: true, h: 2 });
    for (const [x, z] of [[8, -1], [8, 0], [7, -1], [7, 0], [9, -3], [9, 2], [11, -4], [11, 3], [14, -4], [14, 3], [34, -1], [35, 0], [37, -1], [39, 0]])
      round("plate", "white", x, z, 0, { name: "Sea foam 1 × 1" });
  }

  hull(); cargo(); guns(); upper(); deck(); castle(); foremast(); mainmast(); mizzen(); fittings(); sea();

  const SECTIONS = [
    ["hull", "Lower hull", "Inverted slopes make the hull flare out, leaving a hollow hold."],
    ["cargo", "Cargo hold", "Barrels, crates and a chest of treasure."],
    ["guns", "Cannons", "Eight guns, four a side."],
    ["upper", "Gun deck", "Walls with gun ports, then a golden trim."],
    ["deck", "Main deck", "Long plates span the hull from side to side."],
    ["castle", "Stern castle", "The captain’s cabin, with windows, lanterns and the wheel."],
    ["foremast", "Foremast", "Stack the mast, then hang its yards and sails."],
    ["mainmast", "Mainmast", "The tallest mast, flying the pirate flag."],
    ["mizzen", "Mizzen mast", "A small mast on the stern castle."],
    ["fittings", "Rails and bowsprit", "Golden posts and the long spar at the front."],
    ["sea", "The sea", "Waves and foam."]
  ].map(([id, name, note]) => ({ id, name, note }));

  const assembly = [
    { add: ["hull"], text: "Build the lower hull." },
    { add: ["cargo"], from: [0, 30, 0], text: "Lower the cargo into the hold." },
    { add: ["guns"], from: [0, 28, 0], text: "Run out the guns." },
    { add: ["upper"], from: [0, 30, 0], text: "Press the gun deck walls onto the hull." },
    { add: ["deck"], from: [0, 24, 0], text: "Cover the hold with the deck." },
    { add: ["castle"], from: [0, 28, 0], text: "Set the stern castle in place." },
    { add: ["foremast"], from: [0, 36, 0], text: "Step the foremast." },
    { add: ["mainmast"], from: [0, 36, 0], text: "Step the mainmast." },
    { add: ["mizzen"], from: [0, 36, 0], text: "Step the mizzen mast." },
    { add: ["fittings"], from: [0, 24, 0], text: "Fit the rails and bowsprit." },
    { add: ["sea"], from: [0, -20, 0], text: "Launch her onto the waves. Your galleon is ready to sail!" }
  ];

  const api = {
    id: "galleon", name: "Pirate galleon", icon: "🏴‍☠️", title: "Pirate galleon.",
    intro: "A three-masted pirate ship with a hollow hull, a cargo hold, eight cannons and billowing sails. Lift off the deck to see the treasure.",
    pieces, sections: SECTIONS, assembly, stepsFor: stepper(),
    open: { label: ["Lift off the deck", "Put the deck back"], sections: ["deck", "castle", "foremast", "mainmast", "mizzen", "fittings"], shift: [0, 26, 0] },
    rocks: "sea"
  };
  if (typeof module !== "undefined") module.exports = api;
  else root.Galleon = api;
})(typeof window !== "undefined" ? window : this);
