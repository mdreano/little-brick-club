/* Space Shuttle orbiter, proportioned from NASA's HAER TX-116-A survey drawings.
   x runs nose to tail and z across the wings (studs); y is height in plates. */
(function (root) {
  "use strict";

  const BrickKit = root.BrickKit || require("./bricks.js");
  let section = "";
  const { pieces, add, box, fill, wedge, slope, axial, round, mirrored, symmetric, stepper } = BrickKit(() => section);

  /* ---------- 1. Nose and crew cabin ---------- */
  function nose() {
    section = "nose";
    const half = x => x <= 2 ? 1 + x / 2 : x <= 6 ? 2 + (x - 2) / 4 : x <= 10 ? 3 + (x - 6) / 4 : 4;

    function core(color, p, q, y, stag) {
      const taper = half(q) > half(p);
      const inner = Math.max(1, Math.floor(half(p)) - (taper && half(p) >= 2 ? 1 : 0));
      fill("brick", color, p, q, -inner, inner, y, { long: "x", stag });
      if (half(q) > inner) symmetric(() => {
        if (taper) wedge("brick", color, y, [[p, inner], [q, inner], [q, half(q)], [p, half(p)]]);
        else fill("brick", color, p, q, inner, half(p), y, { long: "x", stag: !stag });
      });
    }
    function body(y, from, stag, blackUntil) {
      const cuts = [from, 6, 10, 12, blackUntil].filter(x => x >= from && x <= 12);
      const points = [...new Set(cuts)].sort((a, b) => a - b);
      for (let i = 0; i + 1 < points.length; i++)
        core(points[i] < blackUntil ? "black" : "white", points[i], points[i + 1], y, stag);
    }
    function front(color, x, y, length, halfWidth, dir, options) {
      for (let z = -halfWidth; z < halfWidth; z += 2) slope(color, x, z, y, length, Math.min(2, halfWidth - z), dir, options);
    }

    fill("plate", "black", 6, 12, -3, 3, 0, { long: "x", maxWidth: 2 });
    symmetric(() => wedge("plate", "black", 0, [[6, 3], [12, 3], [12, 4], [10, 4]]));

    front("black", 4, 1, 3, 2, "-x", { inverted: true });
    body(1, 7, false, 12);
    front("black", 2, 4, 3, 2, "-x", { inverted: true });
    body(4, 5, true, 12);
    body(7, 2, false, 10);
    front("black", 2, 10, 2, 2, "-x");
    body(10, 4, true, 6);
    front("white", 4, 13, 3, 2, "-x");
    body(13, 7, false, 7);
    front("black", 6, 16, 2, 3, "-x");
    body(16, 8, true, 8);

    for (let z = -3; z < 3; z++) slope(z === -1 || z === 0 ? "black" : "glass", 8, z, 19, 2, 1, "-x", { glass: z !== -1 && z !== 0 });
    fill("brick", "white", 10, 12, -2, 2, 19, { long: "x" });
    symmetric(() => slope("white", 10, 2, 19, 2, 2, "+z", { curve: true }));
    fill("tile", "black", 10, 11, -2, 2, 22, { long: "z" });
    fill("tile", "white", 11, 12, -2, -1, 22);
    fill("tile", "black", 11, 12, -1, 1, 22);
    fill("tile", "white", 11, 12, 1, 2, 22);

    axial("Nose dome 2 × 2", "lightGray", "x", 2, 8.5, 0, [[0, 1], [-.5, .93], [-1, .72], [-1.35, .4], [-1.5, 0]], [[2.3, 8.5, 0]]);
    for (const z of [-1, 0]) round("plate", "darkGray", 3, z, 13);
  }

  /* ---------- 2. Mid fuselage and payload bay ---------- */
  function fuselage() {
    section = "fuselage";
    fill("plate", "black", 12, 39, -4, 4, 0, { long: "x", stag: true });
    fill("plate", "darkGray", 12, 39, -3, 3, 1, { long: "z", maxWidth: 4 });

    symmetric(() => {
      fill("brick", "black", 12, 39, 3, 4, 1, { long: "x" });
      fill("brick", "white", 12, 39, 3, 4, 4, { long: "x", stag: true });
      fill("brick", "white", 12, 39, 3, 4, 7, { long: "x" });
      for (const [a, b] of [[12, 13], [17, 22], [34, 39]]) fill("brick", "white", a, b, 3, 4, 10, { long: "x" });
      fill("plate", "white", 12, 39, 3, 4, 13, { long: "x", stag: true });
      fill("plate", "lightGray", 12, 39, 3, 4, 14, { long: "x" });
    });
    const sides = [[13, 17, "Discovery"], [22, 26, "flag"], [26, 34, "United States"]];
    for (const [a, b, print] of sides) for (const [z0, face] of [[3, 1], [-4, -1]])
      box("brick", "white", a, b, z0, z0 + 1, 10, { print, face, name: `Printed brick 1 × ${b - a}` });

    for (const x of [15, 24, 33]) {
      fill("brick", "darkGray", x, x + 1, -3, 3, 2, { long: "z" });
      fill("brick", "darkGray", x, x + 1, -3, 3, 5, { long: "z", stag: true });
    }

    // Satellite riding in the bay
    for (const x of [27, 29]) box("brick", "yellow", x, x + 2, -1, 1, 2);
    box("brick", "lightGray", 27, 31, -1, 1, 5);
    fill("plate", "lightGray", 28, 30, -3, 3, 8, { long: "z", maxWidth: 2 });
    symmetric(() => box("tile", "blue", 27, 31, 1, 3, 9));
    box("plate", "lightGray", 28, 30, -1, 1, 9);
    round("brick", "white", 28, -1, 10);
    round("brick", "white", 28, 0, 10);
  }

  /* ---------- 3. Payload bay doors ---------- */
  function doors(side) {
    section = side > 0 ? "doorRight" : "doorLeft";
    const from = pieces.length;
    for (const [a, b] of [[12, 18], [18, 26], [26, 32], [32, 39]]) {
      fill("brick", "white", a, b, 3, 4, 15, { long: "x" });
      fill("plate", "white", a, b, 0, 4, 18, { long: "x" });
      fill("plate", "white", a, b, 0, 2, 19, { long: "x", stag: true });
      fill("plate", "white", a, b, 0, 2, 20, { long: "x" });
      fill("tile", "white", a, b - 1, 0, 2, 21, { long: "x" });
      fill("tile", "lightGray", b - 1, b, 0, 2, 21, { long: "z" });
      for (let x = a; x < b; x += 2) slope("white", x, 2, 19, 2, Math.min(2, b - x), "+z", { curve: true });
    }
    if (side < 0) pieces.splice(from, pieces.length - from, ...pieces.slice(from).map(mirrored));
  }

  /* ---------- 4 & 5. Delta wings ---------- */
  function wing(side) {
    section = side > 0 ? "wingRight" : "wingLeft";
    const from = pieces.length;
    const leading = [
      [[12, 4], [14, 4], [14, 5]],
      [[14, 4], [26, 4], [26, 7], [14, 5]],
      [[26, 6], [30, 6], [30, 9], [26, 7]],
      [[30, 8], [34, 8], [34, 13], [30, 9]],
      [[34, 12], [38, 12], [38, 17], [34, 13]]
    ];
    const trailing = [
      [[41, 4], [46, 4], [45, 8], [41, 8]],
      [[41, 8], [45, 8], [44, 12], [41, 12]],
      [[41, 12], [44, 12], [43, 17], [41, 17]]
    ];
    const spans = [[26, 30, 6], [30, 34, 8], [34, 38, 12], [38, 41, 17]];

    // Black underside, laid lengthwise
    leading.forEach(poly => wedge("plate", "black", 0, poly));
    for (const [a, b, z] of spans) fill("plate", "black", a, b, 4, z, 0, { long: "x" });
    trailing.forEach(poly => wedge("plate", "black", 0, poly));

    // Second layer reaches two studs further in, locking the leading edge to the wing
    wedge("plate", "black", 1, [[12, 4], [26, 4], [26, 7], [14, 5]]);
    wedge("plate", "black", 1, [[26, 4], [30, 4], [30, 9], [26, 7]]);
    wedge("plate", "black", 1, [[30, 6], [34, 6], [34, 13], [30, 9]]);
    wedge("plate", "black", 1, [[34, 10], [38, 10], [38, 17], [34, 13]]);
    fill("plate", "white", 30, 34, 4, 6, 1, { long: "x" });
    fill("plate", "white", 34, 38, 4, 10, 1, { long: "z" });
    fill("plate", "white", 38, 39, 4, 17, 1, { long: "z" });
    fill("plate", "white", 39, 43, 4, 8, 1, { long: "x" });
    fill("plate", "white", 39, 43, 8, 12, 1, { long: "x" });
    fill("plate", "white", 39, 43, 12, 17, 1, { long: "x", stag: true });
    wedge("plate", "white", 1, [[43, 4], [46, 4], [45, 8], [43, 8]]);
    wedge("plate", "white", 1, [[43, 8], [45, 8], [44, 12], [43, 12]]);

    // Skin: dark leading edge, smooth white tiles, hinge line and elevons
    leading.forEach((poly, i) => wedge("plate", i ? "darkGray" : "black", 2, poly));
    fill("plate", "white", 26, 40, 4, 5, 2, { long: "x" });
    fill("tile", "white", 26, 30, 5, 6, 2, { long: "x" });
    fill("tile", "white", 30, 34, 5, 8, 2, { long: "x" });
    fill("tile", "white", 34, 38, 5, 12, 2, { long: "x" });
    fill("tile", "white", 38, 40, 5, 17, 2, { long: "z" });
    fill("tile", "darkGray", 40, 41, 4, 17, 2, { long: "z" });
    trailing.forEach(poly => wedge("tile", "white", 2, poly));

    // Thicker wing root
    slope("white", 20, 4, 3, 3, 1, "-x");
    for (let x = 23; x < 39; x += 4) box("brick", "white", x, x + 4, 4, 5, 3);
    slope("white", 39, 4, 3, 1, 1, "+x", { curve: true });

    if (side < 0) pieces.splice(from, pieces.length - from, ...pieces.slice(from).map(mirrored));
  }

  /* ---------- 6. Aft fuselage and body flap ---------- */
  function aft() {
    section = "aft";
    fill("plate", "black", 39, 47, -4, 4, 0, { long: "x" });
    fill("plate", "black", 39, 45, -3, 3, 1, { long: "z", maxWidth: 4 });
    wedge("plate", "black", 0, [[47, -4], [50, -3], [50, 3], [47, 4]]);
    fill("plate", "black", 45, 49, -3, 3, 1, { long: "z", maxWidth: 4 });
    symmetric(() => {
      fill("brick", "black", 39, 45, 3, 4, 1, { long: "x" });
      [4, 7, 10, 13, 16].forEach((y, i) => fill("brick", "white", 39, 45, 3, 4, y, { long: "x", stag: i % 2 }));
      fill("plate", "white", 39, 45, 3, 4, 19, { long: "x" });
      fill("plate", "white", 39, 45, 3, 4, 20, { long: "x", stag: true });
    });
    [2, 5, 8, 11, 14, 17].forEach((y, i) => fill("brick", "darkGray", 44, 45, -3, 3, y, { long: "z", stag: i % 2 }));
    fill("plate", "darkGray", 44, 45, -3, 3, 20, { long: "z" });
    fill("brick", "darkGray", 39, 40, -3, 3, 2, { long: "z" });
    [5, 8, 11, 14, 17].forEach((y, i) => fill("brick", "darkGray", 39, 40, -3, 3, y, { long: "z", stag: i % 2 }));
    fill("plate", "darkGray", 39, 40, -3, 3, 20, { long: "z" });
    fill("plate", "white", 39, 45, -4, 4, 21, { long: "z" });
  }

  /* ---------- 7. Main engines ---------- */
  function engines() {
    section = "engines";
    for (const [y, z] of [[17, 0], [7, -2], [7, 2]]) {
      axial("Engine mount 2 × 2", "lightGray", "x", 45, y, z, [[0, 1.05], [.6, 1.05]], [[44.5, y + .5, z + .5]]);
      axial("Engine cone 4 × 4", "darkGray", "x", 45.6, y, z,
        [[0, .75], [.5, .7], [1.2, 1.1], [2.4, 1.55], [3.6, 1.82], [3.9, 1.9]], [[45.4, y, z]]);
    }
  }

  /* ---------- 8. Manoeuvring pods ---------- */
  function pods() {
    section = "pods";
    symmetric(() => {
      fill("plate", "white", 39, 45, 2, 6, 22, { long: "x" });
      slope("white", 39, 2, 23, 2, 3, "-x");
      fill("brick", "white", 41, 45, 2, 5, 23, { long: "x" });
      for (let x = 39; x < 45; x += 2) slope("white", x, 5, 23, 1, 2, "+z", { curve: true });
      fill("plate", "white", 41, 45, 2, 5, 26, { long: "x" });
      slope("white", 41, 2, 27, 2, 3, "-x", { curve: true });
      fill("tile", "white", 43, 45, 2, 4, 27, { long: "x" });
      fill("tile", "black", 43, 45, 4, 5, 27, { long: "x" });
      axial("Engine cone 2 × 2", "darkGray", "x", 45, 24.5, 3.5, [[0, .5], [.5, .55], [1.6, .95]], [[44.5, 24.5, 3.5]]);
    });
  }

  /* ---------- 9. Vertical tail ---------- */
  function tail() {
    section = "tail";
    for (let x = 39; x < 47; x++)
      box("plate", "white", x, x + 1, -1, 1, 22, { name: "Jumper plate 1 × 2", studs: [[x + .5, 0]] });
    // Three tall angled tail pieces per colour band, like LEGO's moulded fin elements.
    [39, 43, 47].forEach((x, i) => {
      const y = 23 + i * 9, t = [8, 6, 4][i];
      const part = (name, color, u0, u1, v0, v1) => {
        const studs = [];
        for (let u = v0 + .5; u < v1; u++) studs.push([x + u, 0]);
        add({ name, color, studs, shape: { t: "side", axis: "x", a0: x, s: 1, b0: -.5, b1: .5,
          profile: [[u0, y], [u1, y], [v1, y + 9], ...(v1 > v0 ? [[v0, y + 9]] : [])] } });
      };
      part("Tail leading edge 1 × 1 × 3", "black", 0, 1, 4, 5);
      if (i < 2) {
        part(`Tail panel 1 × ${t - 4} × 3`, "white", 1, t - 3, 5, t - 1);
        part("Tail hinge 1 × 1 × 3", "lightGray", t - 3, t - 2, t - 1, t);
        part("Tail rudder 1 × 2 × 3", "white", t - 2, t, t, t + 2);
      } else part("Tail tip 1 × 3 × 3", "white", 1, t, 5, t + 2);
    });
    fill("tile", "black", 51, 53, -.5, .5, 50, { long: "x" });
  }

  /* ---------- 10. Landing gear ---------- */
  function gear() {
    section = "gear";
    function leg(x, z, radius) {
      round("brick", "lightGray", x, z - .5, -3);
      round("brick", "lightGray", x, z - .5, -6);
      round("plate", "darkGray", x, z - .5, -7, { name: "Axle plate 1 × 1" });
      for (const s of [-1, 1])
        axial(radius > .75 ? "Wheel, large" : "Wheel, small", "black", "z", x + .5, -6.8, z + s * .5,
          [[0, radius * .55], [s * .08, radius], [s * .5, radius], [s * .58, radius * .55]], [[x + .5, -6.5, z + s * .3]]);
    }
    leg(7, 0, .7);
    symmetric(() => {
      leg(33, 5.5, .85);
      add({ name: "Gear door panel 1 × 4", color: "black", shape: { t: "top", poly: [[31, 3.6], [35, 3.6], [35, 3.85], [31, 3.85]], y0: -4, y1: 0 }, hold: [[33, .5, 3.75]] });
    });
  }

  /* ---------- 11. Final assembly ties ---------- */
  function ties() {
    section = "ties";
    for (const [x, halfWidth] of [[11, 3], [20, 6], [28, 6], [38, 6]])
      box("plate", "black", x, x + 2, -halfWidth, halfWidth, -1);
  }

  nose(); fuselage(); doors(1); doors(-1); wing(1); wing(-1); aft(); engines(); pods(); tail(); gear(); ties();

  const SECTIONS = [
    ["fuselage", "Mid fuselage", "The belly, payload bay walls and the satellite it carries."],
    ["nose", "Nose and crew cabin", "Inverted slopes shape the belly; windscreens wrap the flight deck."],
    ["aft", "Aft fuselage", "The engine bulkhead and body flap."],
    ["wingLeft", "Left wing", "Wedge plates make the double-delta leading edge."],
    ["wingRight", "Right wing", "A mirror image of the left wing."],
    ["doorLeft", "Left bay door", "Curved slopes round off the back of the orbiter."],
    ["doorRight", "Right bay door", "A mirror image of the left door."],
    ["engines", "Main engines", "Three nozzles in a triangle."],
    ["pods", "Manoeuvring pods", "The two bulges either side of the tail."],
    ["tail", "Vertical tail", "Swept back with slopes, one stud thick."],
    ["gear", "Landing gear", "Nose wheels and two main legs."]
  ].map(([id, name, note]) => ({ id, name, note }));

  const assembly = [
    { add: ["fuselage"], text: "Set down the mid fuselage." },
    { add: ["nose"], from: [-12, 0, 0], text: "Slide the nose onto the front." },
    { add: ["aft"], from: [12, 0, 0], text: "Attach the aft fuselage." },
    { add: ["wingLeft"], from: [0, 0, -12], text: "Bring in the left wing." },
    { add: ["wingRight"], from: [0, 0, 12], text: "Bring in the right wing." },
    { add: ["ties"], from: [0, -18, 0], text: "Lock the sections together with four plates underneath." },
    { add: ["engines"], from: [10, 0, 0], text: "Plug in the three main engines." },
    { add: ["pods"], from: [0, 24, 0], text: "Press the pods onto the aft deck." },
    { add: ["tail"], from: [0, 30, 0], text: "Add the vertical tail." },
    { add: ["doorLeft", "doorRight"], from: [0, 24, 0], text: "Close the payload bay." },
    { add: ["gear"], from: [0, -18, 0], text: "Lower the landing gear. Your orbiter is ready!" }
  ];

  const api = {
    id: "shuttle", name: "Space Shuttle", icon: "🚀", title: "Space Shuttle orbiter.",
    intro: "Build it section by section, then watch the sections come together. Proportioned from NASA survey drawings of the real orbiter, at roughly one stud to 70 cm.",
    pieces, sections: SECTIONS, assembly, stepsFor: stepper(["gear"]),
    open: {
      label: ["Open bay doors", "Close bay doors"], sections: ["doorLeft", "doorRight"],
      hinges: { doorLeft: { y: 15, z: -4, angle: -1.95 }, doorRight: { y: 15, z: 4, angle: 1.95 } }
    }
  };
  if (typeof module !== "undefined") module.exports = api;
  else root.Shuttle = api;
})(typeof window !== "undefined" ? window : this);
