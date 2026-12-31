/* A 1960s two-seater roadster, nose towards -x. Shapes are in world units (a plate is 0.4 high). */
(function (root) {
  "use strict";
  const node = typeof module !== "undefined";
  const BrickKit = node ? require("./bricks.js") : root.BrickKit;
  const Sculpt = node ? require("./sculpt.js") : root.Sculpt;
  let section = "base";
  const kit = BrickKit(() => section);
  const { pieces, add, box, round, stepper } = kit;
  const s = Sculpt(kit);

  const PAINT = "darkGreen", CHROME = "lightGray";
  const AXLES = [8, 28], AXLE_Y = 9.5;

  /* ---------- Body ---------- */
  s.profile([[1, 3.2], [1, 6.2], [3, 6.8], [15, 6.8], [17, 7.2], [26, 7.2], [30, 7], [34, 6.2], [35, 5.2], [35, 3.2], [32, 2.4], [3, 2.4]], -6, 6).fill(PAINT);
  for (const x of AXLES) {
    const arch = [];
    for (let a = 0; a <= 180; a += 15) arch.push([x + 5 * Math.cos(a * Math.PI / 180), 3.8 + 4.4 * Math.sin(a * Math.PI / 180)]);
    for (let a = 180; a >= 0; a -= 15) arch.push([x + 3.5 * Math.cos(a * Math.PI / 180), 3.8 + 3.4 * Math.sin(a * Math.PI / 180)]);
    for (const z of [[-8, -5], [5, 8]]) s.profile(arch, ...z).fill(PAINT);
    // Wheel wells.
    const well = (px, y) => Math.hypot(px - x, y - 3.8) < 3.4;
    for (const [z0, z1] of [[-8, -5], [5, 8]]) {
      for (let px = x - 4; px < x + 4; px++) for (let y = 0; y < 20; y++) {
        if (well(px + .5, (y + .5) * .4)) s.box(px, px + 1, y, y + 1, z0, z1).carve();
      }
    }
  }
  // Racing stripe, sills and dashboard.
  s.box(0, 36, 8, 30, -1, 1).paint("white");
  s.box(13, 23, 6, 9, -6, 6).paint("black");

  // Cockpit, engine bay and the recess the bonnet drops into.
  s.box(17, 25, 11, 30, -5, 5).carve();
  s.box(5, 14, 10, 30, -3, 3).carve();
  s.box(4, 14, 16, 30, -4, 4).carve();

  s.build((x, y, z) => {
    if (x < 14) return "front";
    if (x >= 25) return "tail";
    return "cabin";
  }, { smooth: [PAINT, "white"] });

  /* ---------- Display plinth ---------- */
  section = "base";
  // Two crossed layers, so that the upper one ties the lower one together.
  kit.fill("plate", "darkGray", -2, 38, -10, 10, 0, { long: "z" });
  kit.fill("plate", "darkGray", -2, 38, -10, 10, 1, { long: "x" });

  /* ---------- Wheels ---------- */
  section = "wheels";
  for (const x of AXLES) for (const z of [-1, 1]) {
    const flip = profile => profile.map(([t, r]) => [t * z, r]);
    kit.axial("Wheel pin", "darkGray", "z", x, AXLE_Y, 0, flip([[5, .5], [5.2, .5]]), [[x, AXLE_Y, z * 4.5], [x, AXLE_Y, z * 5.5]]);
    kit.axial("Tyre", "black", "z", x, AXLE_Y, 0, flip([[5.2, 2.6], [5.6, 3], [7, 3], [7.4, 2.6]]), [[x, 1.5, z * 6], [x, AXLE_Y, z * 5.1]]);
    kit.axial("Wire wheel hub", CHROME, "z", x, AXLE_Y, 0, flip([[7.4, 1.8], [7.8, 1.6]]), [[x, AXLE_Y, z * 7.2]]);
    kit.axial("Spinner", "white", "z", x, AXLE_Y, 0, flip([[7.8, .6], [8.3, .3]]), [[x, AXLE_Y, z * 7.6]]);
  }

  /* ---------- Nose and tail details ---------- */
  const block = (name, color, x0, x1, y0, y1, z0, z1, hold) => add({ name, color, shape: { t: "top", poly: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1 }, hold });
  section = "front";
  block("Grille surround", CHROME, .4, 1, 9, 15, -2.5, 2.5, [[1.3, 11.5, 0]]);
  for (const y of [10, 11.5, 13]) block("Grille bar", "black", .1, .4, y, y + .8, -2, 2, [[.6, y + .4, 0]]);
  block("Front bumper", CHROME, 0, 1, 6.5, 8.8, -6, 6, [[.7, 9.5, 0]]);
  for (const z of [-4.3, 4.3]) {
    kit.axial("Headlight ring", CHROME, "x", 0, 12.5, z, [[.5, 1.2], [1, 1.2]], [[1.3, 12.5, z]]);
    kit.axial("Headlight lens", "transYellow", "x", 0, 12.5, z, [[0, .6], [.5, .9]], [[.7, 12.5, z]]);
  }
  section = "tail";
  block("Rear bumper", CHROME, 35, 36, 7.5, 10, -6, 6, [[35.2, 10.5, 4], [35.2, 10.5, -4]]);
  for (const z of [-5, 3]) block("Tail light", "transRed", 35, 35.5, 10, 13, z, z + 2, [[34.6, 11.5, z + 1]]);
  block("Number plate", "white", 35, 35.3, 10, 12, -2, 2, [[34.6, 11.5, 0]]);
  for (const z of [-3, 2]) kit.axial("Exhaust pipe", CHROME, "x", 35, 7, z, [[0, .45], [2, .55]], [[35.5, 8.5, z]]);

  /* ---------- Cockpit ---------- */
  section = "cabin";
  /* Seats stand on the cockpit floor. */
  for (const z of [-4, 1]) {
    box("brick", "tan", 20, 23, z, z + 3, 11, { hold: [[21.5, 10.5, z + 1.5]] });
    box("brick", "tan", 23, 24, z, z + 3, 11, { hold: [[23.5, 10.5, z + 1.5]] });
    box("brick", "tan", 23, 24, z, z + 3, 14);
    box("brick", "tan", 23, 24, z, z + 3, 17);
    box("tile", "reddishBrown", 23, 24, z, z + 3, 20);
  }
  add({ name: "Steering column", color: "black", shape: { t: "side", axis: "x", a0: 17, s: 1, b0: -2.8, b1: -2.2, profile: [[0, 14], [2, 16.5], [2, 17.5], [0, 15]] }, hold: [[16.8, 14.5, -2.5]] });
  kit.axial("Steering wheel", "reddishBrown", "x", 19, 17.5, -2.5, [[0, 1.3], [.4, 1.3]], [[18.9, 17.2, -2.5]]);
  add({ name: "Windscreen glass", color: "transClear", shape: { t: "side", axis: "x", a0: 15, s: 1, b0: -5, b1: 5, profile: [[0, 17], [.6, 17], [2.6, 25], [2, 25]] }, hold: [[15.3, 16.5, 3], [15.3, 16.5, -3]] });
  add({ name: "Windscreen frame", color: CHROME, shape: { t: "side", axis: "x", a0: 17, s: 1, b0: -5.2, b1: 5.2, profile: [[0, 25], [.7, 25], [.7, 26], [0, 26]] }, hold: [[17.3, 24.6, 0]] });
  for (const z of [-5.8, 5.2]) add({ name: "Door mirror", color: CHROME, shape: { t: "side", axis: "x", a0: 16, s: 1, b0: z, b1: z + .6, profile: [[0, 18], [1, 18], [1, 21], [0, 21]] }, hold: [[16.3, 17, z + .3]] });

  /* ---------- Engine ---------- */
  section = "engine";
  box("brick", "darkGray", 6, 13, -2, 2, 10, { hold: [[9, 9.5, 0]] });
  for (const z of [-2, 1]) {
    box("plate", CHROME, 6, 12, z, z + 1, 13);
    for (let x = 6; x < 12; x += 2) round("plate", "red", x, z, 14);
  }
  box("plate", "black", 8, 11, -1, 1, 13);
  add({ name: "Air filter", color: CHROME, shape: { t: "top", poly: kit.circle(9.5, 0, 1.2, 20), y0: 14, y1: 16 }, studs: [], hold: [[9.5, 13.5, 0]] });
  box("plate", "gold", 5, 6, -2, 2, 10, { hold: [[6.3, 10.5, 0]] });

  /* ---------- Bonnet ---------- */
  section = "bonnet";
  for (const [z0, z1, color] of [[-4, -1, PAINT], [-1, 1, "white"], [1, 4, PAINT]]) {
    box("tile", color, 4, 9, z0, z1, 16, { hold: [[4.5, 15.5, -3.5], [4.5, 15.5, 3.5], [8.6, 15.5, 0]] });
    box("tile", color, 9, 14, z0, z1, 16, { hold: [[13.5, 15.5, -3.5], [13.5, 15.5, 3.5], [10, 15.5, 0]] });
  }

  const SECTIONS = [
    ["base", "Plinth", "A dark display base."],
    ["front", "Nose", "Grille, bumper, headlights and front fenders."],
    ["cabin", "Cockpit", "Tan seats, wooden wheel and raked windscreen."],
    ["tail", "Tail", "Rounded boot, lights and twin exhausts."],
    ["wheels", "Wheels", "Four tyres with chrome hubs."],
    ["engine", "Engine", "Twin cam covers and a chrome air filter."],
    ["bonnet", "Bonnet", "Lifts off to show the engine."]
  ].map(([id, name, note]) => ({ id, name, note }));

  const assembly = SECTIONS.map((sec, i) => Object.assign({ add: [sec.id], text: sec.note }, i ? { from: [0, 24, 0] } : null));

  const api = {
    id: "car", name: "Roadster", icon: "🚗", title: "Sixties roadster.",
    intro: "A British racing green two-seater with a white stripe, wire wheels and a bonnet that opens on the engine.",
    pieces, sections: SECTIONS, assembly, stepsFor: stepper(),
    open: { label: ["Open the bonnet", "Close the bonnet"], sections: ["bonnet"], shift: [0, 22, 0] },
    view: { azimuth: -.55, elevation: .34 }
  };
  if (node) module.exports = api;
  else root.Car = api;
})(typeof window !== "undefined" ? window : this);
