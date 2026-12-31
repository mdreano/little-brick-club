/* A mounted knight at the tournament, horse facing -x. Shapes are in world units (a plate is 0.4 high). */
(function (root) {
  "use strict";
  const node = typeof module !== "undefined";
  const BrickKit = node ? require("./bricks.js") : root.BrickKit;
  const Sculpt = node ? require("./sculpt.js") : root.Sculpt;
  let section = "base";
  const kit = BrickKit(() => section);
  const { pieces, add, round, stepper } = kit;
  const s = Sculpt(kit);

  const COAT = "white", ARMOUR = "lightGray";

  /* ---------- Tournament ground ---------- */
  s.box(-3, 34, 0, 2, -9, 9).fill("green");
  s.box(-1, 32, 1, 2, -6, 6).fill("tan");

  /* ---------- Horse ---------- */
  function leg(z, hip, knee, hoof) {
    s.limb([hip, 9.6, z * .8], [knee[0], knee[1], z], 2, 1.2).fill(COAT);
    s.limb([knee[0], knee[1], z], [hoof[0] + 1.5, hoof[1] + .8, z], 1.2, 1.1).fill(COAT);
    s.box(hoof[0], hoof[0] + 3, Math.round(hoof[1] / .4), Math.round(hoof[1] / .4) + 2, z - 1, z + 1).fill("black");
  }
  leg(2, 11, [10, 5], [8, .8]);
  leg(-2, 11, [7, 6.6], [7, 3.6]);
  leg(2, 21, [23, 5.4], [21, .8]);
  leg(-2, 21, [21, 5], [19, .8]);
  s.limb([11.5, 11, 0], [21, 11, 0], 3.9, 3.8, .85).fill(COAT);
  s.limb([12, 12, 0], [8, 17.5, 0], 2.9, 1.9, .8).fill(COAT);
  s.limb([8.4, 17.8, 0], [3.6, 14.6, 0], 2.1, 1.3, .85).fill(COAT);
  for (const z of [-2, 1]) s.box(8, 9, 49, 53, z, z + 1).fill(COAT);

  /* Mane and tail */
  s.limb([9.4, 19.4, 0], [14, 13.6, 0], 1.3, 1, .6).paint("darkBrown");
  s.limb([9.8, 19.8, 0], [14.5, 14.2, 0], 1.2, .9, 1).fill("darkBrown");
  s.limb([23.5, 12.5, 0], [27.5, 9, 0], 1.4, 1.7, .8).fill("darkBrown");
  s.limb([27.5, 9, 0], [28, 5, 0], 1.7, .7, .8).fill("darkBrown");

  /* Caparison: the blue cloth with a gold hem, then the saddle. */
  const cloth = (x, y, z, c) => c.color === COAT;
  s.box(9, 25, 19, 40, -7, 7).paint("blue", (x, y, z, c) => c.color === COAT && x > 10 && x < 24);
  s.box(9, 25, 19, 22, -7, 7).paint("gold", (x, y, z, c) => c.color === "blue");
  for (const x0 of [12, 16, 20]) s.box(x0, x0 + 2, 27, 31, -7, 7).paint("gold", (x, y, z, c) => c.color === "blue");
  s.box(1, 4, 35, 39, -3, 3).paint("darkGray", cloth);
  s.box(14, 20, 36, 40, -3, 3).paint("darkRed");
  s.box(14, 20, 37, 39, -3, 3).fill("darkRed");
  s.box(19, 20, 39, 43, -2, 2).fill("darkRed");
  s.box(14, 15, 39, 41, -2, 2).fill("darkRed");

  /* ---------- Knight ---------- */
  for (const z of [-4, 3]) {
    s.limb([17, 16.2, z * .75 + .5], [14.6, 14, z + .5], 1.3, 1.1).fill(ARMOUR);
    s.limb([14.6, 14, z + .5], [15, 10.6, z + .5], 1, .9).fill(ARMOUR);
    s.box(13, 16, 24, 27, z, z + 1).fill("darkGray");
  }
  s.box(15, 19, 39, 43, -2, 2).fill(ARMOUR);
  s.box(15, 18, 43, 46, -2, 2).fill("darkGray");
  s.box(15, 18, 46, 54, -3, 3).fill(ARMOUR);
  s.box(14, 15, 47, 53, -2, 2).fill(ARMOUR);
  s.box(14, 15, 47, 52, -1, 1).paint("blue");
  s.box(14, 18, 54, 55, -2, 2).fill("gold");
  for (const z of [-4, 3]) s.box(15, 18, 50, 54, z, z + 1).fill("darkGray");

  /* Helmet, visor and plume */
  s.ellipsoid([16.5, 23.8, 0], [2.3, 2.2, 2.3]).fill(ARMOUR);
  s.box(13, 16, 59, 60, -3, 3).paint("black");
  s.box(14, 15, 55, 62, -1, 1).paint("gold", (x, y, z, c) => c.color !== "black");
  s.limb([16.5, 26.4, 0], [20.5, 27, 0], .9, 1.2, .9).fill("red");
  s.limb([20.5, 27, 0], [22.5, 24.6, 0], 1.2, .7, .9).fill("red");

  s.box(-6, 40, -10, 0, -12, 12).carve();
  // Room for the banner pole, fence posts and the lance stand.
  s.box(29, 31, 2, 70, -8, -6).carve();

  s.build((x, y, z) => {
    if (y < 2) return "base";
    if (y >= 55 && x >= 13) return "helmet";
    if (y >= 39 && x >= 13 && x < 21) return "knight";
    if (y >= 24 && (z === -4 || z === 3) && x >= 13 && x < 19) return "knight";
    if (x < 11 && y >= 30) return "head";
    if (y < 19) return "legs";
    if (x >= 23) return "tail";
    return "horse";
  }, { smooth: ["blue", "darkRed"] });

  /* ---------- Eyes, reins, lance, shield, banner ---------- */
  const square = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  /* Outermost built surface along z at a point, to hang things from. */
  function surface(x, y, sign) {
    let edge = 0;
    for (const p of pieces) {
      const sh = p.shape;
      let xs, zs, ys;
      if (sh.t === "top") {
        xs = sh.poly.map(q => q[0]); zs = sh.poly.map(q => q[1]); ys = [sh.y0, sh.y1];
      } else if (sh.t === "side") {
        const along = sh.profile.map(q => sh.a0 + sh.s * q[0]), across = [sh.b0, sh.b1];
        [xs, zs] = sh.axis === "x" ? [along, across] : [across, along];
        ys = sh.profile.map(q => q[1]);
      } else continue;
      if (x < Math.min(...xs) || x > Math.max(...xs) || y < Math.min(...ys) || y >= Math.max(...ys)) continue;
      edge = Math.max(edge, ...zs.map(z => z * sign));
    }
    return edge;
  }
  /* The widest of several heights, so that a flat part clears everything behind it. */
  const clear = (x0, x1, y0, y1, sign) => {
    let edge = 0;
    for (let x = x0 + .5; x < x1; x++) for (let y = y0 + .5; y < y1; y++) edge = Math.max(edge, surface(x, y, sign));
    return edge;
  };
  const side = (name, color, sign, gap, thick, x, profile, hold) => {
    const a = sign * gap, b = sign * (gap + thick);
    add({ name, color, shape: { t: "side", axis: "x", a0: x, s: 1, b0: Math.min(a, b), b1: Math.max(a, b), profile }, hold });
  };

  section = "head";
  for (const z of [-1, 1]) {
    const edge = surface(6.5, 41.5, z);
    side("Eye tile", "black", z, edge, .25, 6, [[0, 41], [1, 41], [1, 42], [0, 42]], [[6.5, 41.5, z * (edge - .3)]]);
  }

  section = "knight";
  // Arm, gauntlet and a long striped lance on the near side.
  const hand = clear(12, 18, 44, 53, 1) + 1;
  /* A pin from the torso out to an arm, so the arm clears the armour. */
  const shoulder = (sign, x, to) => {
    const from = surface(x + .5, 50.5, sign), a = sign * from, b = sign * to;
    add({ name: "Shoulder pin", color: "darkGray", shape: { t: "top", poly: square(x, x + 1, Math.min(a, b), Math.max(a, b)), y0: 50, y1: 52 }, hold: [[x + .5, 52.5, sign * (from - .4)], [x + .5, 51.5, sign * (to + .2)]] });
  };
  shoulder(1, 16, hand);
  side("Armoured arm", ARMOUR, 1, hand, 1, 12, [[0, 46], [1, 45], [5.5, 49], [6, 53], [4, 53], [3.5, 49]], [[16.5, 51, hand - .4]]);
  side("Gauntlet", "darkGray", 1, hand + 1, 1, 12, [[0, 44], [2, 44], [2, 48], [0, 48]], [[13, 46, hand + .5]]);
  const zl = hand + 2.5;
  [["white", -1, 3], ["red", 3, 7], ["white", 7, 10.6], ["gold", 10.6, 11], ["red", 11, 15], ["white", 15, 19], ["red", 19, 22]].forEach(([color, a, b], i) => {
    const guard = color === "gold", r = guard ? 1.25 : .42;
    kit.axial(guard ? "Vamplate" : i === 0 ? "Lance tip" : "Lance shaft", color, "x", 0, 46, zl, i === 0 ? [[a, .08], [b, r]] : [[a, r], [b, r]], [[(a + b) / 2, 46, i === 4 ? hand + 1.8 : zl]]);
  });
  // Lance segments are pegged end to end.
  pieces.slice(-7).forEach(p => { const t = p.shape.profile; p.hold.push([t[1][0] + .1, 46, zl], [t[0][0] - .1, 46, zl]); });

  // Shield on the far side, blue with a gold cross.
  const arm = clear(12, 18, 39, 52, -1) + 1;
  shoulder(-1, 16, arm);
  side("Shield arm", ARMOUR, -1, arm, .8, 14, [[0, 46], [3, 46], [3, 52], [1, 53]], [[16.5, 51, -(arm - .4)]]);
  side("Shield", "blue", -1, arm + .8, .6, 12.5, [[0, 52], [5, 52], [5, 45], [2.5, 39], [0, 45]], [[15, 49, -(arm + .5)]]);
  side("Shield cross, upright", "gold", -1, arm + 1.4, .3, 14.5, [[0, 42], [1, 42], [1, 51], [0, 51]], [[15, 46, -(arm + 1.2)]]);
  side("Shield cross, left", "gold", -1, arm + 1.4, .3, 13, [[0, 46], [1.5, 46], [1.5, 49], [0, 49]], [[13.5, 47.5, -(arm + 1.2)]]);
  side("Shield cross, right", "gold", -1, arm + 1.4, .3, 15.5, [[0, 46], [1.5, 46], [1.5, 49], [0, 49]], [[16, 47.5, -(arm + 1.2)]]);

  section = "banner";
  for (let y = 2; y < 62; y += 3) round("brick", "reddishBrown", 30, -8, y, { hold: [[30.5, y - .5, -7.5]] });
  add({ name: "Gold finial", color: "gold", shape: { t: "top", poly: kit.circle(30.5, -7.5, .45, 12), y0: 62, y1: 65 }, hold: [[30.5, 61.5, -7.5]] });
  [["blue", 0], ["gold", 1], ["blue", 2]].forEach(([color, i]) => {
    const y = 56 - i * 5;
    add({ name: "Banner cloth", color, shape: { t: "side", axis: "x", a0: 30, s: -1, b0: -7.75, b1: -7.25, profile: [[0, y], [6, y + .6], [6, y + 4.4], [0, y + 5]] }, hold: [[30.2, y + 2.5, -7.5]] });
  });

  section = "base";
  for (let x = -2; x < 34; x += 5) {
    round("brick", "reddishBrown", x, 7, 2);
    round("brick", "reddishBrown", x, 7, 5);
    round("tile", "gold", x, 7, 8);
  }

  const SECTIONS = [
    ["base", "Tournament ground", "A sanded lane and the barrier posts."],
    ["legs", "Legs and hooves", "One foreleg raised, ready to charge."],
    ["horse", "Body and caparison", "Blue cloth, gold trim and a red saddle."],
    ["head", "Neck and head", "Arched neck, dark mane and eyes."],
    ["tail", "Tail", "Flowing behind."],
    ["knight", "Knight", "Armour, striped lance and shield."],
    ["helmet", "Helmet", "Visor, crest and a red plume."],
    ["banner", "Banner", "The colours of the house."]
  ].map(([id, name, note]) => ({ id, name, note }));

  const assembly = SECTIONS.map((sec, i) => Object.assign({ add: [sec.id], text: sec.note }, i ? { from: [0, 24, 0] } : null));

  const api = {
    id: "knight", name: "Knight", icon: "🛡️", title: "Tournament knight.",
    intro: "A knight in full armour on a caparisoned white horse, lance lowered, with shield, plume and banner.",
    pieces, sections: SECTIONS, assembly, stepsFor: stepper(),
    view: { azimuth: .5, elevation: .2 }
  };
  if (node) module.exports = api;
  else root.Knight = api;
})(typeof window !== "undefined" ? window : this);
