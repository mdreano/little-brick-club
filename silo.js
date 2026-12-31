/* An underground silo, cut open: eight floors around a spiral stair, under a dead surface.
   The back half is built; angles run 0°..180° from +x through -z, so the cut faces the camera. */
(function (root) {
  "use strict";
  const BrickKit = typeof module !== "undefined" ? require("./bricks.js") : root.BrickKit;
  let section = "foundation";
  const { pieces, add, box, fill, round, disc, axial, stepper } = BrickKit(() => section);

  const at = (r, deg) => [r * Math.cos(deg * Math.PI / 180), -r * Math.sin(deg * Math.PI / 180)];

  function ring(r0, r1, t0, t1) {
    const n = Math.max(2, Math.ceil((t1 - t0) / 7.5)), poly = [];
    for (let i = 0; i <= n; i++) poly.push(at(r1, t0 + (t1 - t0) * i / n));
    for (let i = n; i >= 0; i--) poly.push(at(r0, t0 + (t1 - t0) * i / n));
    return poly;
  }

  /* Studs on the grid cells that lie well inside a polygon. */
  function gridStuds(poly) {
    const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]), studs = [];
    for (let x = Math.floor(Math.min(...xs)) + .5; x < Math.max(...xs); x++) {
      for (let z = Math.floor(Math.min(...zs)) + .5; z < Math.max(...zs); z++) {
        if (BrickKit.inPolygon(x, z, poly)) studs.push([x, z]);
      }
    }
    return studs;
  }

  function sector(name, color, r0, r1, t0, t1, y, h, extra) {
    const poly = ring(r0, r1, t0, t1);
    return add(Object.assign({ name, color, shape: { t: "top", poly, y0: y, y1: y + h }, studs: gridStuds(poly) }, extra));
  }

  const thin = (name, color, x, z, radius, y0, y1, extra) => {
    const poly = [];
    for (let i = 0; i < 10; i++) poly.push([x + radius * Math.cos(i * Math.PI / 5), z + radius * Math.sin(i * Math.PI / 5)]);
    return add(Object.assign({ name, color, shape: { t: "top", poly, y0, y1 }, hold: [[x, y0 - .5, z]] }, extra));
  };

  const plate = (color, x0, x1, z0, z1, y) => box("plate", color, x0, x1, z0, z1, y);
  const tile = (color, x0, x1, z0, z1, y, extra) => box("tile", color, x0, x1, z0, z1, y, extra);
  const brick = (color, x0, x1, z0, z1, y) => box("brick", color, x0, x1, z0, z1, y);

  /* A little person, 9 plates tall, so it just fits under the floor above. */
  function person(x, z, y, shirt, legs = "darkGray", hair = "darkBrown", skin = "tan") {
    box("brick", legs, x, x + 1, z, z + 1, y, { name: "Figure legs" });
    box("brick", shirt, x, x + 1, z, z + 1, y + 3, { name: "Figure torso" });
    thin("Figure head", skin, x + .5, z + .5, .4, y + 6, y + 8, { studs: [[x + .5, z + .5]], hold: [] });
    thin("Figure hair", hair, x + .5, z + .5, .46, y + 8, y + 9, { hold: [] });
  }

  /* ---------- Rock underneath and earth at the sides ---------- */
  function foundation() {
    section = "foundation";
    for (let i = 0; i < 6; i++) sector("Rock wedge 7 × 7", i % 2 ? "darkGray" : "black", 4, 14, i * 30, i * 30 + 30, -3, 3);
    disc("brick", "black", 8, 0, 0, -3);
    for (let i = 0; i < 5; i++) sector("Rock plate wedge", i % 2 ? "darkBrown" : "darkGray", 3, 14, i * 36, i * 36 + 36, -4, 1);
    plate("darkGray", -2, 2, 0, 2, -4);
    plate("darkGray", -2, 2, -2, 0, -4);
  }

  /* ---------- One floor: stair, column, slab and curved wall ---------- */
  function shell(level, floorColor, landingColor) {
    const y = level * 10;
    for (const b of [0, 3, 6]) disc("brick", "lightGray", 2, 0, 0, y + b);
    disc("plate", "darkGray", 2, 0, 0, y + 9);

    for (let k = 0; k < 10; k++) {
      const t = 72 + 36 * k, reach = k ? 3.6 : 4;
      const [hx, hz] = at(.8, t + 18);
      sector(k ? "Spiral step" : "Stair landing", k ? "darkGray" : landingColor, .95, reach, t, t + 36, y + k, 1,
        { studs: [], hold: [[hx, y + k + .5, hz]] });
      if (k % 2) thin("Rail post 3L", "yellow", ...at(3.25, t + 18), .13, y + k + 1, y + k + 4);
    }

    for (let i = 0; i < 6; i++) sector("Floor wedge 30°", i % 2 && floorColor === "lightGray" ? "darkGray" : floorColor, 4, 11.1, i * 30, i * 30 + 30, y, 1);

    for (let course = 0; course < 3; course++) {
      const cuts = course === 1 ? [0, 11.25] : [0];
      for (let t = course === 1 ? 33.75 : 22.5; t < 180; t += 22.5) cuts.push(t);
      cuts.push(180);
      for (let i = 0; i + 1 < cuts.length; i++) {
        const [t0, t1] = [cuts[i], cuts[i + 1]], wide = t1 - t0 > 12;
        const color = course === 2 ? "darkGray" : "lightGray";
        sector(wide ? "Curved wall brick 1 × 4" : "Curved wall brick 1 × 2", color, 10, 11.1, t0, t1, y + 1 + course * 3, 3, {
          studs: (wide ? [.25, .75] : [.5]).map(f => at(10.55, t0 + (t1 - t0) * f))
        });
      }
    }
  }

  /* ---------- What happens on each floor ---------- */
  const rooms = [
    y => { // generator
      for (const x of [-4, 3]) for (const h of [0, 1]) plate("black", x, x + 1, -8, -5, y + h);
      const c = y + 5, z = -6.5;
      const part = (color, t0, t1, r, holdAt, name) => axial(name, color, "x", 0, c, z, [[t0, r], [t1, r]], [holdAt]);
      part("darkRed", -4, -3, 1.2, [-3.5, y + 1.5, z], "Turbine end 2 × 2");
      part("darkGray", -3, -.5, 1.15, [-3.5, c, z], "Turbine drum");
      part("gold", -.5, .5, 1.45, [-.7, c, z], "Turbine ring");
      part("darkGray", .5, 3, 1.15, [.3, c, z], "Turbine drum");
      part("darkRed", 3, 4, 1.2, [3.5, y + 1.5, z], "Turbine end 2 × 2");
      for (const x of [-8, 7]) {
        brick("yellow", x, x + 1, -5, -3, y);
        plate("black", x, x + 1, -5, -3, y + 3);
        round("plate", "transRed", x, -5, y + 4);
      }
      for (let h = 0; h < 9; h += 3) { thin("Pipe", "darkRed", -5.5, -6.5, .35, y + h, y + h + 3, { studs: [[-5.5, -6.5]] }); thin("Pipe", "yellow", 5.5, -6.5, .35, y + h, y + h + 3, { studs: [[5.5, -6.5]] }); }
      person(-7, -2, y, "darkBlue", "black", "black");
      person(5, -3, y, "orange", "darkBlue");
    },
    y => { // supply store
      for (const [x, z, color, high] of [[-9, -3, "tan", 2], [-8, -6, "darkTan", 1], [-6, -8, "tan", 2], [-3, -9, "reddishBrown", 1], [1, -9, "tan", 2], [4, -8, "darkTan", 2], [6, -6, "reddishBrown", 1]]) {
        for (let i = 0; i < high; i++) brick(i ? "reddishBrown" : color, x, x + 2, z, z + 2, y + i * 3);
        tile("darkBrown", x, x + 2, z, z + 2, y + high * 3);
      }
      for (const [x, z, color] of [[-6, -3, "darkGreen"], [6, -3, "blue"]]) {
        disc("brick", color, 2, x, z, y);
        disc("plate", "black", 2, x, z, y + 3);
      }
      person(4, -4, y, "green");
    },
    y => { // farm
      for (const [x0, x1, z0, z1] of [[-9, -6, -3, -1], [-8, -5, -6, -4], [-5, -1, -9, -7], [1, 5, -9, -7], [5, 8, -6, -4], [6, 9, -3, -1]]) {
        plate("darkBrown", x0, x1, z0, z1, y);
        for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) {
          if ((x + z) % 2) round("plate", (x + z) % 4 === 1 || (x + z) % 4 === -3 ? "lime" : "darkGreen", x, z, y + 1);
          else if (x % 2 === 0) { round("plate", "green", x, z, y + 1); round("plate", z % 2 ? "red" : "lime", x, z, y + 2); }
        }
      }
      for (const [x, z] of [[-4.5, -5.5], [4.5, -5.5]]) {
        thin("Lamp post", "darkGray", x, z, .15, y, y + 7);
        thin("Grow light", "transYellow", x, z, .8, y + 7, y + 8, { hold: [[x, y + 6.5, z]] });
      }
      person(-1, -6, y, "sandGreen", "reddishBrown", "black");
    },
    y => { // living quarters
      for (const [x, z, blanket] of [[-9, -3, "red"], [-7, -7, "blue"], [3, -8, "sandGreen"], [6, -4, "darkRed"]]) {
        plate("reddishBrown", x, x + 2, z, z + 3, y);
        plate("white", x, x + 2, z, z + 1, y + 1);
        plate(blanket, x, x + 2, z + 1, z + 3, y + 1);
        tile("lightGray", x, x + 2, z, z + 1, y + 2);
      }
      thin("Table leg", "black", -1, -7, .3, y, y + 2);
      disc("plate", "tan", 4, -1, -7, y + 2, { hold: [[-1, y + 1.5, -7]] });
      for (const x of [-2, 0]) round("plate", "transYellow", x, -7, y + 3);
      person(-4, -7, y, "mediumBlue");
      person(1, -7, y, "darkTan", "darkBrown", "reddishBrown");
      person(-6, -3, y, "red", "black", "gold");
    },
    y => { // IT
      for (const [x, z] of [[-8, -5], [-6, -7], [-4, -9], [-1, -9], [2, -9], [4, -7], [6, -5]]) {
        brick("black", x, x + 2, z, z + 1, y);
        brick("black", x, x + 2, z, z + 1, y + 3);
        plate("darkGray", x, x + 2, z, z + 1, y + 6);
        tile(x % 3 ? "transBlue" : "transGreen", x, x + 1, z, z + 1, y + 7);
        tile("black", x + 1, x + 2, z, z + 1, y + 7);
      }
      for (const x of [-9, 7]) {
        brick("darkGray", x, x + 2, -2, -1, y);
        plate("lightGray", x, x + 2, -3, -1, y + 3);
        brick("black", x, x + 2, -3, -2, y + 4);
        tile("transGreen", x, x + 2, -3, -2, y + 7);
      }
      person(-6, -3, y, "darkBlue", "black", "black");
      person(5, -3, y, "white", "darkGray", "gold");
    },
    y => { // sheriff and holding cell
      for (let x = 4.5; x < 9; x += .9) thin("Cell bar 8L", "black", x, -3.5, .14, y, y + 8);
      tile("darkGray", 4, 9, -4, -3, y + 8, { hold: [[4.5, y + 7.5, -3.5], [8.1, y + 7.5, -3.5]] });
      plate("lightGray", 5, 8, -6, -5, y);
      tile("white", 5, 8, -6, -5, y + 1);
      person(7, -5, y, "orange", "orange");
      brick("reddishBrown", -6, -5, -6, -4, y);
      brick("reddishBrown", -3, -2, -6, -4, y);
      plate("darkTan", -6, -2, -6, -4, y + 3);
      tile("black", -5, -4, -6, -5, y + 4);
      round("plate", "gold", -3, -5, y + 4, { name: "Sheriff badge" });
      person(-5, -8, y, "tan", "darkBrown", "reddishBrown");
      for (const x of [-3, -1, 1]) { brick("darkGreen", x, x + 2, -9, -8, y); brick("darkGreen", x, x + 2, -9, -8, y + 3); tile("lightGray", x, x + 2, -9, -8, y + 6); }
      person(-8, -3, y, "darkTan");
    },
    y => { // clinic
      for (const x of [-9, -6]) {
        plate("lightGray", x, x + 2, -5, -2, y);
        plate("white", x, x + 2, -5, -2, y + 1);
        tile("mediumBlue", x, x + 2, -4, -2, y + 2);
        tile("white", x, x + 2, -5, -4, y + 2);
      }
      for (const x of [-3, -1, 1]) { brick("white", x, x + 2, -9, -8, y); brick(x === -1 ? "red" : "white", x, x + 2, -9, -8, y + 3); tile("lightGray", x, x + 2, -9, -8, y + 6); }
      plate("white", 5, 8, -5, -3, y);
      brick("white", 5, 6, -5, -3, y + 1);
      tile("red", 5, 6, -5, -3, y + 4);
      tile("transBlue", 6, 8, -5, -3, y + 1);
      person(-4, -6, y, "white", "white", "black");
      person(4, -7, y, "white", "mediumBlue", "reddishBrown");
    },
    y => { // cafeteria and the big screen
      const view = [
        ["darkTan", "darkTan", "darkBrown", "darkTan"],
        ["darkTan", "darkGray", "lightGray", "darkGray"],
        ["lightGray", "yellow", "lightGray", "darkGray"]
      ];
      view.forEach((row, course) => {
        brick("black", 2, 3, -6, -5, y + course * 3);
        row.forEach((color, i) => brick(color, 3 + i, 4 + i, -6, -5, y + course * 3));
        brick("black", 7, 8, -6, -5, y + course * 3);
      });
      for (const x of [-8, -5, 3, 6]) {
        const z = x > 0 ? -3 : x < -6 ? -3 : -5;
        thin("Table leg", "black", x + 1, z + .5, .3, y, y + 2, { studs: [[x + 1, z + .5]] });
        plate("tan", x, x + 2, z, z + 1, y + 2);
        round("plate", x % 2 ? "green" : "white", x, z, y + 3);
      }
      person(-7, -5, y, "blue");
      person(-3, -5, y, "darkRed", "black", "black");
      person(-2, -7, y, "lime", "darkGray", "gold");
      person(8, -4, y, "darkGray");
    }
  ];

  const LEVELS = [
    ["generator", "Mechanical", "lightGray", "The great turbine keeps every floor alive."],
    ["supply", "Supply", "darkTan", "Crates and barrels of everything that must last."],
    ["farm", "The farm", "darkGray", "Vegetables under yellow grow lights."],
    ["homes", "Living quarters", "tan", "Bunks and a shared table."],
    ["servers", "IT", "lightGray", "Black server racks and green screens."],
    ["sheriff", "Sheriff", "darkTan", "A desk, a badge and the holding cell."],
    ["clinic", "Clinic", "white", "Two beds and the medicine cabinets."],
    ["cafeteria", "Cafeteria", "lightGray", "Everyone eats facing the screen to the outside."]
  ];

  /* ---------- The surface ---------- */
  function surface() {
    section = "surface";
    const y = 80;
    for (let i = 0; i < 6; i++) sector("Ground wedge 30°", i % 2 ? "tan" : "darkTan", 4, 14, i * 30, i * 30 + 30, y, 1);
    disc("plate", "darkGray", 4, 0, 0, y);
    const [hx, hz] = at(1.8, 90);
    sector("Stair landing", "yellow", 1.96, 4, 72, 108, y, 1, { studs: [], hold: [[hx, y + .5, hz]] });
    disc("tile", "yellow", 2, 0, 0, y + 1);

    // Airlock at the top of the stair.
    for (const x of [-4, 3]) for (const h of [1, 4]) brick("darkGray", x, x + 1, -8, -5, y + h);
    for (const h of [1, 4]) { brick("lightGray", -3, -1, -8, -7, y + h); brick("black", -1, 1, -8, -7, y + h); brick("lightGray", 1, 3, -8, -7, y + h); }
    fill("plate", "lightGray", -4, 4, -8, -5, y + 7, { long: "x" });
    for (const x of [-3, -1, 1]) tile("darkGray", x, x + 2, -7, -5, y + 8);
    round("plate", "transRed", -4, -8, y + 8);
    round("plate", "transRed", 3, -8, y + 8);

    // The cleaner, alone outside in a white suit.
    box("brick", "white", -7, -6, -3, -2, y + 1, { name: "Figure legs" });
    box("brick", "white", -7, -6, -3, -2, y + 4, { name: "Figure torso" });
    box("brick", "white", -7, -6, -3, -2, y + 7, { name: "Helmet 1 × 1" });
    tile("glass", -7, -6, -3, -2, y + 10, { name: "Visor" });

    // The sensor the cleaner came to wipe.
    brick("darkGray", 7, 9, -3, -1, y + 1);
    disc("plate", "lightGray", 2, 8, -2, y + 4);
    thin("Sensor lens", "glass", 8, -2, .8, y + 5, y + 7, { hold: [[8, y + 4.5, -2]] });

    for (const [x, z, high] of [[-10, -4, 3], [6, -8, 2], [-8, -6, 2], [10, -3, 2]]) {
      for (let h = 0; h < high; h++) round("brick", "darkBrown", x, z, y + 1 + h * 3);
      const top = y + 1 + high * 3;
      axial("Dead branch bar", "darkBrown", "x", x + .5, top + .5, z + .5, [[-1.4, .2], [1.4, .2]], [[x + .5, top - .5, z + .5]]);
      for (const [dx, h] of [[-1.2, 3], [0, 5], [1.2, 2]]) thin("Twig", "darkBrown", x + .5 + dx, z + .5, .14, top + 1, top + 1 + h);
    }

    // Ruined towers on the horizon.
    for (const [x, z, high] of [[-9, -9, 3], [-6, -11, 5], [-3, -12, 2], [0, -13, 6], [3, -12, 3], [5, -11, 4], [8, -9, 2]]) {
      for (let h = 0; h < high; h++) brick(h % 3 === 2 ? "black" : "darkGray", x, x + 2, z, z + 1, y + 1 + h * 3);
      plate("darkGray", x, x + 1, z, z + 1, y + 1 + high * 3);
    }
    for (const [x, z] of [[-11, -1], [9, -6], [-9, -6], [3, -3], [-4, -4], [11, -2], [-5, -4]]) round("plate", "darkGray", x, z, y + 1, { name: "Rock 1 × 1" });
  }

  foundation();
  LEVELS.forEach(([id, , floorColor], level) => {
    section = id;
    shell(level, floorColor, "yellow");
    rooms[level](level * 10 + 1);
  });

  // Layers of earth cut through on both sides.
  const STRATA = ["darkGray", "darkBrown", "darkBrown", "reddishBrown", "darkGray", "reddishBrown", "darkTan", "darkTan", "tan"];
  for (let h = 0; h < 80; h += 4) {
    const color = STRATA[Math.floor(h / 80 * STRATA.length)];
    section = LEVELS[Math.floor(h / 10)][0];
    for (const [t0, t1] of [[0, 14], [166, 180]]) sector("Earth block", color, 11.15, 13.6, t0, t1, h, 4, { studs: [at(12, (t0 + t1) / 2), at(13, (t0 + t1) / 2)] });
  }
  surface();

  const SECTIONS = [
    ["foundation", "Bedrock", "Dark rock that carries the whole silo."],
    ...LEVELS.map(([id, name, , note]) => [id, name, note]),
    ["surface", "The surface", "Dead ground, ruined towers and one cleaner."]
  ].map(([id, name, note]) => ({ id, name, note }));

  const assembly = [
    { add: ["foundation"], text: "Lay the bedrock." },
    ...LEVELS.map(([id, name], level) => ({ add: [id], from: [0, 30, 0], text: `Floor ${8 - level}: ${name.toLowerCase()}.` })),
    { add: ["surface"], from: [0, 30, 0], text: "Seal the silo and build the world outside." }
  ];

  const api = {
    id: "silo", name: "Underground silo", icon: "🛢️", title: "Underground silo.",
    intro: "A whole town buried in a concrete shaft: eight floors around a spiral stair, from the generator to the cafeteria screen, under a dead surface.",
    pieces, sections: SECTIONS, assembly, stepsFor: stepper(),
    open: { label: ["Lift the surface", "Seal the silo"], sections: ["surface"], shift: [0, 30, 0] },
    view: { azimuth: -.2, elevation: .28 }
  };
  if (typeof module !== "undefined") module.exports = api;
  else root.Silo = api;
})(typeof window !== "undefined" ? window : this);
