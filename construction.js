/* Construction mode: builds the models step by step. Needs THREE and at least one model global. */
(function () {
  "use strict";
  const T = window.THREE;
  const MODELS = [window.Silo, window.Knight, window.House, window.Dinosaur, window.Car, window.Atlantis, window.Galleon, window.Shuttle].filter(Boolean);
  if (!T || !MODELS.length) return;

  const $ = id => document.getElementById(id);
  const PLATE = .4, STUD_R = .3, STUD_H = .17;
  const STORE = "little-brick-club-construction-step", STORE_MODEL = "little-brick-club-construction-model";
  // The shuttle keeps the storage key it had when it was the only model.
  const storeKey = () => model.id === "shuttle" ? STORE : `${STORE}-${model.id}`;
  const { COLORS, COLOR_NAMES, OPACITY } = window.Palette;
  const pieceKey = piece => `${piece.color}|${piece.name}|${piece.print || ""}`;
  const pieceLabel = piece => `${COLOR_NAMES[piece.color]} ${piece.name.toLowerCase()}${piece.print ? ` (${piece.print === "skull" ? "skull print" : `“${piece.print}”`})` : ""}`;

  /* ---------- Geometry ---------- */
  const materials = new Map();
  function material(color, doubleSide) {
    const key = `${color}${doubleSide ? "2" : ""}`;
    if (!materials.has(key)) {
      const clear = color in OPACITY, metal = color === "gold";
      materials.set(key, new T.MeshStandardMaterial({
        color: COLORS[color], roughness: clear ? .12 : metal ? .32 : .42, metalness: color === "glass" ? .25 : metal ? .35 : 0,
        transparent: clear, opacity: OPACITY[color] || 1, side: doubleSide ? T.DoubleSide : T.FrontSide,
        polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
      }));
    }
    return materials.get(key);
  }
  const edgeMaterials = {
    light: new T.LineBasicMaterial({ color: 0x3d4048, transparent: true, opacity: .34 }),
    dark: new T.LineBasicMaterial({ color: 0xaab0bd, transparent: true, opacity: .34 }),
    fresh: new T.LineBasicMaterial({ color: 0xff7a1a }),
    ghost: new T.LineBasicMaterial({ color: 0xff7a1a, depthTest: false, transparent: true, opacity: .85 })
  };
  const ghostMaterial = new T.MeshBasicMaterial({ color: 0xffb066, transparent: true, opacity: .2, depthWrite: false });

  /* Joins two matching rings of 3D points into a closed solid. */
  function prism(ringA, ringB, flat) {
    const triangles = [];
    const n = ringA.length;
    const caps = T.ShapeUtils.triangulateShape(flat.map(([u, v]) => new T.Vector2(u, v)), []);
    for (const [a, b, c] of caps) triangles.push([ringA[a], ringA[b], ringA[c]], [ringB[c], ringB[b], ringB[a]]);
    let area = 0;
    for (let i = 0; i < n; i++) area += flat[i][0] * flat[(i + 1) % n][1] - flat[(i + 1) % n][0] * flat[i][1];
    // Wind each side against the cap edge so the solid is consistently oriented.
    const [a, b, c] = caps[0];
    const capSign = Math.sign((flat[b][0] - flat[a][0]) * (flat[c][1] - flat[a][1]) - (flat[c][0] - flat[a][0]) * (flat[b][1] - flat[a][1]));
    const forward = capSign === Math.sign(area);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const [p, q] = forward ? [i, j] : [j, i];
      triangles.push([ringA[q], ringA[p], ringB[p]], [ringA[q], ringB[p], ringB[q]]);
    }
    let volume = 0;
    for (const [p, q, r] of triangles) volume += p.dot(new T.Vector3().crossVectors(q, r));
    const positions = [];
    for (const [p, q, r] of triangles) for (const v of volume < 0 ? [p, r, q] : [p, q, r]) positions.push(v.x, v.y, v.z);
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    return geometry;
  }

  function topGeometry(shape) {
    const poly = shape.poly;
    const cx = poly.reduce((sum, p) => sum + p[0], 0) / poly.length, cz = poly.reduce((sum, p) => sum + p[1], 0) / poly.length;
    const inset = (v, c) => v - Math.sign(v - c) * Math.min(.012, Math.abs(v - c));
    const points = poly.map(([x, z]) => [inset(x, cx), inset(z, cz)]);
    const ring = y => points.map(([x, z]) => new T.Vector3(x, y * PLATE, z));
    return prism(ring(shape.y0), ring(shape.y1), points);
  }

  function sideGeometry(shape) {
    const at = (u, y, b) => shape.axis === "x"
      ? new T.Vector3(shape.a0 + shape.s * u, y * PLATE, b)
      : new T.Vector3(b, y * PLATE, shape.a0 + shape.s * u);
    const ring = b => shape.profile.map(([u, y]) => at(u, y, b));
    return prism(ring(shape.b0 + .012), ring(shape.b1 - .012), shape.profile.map(([u, y]) => [u, y * PLATE]));
  }

  function axialGeometry(shape, name) {
    const profile = shape.profile.slice();
    if (profile[0][1] > 0) profile.unshift([profile[0][0], 0]);
    const last = profile[profile.length - 1];
    if (!name.includes("cone") && last[1] > 0) profile.push([last[0], 0]);
    const geometry = new T.LatheGeometry(profile.map(([t, r]) => new T.Vector2(r, t)), 28).toNonIndexed();
    if (shape.axis === "x") geometry.rotateZ(-Math.PI / 2);
    else geometry.rotateX(Math.PI / 2);
    geometry.translate(shape.c[0], shape.c[1] * PLATE, shape.c[2]);
    geometry.computeVertexNormals();
    return geometry;
  }

  const stud = new T.CylinderGeometry(STUD_R, STUD_R, STUD_H, 14).toNonIndexed();
  function withStuds(body, studs, top) {
    const positions = [...body.attributes.position.array], normals = [...body.attributes.normal.array];
    for (const [x, z] of studs) {
      const p = stud.attributes.position.array;
      for (let i = 0; i < p.length; i += 3) positions.push(p[i] + x, p[i + 1] + top * PLATE + STUD_H / 2, p[i + 2] + z);
      normals.push(...stud.attributes.normal.array);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
    return geometry;
  }

  function printTexture(print, width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * 96); canvas.height = Math.round(height * 104);
    const ctx = canvas.getContext("2d"), w = canvas.width, h = canvas.height;
    if (print === "skull") {
      const s = h / 100;
      ctx.translate(w / 2, h / 2); ctx.scale(s, s);
      ctx.strokeStyle = ctx.fillStyle = "#f4f1e8"; ctx.lineWidth = 9; ctx.lineCap = "round";
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-34, 36 * d); ctx.lineTo(34, -36 * d); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(0, -8, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-13, 8, 26, 18);
      ctx.fillStyle = "#2b303a";
      for (const x of [-9, 9]) { ctx.beginPath(); ctx.arc(x, -7, 6, 0, Math.PI * 2); ctx.fill(); }
      for (const x of [-6, 0, 6]) ctx.fillRect(x - 1, 16, 2, 10);
    } else if (print === "flag") {
      const fw = 160, fh = 90, x = (w - fw) / 2, y = (h - fh) / 2;
      for (let i = 0; i < 13; i++) { ctx.fillStyle = i % 2 ? "#fff" : "#b22b3b"; ctx.fillRect(x, y + i * fh / 13, fw, fh / 13 + 1); }
      ctx.fillStyle = "#2b3a6b"; ctx.fillRect(x, y, fw * .42, fh * 7 / 13);
      ctx.fillStyle = "#fff";
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) ctx.fillRect(x + 6 + i * 10, y + 6 + j * 11, 3, 3);
    } else {
      ctx.fillStyle = "#22262e"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = `bold ${print === "Discovery" ? 68 : 72}px Arial, sans-serif`;
      ctx.fillText(print, w / 2, h / 2, w - 20);
    }
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }

  const geometryCache = new Map();
  function geometriesFor(piece) {
    if (!geometryCache.has(piece)) {
      const shape = piece.shape;
      const body = shape.t === "top" ? topGeometry(shape) : shape.t === "side" ? sideGeometry(shape) : axialGeometry(shape, piece.name);
      const edges = new T.EdgesGeometry(body, 28);
      const top = shape.t === "top" ? shape.y1 : shape.t === "side" ? Math.max(...shape.profile.map(q => q[1])) : 0;
      const solid = piece.studs.length ? withStuds(body, piece.studs, top) : body;
      solid.computeBoundingBox();
      geometryCache.set(piece, { solid, edges });
    }
    return geometryCache.get(piece);
  }

  function pieceObject(piece) {
    const { solid, edges } = geometriesFor(piece);
    const group = new T.Group();
    const mesh = new T.Mesh(solid, material(piece.color, piece.shape.t === "axial"));
    mesh.castShadow = mesh.receiveShadow = true;
    const outline = new T.LineSegments(edges, piece.color === "black" || piece.color === "glass" ? edgeMaterials.dark : edgeMaterials.light);
    outline.raycast = () => {};
    group.add(mesh, outline);
    group.userData.outline = outline;
    group.userData.edgeMaterial = outline.material;
    if (piece.print) {
      const poly = piece.shape.poly, xs = poly.map(p => p[0]), zs = poly.map(p => p[1]);
      const width = Math.max(...xs) - Math.min(...xs) - .12;
      const height = piece.print === "skull" ? (piece.shape.y1 - piece.shape.y0) * PLATE - .15 : 1.08;
      const decalMaterial = new T.MeshStandardMaterial({ map: printTexture(piece.print, width, height), transparent: true, roughness: .42 });
      for (const face of piece.face ? [piece.face] : [-1, 1]) {
        const decal = new T.Mesh(new T.PlaneGeometry(width, height), decalMaterial);
        decal.position.set((Math.max(...xs) + Math.min(...xs)) / 2, (piece.shape.y0 + piece.shape.y1) / 2 * PLATE,
          face > 0 ? Math.max(...zs) + .002 : Math.min(...zs) - .002);
        if (face < 0) decal.rotation.y = Math.PI;
        decal.raycast = () => {};
        group.add(decal);
      }
    }
    group.userData.mesh = mesh;
    return group;
  }

  /* One sample of every distinct part, centred on the origin, for the piece showroom and step lists. */
  function sample(piece, fit) {
    const object = pieceObject(piece);
    const box = geometriesFor(piece).solid.boundingBox;
    const size = box.getSize(new T.Vector3()), centre = box.getCenter(new T.Vector3());
    object.position.set(-centre.x, -box.min.y, -centre.z);
    const holder = new T.Group();
    holder.add(object);
    if (fit) holder.scale.setScalar(Math.min(1, fit / Math.max(size.x, size.y, size.z)));
    return holder;
  }

  /* Each shape is listed once, under the first model that uses it. */
  function parts() {
    const seen = new Set();
    return MODELS.flatMap(source => {
      const unique = new Map();
      for (const piece of source.pieces) {
        const key = `${piece.name}|${piece.print || ""}`;
        if (!seen.has(key)) unique.set(key, piece);
        seen.add(key);
      }
      return [...unique.values()].map(piece => ({ model: source.name, name: pieceLabel(piece), make: () => sample(piece, 4.6) }))
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    });
  }

  /* ---------- Steps ---------- */
  function buildSteps(source) {
    const steps = [], assembled = [], stages = [];
    const bySection = id => source.pieces.filter(p => p.section === id);
    source.assembly.forEach((entry, index) => {
      const sections = entry.add.map(id => source.sections.find(s => s.id === id)).filter(Boolean);
      for (const section of sections) {
        stages.push({ id: section.id, name: section.name, first: steps.length });
        const done = [];
        const groups = source.stepsFor(section.id);
        groups.forEach((fresh, i) => {
          done.push(...fresh);
          steps.push({
            stage: section.id, title: section.name, fresh, visible: done.slice(), frame: bySection(section.id),
            text: i ? `Add ${fresh.length === 1 ? "this piece" : `these ${fresh.length} pieces`}.` : section.note
          });
        });
      }
      const added = entry.add.flatMap(bySection);
      assembled.push(...added);
      if (index === 0) return;
      if (!sections.length) stages.push({ id: entry.add[0], name: "Lock together", first: steps.length });
      steps.push({
        stage: sections.length ? sections[sections.length - 1].id : entry.add[0],
        title: index === source.assembly.length - 1 ? "Complete!" : "Assemble", text: entry.text,
        fresh: sections.length ? [] : added, moving: entry.add, from: entry.from, visible: assembled.slice(), frame: assembled.slice()
      });
    });
    return { steps, stages };
  }

  /* ---------- Scene ---------- */
  let model, rig, steps = [], stages = [];
  let renderer, thumbRenderer, scene, camera, ground, sun;
  let ready = false, active = false, index = 0, playing = null, isOpen = false, openAmount = 0;
  let zoom = 1, baseDistance = 80, groundY = -3.62, started = 0;
  // "Build it yourself": the pieces already placed in this step, and the part being held.
  let yourself = false, placed = new Set(), held = "", advance = null;
  const view = { azimuth: -.75, elevation: .42 };
  const target = { centre: new T.Vector3(25, 4, 0), distance: 100, ground: -3.62 };
  const centre = new T.Vector3(25, 4, 0);
  const rigs = new Map(), thumbs = new Map();

  /* Each model gets its own scene graph, built the first time it is chosen. */
  function makeRig(source) {
    const { steps, stages } = buildSteps(source);
    const root = new T.Group(), ship = new T.Group(), deck = new T.Group();
    const bounds = new T.Box3();
    for (const piece of source.pieces) bounds.union(geometriesFor(piece).solid.boundingBox);
    const middle = bounds.getCenter(new T.Vector3());
    // Rocking turns `ship` about the middle of the model; `deck` undoes the offset.
    ship.position.x = middle.x;
    deck.position.x = -middle.x;
    ship.add(deck);
    root.add(ship);
    const objects = new Map(), sectionGroups = new Map(), openers = new Map();
    for (const id of new Set(source.pieces.map(p => p.section))) {
      const group = new T.Group();
      sectionGroups.set(id, group);
      if (source.open?.sections.includes(id)) {
        const hinge = source.open.hinges?.[id];
        const pivot = new T.Group(), inner = new T.Group();
        if (hinge) {
          pivot.position.set(0, hinge.y * PLATE, hinge.z);
          inner.position.set(0, -hinge.y * PLATE, -hinge.z);
        }
        pivot.add(inner);
        group.add(pivot);
        openers.set(id, { pivot, inner, hinge });
      }
      (source.rocks && id !== source.rocks ? deck : root).add(group);
    }
    for (const piece of source.pieces) {
      const object = pieceObject(piece);
      objects.set(piece, object);
      (openers.get(piece.section)?.inner || sectionGroups.get(piece.section)).add(object);
    }
    scene.add(root);
    return { steps, stages, root, ship, objects, sectionGroups, openers, middle };
  }

  function createScene() {
    const host = $("construction-viewport");
    try {
      renderer = new T.WebGLRenderer({ antialias: true });
      thumbRenderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    } catch (error) {
      $("construction-error").textContent = "Construction mode could not start 3D graphics. The building table is still available.";
      $("construction-error").classList.remove("hidden");
      $("construction-content").classList.add("hidden");
      return false;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0xe3e9ef, 1);
    renderer.outputColorSpace = thumbRenderer.outputColorSpace = T.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    host.prepend(renderer.domElement);

    scene = new T.Scene();
    camera = new T.PerspectiveCamera(26, 1, 1, 900);
    scene.add(new T.HemisphereLight(0xffffff, 0x8a8f99, 2.1));
    sun = new T.DirectionalLight(0xfff4e2, 1.9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 10, far: 200 });
    sun.shadow.bias = -.0006;
    sun.shadow.normalBias = .03;
    scene.add(sun, sun.target);
    ground = new T.Mesh(new T.PlaneGeometry(600, 600), new T.MeshStandardMaterial({ color: 0xc9cfd4, roughness: .95 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
    bindCamera(host);
    return true;
  }

  function bindCamera(host) {
    const pointers = new Map();
    let pinch = 0, tap = null;
    host.addEventListener("pointerdown", e => {
      if (e.target.closest("button")) return;
      // A tap is one pointer that barely moves; anything else is orbiting or pinching.
      tap = pointers.size ? null : [e.clientX, e.clientY];
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      host.setPointerCapture(e.pointerId);
    });
    host.addEventListener("pointermove", e => {
      const last = pointers.get(e.pointerId);
      if (!last) return;
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()], distance = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) zoom = Math.max(.25, Math.min(2.5, zoom * pinch / distance));
        pinch = distance;
        return;
      }
      if (tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) > 6) tap = null;
      view.azimuth -= (e.clientX - last[0]) * .008;
      view.elevation = Math.max(-.7, Math.min(1.5, view.elevation + (e.clientY - last[1]) * .008));
    });
    for (const type of ["pointerup", "pointercancel"]) host.addEventListener(type, e => {
      if (type === "pointerup" && tap && pointers.has(e.pointerId)) placeAt(e.clientX, e.clientY);
      tap = null;
      pointers.delete(e.pointerId);
      pinch = 0;
    });
    host.addEventListener("wheel", e => {
      e.preventDefault();
      zoom = Math.max(.25, Math.min(2.5, zoom * Math.exp(e.deltaY * .0012)));
    }, { passive: false });
  }

  function thumbnail(piece) {
    const key = pieceKey(piece);
    if (!thumbs.has(key)) {
      const stage = new T.Scene();
      stage.add(new T.HemisphereLight(0xffffff, 0x777c88, 2.4));
      const light = new T.DirectionalLight(0xffffff, 1.6);
      light.position.set(-3, 6, 4);
      stage.add(light);
      const object = sample(piece);
      stage.add(object);
      const box = new T.Box3().setFromObject(object), size = box.getSize(new T.Vector3()), middle = box.getCenter(new T.Vector3());
      const half = size.length() / 2 * 1.02;
      const lens = new T.OrthographicCamera(-half, half, half, -half, .1, 200);
      const belly = piece.name.startsWith("Inverted");
      lens.position.set(middle.x - 30, middle.y + (belly ? -16 : 24), middle.z + 34);
      lens.lookAt(middle);
      thumbRenderer.setSize(128, 128, false);
      thumbRenderer.render(stage, lens);
      thumbs.set(key, thumbRenderer.domElement.toDataURL());
    }
    return thumbs.get(key);
  }

  const shiftOf = open => new T.Vector3(open.shift[0], open.shift[1] * PLATE, open.shift[2]);

  function frameFor(step) {
    const box = new T.Box3();
    for (const piece of step.frame) {
      const own = geometriesFor(piece).solid.boundingBox;
      box.union(own);
      if (isOpen && model.open?.shift && model.open.sections.includes(piece.section)) {
        const offset = shiftOf(model.open);
        box.expandByPoint(own.max.clone().add(offset));
        box.expandByPoint(own.min.clone().add(offset));
      }
    }
    const sphere = box.getBoundingSphere(new T.Sphere());
    target.centre.copy(sphere.center);
    target.distance = Math.max(14, sphere.radius / Math.sin(camera.fov * Math.PI / 360) * .9);
    target.ground = box.min.y - .02;
  }

  const isBuilding = () => yourself && !steps[index].moving && steps[index].fresh.some(piece => !placed.has(piece));

  /* Shows a piece as a solid part, or as an orange ghost waiting to be filled. */
  function dress(piece, state) {
    const { mesh, outline, edgeMaterial } = rig.objects.get(piece).userData;
    const ghost = state === "ghost";
    mesh.material = ghost ? ghostMaterial : material(piece.color, piece.shape.t === "axial");
    mesh.castShadow = !ghost;
    outline.material = ghost ? edgeMaterials.ghost : state === "fresh" ? edgeMaterials.fresh : edgeMaterial;
    for (const child of rig.objects.get(piece).children) if (child !== mesh && child !== outline) child.visible = !ghost;
  }

  function show(next, animate = true) {
    const previous = steps[index];
    clearTimeout(advance);
    index = Math.max(0, Math.min(steps.length - 1, next));
    const step = steps[index];
    started = animate ? performance.now() : -1e9;
    placed = new Set();
    held = step.fresh.length ? pieceKey(step.fresh[0]) : "";
    const visible = new Set(step.visible), fresh = new Set(step.fresh);
    const building = yourself && !step.moving;
    for (const [piece, object] of rig.objects) {
      object.visible = visible.has(piece);
      object.position.set(0, 0, 0);
      dress(piece, !fresh.has(piece) ? "" : building ? "ghost" : "fresh");
    }
    for (const group of rig.sectionGroups.values()) group.position.set(0, 0, 0);
    if (!previous || previous.stage !== step.stage || previous.moving !== step.moving) zoom = 1;
    if (model.open && !step.visible.some(p => p.section === model.open.sections[0])) setOpen(false);
    frameFor(step);
    updatePanel(step);
    say(building && step.fresh.length ? "Pick a piece from the rack, then tap its orange outline on the model." : "");
    try { localStorage.setItem(storeKey(), String(index)); } catch {}
  }

  function say(message) { $("construction-status").textContent = message; }

  function placeAt(clientX, clientY) {
    if (!isBuilding()) return;
    const bounds = renderer.domElement.getBoundingClientRect();
    const pointer = new T.Vector2((clientX - bounds.left) / bounds.width * 2 - 1, 1 - (clientY - bounds.top) / bounds.height * 2);
    const ray = new T.Raycaster();
    ray.setFromCamera(pointer, camera);
    const waiting = steps[index].fresh.filter(piece => !placed.has(piece));
    const meshes = new Map(waiting.map(piece => [rig.objects.get(piece).userData.mesh, piece]));
    const hits = ray.intersectObjects([...meshes.keys()], false).map(hit => meshes.get(hit.object));
    if (!hits.length) return;
    const piece = hits.find(hit => pieceKey(hit) === held);
    if (!piece) return say("That spot needs a different piece.");
    place(piece);
  }

  function place(piece) {
    placed.add(piece);
    dress(piece, "fresh");
    rig.objects.get(piece).userData.placedAt = performance.now();
    const waiting = steps[index].fresh.filter(p => !placed.has(p));
    if (!waiting.some(p => pieceKey(p) === held)) held = waiting.length ? pieceKey(waiting[0]) : "";
    updatePanel(steps[index]);
    if (waiting.length) return say("Click! Keep going.");
    say(index === steps.length - 1 ? "Finished. Lovely building!" : "Step complete!");
    if (index < steps.length - 1) advance = setTimeout(() => show(index + 1), 900);
  }

  function updatePanel(step) {
    const building = yourself && !step.moving;
    $("construction-title").textContent = step.title;
    $("construction-count").textContent = `Step ${index + 1} of ${steps.length}`;
    $("construction-text").textContent = step.text;
    $("construction-slider").value = String(index);
    $("construction-prev").disabled = index === 0;
    $("construction-next").disabled = index === steps.length - 1;
    $("construction-next").textContent = isBuilding() ? "Skip ›" : "Next step ›";
    const done = new Set();
    for (let i = 0; i <= index; i++) steps[i].fresh.forEach(piece => done.add(piece));
    if (building) step.fresh.forEach(piece => { if (!placed.has(piece)) done.delete(piece); });
    $("construction-progress").textContent = `${done.size} / ${model.pieces.length} pieces`;

    const list = $("construction-parts");
    const focused = document.activeElement?.closest?.("#construction-parts button")?.dataset.key;
    const shown = `${model.id}:${index}`, position = list.dataset.shown === shown ? list.scrollLeft : 0;
    list.dataset.shown = shown;
    $("construction-rack-step").textContent = `Step ${index + 1} of ${steps.length}`;
    list.replaceChildren();
    const counts = new Map();
    for (const piece of step.fresh) {
      const key = pieceKey(piece);
      if (!counts.has(key)) counts.set(key, { piece, count: 0, left: 0 });
      counts.get(key).count++;
      if (!placed.has(piece)) counts.get(key).left++;
    }
    for (const [key, { piece, count, left }] of counts) {
      const tile = document.createElement(building ? "button" : "div");
      const image = document.createElement("img"), label = document.createElement("span"), amount = document.createElement("strong");
      image.src = thumbnail(piece);
      image.alt = "";
      amount.textContent = building ? (left ? `${left}×` : "✓") : `${count}×`;
      label.textContent = pieceLabel(piece);
      tile.className = `piece${building && key === held ? " selected" : ""}`;
      tile.append(image, amount, label);
      if (building) {
        tile.type = "button";
        tile.dataset.key = key;
        tile.disabled = !left;
        tile.setAttribute("aria-pressed", String(key === held));
        tile.addEventListener("click", () => { held = key; updatePanel(step); });
      }
      list.append(tile);
    }
    list.scrollLeft = position;
    // Keep the piece in hand on screen without scrolling the page.
    const inHand = list.querySelector(".selected");
    if (inHand) {
      const left = inHand.offsetLeft - list.offsetLeft, right = left + inHand.offsetWidth;
      if (left < list.scrollLeft) list.scrollLeft = left;
      else if (right > list.scrollLeft + list.clientWidth) list.scrollLeft = right - list.clientWidth;
    }
    if (focused) [...list.querySelectorAll("button")].find(button => button.dataset.key === focused)?.focus({ preventScroll: true });
    updateArrows();
    $("construction-parts-title").textContent = step.fresh.length ? "Pieces for this step" : "No new pieces: join the sections";

    const stageIndex = stages.reduce((found, stage, i) => stage.first <= index ? i : found, 0);
    [...$("construction-stages").children].forEach((button, i) => {
      if (i === stageIndex) revealChip(button);
      button.setAttribute("aria-pressed", String(i === stageIndex));
      button.classList.toggle("done", i < stageIndex || index === steps.length - 1);
    });

    $("construction-open").disabled = !model.open || !step.visible.some(p => p.section === model.open.sections[0]);
  }

  /* Scrolls a one-line chip row, and only the row, until the chip shows. */
  function revealChip(chip) {
    const row = chip.parentElement, left = chip.offsetLeft - row.offsetLeft, right = left + chip.offsetWidth;
    if (left < row.scrollLeft) row.scrollLeft = left;
    else if (right > row.scrollLeft + row.clientWidth) row.scrollLeft = right - row.clientWidth;
  }

  function updateArrows() {
    const list = $("construction-parts");
    $("construction-tray-prev").disabled = list.scrollLeft <= 3;
    $("construction-tray-next").disabled = list.scrollLeft + list.clientWidth >= list.scrollWidth - 3;
  }

  function setOpen(open) {
    isOpen = open;
    const button = $("construction-open");
    button.hidden = !model.open;
    button.setAttribute("aria-pressed", String(open));
    if (model.open) button.textContent = model.open.label[open ? 1 : 0];
  }

  function stop() {
    clearInterval(playing);
    playing = null;
    $("construction-play").textContent = "▶ Play";
  }

  function play() {
    if (playing) return stop();
    setYourself(false);
    if (index === steps.length - 1) show(0);
    $("construction-play").textContent = "❚❚ Pause";
    playing = setInterval(() => {
      show(index + 1);
      if (index === steps.length - 1) stop();
    }, 1500);
  }

  function setYourself(on) {
    if (yourself === on) return;
    yourself = on;
    $("construction-yourself").setAttribute("aria-pressed", String(on));
    show(index, false);
  }

  function resetView() {
    view.azimuth = model.view?.azimuth ?? -.75;
    view.elevation = model.view?.elevation ?? .42;
    zoom = 1;
  }

  function choose(id) {
    stop();
    clearTimeout(advance);
    if (rig) rig.root.visible = false;
    model = MODELS.find(m => m.id === id) || MODELS[0];
    if (!rigs.has(model.id)) rigs.set(model.id, makeRig(model));
    rig = rigs.get(model.id);
    rig.root.visible = true;
    ({ steps, stages } = rig);
    index = 0;
    openAmount = 0;
    setOpen(false);
    sun.target.position.set(rig.middle.x, 0, 0);
    sun.position.set(rig.middle.x - 31, 60, 40);
    $("construction-heading").textContent = model.title;
    $("construction-intro").textContent = model.intro;
    for (const button of $("construction-models").children) {
      button.setAttribute("aria-pressed", String(button.dataset.model === model.id));
      if (button.dataset.model === model.id) revealChip(button);
    }
    $("construction-slider").max = String(steps.length - 1);
    $("construction-stages").replaceChildren(...stages.map(stage => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "stage-chip";
      button.textContent = stage.name;
      button.addEventListener("click", () => { stop(); show(stage.first); });
      return button;
    }));
    let saved = 0;
    try {
      saved = Number(localStorage.getItem(storeKey())) || 0;
      localStorage.setItem(STORE_MODEL, model.id);
    } catch {}
    resetView();
    show(saved, false);
    centre.copy(target.centre);
    baseDistance = target.distance;
    groundY = target.ground;
  }

  function bindControls() {
    const slider = $("construction-slider");
    slider.addEventListener("input", () => { stop(); show(Number(slider.value), false); });
    $("construction-prev").addEventListener("click", () => { stop(); show(index - 1, false); });
    $("construction-next").addEventListener("click", () => { stop(); show(index + 1); });
    $("construction-play").addEventListener("click", play);
    $("construction-finished").addEventListener("click", () => { stop(); setYourself(false); show(steps.length - 1, false); resetView(); });
    $("construction-open").addEventListener("click", () => { setOpen(!isOpen); frameFor(steps[index]); });
    $("construction-yourself").addEventListener("click", () => { stop(); setYourself(!yourself); });
    $("construction-reset").addEventListener("click", resetView);
    for (const source of MODELS) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "stage-chip";
      button.dataset.model = source.id;
      button.textContent = `${source.icon} ${source.name}`;
      button.addEventListener("click", () => choose(source.id));
      $("construction-models").append(button);
    }
    for (const [button, direction] of [["construction-tray-prev", -1], ["construction-tray-next", 1]]) {
      $(button).addEventListener("click", () => $("construction-parts").scrollBy({ left: 200 * direction, behavior: "smooth" }));
    }
    $("construction-parts").addEventListener("scroll", updateArrows, { passive: true });
    window.addEventListener("resize", () => { if (active) updateArrows(); });
    document.addEventListener("keydown", e => {
      if (!active || e.altKey || e.ctrlKey || e.metaKey || e.target.closest("input,select,textarea")) return;
      if (e.key === "ArrowRight") { e.preventDefault(); stop(); show(index + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); stop(); show(index - 1, false); }
    });
  }

  function resize() {
    if (!ready || !active) return;
    const host = $("construction-viewport");
    const width = Math.max(host.clientWidth, 1), height = Math.max(host.clientHeight, 1);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function setActive(on) {
    active = on;
    if (!on) { if (ready) stop(); return; }
    if (!ready) {
      if (!createScene()) return;
      bindControls();
      ready = true;
      let saved = "";
      try { saved = localStorage.getItem(STORE_MODEL); } catch {}
      choose(saved);
    }
    resize();
  }

  const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

  function render(now = performance.now()) {
    if (!ready || !active) return;
    const step = steps[index], elapsed = now - started;
    if (step.moving) {
      const remaining = 1 - ease(elapsed / 1200), [dx, dy, dz] = step.from;
      for (const id of step.moving) rig.sectionGroups.get(id).position.set(dx * remaining, dy * PLATE * remaining, dz * remaining);
    } else {
      step.fresh.forEach((piece, i) => {
        const object = rig.objects.get(piece);
        if (!yourself) object.position.y = 4 * (1 - ease((elapsed - i * 90) / 450));
        else if (placed.has(piece)) object.position.y = 2 * (1 - ease((now - object.userData.placedAt) / 300));
      });
    }

    openAmount += ((isOpen ? 1 : 0) - openAmount) * .08;
    for (const { pivot, inner, hinge } of rig.openers.values()) {
      if (hinge) pivot.rotation.x = hinge.angle * openAmount;
      else inner.position.copy(shiftOf(model.open)).multiplyScalar(openAmount);
    }
    // A finished ship rides the waves.
    const afloat = model.rocks && index === steps.length - 1 && !playing && !yourself && elapsed > 1200;
    rig.ship.rotation.x += ((afloat ? Math.sin(now / 900) * .03 : 0) - rig.ship.rotation.x) * .05;
    rig.ship.rotation.z += ((afloat ? Math.sin(now / 1400) * .012 : 0) - rig.ship.rotation.z) * .05;

    centre.lerp(target.centre, .09);
    baseDistance += (target.distance - baseDistance) * .09;
    groundY += (target.ground - groundY) * .2;
    ground.position.y = groundY;
    const distance = baseDistance * zoom / Math.min(1, camera.aspect / 1.25);
    camera.position.set(
      centre.x + Math.sin(view.azimuth) * Math.cos(view.elevation) * distance,
      centre.y + Math.sin(view.elevation) * distance,
      centre.z + Math.cos(view.azimuth) * Math.cos(view.elevation) * distance);
    camera.lookAt(centre);
    renderer.render(scene, camera);
  }

  window.addEventListener("resize", resize);
  window.Construction = {
    setActive, render, parts, show, view, choose,
    get stepCount() { return steps.length; },
    setZoom: value => { zoom = value; }
  };
})();
