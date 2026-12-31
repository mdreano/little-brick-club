/* Tyrannosaurus rex, mid-stride, facing -x. Shapes are in world units (a plate is 0.4 high). */
(function (root) {
  "use strict";
  const node = typeof module !== "undefined";
  const BrickKit = node ? require("./bricks.js") : root.BrickKit;
  const Sculpt = node ? require("./sculpt.js") : root.Sculpt;
  let section = "base";
  const kit = BrickKit(() => section);
  const { pieces, add, round, stepper } = kit;
  const s = Sculpt(kit);

  const SKIN = "darkTan", BELLY = "tan", DARK = "darkBrown";

  /* ---------- Rocky jungle floor ---------- */
  s.box(-1, 45, 0, 2, -10, 10).fill("darkGreen");
  s.ellipsoid([17, .8, 0], [15, .9, 8.5]).fill("reddishBrown");
  s.ellipsoid([38, .8, -4], [5, 2.6, 4]).fill("darkGray");
  s.ellipsoid([4, .8, 6], [3.5, 2, 3]).fill("darkGray");
  s.ellipsoid([31, .8, 7], [3, 1.6, 2.5]).fill("lightGray");
  s.box(-6, 52, -8, 0, -12, 12).carve();

  /* ---------- Legs: one striding forward, one pushing off ---------- */
  function leg(z, knee, ankle, toe) {
    s.limb([23, 13.5, z * .8], [knee, 8.6, z], 3.6, 2, .75).fill(SKIN);
    s.limb([knee, 8.6, z], [ankle, 4.4, z], 2, 1.3).fill(SKIN);
    s.limb([ankle, 4.4, z], [toe + 2.6, 1.8, z], 1.3, 1.3).fill(SKIN);
    s.box(toe, toe + 5, 2, 4, z - 2, z + 2).fill(DARK);
  }
  leg(4, 17, 20.5, 14);
  leg(-4, 23, 27.5, 23);

  /* ---------- Body, tail, neck ---------- */
  s.ellipsoid([23, 15, 0], [6.5, 5, 4.6]).fill(SKIN);
  s.limb([23, 15, 0], [15, 17.2, 0], 4.8, 3.6, .85).fill(SKIN);
  s.limb([25, 15, 0], [33, 14.6, 0], 4.2, 2.4, .7).fill(SKIN);
  s.limb([33, 14.6, 0], [40, 16.4, 0], 2.4, 1.3, .8).fill(SKIN);
  s.limb([40, 16.4, 0], [45, 19.2, 0], 1.3, .8, 1).fill(SKIN);
  s.limb([15, 17.2, 0], [10.5, 22, 0], 3.5, 2.7, .9).fill(SKIN);

  /* ---------- Head with open jaws ---------- */
  s.profile([[5, 22], [5, 24.4], [8, 25.2], [9, 27.4], [13.2, 27.4], [15, 24], [13, 20], [9, 21.6]], -3, 3).fill(SKIN);
  s.profile([[1, 21.6], [1, 23.8], [6, 25], [6, 21.6]], -2, 2).fill(SKIN);
  s.profile([[2.4, 16.4], [8, 16.4], [13.4, 18.6], [13, 21], [9, 19.2], [2.4, 18.4]], -2, 2).fill(SKIN);
  // Keep the mouth clear between the jaws.
  s.profile([[0, 18.6], [0, 21.4], [9.5, 21.4], [10.5, 20.4], [9, 19.4]], -4, 4).carve();
  s.profile([[2.4, 18], [2.4, 18.8], [9.5, 19.6], [9.5, 19]], -1, 1).fill("darkRed");

  /* ---------- Colour: pale belly, dark back and stripes ---------- */
  const skin = (x, y, z, c) => c.color === SKIN;
  s.ellipsoid([22, 11.8, 0], [9, 3.4, 4]).paint(BELLY, skin);
  s.limb([17, 14.4, 0], [10.5, 19.4, 0], 2.6, 2).paint(BELLY, skin);
  const spine = x => x < 25 ? 17.8 : x < 33 ? 16.2 : x < 40 ? 15.8 : 17.6;
  s.box(15, 47, 30, 62, -6, 6).paint(DARK, (x, y, z, c) => c.color === SKIN && (y > spine(x) + 1 || (y > spine(x) - 1.6 && Math.floor(x / 2) % 2 === 0)));
  s.box(9, 16, 56, 72, -1, 1).paint(DARK, skin);

  // Eyes, brows and nostrils.
  for (const z of [-3, 2]) {
    s.box(9, 10, 62, 65, z, z + 1).fill("yellow");
    s.box(10, 11, 62, 65, z, z + 1).fill("black");
    s.box(8, 12, 65, 66, z, z + 1).fill(DARK);
  }
  for (const z of [-2, 1]) s.box(1, 3, 59, 60, z, z + 1).paint(DARK);

  // Leave room for the claws, eggs, twigs and fern trunks that are added by hand.
  for (const [toe, z] of [[14, 4], [23, -4]]) s.box(toe - 2, toe, 2, 10, z - 2, z + 2).carve();
  s.box(4, 9, 2, 9, -7, -3).carve();
  const FERNS = [[1, -8], [11, 8], [28, -8], [36, 6], [42, -7], [0, 2], [20, -9], [41, 3], [9, -9]];
  for (const [x, z] of FERNS) s.box(x - 1, x + 2, 2, 12, z - 1, z + 2).carve();

  s.build((x, y, z) => {
    if (y < 2) return "base";
    if (y < 7) return x >= 13 && x < 28 ? "feet" : "base";
    if (x >= 14 && x < 30 && y < 30 && Math.abs(z + .5) > 1.5) return "legs";
    if (x >= 29) return "tail";
    if (x < 15 && y < 54 && y >= 39) return "jaw";
    if (x < 15 && y >= 52) return "head";
    return "body";
  }, { smooth: [DARK, "darkGreen"].slice(0, 1) });

  /* ---------- Teeth, claws, arms ---------- */
  const square = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  function tooth(x, z, y, up) {
    add({ name: "Tooth 1 × 1", color: "white", shape: { t: "top", poly: square(x + .28, x + .72, z + .28, z + .72), y0: y, y1: y + 1.6 }, hold: [[x + .5, up ? y - .5 : y + 2.1, z + .5]] });
  }
  /* Top of the jaw below, or underside of the skull above, to set teeth on. */
  const bottomOf = (x, z, from) => { for (let y = from; y < from + 14; y++) if (s.has(x, y, z)) return y; return null; };
  const topOf = (x, z, from) => { for (let y = from; y > from - 14; y--) if (s.has(x, y, z)) return y + 1; return null; };
  section = "head";
  for (let x = 2; x <= 8; x += 2) for (const z of [-2, 1]) {
    const y = bottomOf(x, z, 53);
    if (y !== null) tooth(x, z, y - 1.6, false);
  }
  section = "jaw";
  for (let x = 3; x <= 8; x += 2) for (const z of [-2, 1]) {
    const y = topOf(x, z, 49);
    if (y !== null) tooth(x, z, y, true);
  }

  section = "arms";
  for (const z of [-1, 1]) {
    // The chest is three studs wide on each side at shoulder height.
    const edge = 3, at = z * (edge + 1.5), span = (a, b) => [Math.min(a, b), Math.max(a, b)];
    add({ name: "Arm joint", color: SKIN, shape: { t: "top", poly: square(14, 15, ...span(z * edge, z * (edge + 2))), y0: 38, y1: 40 }, hold: [[14.5, 40.5, z * (edge - .4)]] });
    add({ name: "Bent arm", color: SKIN, shape: { t: "side", axis: "x", a0: 14, s: -1, b0: at - .5, b1: at + .5, profile: [[0, 40], [2, 38], [3.6, 34], [2.4, 33], [0, 38]] }, hold: [[14.5, 39, at]] });
    for (const dz of [-.3, .3]) add({ name: "Claw", color: "black", shape: { t: "top", poly: square(10.1, 11.1, at + dz - .18, at + dz + .18), y0: 33, y1: 34 }, hold: [[11.3, 33.6, at + dz]] });
  }

  section = "feet";
  for (const [toe, z] of [[14, 4], [23, -4]]) for (const dz of [-2, -.5, 1]) {
    add({ name: "Claw", color: "black", shape: { t: "side", axis: "x", a0: toe, s: -1, b0: z + dz + .25, b1: z + dz + .75, profile: [[0, 2], [1.2, 2], [0, 3.6]] }, hold: [[toe + .3, 2.5, z + dz + .5]] });
  }

  /* ---------- Nest and ferns ---------- */
  section = "nest";
  for (const [x, z] of [[5, -6], [6, -5], [7, -6]]) {
    add({ name: "Egg", color: "white", shape: { t: "top", poly: kit.circle(x + .5, z + .5, .46, 12), y0: 2, y1: 6 }, hold: [[x + .5, 1.5, z + .5]] });
  }
  for (const [x, z] of [[4, -6], [4, -5], [5, -4], [6, -4], [7, -4], [8, -5], [8, -6], [7, -7], [6, -7], [5, -7]]) {
    round("plate", "tan", x, z, 2, { name: "Nest twig 1 × 1", hold: [[x + .5, 1.5, z + .5]] });
  }
  for (const [x, z] of FERNS) {
    round("brick", "reddishBrown", x, z, 2, { hold: [[x + .5, 1.5, z + .5]] });
    ["darkGreen", "green", "lime"].forEach((color, i) => {
      const y = 5 + i * 2, r = 1.9 - i * .5, cx = x + .5, cz = z + .5;
      add({ name: "Fern leaves", color, shape: { t: "top", poly: [[cx - r, cz], [cx - .4, cz - .4], [cx, cz - r], [cx + .4, cz - .4], [cx + r, cz], [cx + .4, cz + .4], [cx, cz + r], [cx - .4, cz + .4]], y0: y, y1: y + 1 }, studs: [[cx, cz]], hold: [[cx, y - .5, cz]] });
      if (i < 2) round("plate", "green", x, z, y + 1);
    });
  }

  const SECTIONS = [
    ["base", "Jungle floor", "Soil, mossy rocks and a solid footing."],
    ["feet", "Feet", "Three-toed feet with black claws."],
    ["legs", "Legs and hips", "Powerful thighs, one stepping forward."],
    ["body", "Body and neck", "A deep chest and a pale belly."],
    ["tail", "Tail", "A long, striped counterweight."],
    ["jaw", "Lower jaw", "The jaw and its upward teeth."],
    ["head", "Head", "Skull, yellow eyes and plenty of teeth."],
    ["arms", "Arms", "Famously small."],
    ["nest", "Nest and ferns", "Three eggs and the undergrowth."]
  ].map(([id, name, note]) => ({ id, name, note }));

  const assembly = SECTIONS.map((sec, i) => Object.assign({ add: [sec.id], text: sec.note }, i ? { from: [0, 24, 0] } : null));

  const api = {
    id: "dinosaur", name: "T. rex", icon: "🦖", title: "Tyrannosaurus rex.",
    intro: "A striding T. rex with open jaws, striped back and balancing tail, guarding a nest among the ferns.",
    pieces, sections: SECTIONS, assembly, stepsFor: stepper(),
    view: { azimuth: -.35, elevation: .2 }
  };
  if (node) module.exports = api;
  else root.Dinosaur = api;
})(typeof window !== "undefined" ? window : this);
