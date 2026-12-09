// Procedural low-poly 3D models of Bellwether's town buildings, built from the painted scenes.
// Classic script so it runs from disk: sets globalThis.MoonmartTown3D = { BUILDINGS, build(THREE, id) }.
// Units are metres, Y is up, each building's front wall faces +Z with its base centred on the origin.
(function () {
  "use strict";

  const PALETTE = {
    stone: 0xc8a8c2, stoneDark: 0x9e80a4, stoneLight: 0xdcc3d6, stoneWarm: 0xbf9fb0,
    slate: 0x5e4b7c, slateDark: 0x46375f, slateRidge: 0x3d3054,
    timber: 0x6d3d5a, timberDark: 0x4f2c45, timberWarm: 0x7c4636, timberLight: 0x8c5a72,
    plaster: 0xe6cdd6, iron: 0x2f2638, brass: 0xd9a548, copper: 0xa8654a,
    glass: 0xffc373, glassDeep: 0xffa858, interior: 0xd98a52,
    awningA: 0xa985c9, awningB: 0xf2dcec, awningC: 0xd88fbe,
    doorPlum: 0x744667, doorTeal: 0x3d5d6b, doorRed: 0x8f3b48, doorWarm: 0x6a3a2c,
    pot: 0xc2694c, potPale: 0xe3d3dc, soil: 0x4a3340,
    leaf: 0xa9ae4b, leafDark: 0x6f7a3a, leafDeep: 0x4c5a35,
    pink: 0xec8fcb, lavender: 0xa688e0, cream: 0xf6e7ef, yellow: 0xf2d05a, red: 0xd8584a,
    wisteria: 0xb08ae6, clockFace: 0xf8ead2, bread: 0xe0a14e, postbox: 0xa8343f,
    curtain: 0xb8729e, curtainAlt: 0x8a6bb0, misoCream: 0xf4dfcc, misoOrange: 0xe49a55, catGrey: 0x8d8796, catDark: 0x4b4656,
    zinc: 0x9a93ab, chalk: 0x322c3a, sack: 0xc9b08a, twine: 0x8a5a3a, doormat: 0x7a4d48, gravel: 0x6e6380, rail: 0x8a8494,
    signBlue: 0x34507a, eye: 0x2a2030,
    book1: 0x8b4a6b, book2: 0x4f6a8a, book3: 0xc49a4a, book4: 0x6a8a5a,
  };

  const BUILDINGS = [
    { id: "moonmart", name: "Moonmart", place: "Old Bellwether", art: "assets/browser/ui/pause_illustration_bellwether.jpg" },
    { id: "bookshop", name: "Bookshop", place: "Old Bellwether", art: "assets/environment/old_bellwether.png" },
    { id: "postOffice", name: "Post Office", place: "Old Bellwether", art: "assets/environment/old_bellwether.png" },
    { id: "clockTower", name: "Clock Tower", place: "Town Square", art: "assets/browser/scenes/bellwether_square_storybook.jpg" },
    { id: "marketStall", name: "Market Stall", place: "Town Square", art: "assets/browser/scenes/bellwether_square_storybook.jpg" },
    { id: "terrace", name: "Terrace Houses", place: "Bellwether Homes", art: "assets/browser/scenes/bellwether_homes_storybook.jpg" },
    { id: "cottage", name: "Wisteria Cottage", place: "Bellwether Homes", art: "assets/browser/scenes/bellwether_homes_storybook.jpg" },
    { id: "station", name: "Bellwether Station", place: "Bellwether Station", art: "assets/browser/scenes/bellwether_station_storybook.jpg" },
  ];

  // Which procedural texture each palette surface uses, and how many metres one repeat covers.
  const SURFACE = {
    stone: "ashlar", stoneDark: "rubble", stoneLight: "dressed", stoneWarm: "dressed",
    slate: "slate", slateDark: "slate", slateRidge: "slate",
    timber: "wood", timberDark: "wood", timberWarm: "wood", timberLight: "wood",
    doorPlum: "planks", doorTeal: "planks", doorRed: "planks", doorWarm: "planks", signBlue: "planks",
    plaster: "plaster", cream: "plaster", chalk: "plaster", clockFace: "plaster",
    awningA: "fabric", awningB: "fabric", awningC: "fabric", curtain: "fabric", curtainAlt: "fabric",
    sack: "fabric", twine: "fabric", doormat: "fabric",
    pot: "terracotta", potPale: "terracotta",
    iron: "metal", zinc: "metal", rail: "metal", copper: "metal", brass: "metal", postbox: "metal",
    gravel: "gravel", soil: "gravel",
    leaf: "foliage", leafDark: "foliage", leafDeep: "foliage", pink: "foliage", lavender: "foliage",
    wisteria: "foliage", yellow: "foliage", red: "foliage",
    bread: "crust",
  };
  const REPEAT = {
    ashlar: 1.6, rubble: 1.1, dressed: 0.9, slate: 1.3, wood: 0.9, planks: 0.9, plaster: 2.0, terracotta: 0.7,
    fabric: 0.6, metal: 0.7, gravel: 1.2, foliage: 0.35, crust: 0.3,
  };
  const GRAIN = new Set(["wood"]);
  const textureCache = new WeakMap();
  function surfaceTexture(THREE, kind) {
    if (!globalThis.MoonmartTextures) return null;
    let cache = textureCache.get(THREE);
    if (!cache) textureCache.set(THREE, (cache = new Map()));
    if (!cache.has(kind)) {
      const { width, height, data } = globalThis.MoonmartTextures.generate(kind);
      const t = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.magFilter = THREE.LinearFilter;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      t.anisotropy = 8;
      t.colorSpace = THREE.SRGBColorSpace;
      t.name = kind;
      t.needsUpdate = true;
      cache.set(kind, t);
    }
    return cache.get(kind);
  }

  function build(THREE, id) {
    const PI = Math.PI;
    const matCache = new Map();
    const geoCache = new Map();

    // Deterministic RNG so each export is identical.
    let seed = 0;
    for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    function rand() {
      seed = (seed + 0x6d2b79f5) >>> 0;
      let t = seed;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    const jitter = (a) => (rand() - 0.5) * 2 * a;

    function mat(key, opts = {}) {
      const k = key + JSON.stringify(opts);
      if (matCache.has(k)) return matCache.get(k);
      const color = PALETTE[key] ?? key;
      const m = new THREE.MeshStandardMaterial({
        color, roughness: opts.rough ?? 0.88, metalness: opts.metal ?? 0, flatShading: true,
      });
      if (opts.glow) { m.emissive = new THREE.Color(color); m.emissiveIntensity = opts.glow; }
      if (opts.opacity != null) { m.transparent = true; m.opacity = opts.opacity; m.depthWrite = false; }
      if (opts.double) m.side = THREE.DoubleSide;
      const kind = !opts.glow && opts.opacity == null && SURFACE[key];
      const map = kind && surfaceTexture(THREE, kind);
      if (map) {
        m.map = map;
        m.userData.repeat = REPEAT[kind];
        m.userData.grain = GRAIN.has(kind);
      }
      m.name = key + (opts.glow ? "_glow" : "") + (opts.opacity != null ? "_glass" : "");
      matCache.set(k, m);
      return m;
    }
    const M = new Proxy({}, { get: (_, key) => mat(key) });

    function geo(key, make) {
      if (!geoCache.has(key)) geoCache.set(key, make());
      return geoCache.get(key);
    }

    function place(mesh, g, x, y, z, rx = 0, ry = 0, rz = 0) {
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, rz);
      g.add(mesh);
      return mesh;
    }
    function box(g, w, h, d, x, y, z, m, rx, ry, rz) {
      const mesh = new THREE.Mesh(geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), m);
      return place(mesh, g, x, y, z, rx, ry, rz);
    }
    function cyl(g, rt, rb, h, x, y, z, m, seg = 10, rx, ry, rz) {
      const mesh = new THREE.Mesh(geo(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), m);
      return place(mesh, g, x, y, z, rx, ry, rz);
    }
    function blob(g, r, x, y, z, m, sx = 1, sy = 1, sz = 1) {
      const mesh = new THREE.Mesh(geo("ico", () => new THREE.IcosahedronGeometry(1, 0)), m);
      mesh.scale.set(r * sx, r * sy, r * sz);
      return place(mesh, g, x, y, z, rand() * PI, rand() * PI, 0);
    }
    function group(parent, x = 0, y = 0, z = 0, ry = 0) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = ry;
      parent.add(g);
      return g;
    }
    // Half disc facing +Z (flat edge at y=0), used for arched glass and door tops.
    function halfDisc(g, r, depth, x, y, z, m) {
      const mesh = new THREE.Mesh(
        geo(`hd${r},${depth}`, () => new THREE.CylinderGeometry(r, r, depth, 16, 1, false, -PI / 2, PI)), m);
      return place(mesh, g, x, y, z, PI / 2, 0, 0);
    }
    function arc(g, r, tube, x, y, z, m, angle = PI, start = 0) {
      const mesh = new THREE.Mesh(geo(`t${r},${tube},${angle}`, () => new THREE.TorusGeometry(r, tube, 5, 18, angle)), m);
      return place(mesh, g, x, y, z, 0, 0, start);
    }
    // Triangular prism: ridge along X, base spans Z in [-d/2, d/2], apex at height rise.
    function gableFill(g, w, d, rise, x, y, z, m) {
      const mesh = new THREE.Mesh(geo(`gf${w},${d},${rise}`, () => {
        const s = new THREE.Shape();
        s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, rise); s.closePath();
        const e = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
        e.translate(0, 0, -w / 2);
        e.rotateY(PI / 2);
        return e;
      }), m);
      return place(mesh, g, x, y, z);
    }

    // Pitched roof with shingle courses. Ridge along local X; wrap in a rotated group for other axes.
    function roof(g, { w, d, rise, over = 0.3, side = 0.25, m = M.slate, dark = M.slateDark, fill = null, ridge = true, gutter = true, barge = M.timberDark }) {
      const half = d / 2;
      const a = Math.atan2(rise, half);
      const len = Math.hypot(half, rise) + over;
      const t = 0.12;
      const width = w + side * 2;
      for (const s of [1, -1]) {
        const dz = Math.cos(a) * s, dy = -Math.sin(a), nz = Math.sin(a) * s, ny = Math.cos(a);
        box(g, width, t, len, 0, rise + dy * len / 2 + ny * t / 2, dz * len / 2 + nz * t / 2, m, a * s);
        // Overlapping shingle courses give the painted tile rows.
        const rows = Math.max(3, Math.round(len / 0.26));
        const step = len / rows;
        for (let i = 0; i < rows; i++) {
          const c = (i + 0.55) * step;
          const lift = t + 0.035;
          box(g, width + 0.02, 0.05, step * 0.92, 0, rise + dy * c + ny * lift, dz * c + nz * lift,
            i % 3 === 1 ? dark : m, a * s + 0.05 * s);
        }
        // Half-round gutter along the eave and bargeboards on both gable ends.
        if (gutter) cyl(g, 0.07, 0.07, width, 0, rise + dy * len - 0.07, dz * len + s * 0.04, mat("iron", { metal: 0.3, rough: 0.5 }), 8, 0, 0, PI / 2);
        if (barge) for (const e of [-1, 1]) box(g, 0.06, 0.22, len, e * (width / 2 + 0.03), rise + dy * len / 2 + ny * t / 2 - 0.04, dz * len / 2 + nz * t / 2, barge, a * s);
      }
      if (ridge) box(g, width + 0.04, 0.16, 0.2, 0, rise + 0.1, 0, M.slateRidge);
      if (fill) gableFill(g, w, d, rise, 0, 0, 0, fill);
      return { a, len };
    }

    function chimney(g, { w = 0.8, d = 0.7, h = 1.8, x, y, z, pots = 2, m = M.stoneDark }) {
      box(g, w, h, d, x, y + h / 2, z, m);
      box(g, w + 0.14, 0.14, d + 0.14, x, y + h + 0.07, z, M.stoneLight);
      for (let i = 0; i < pots; i++) {
        const px = x + (pots === 1 ? 0 : (i / (pots - 1) - 0.5) * (w - 0.3));
        cyl(g, 0.1, 0.12, 0.38, px, y + h + 0.33, z, M.pot, 8);
        cyl(g, 0.12, 0.12, 0.06, px, y + h + 0.53, z, M.pot, 8);
      }
    }

    // Window centred at (x, y) with its bottom edge at y. Arched windows add a half-round head.
    function windowUnit(g, { w, h, x, y, z = 0, cols = 2, rows = 2, arch = false, frame = M.timber, surround = null,
      sill = true, glow = 1.15, shutters = null, box: flowerBox = false, keystone = false, curtains = glow > 0.5 }) {
      const f = 0.08, depth = 0.1;
      const glass = mat("glass", { glow });
      if (surround) {
        box(g, w + 0.36, h + 0.3, 0.08, x, y + h / 2 - 0.02, z + 0.02, surround);
        if (arch) halfDisc(g, w / 2 + 0.18, 0.08, x, y + h, z + 0.02, surround);
      }
      const pane = box(g, w, h, 0.04, x, y + h / 2, z + 0.06, glass);
      if (arch) halfDisc(g, w / 2, 0.04, x, y + h, z + 0.06, glass);
      if (curtains) {
        const cm = rand() < 0.5 ? M.curtain : M.curtainAlt, cw = Math.min(0.22, w * 0.2);
        for (const s of [-1, 1]) box(g, cw, h * 0.94, 0.012, x + s * (w / 2 - cw / 2), y + h * 0.49, z + 0.086, cm);
        if (!arch) box(g, w, 0.07, 0.014, x, y + h - 0.04, z + 0.088, M.timberDark);
      }
      const fz = z + 0.1;
      box(g, w + f * 2, f, depth, x, y - f / 2, fz, frame);
      box(g, f, h + f, depth, x - w / 2 - f / 2, y + h / 2, fz, frame);
      box(g, f, h + f, depth, x + w / 2 + f / 2, y + h / 2, fz, frame);
      if (arch) arc(g, w / 2 + f / 2, f / 2, x, y + h, fz, frame);
      else box(g, w + f * 2, f, depth, x, y + h + f / 2, fz, frame);
      for (let c = 1; c < cols; c++) box(g, 0.045, h + (arch ? w / 2 : 0), 0.06, x - w / 2 + (w * c) / cols, y + (h + (arch ? w / 2 : 0)) / 2, fz, frame);
      for (let r = 1; r < rows; r++) box(g, w, 0.045, 0.06, x, y + (h * r) / rows, fz, frame);
      if (arch) box(g, w, 0.045, 0.06, x, y + h, fz, frame);
      if (keystone) box(g, 0.2, 0.26, 0.16, x, y + h + (arch ? w / 2 + 0.12 : 0.1), z + 0.06, M.stoneLight);
      if (sill) box(g, w + 0.3, 0.08, 0.22, x, y - 0.1, z + 0.11, M.stoneLight);
      if (shutters) {
        for (const s of [-1, 1]) {
          box(g, w * 0.42, h + 0.05, 0.05, x + s * (w / 2 + w * 0.26), y + h / 2, z + 0.06, shutters);
          for (let i = 1; i < 4; i++) box(g, w * 0.42, 0.03, 0.03, x + s * (w / 2 + w * 0.26), y + (h * i) / 4, z + 0.1, frame);
        }
      }
      if (flowerBox) planterBox(g, x, y - 0.16, z + 0.24, w + 0.2, flowerBox === true ? [M.pink, M.lavender] : flowerBox);
      return pane;
    }

    function door(g, { w, h, x, z = 0, m = M.doorPlum, arch = false, panes = true, fanlight = false, step = true, knob = M.brass }) {
      const d = 0.1;
      box(g, w + 0.24, h + 0.12, 0.08, x, h / 2 + 0.06, z + 0.02, M.timberDark);
      if (arch) halfDisc(g, w / 2 + 0.12, 0.08, x, h + 0.12, z + 0.02, M.timberDark);
      box(g, w, h, d, x, h / 2, z + 0.08, m);
      if (arch) halfDisc(g, w / 2, d, x, h, z + 0.08, m);
      for (let i = 1; i < 4; i++) box(g, 0.025, h * (panes ? 0.42 : 0.95), 0.02, x - w / 2 + (w * i) / 4, h * (panes ? 0.22 : 0.48), z + 0.14, M.timberDark);
      if (panes) {
        const gw = w * 0.66, gh = h * 0.36, gy = h * 0.6;
        box(g, gw, gh, 0.03, x, gy + gh / 2, z + 0.14, mat("glass", { glow: 1.2 }));
        if (arch) halfDisc(g, gw / 2, 0.03, x, gy + gh, z + 0.14, mat("glass", { glow: 1.2 }));
        box(g, 0.045, gh + (arch ? gw / 2 : 0), 0.04, x, gy + (gh + (arch ? gw / 2 : 0)) / 2, z + 0.16, M.timberDark);
        box(g, gw, 0.045, 0.04, x, gy + gh / 2, z + 0.16, M.timberDark);
        if (arch) box(g, gw, 0.045, 0.04, x, gy + gh, z + 0.16, M.timberDark);
      }
      if (fanlight) {
        halfDisc(g, w / 2, 0.04, x, h + 0.14, z + 0.06, mat("glass", { glow: 1.3 }));
        arc(g, w / 2, 0.04, x, h + 0.14, z + 0.1, M.stoneLight);
        for (let i = 1; i < 4; i++) {
          const ang = (PI * i) / 4;
          box(g, 0.03, w / 2, 0.03, x + Math.cos(ang) * w / 4, h + 0.14 + Math.sin(ang) * w / 4, z + 0.1, M.stoneLight, 0, 0, ang - PI / 2);
        }
      }
      const kn = new THREE.Mesh(geo("knob", () => new THREE.SphereGeometry(0.05, 8, 6)), mat("brass", { metal: 0.6, rough: 0.4 }));
      place(kn, g, x + w * 0.36, h * 0.47, z + 0.17);
      const brass = mat("brass", { metal: 0.6, rough: 0.4 });
      box(g, w * 0.32, 0.06, 0.02, x, h * 0.4, z + 0.15, brass);
      for (const hy of [0.18, 0.8]) box(g, w * 0.42, 0.05, 0.02, x - w * 0.28, h * hy, z + 0.15, M.iron);
      if (step) {
        box(g, w + 0.4, 0.14, 0.4, x, 0.07, z + 0.2, M.stoneLight);
        box(g, w * 0.75, 0.02, 0.28, x, 0.15, z + 0.22, M.doormat);
      }
    }

    function lantern(g, { x, y, z, arm = 0.45, side = 1 }) {
      const iron = mat("iron", { metal: 0.4, rough: 0.6 });
      box(g, 0.05, 0.05, arm, x, y + 0.42, z + arm / 2, iron);
      arc(g, 0.14, 0.02, x, y + 0.3, z + 0.1, iron, PI / 2, 0).rotation.y = PI / 2;
      box(g, 0.08, 0.3, 0.06, x, y + 0.25, z + 0.03, iron);
      const lz = z + arm;
      box(g, 0.02, 0.12, 0.02, x, y + 0.36, lz, iron);
      cyl(g, 0.02, 0.2, 0.14, x, y + 0.26, lz, iron, 4, 0, PI / 4);
      box(g, 0.24, 0.32, 0.24, x, y + 0.04, lz, mat("glassDeep", { glow: 2.2 }));
      for (const [ox, oz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(g, 0.03, 0.34, 0.03, x + ox * 0.12, y + 0.04, lz + oz * 0.12, iron);
      cyl(g, 0.15, 0.08, 0.06, x, y - 0.15, lz, iron, 4, 0, PI / 4);
      const light = new THREE.PointLight(0xffb060, 5, 8, 2);
      light.position.set(x, y + 0.04, lz + 0.05);
      light.name = "lantern_light";
      g.add(light);
      void side;
    }

    function foliage(g, x, y, z, r, count, colors = [M.leaf, M.leafDark], spread = 1) {
      for (let i = 0; i < count; i++) {
        blob(g, r * (0.55 + rand() * 0.5), x + jitter(r * spread), y + jitter(r * spread * 0.6), z + jitter(r * spread * 0.5),
          colors[i % colors.length], 1, 0.75, 1);
      }
    }
    function flowers(g, x, y, z, r, count, colors) {
      for (let i = 0; i < count; i++) blob(g, 0.06 + rand() * 0.04, x + jitter(r), y + rand() * r * 0.5, z + jitter(r * 0.6), colors[i % colors.length]);
    }
    function planter(g, { x, y = 0, z, r = 0.3, h = 0.5, m = M.pot, colors = [M.pink, M.lavender] }) {
      cyl(g, r, r * 0.75, h, x, y + h / 2, z, m, 10);
      cyl(g, r + 0.03, r + 0.03, 0.06, x, y + h, z, m, 10);
      foliage(g, x, y + h + r * 0.4, z, r * 0.8, 6);
      flowers(g, x, y + h + r * 0.55, z, r * 0.9, 14, colors);
    }
    function planterBox(g, x, y, z, w, colors) {
      box(g, w, 0.22, 0.26, x, y, z, M.timberWarm);
      for (let i = 0; i < Math.round(w * 3); i++) {
        const px = x - w / 2 + 0.12 + ((w - 0.24) * i) / Math.max(1, Math.round(w * 3) - 1);
        blob(g, 0.12, px, y + 0.16, z + jitter(0.05), i % 2 ? M.leaf : M.leafDark, 1, 0.8, 1);
        blob(g, 0.07, px + jitter(0.05), y + 0.26, z + 0.06, colors[i % colors.length]);
      }
    }
    function barrel(g, x, z, m = M.timberWarm) {
      cyl(g, 0.3, 0.27, 0.62, x, 0.31, z, m, 12);
      for (const y of [0.12, 0.5]) cyl(g, 0.31, 0.31, 0.04, x, y, z, M.iron, 12);
    }
    function crate(g, x, y, z, s = 0.45, m = M.timberWarm) {
      box(g, s, s * 0.8, s * 0.8, x, y + s * 0.4, z, m);
      for (const dy of [0.15, 0.65]) box(g, s + 0.02, 0.05, s * 0.8 + 0.02, x, y + s * 0.8 * dy, z, M.timber);
    }
    function bench(g, { x, z, w = 1.5, ry = 0, m = M.timberWarm }) {
      const b = group(g, x, 0, z, ry);
      for (let i = 0; i < 3; i++) box(b, w, 0.05, 0.12, 0, 0.45, -0.14 + i * 0.14, m);
      for (let i = 0; i < 2; i++) box(b, w, 0.1, 0.04, 0, 0.62 + i * 0.16, -0.24, m, -0.12);
      for (const s of [-1, 1]) {
        box(b, 0.07, 0.45, 0.07, s * (w / 2 - 0.12), 0.22, 0.12, M.timber);
        box(b, 0.07, 0.85, 0.07, s * (w / 2 - 0.12), 0.42, -0.22, M.timber);
      }
    }
    // Climbing ivy: clusters of leaves wandering up a wall face.
    function ivy(g, { x, z, y0 = 0, y1, spread = 0.4, density = 10, colors = [M.leaf, M.leafDark] }) {
      let cx = x;
      for (let y = y0; y < y1; y += (y1 - y0) / density) {
        cx += jitter(spread * 0.4);
        cx = Math.max(x - spread, Math.min(x + spread, cx));
        for (let i = 0; i < 3; i++) blob(g, 0.1 + rand() * 0.06, cx + jitter(0.18), y + jitter(0.12), z + 0.06 + rand() * 0.06, colors[i % 2], 1, 1, 0.45);
      }
    }
    function wisteria(g, { x0, x1, y, z }) {
      for (let x = x0; x <= x1; x += 0.16) {
        foliage(g, x, y + 0.06, z, 0.12, 1, [M.leafDark, M.leaf]);
        if (rand() < 0.8) {
          const n = 3 + Math.floor(rand() * 4), m = rand() < 0.5 ? M.wisteria : M.lavender;
          const px = x + jitter(0.05), pz = z + jitter(0.05);
          for (let i = 0; i < n; i++) blob(g, 0.075 * (1 - i / (n + 1)), px + jitter(0.015), y - 0.06 - i * 0.09, pz, m, 1, 1.25, 1);
        }
      }
    }
    function quoins(g, x, z, h, w = 0.42) {
      let y = 0, i = 0;
      while (y < h) {
        const bh = Math.min(0.32, h - y);
        box(g, i % 2 ? w : w * 0.7, bh - 0.03, 0.12, x + (i % 2 ? 0 : (x < 0 ? -1 : 1) * w * 0.15), y + bh / 2, z, i % 2 ? M.stoneLight : M.stoneWarm);
        y += bh; i++;
      }
    }
    // Without textures, a few raised stones break up a flat wall like the painted masonry.
    function stonework(g, { x0, x1, y0, y1, z, count, m = [M.stoneDark, M.stoneLight] }) {
      if (M.stone.map) return;
      for (let i = 0; i < count; i++) {
        box(g, 0.25 + rand() * 0.35, 0.16 + rand() * 0.1, 0.04, x0 + rand() * (x1 - x0), y0 + rand() * (y1 - y0), z + 0.02, m[i % m.length]);
      }
    }
    function awning(g, { w, x, y, z, depth = 1.0, drop = 0.6, stripes = 8, a = M.awningA, b = M.awningB }) {
      const len = Math.hypot(depth, drop), ang = Math.atan2(drop, depth);
      const sw = w / stripes;
      for (let i = 0; i < stripes; i++) {
        const sx = x - w / 2 + sw * (i + 0.5);
        const m = i % 2 ? b : a;
        box(g, sw, 0.04, len, sx, y - drop / 2, z + depth / 2, m, ang);
        box(g, sw, 0.18, 0.03, sx, y - drop - 0.09, z + depth, m);
        halfDisc(g, sw / 2, 0.03, sx, y - drop - 0.18, z + depth, m).rotation.set(-PI / 2, 0, 0);
      }
      box(g, w + 0.06, 0.08, 0.1, x, y, z + 0.05, M.timberDark);
      for (const s of [-1, 1]) box(g, 0.03, 0.03, Math.hypot(depth, drop * 1.8), x + s * (w / 2 - 0.05), y - drop * 0.9, z + depth / 2, M.iron, -Math.atan2(drop * 0.8, depth));
    }
    // Lit bay display window projecting from the wall: warm back, shelves and goods behind translucent glass.
    function display(g, { w, h, x, y, z = 0, depth = 0.45, goods = "bread", cols = 4, rows = 2 }) {
      const front = z + depth, mid = z + depth / 2;
      box(g, w, h, 0.05, x, y + h / 2, z + 0.03, mat("interior", { glow: 0.55 }));
      for (const s of [-1, 1]) box(g, 0.08, h + 0.1, depth, x + s * (w / 2 + 0.04), y + h / 2, mid, M.timberDark);
      box(g, w + 0.3, 0.1, depth + 0.16, x, y + h + 0.1, mid + 0.04, M.timberDark);
      box(g, w + 0.16, y - 0.05, depth, x, (y - 0.05) / 2, mid, M.timberLight);
      box(g, w + 0.3, 0.1, depth + 0.14, x, y - 0.05, mid + 0.03, M.timberWarm);
      const shelves = goods === "books" ? 3 : 2;
      for (let s = 0; s < shelves; s++) {
        const sy = y + 0.05 + (h * s) / shelves;
        box(g, w - 0.06, 0.04, depth - 0.12, x, sy, mid - 0.04, M.timberWarm);
        if (goods === "bread") {
          for (let i = 0; i < 6; i++) {
            const loaf = new THREE.Mesh(geo("loaf", () => new THREE.CapsuleGeometry(0.06, 0.14, 3, 8)), M.bread);
            place(loaf, g, x - w / 2 + 0.2 + (i * (w - 0.4)) / 5, sy + 0.08, mid - 0.04 + jitter(0.05), 0, 0, PI / 2);
          }
        } else if (goods === "books") {
          let bx = x - w / 2 + 0.06;
          while (bx < x + w / 2 - 0.1) {
            const bw = 0.05 + rand() * 0.04, bh = 0.2 + rand() * 0.1;
            box(g, bw, bh, 0.16, bx + bw / 2, sy + 0.02 + bh / 2, mid - 0.06, [M.book1, M.book2, M.book3, M.book4][Math.floor(rand() * 4)]);
            bx += bw + 0.008;
          }
        }
      }
      windowUnit(g, { w, h, x, y, z: front - 0.1, cols, rows, sill: false, curtains: false }).material = mat("glass", { glow: 0.3, opacity: 0.25 });
    }
    function dormer(g, { x, y, z, w = 1.3, h = 1.2, arch = true, flowerBox = true }) {
      const d = group(g, x, y, z);
      box(d, w, h, 1.4, 0, h / 2, -0.7, M.stone);
      windowUnit(d, { w: w * 0.6, h: h * 0.55, x: 0, y: 0.2, z: 0, cols: 2, rows: 2, arch, sill: false });
      const r = group(d, 0, h, -0.6, PI / 2);
      roof(r, { w: 1.6, d: w + 0.1, rise: 0.6, over: 0.12, side: 0.15, fill: M.stone, gutter: false });
      if (flowerBox) planterBox(d, 0, 0.04, 0.2, w * 0.9, [M.pink, M.cream]);
    }
    function timberFrame(g, { x0, x1, y0, y1, z, posts = 4, braces = true, m = M.timberWarm }) {
      const w = x1 - x0, h = y1 - y0;
      for (let i = 0; i <= posts; i++) box(g, 0.14, h, 0.08, x0 + (w * i) / posts, y0 + h / 2, z + 0.04, m);
      box(g, w + 0.14, 0.14, 0.08, (x0 + x1) / 2, y0, z + 0.04, m);
      box(g, w + 0.14, 0.16, 0.1, (x0 + x1) / 2, y1, z + 0.05, m);
      if (braces) {
        for (let i = 0; i < posts; i++) {
          if (i % 2) continue;
          const bx = x0 + (w * (i + 0.5)) / posts, bw = w / posts;
          box(g, 0.1, Math.hypot(bw, h * 0.45), 0.06, bx, y1 - h * 0.25, z + 0.05, m, 0, 0, Math.atan2(bw, h * 0.45));
        }
      }
    }

    function sphere(g, r, x, y, z, m, sx = 1, sy = 1, sz = 1) {
      const mesh = new THREE.Mesh(geo("sph", () => new THREE.SphereGeometry(1, 12, 9)), m);
      mesh.scale.set(r * sx, r * sy, r * sz);
      return place(mesh, g, x, y, z);
    }
    // Thin bar between two points in a group's XY plane.
    function bar(g, x0, y0, x1, y1, z, t, m) {
      return box(g, Math.hypot(x1 - x0, y1 - y0), t, t, (x0 + x1) / 2, (y0 + y1) / 2, z, m, 0, 0, Math.atan2(y1 - y0, x1 - x0));
    }
    // Group on a side or back wall: local +Z faces outward, local X runs along the wall.
    function face(g, side, W, D, cx = 0, cz = 0) {
      if (side === "left") return group(g, cx - W / 2, 0, cz - D / 2, -PI / 2);
      if (side === "right") return group(g, cx + W / 2, 0, cz - D / 2, PI / 2);
      return group(g, cx, 0, cz - D, PI);
    }
    function crescent(g, r, x, y, z, m, depth = 0.04, rz = 0.5) {
      const mesh = new THREE.Mesh(geo(`cr${r},${depth}`, () => {
        const d = r * 0.55, yi = Math.sqrt(r * r - (d * d) / 4), t = Math.atan2(yi, d / 2), q = Math.atan2(yi, -d / 2);
        const shape = new THREE.Shape();
        shape.absarc(0, 0, r, t, 2 * PI - t, false);
        shape.absarc(d, 0, r, -q, q, true);
        const e = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 });
        e.translate(0, 0, -depth / 2);
        return e;
      }), m);
      return place(mesh, g, x, y, z, 0, 0, rz);
    }
    // A row of small blocks that reads as painted lettering from a distance.
    function lettering(g, w, h, x, y, z, m) {
      let lx = x - w / 2;
      while (lx < x + w / 2 - 0.03) {
        const lw = 0.03 + rand() * 0.04;
        if (rand() > 0.12) box(g, lw, h * (0.7 + rand() * 0.3), 0.012, lx + lw / 2, y, z, m);
        lx += lw + (rand() < 0.15 ? 0.07 : 0.022);
      }
    }
    function emblem(g, kind, size) {
      const brass = mat("brass", { metal: 0.6, rough: 0.4 });
      if (kind === "moon") {
        crescent(g, size * 0.36, -size * 0.06, 0, 0, brass, 0.03);
        sphere(g, size * 0.06, size * 0.26, size * 0.18, 0, brass);
      } else if (kind === "book") {
        for (const s of [-1, 1]) box(g, size * 0.36, size * 0.48, 0.02, s * size * 0.18, 0, 0, M.cream, 0, s * 0.25, 0);
        box(g, 0.03, size * 0.5, 0.03, 0, 0, 0.01, M.book1);
      } else if (kind === "envelope") {
        box(g, size * 0.7, size * 0.46, 0.02, 0, 0, 0, M.cream);
        for (const s of [-1, 1]) box(g, size * 0.43, 0.025, 0.012, s * size * 0.17, size * 0.08, 0.012, M.twine, 0, 0, s * 0.58);
        sphere(g, size * 0.06, 0, -size * 0.02, 0.015, M.postbox, 1, 1, 0.4);
      }
    }
    // Wall-bracket sign hanging on short chains, emblem on both faces.
    function hangingSign(g, { x, y, z, arm = 0.8, w = 0.6, h = 0.45, kind = "moon", board = M.timberDark }) {
      const iron = mat("iron", { metal: 0.4, rough: 0.6 });
      box(g, 0.08, 0.36, 0.06, x, y - 0.12, z + 0.03, iron);
      box(g, 0.04, 0.04, arm, x, y, z + arm / 2, iron);
      box(g, 0.025, 0.025, Math.hypot(arm * 0.7, 0.3), x, y - 0.15, z + arm * 0.35, iron, -Math.atan2(0.3, arm * 0.7));
      cyl(g, 0.04, 0.04, 0.05, x, y, z + arm, iron, 6, PI / 2);
      for (const cz of [arm * 0.55 - w * 0.4, arm * 0.55 + w * 0.4]) box(g, 0.015, 0.12, 0.015, x, y - 0.06, z + cz, iron);
      const sg = group(g, x, y - 0.12 - h / 2, z + arm * 0.55, PI / 2);
      box(sg, w + 0.06, h + 0.06, 0.04, 0, 0, 0, mat("brass", { metal: 0.6, rough: 0.4 }));
      box(sg, w, h, 0.06, 0, 0, 0, board);
      for (const r of [0, PI]) emblem(group(group(sg, 0, 0, 0, r), 0, 0, 0.045), kind, h);
    }
    function lampPost(g, x, z, h = 3.0) {
      const iron = mat("iron", { metal: 0.4, rough: 0.55 });
      cyl(g, 0.16, 0.2, 0.35, x, 0.17, z, iron, 8);
      cyl(g, 0.045, 0.065, h, x, h / 2, z, iron, 8);
      cyl(g, 0.09, 0.09, 0.12, x, h * 0.32, z, iron, 8);
      box(g, 0.5, 0.04, 0.04, x, h - 0.2, z, iron);
      cyl(g, 0.16, 0.1, 0.08, x, h - 0.02, z, iron, 4, 0, PI / 4);
      box(g, 0.26, 0.4, 0.26, x, h + 0.2, z, mat("glassDeep", { glow: 2.2 }));
      for (const [ox, oz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(g, 0.03, 0.42, 0.03, x + ox * 0.13, h + 0.2, z + oz * 0.13, iron);
      cyl(g, 0.02, 0.24, 0.2, x, h + 0.5, z, iron, 4, 0, PI / 4);
      sphere(g, 0.05, x, h + 0.63, z, iron);
      const light = new THREE.PointLight(0xffb060, 6, 9, 2);
      light.position.set(x, h + 0.2, z);
      light.name = "lantern_light";
      g.add(light);
    }
    function hangLantern(g, x, y, z) {
      const iron = mat("iron", { metal: 0.4 });
      box(g, 0.02, 0.4, 0.02, x, y - 0.2, z, iron);
      cyl(g, 0.04, 0.2, 0.12, x, y - 0.42, z, iron, 4, 0, PI / 4);
      box(g, 0.26, 0.34, 0.26, x, y - 0.65, z, mat("glassDeep", { glow: 2.2 }));
      cyl(g, 0.15, 0.08, 0.06, x, y - 0.85, z, iron, 4, 0, PI / 4);
      const l = new THREE.PointLight(0xffb060, 5, 8, 2);
      l.position.set(x, y - 0.65, z + 0.15);
      l.name = "lantern_light";
      g.add(l);
    }
    function downpipe(g, x, z, h) {
      const pipe = mat("copper", { metal: 0.5, rough: 0.5 });
      cyl(g, 0.055, 0.055, h, x, h / 2, z + 0.1, pipe, 8);
      box(g, 0.22, 0.18, 0.2, x, h - 0.12, z + 0.1, pipe);
      for (let y = 0.6; y < h - 0.3; y += 1.1) box(g, 0.14, 0.04, 0.12, x, y, z + 0.06, pipe);
      box(g, 0.12, 0.08, 0.2, x, 0.06, z + 0.16, pipe);
    }
    function milkBottles(g, x, z, n = 3) {
      for (let i = 0; i < n; i++) {
        cyl(g, 0.045, 0.045, 0.2, x + i * 0.1, 0.24, z + jitter(0.02), M.cream, 8);
        cyl(g, 0.03, 0.045, 0.05, x + i * 0.1, 0.36, z, M.cream, 8);
        cyl(g, 0.032, 0.032, 0.02, x + i * 0.1, 0.39, z, mat("zinc", { metal: 0.6 }), 8);
      }
    }
    function aFrame(g, x, z, ry = 0) {
      const a = group(g, x, 0, z, ry);
      for (const s of [-1, 1]) {
        const b = group(a, 0, 0.42, s * 0.12);
        b.rotation.x = -s * 0.2;
        box(b, 0.56, 0.86, 0.04, 0, 0, 0, M.timberWarm);
        box(b, 0.46, 0.66, 0.012, 0, 0.02, s * 0.026, M.chalk);
        for (let i = 0; i < 4; i++) lettering(b, 0.36 - (i % 2) * 0.1, 0.05, 0, 0.22 - i * 0.13, s * 0.034, i === 0 ? M.pink : M.cream);
      }
    }
    function picketFence(g, x0, x1, z, h = 0.85, m = M.cream) {
      const n = Math.max(2, Math.round((x1 - x0) / 0.16));
      for (const ry of [0.25, 0.62]) box(g, x1 - x0, 0.06, 0.04, (x0 + x1) / 2, h * ry, z - 0.03, m);
      for (let i = 0; i <= n; i++) {
        const px = x0 + ((x1 - x0) * i) / n;
        box(g, 0.08, h - 0.08, 0.025, px, (h - 0.08) / 2, z, m);
        cyl(g, 0, 0.06, 0.1, px, h - 0.03, z, m, 4, 0, PI / 4);
      }
      for (const px of [x0, x1]) {
        box(g, 0.12, h + 0.12, 0.12, px, (h + 0.12) / 2, z - 0.03, m);
        sphere(g, 0.07, px, h + 0.18, z - 0.03, m);
      }
    }
    function festoon(g, x0, x1, y, z, sag = 0.2, n = 9) {
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, px = x0 + (x1 - x0) * t;
        pts.push([px, y - sag * 4 * t * (1 - t)]);
      }
      for (let i = 0; i < n; i++) bar(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], z, 0.015, M.iron);
      for (let i = 1; i < n; i++) sphere(g, 0.045, pts[i][0], pts[i][1] - 0.06, z, mat(i % 3 ? "glass" : "pink", { glow: 1.8 }));
    }
    function trunk(g, x, y, z, w, h, d, m) {
      box(g, w, h, d, x, y + h / 2, z, m);
      const brass = mat("brass", { metal: 0.6, rough: 0.4 });
      for (const s of [-1, 1]) box(g, 0.05, h + 0.01, d + 0.01, x + s * w * 0.3, y + h / 2, z, M.timberDark);
      box(g, w + 0.01, 0.03, d + 0.01, x, y + h * 0.72, z, brass);
      box(g, 0.12, 0.08, 0.02, x, y + h * 0.6, z + d / 2 + 0.01, brass);
    }
    function cat(g, x, y, z, ry = 0, fur = M.misoCream, patch = M.misoOrange) {
      const c = group(g, x, y, z, ry);
      sphere(c, 0.15, 0, 0.15, 0, fur, 1, 1.12, 0.92);
      sphere(c, 0.1, 0.02, 0.22, -0.07, patch, 1, 0.75, 0.6);
      sphere(c, 0.115, 0, 0.4, 0.05, fur);
      sphere(c, 0.06, -0.045, 0.46, 0.06, patch, 1, 0.6, 0.8);
      for (const s of [-1, 1]) {
        const ear = cyl(c, 0, 0.05, 0.1, s * 0.065, 0.51, 0.04, fur, 4);
        ear.rotation.z = -s * 0.25;
        sphere(c, 0.017, s * 0.042, 0.42, 0.155, M.eye);
        sphere(c, 0.045, s * 0.06, 0.04, 0.12, fur, 1, 0.7, 1.2);
      }
      sphere(c, 0.014, 0, 0.385, 0.165, M.pink);
      const tail = arc(c, 0.15, 0.035, 0.02, 0.04, 0.02, patch, PI * 1.1, 0);
      tail.rotation.set(-PI / 2, 0, -0.4);
    }
    function weathervane(g, x, y, z) {
      const brass = mat("brass", { metal: 0.7, rough: 0.35 });
      cyl(g, 0.025, 0.025, 1.0, x, y + 0.5, z, brass, 6);
      for (const r of [0, PI / 2]) {
        box(g, 0.7, 0.02, 0.02, x, y + 0.45, z, brass, 0, r, 0);
      }
      box(g, 0.8, 0.03, 0.02, x, y + 0.78, z, brass);
      cyl(g, 0, 0.07, 0.16, x + 0.46, y + 0.78, z, brass, 4, 0, 0, -PI / 2);
      box(g, 0.02, 0.18, 0.16, x - 0.38, y + 0.78, z, brass);
      crescent(g, 0.14, x, y + 1.12, z, brass, 0.03, 0.6);
    }
    function cupola(g, x, y, z) {
      box(g, 0.7, 0.6, 0.7, x, y + 0.3, z, M.plaster);
      for (let i = 0; i < 4; i++) {
        const f = group(g, x, y, z, (i * PI) / 2);
        for (let k = 0; k < 4; k++) box(f, 0.44, 0.04, 0.05, 0, 0.12 + k * 0.11, 0.36, M.timberWarm, -0.5);
      }
      box(g, 0.84, 0.06, 0.84, x, y + 0.63, z, M.timberWarm);
      const cap = new THREE.Mesh(geo("cupcap", () => new THREE.ConeGeometry(0.66, 0.6, 4)), M.slate);
      place(cap, g, x, y + 0.96, z, 0, PI / 4, 0);
      sphere(g, 0.07, x, y + 1.3, z, mat("brass", { metal: 0.6 }));
    }
    function track(g, x0, x1, z) {
      box(g, x1 - x0, 0.12, 2.6, (x0 + x1) / 2, 0.06, z, M.gravel);
      for (let x = x0 + 0.3; x < x1; x += 0.62) box(g, 0.22, 0.1, 2.3, x, 0.16, z, M.timberDark);
      const rail = mat("rail", { metal: 0.6, rough: 0.4 });
      for (const s of [-1, 1]) box(g, x1 - x0, 0.1, 0.07, (x0 + x1) / 2, 0.26, z + s * 0.72, rail);
    }
    function flowerBucket(g, x, z, colors) {
      cyl(g, 0.15, 0.12, 0.32, x, 0.16, z, mat("zinc", { metal: 0.5, rough: 0.5 }), 10);
      for (let i = 0; i < 7; i++) {
        const fx = x + jitter(0.08), fz = z + jitter(0.08), fy = 0.45 + rand() * 0.2;
        box(g, 0.015, fy - 0.3, 0.015, fx, (fy + 0.3) / 2, fz, M.leafDark);
        sphere(g, 0.06, fx, fy, fz, colors[i % colors.length]);
      }
    }
    function hangingBasket(g, x, y, z) {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * PI * 2;
        box(g, 0.012, 0.42, 0.012, x + Math.cos(a) * 0.08, y - 0.2, z + Math.sin(a) * 0.08, M.iron, Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
      }
      const bowl = new THREE.Mesh(geo("bowl", () => new THREE.SphereGeometry(0.22, 10, 6, 0, PI * 2, PI / 2, PI / 2)), M.timberWarm);
      place(bowl, g, x, y - 0.4, z);
      foliage(g, x, y - 0.38, z, 0.17, 6);
      flowers(g, x, y - 0.36, z, 0.2, 10, [M.pink, M.cream, M.lavender]);
      for (let i = 0; i < 5; i++) {
        const a = rand() * PI * 2, len = 0.15 + rand() * 0.2;
        for (let k = 0; k < 3; k++) sphere(g, 0.05, x + Math.cos(a) * 0.2, y - 0.45 - k * len / 3, z + Math.sin(a) * 0.2, k % 2 ? M.leaf : M.leafDark);
      }
    }
    function parcel(g, x, y, z, w, h, d, ry = 0) {
      const p = group(g, x, y, z, ry);
      box(p, w, h, d, 0, h / 2, 0, M.sack);
      box(p, w + 0.01, h + 0.01, 0.02, 0, h / 2, 0, M.twine);
      box(p, 0.02, h + 0.01, d + 0.01, 0, h / 2, 0, M.twine);
    }
    // Bicycle leaning back against a wall, with a parcel in the front basket.
    function bicycle(g, x, z, frame = M.doorTeal) {
      const b = group(g, x, 0, z);
      b.rotation.x = -0.1;
      const tyre = M.iron, steel = mat("zinc", { metal: 0.6, rough: 0.4 });
      for (const s of [-1, 1]) {
        arc(b, 0.33, 0.028, s * 0.52, 0.35, 0, tyre, PI * 2);
        for (let k = 0; k < 4; k++) box(b, 0.62, 0.008, 0.008, s * 0.52, 0.35, 0, steel, 0, 0, (k * PI) / 4);
        cyl(b, 0.035, 0.035, 0.08, s * 0.52, 0.35, 0, steel, 6, PI / 2);
      }
      const P = { rear: [-0.52, 0.35], crank: [-0.05, 0.32], seat: [-0.2, 0.82], head: [0.36, 0.86], front: [0.52, 0.35] };
      for (const [a, c] of [["rear", "crank"], ["rear", "seat"], ["crank", "seat"], ["crank", "head"], ["seat", "head"], ["head", "front"]]) {
        bar(b, P[a][0], P[a][1], P[c][0], P[c][1], 0, 0.035, frame);
      }
      box(b, 0.2, 0.05, 0.09, -0.22, 0.88, 0, M.timberDark);
      box(b, 0.03, 0.03, 0.46, 0.38, 0.98, 0, steel);
      bar(b, 0.36, 0.86, 0.38, 0.98, 0, 0.03, steel);
      cyl(b, 0.09, 0.09, 0.025, -0.05, 0.32, 0, steel, 10, PI / 2);
      crate(b, 0.62, 0.8, 0, 0.3, M.bread);
      parcel(b, 0.62, 0.98, 0, 0.18, 0.12, 0.14, 0.3);
    }

    // Box-project texture coordinates at real-world scale. Each mesh's offset is folded in along its own axes,
    // so neighbouring blocks continue the pattern and stacked roof courses stagger their tiles.
    function bakeSurfaceUVs(group) {
      group.updateMatrixWorld(true);
      const t = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), off = new THREE.Vector3(), size = new THREE.Vector3();
      const p = [0, 0, 0];
      group.traverse((o) => {
        if (!o.isMesh || !o.material.map) return;
        o.matrixWorld.decompose(t, q, sc);
        off.copy(t).applyQuaternion(q.invert());
        const g = o.geometry.clone();
        const pos = g.attributes.position, nor = g.attributes.normal;
        const k = 1 / o.material.userData.repeat;
        g.computeBoundingBox();
        g.boundingBox.getSize(size).multiply(sc);
        const longest = size.x >= size.y && size.x >= size.z ? 0 : size.y >= size.z ? 1 : 2;
        const uv = new Float32Array(pos.count * 2);
        for (let i = 0; i < pos.count; i++) {
          p[0] = pos.getX(i) * sc.x + off.x;
          p[1] = pos.getY(i) * sc.y + off.y;
          p[2] = pos.getZ(i) * sc.z + off.z;
          const ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i));
          let a, b;
          if (ax >= ay && ax >= az) { a = 2; b = 1; } else if (ay >= az) { a = 0; b = 2; } else { a = 0; b = 1; }
          if (o.material.userData.grain && a === longest) [a, b] = [b, a];
          uv[i * 2] = p[a] * k;
          uv[i * 2 + 1] = p[b] * k;
        }
        g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
        o.geometry = g;
      });
    }

    const root = new THREE.Group();
    root.name = id;
    const builders = {
      moonmart() {
        const W = 6.2, D = 5, H = 3.5;
        box(root, W, H, D, 0, H / 2, -D / 2, M.stone);
        box(root, W + 0.1, 0.35, D + 0.1, 0, 0.17, -D / 2, M.stoneDark);
        // Timber shopfront between stone corner piers.
        box(root, W - 1.1, H - 0.5, 0.12, 0.1, (H - 0.5) / 2 + 0.2, 0.06, M.timber);
        quoins(root, -W / 2 + 0.3, 0.12, H, 0.6);
        quoins(root, W / 2 - 0.3, 0.12, H, 0.6);
        box(root, W + 0.2, 0.22, 0.3, 0, H - 0.05, 0.12, M.timberDark);
        box(root, W - 1.1, 0.12, 0.14, 0.1, H - 0.32, 0.14, M.timberLight);
        display(root, { w: 2.7, h: 1.5, x: -1.15, y: 0.85, z: 0.12, goods: "bread", cols: 4, rows: 2 });
        door(root, { w: 1.05, h: 2.2, x: 1.45, z: 0.12, arch: true, m: M.doorPlum });
        awning(root, { w: 3.5, x: -0.95, y: 2.95, z: 0.14, depth: 1.05, drop: 0.55, stripes: 9 });
        lantern(root, { x: 2.55, y: 2.3, z: 0.14, arm: 0.5 });
        const r = group(root, 0, H, -D / 2);
        roof(r, { w: W, d: D, rise: 2.4, over: 0.45, side: 0.3, fill: M.stone });
        dormer(root, { x: -0.9, y: H + 0.15, z: 0.1 - 0.7, w: 1.5, h: 1.3 });
        chimney(root, { x: -2.2, y: H + 0.8, z: -1.2, h: 2.1, w: 0.8, d: 0.8, pots: 1 });
        bench(root, { x: -1.4, z: 1.0, w: 1.6 });
        crate(root, -0.05, 0, 0.95);
        planter(root, { x: -2.95, z: 0.75, r: 0.36, h: 0.62, m: M.potPale });
        planter(root, { x: 2.3, z: 0.65, r: 0.26, h: 0.45, m: M.potPale, colors: [M.cream, M.yellow] });
        planter(root, { x: 2.9, z: 0.6, r: 0.3, h: 0.5, colors: [M.pink, M.lavender, M.pink] });
        ivy(root, { x: 2.9, z: 0.12, y0: 0.3, y1: 3.4, density: 14 });
        ivy(root, { x: -3.0, z: 0.12, y0: 0.6, y1: 3.6, density: 12, spread: 0.3 });
        // Painted fascia board with a brass crescent, and a hanging moon sign.
        box(root, 2.98, 0.36, 0.03, -0.5, 3.07, 0.33, mat("brass", { metal: 0.6, rough: 0.4 }));
        box(root, 2.9, 0.3, 0.05, -0.5, 3.07, 0.35, M.timberDark);
        crescent(root, 0.11, -1.72, 3.07, 0.39, mat("brass", { metal: 0.6, rough: 0.4 }), 0.03);
        lettering(root, 2.0, 0.15, -0.4, 3.07, 0.385, mat("cream", { glow: 0.45 }));
        hangingSign(root, { x: 2.95, y: 3.15, z: 0.14, arm: 0.75, kind: "moon" });
        milkBottles(root, 0.75, 0.45);
        aFrame(root, 0.6, 1.25, -0.25);
        cat(root, -0.85, 0.47, 1.0, 0.35);
        // Side and back walls.
        const L = face(root, "left", W, D);
        windowUnit(L, { w: 1.0, h: 1.1, x: 0.6, y: 1.0, shutters: M.doorPlum, frame: M.timberLight, flowerBox: [M.pink, M.cream] });
        windowUnit(L, { w: 0.6, h: 0.55, x: 0, y: H + 0.55, cols: 2, rows: 1, arch: true, sill: false });
        downpipe(L, 2.25, 0, H);
        quoins(L, 2.2, 0.02, H, 0.5);
        const R = face(root, "right", W, D);
        door(R, { w: 0.9, h: 2.0, x: -1.0, m: M.timber });
        windowUnit(R, { w: 0.8, h: 0.9, x: 0.9, y: 1.2, frame: M.timberLight });
        windowUnit(R, { w: 0.6, h: 0.55, x: 0, y: H + 0.55, cols: 2, rows: 1, arch: true, sill: false });
        crate(R, 0.1, 0, 0.45, 0.45);
        crate(R, 0.1, 0.36, 0.45, 0.4, M.timber);
        downpipe(R, 2.25, 0, H);
        barrel(R, 1.95, 0.42);
        const B = face(root, "back", W, D);
        for (const bx of [-1.5, 1.5]) windowUnit(B, { w: 1.0, h: 1.1, x: bx, y: 1.1, frame: M.timberLight });
        cyl(B, 0.26, 0.24, 0.8, 0, 0.4, 0.4, mat("zinc", { metal: 0.4 }), 10);
        cyl(B, 0.28, 0.28, 0.06, 0, 0.82, 0.4, mat("zinc", { metal: 0.4 }), 10);
      },

      bookshop() {
        const W = 4.2, D = 5, H = 3.8;
        box(root, W, H, D, 0, H / 2, -D / 2, M.timber);
        box(root, W + 0.1, 0.3, D + 0.1, 0, 0.15, -D / 2, M.timberDark);
        for (const s of [-1, 1]) box(root, 0.28, H, 0.24, s * (W / 2 - 0.14), H / 2, 0.08, M.timberDark);
        box(root, 0.22, H - 0.6, 0.2, 0.55, (H - 0.6) / 2 + 0.3, 0.08, M.timberDark);
        box(root, W + 0.3, 0.24, 0.32, 0, H - 0.1, 0.14, M.timberDark);
        box(root, W, 0.14, 0.2, 0, H - 0.45, 0.12, M.timberLight);
        display(root, { w: 2.0, h: 1.7, x: -0.75, y: 0.95, z: 0.12, goods: "books", cols: 4, rows: 3 });
        for (const px of [-1.25, -0.25]) box(root, 0.8, 0.5, 0.04, px, 0.48, 0.58, M.timberDark);
        door(root, { w: 0.95, h: 2.25, x: 1.25, z: 0.12, arch: true, m: M.doorPlum });
        const r = group(root, 0, H, -D / 2, PI / 2);
        roof(r, { w: D, d: W, rise: 2.6, over: 0.35, side: 0.35, fill: M.timberLight });
        // Gable face trim and window.
        const gz = 0.02;
        for (const s of [-1, 1]) box(root, 0.16, Math.hypot(W / 2, 2.6) + 0.3, 0.12, s * W / 4, H + 1.3, 0.38, M.timberDark, 0, 0, s * Math.atan2(W / 2, 2.6));
        windowUnit(root, { w: 0.9, h: 0.7, x: 0, y: H + 0.4, z: gz, cols: 2, rows: 2, arch: true, sill: false, flowerBox: [M.lavender, M.pink] });
        ivy(root, { x: -1.4, z: 0.14, y0: 1.8, y1: H + 1.2, density: 12, spread: 0.35 });
        ivy(root, { x: 1.5, z: 0.14, y0: 2.6, y1: H + 0.9, density: 8, spread: 0.3 });
        planter(root, { x: -1.95, z: 0.9, r: 0.28, h: 0.5, m: M.potPale, colors: [M.cream, M.yellow] });
        planter(root, { x: -0.4, z: 0.95, r: 0.33, h: 0.5, colors: [M.lavender, M.pink] });
        hangingSign(root, { x: -1.96, y: 3.3, z: 0.2, arm: 0.7, kind: "book" });
        lantern(root, { x: 1.96, y: 2.35, z: 0.2, arm: 0.4 });
        // Gable finial and pendant.
        cyl(root, 0.05, 0.06, 0.55, 0, H + 2.85, 0.42, M.timberDark, 6);
        sphere(root, 0.08, 0, H + 3.15, 0.42, M.timberDark);
        cyl(root, 0.05, 0.02, 0.45, 0, H + 2.35, 0.42, M.timberDark, 6);
        // Little pots along the bay roof.
        for (const px of [-1.45, -0.75, -0.05]) planter(root, { x: px, y: 2.8, z: 0.4, r: 0.12, h: 0.18, colors: [M.pink, M.cream] });
        // Stool stacked with books outside, and a chalkboard.
        cyl(root, 0.22, 0.22, 0.05, -1.15, 0.5, 1.4, M.timberWarm, 10);
        for (const [lx, lz] of [[0.13, 0.13], [-0.13, 0.13], [0.13, -0.13], [-0.13, -0.13]]) box(root, 0.04, 0.5, 0.04, -1.15 + lx, 0.25, 1.4 + lz, M.timberWarm);
        for (let i = 0; i < 5; i++) {
          const bh = 0.05 + rand() * 0.03;
          box(root, 0.24 + rand() * 0.06, bh, 0.18, -1.15 + jitter(0.02), 0.55 + i * 0.065 + bh / 2, 1.4, [M.book1, M.book2, M.book3, M.book4][i % 4], 0, jitter(0.3), 0);
        }
        aFrame(root, 0.45, 1.15, 0.3);
        // Plastered, timber-framed side walls.
        for (const side of ["left", "right"]) {
          const F = face(root, side, W, D);
          box(F, D - 0.3, H - 0.5, 0.03, 0, H / 2 + 0.1, 0.015, M.plaster);
          timberFrame(F, { x0: -D / 2 + 0.2, x1: D / 2 - 0.2, y0: 0.35, y1: H - 0.15, z: 0.02, posts: 6, braces: true, m: M.timberDark });
          box(F, D - 0.3, 0.12, 0.1, 0, 2.2, 0.06, M.timberDark);
          for (const wx of [-1.25, 1.25]) windowUnit(F, { w: 0.7, h: 0.75, x: wx, y: 2.55, z: 0.03, frame: M.timberDark, sill: false });
          windowUnit(F, { w: 0.9, h: 0.9, x: 0, y: 1.0, z: 0.03, frame: M.timberDark });
          downpipe(F, side === "left" ? 2.25 : -2.25, 0.03, H);
        }
        const B = face(root, "back", W, D);
        windowUnit(B, { w: 0.9, h: 0.7, x: 0, y: H + 0.4, arch: true, sill: false });
        windowUnit(B, { w: 1.0, h: 1.0, x: -0.9, y: 1.0, frame: M.timberDark });
        door(B, { w: 0.9, h: 2.1, x: 0.95, m: M.timberDark });
      },

      postOffice() {
        const W = 6.8, D = 5, H = 3.4;
        box(root, W, H, D, 0, H / 2, -D / 2, M.stone);
        box(root, W + 0.1, 0.3, D + 0.1, 0, 0.15, -D / 2, M.stoneDark);
        stonework(root, { x0: -W / 2 + 0.3, x1: W / 2 - 0.3, y0: 0.4, y1: H - 0.3, z: 0, count: 46 });
        box(root, W + 0.2, 0.2, 0.25, 0, H - 0.05, 0.1, M.stoneLight);
        windowUnit(root, { w: 2.0, h: 1.3, x: -1.3, y: 1.0, cols: 4, rows: 2, arch: true, surround: M.stoneLight, keystone: true, flowerBox: [M.cream, M.pink] });
        door(root, { w: 1.0, h: 2.2, x: 1.4, z: 0.02, arch: true, m: M.doorPlum });
        arc(root, 0.68, 0.12, 1.4, 2.32, 0.08, M.stoneLight);
        box(root, 0.2, 2.25, 0.18, 0.76, 1.12, 0.08, M.stoneLight);
        box(root, 0.2, 2.25, 0.18, 2.04, 1.12, 0.08, M.stoneLight);
        // Drainpipe and postbox.
        const pipe = mat("copper", { metal: 0.5, rough: 0.5 });
        cyl(root, 0.06, 0.06, H + 0.1, -W / 2 + 0.12, H / 2, 0.14, pipe, 8);
        box(root, 0.24, 0.18, 0.24, -W / 2 + 0.12, H - 0.1, 0.14, pipe);
        box(root, 0.6, 0.8, 0.32, 2.75, 1.6, 0.17, M.postbox);
        halfDisc(root, 0.3, 0.32, 2.75, 2.0, 0.17, M.postbox).rotation.set(PI / 2, 0, 0);
        box(root, 0.36, 0.05, 0.04, 2.75, 1.78, 0.35, M.iron);
        box(root, 0.3, 0.2, 0.02, 2.75, 1.45, 0.34, mat("brass", { metal: 0.6, rough: 0.4 }));
        const r = group(root, 0, H, -D / 2);
        roof(r, { w: W, d: D, rise: 2.3, over: 0.4, side: 0.3, fill: M.stone });
        dormer(root, { x: -1.4, y: H + 0.15, z: -0.6, w: 1.1, h: 1.1, arch: false, flowerBox: false });
        dormer(root, { x: 1.4, y: H + 0.15, z: -0.6, w: 1.1, h: 1.1, arch: false, flowerBox: false });
        chimney(root, { x: 2.5, y: H + 0.7, z: -1.6, h: 2.0, w: 0.8, d: 0.7, pots: 1 });
        barrel(root, 3.25, 0.6);
        foliage(root, 3.25, 0.85, 0.6, 0.28, 8);
        ivy(root, { x: 3.3, z: 0.1, y0: 0.9, y1: 2.6, density: 8, spread: 0.2 });
        quoins(root, -W / 2 + 0.2, 0.06, H, 0.45);
        quoins(root, W / 2 - 0.2, 0.06, H, 0.45);
        hangingSign(root, { x: 0.25, y: 3.05, z: 0.05, arm: 0.7, kind: "envelope", board: M.signBlue });
        lantern(root, { x: -2.75, y: 2.3, z: 0.05, arm: 0.4 });
        bicycle(root, -1.55, 0.55);
        sphere(root, 0.24, -0.35, 0.25, 0.5, M.sack, 1, 1.1, 0.85);
        cyl(root, 0.03, 0.09, 0.16, -0.35, 0.56, 0.5, M.sack, 6);
        box(root, 0.2, 0.03, 0.03, -0.35, 0.5, 0.5, M.twine);
        parcel(root, 0.3, 0, 0.5, 0.42, 0.3, 0.32, 0.2);
        parcel(root, 0.28, 0.3, 0.5, 0.3, 0.2, 0.24, -0.3);
        parcel(root, 0.62, 0, 0.6, 0.26, 0.22, 0.22, 0.5);
        // Side and back walls.
        const L = face(root, "left", W, D);
        windowUnit(L, { w: 1.0, h: 1.2, x: 0.4, y: 1.0, surround: M.stoneLight, keystone: true });
        windowUnit(L, { w: 0.6, h: 0.5, x: 0, y: H + 0.6, cols: 2, rows: 1, arch: true, sill: false });
        const R = face(root, "right", W, D);
        windowUnit(R, { w: 1.0, h: 1.2, x: -0.6, y: 1.0, surround: M.stoneLight, keystone: true });
        windowUnit(R, { w: 0.6, h: 0.5, x: 0, y: H + 0.6, cols: 2, rows: 1, arch: true, sill: false });
        downpipe(R, -2.3, 0, H);
        const B = face(root, "back", W, D);
        door(B, { w: 1.0, h: 2.1, x: -1.6, m: M.doorPlum, panes: false });
        for (const bx of [0.3, 2.0]) windowUnit(B, { w: 1.0, h: 1.2, x: bx, y: 1.0, surround: M.stoneLight });
        parcel(B, -0.6, 0, 0.5, 0.5, 0.36, 0.4);
        stonework(B, { x0: -3.1, x1: 3.1, y0: 0.4, y1: H - 0.3, z: 0, count: 30 });
      },

      clockTower() {
        const W = 3.2, H = 8.6;
        box(root, W, H, W, 0, H / 2, -W / 2, M.stone);
        box(root, W + 0.3, 0.5, W + 0.3, 0, 0.25, -W / 2, M.stoneDark);
        for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
          const g = group(root, x * (W / 2), 0, -W / 2 + z * (W / 2));
          quoins(g, 0, 0, H, 0.34);
        }
        stonework(root, { x0: -1.3, x1: 1.3, y0: 0.6, y1: H - 0.4, z: 0, count: 40 });
        box(root, W + 0.4, 0.22, W + 0.4, 0, 4.0, -W / 2, M.stoneLight);
        box(root, W + 0.5, 0.3, W + 0.5, 0, H, -W / 2, M.stoneLight);
        door(root, { w: 1.15, h: 2.2, x: 0, arch: true, m: M.doorPlum, panes: false });
        arc(root, 0.72, 0.13, 0, 2.34, 0.08, M.stoneLight);
        for (const x of [-0.75, 0, 0.75]) windowUnit(root, { w: 0.5, h: 1.0, x, y: 4.6, cols: 1, rows: 2, arch: true, sill: false });
        box(root, 2.4, 0.1, 0.24, 0, 4.5, 0.12, M.stoneLight);
        // Clock faces on all four sides.
        for (let i = 0; i < 4; i++) {
          const g = group(root, 0, 0, -W / 2, (i * PI) / 2);
          const c = group(g, 0, 7.15, W / 2 + 0.02);
          cyl(c, 0.95, 0.95, 0.16, 0, 0, 0.02, M.stoneLight, 24, PI / 2);
          cyl(c, 0.8, 0.8, 0.1, 0, 0, 0.08, mat("clockFace", { glow: 0.5 }), 24, PI / 2);
          for (let h = 0; h < 12; h++) {
            const a = (h / 12) * PI * 2;
            box(c, 0.04, 0.12, 0.02, Math.sin(a) * 0.66, Math.cos(a) * 0.66, 0.14, M.iron, 0, 0, -a);
          }
          box(c, 0.05, 0.42, 0.03, 0.12, 0.18, 0.16, M.iron, 0, 0, -0.6);
          box(c, 0.05, 0.55, 0.03, -0.18, 0.2, 0.17, M.iron, 0, 0, 0.75);
          cyl(c, 0.05, 0.05, 0.06, 0, 0, 0.17, mat("brass", { metal: 0.6 }), 8, PI / 2);
        }
        // Steep slate spire and lit gables.
        const spire = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.6, 4), M.slate);
        place(spire, root, 0, H + 0.15 + 1.8, -W / 2, 0, PI / 4, 0);
        for (let i = 0; i < 4; i++) {
          const g = group(root, 0, H + 0.15, -W / 2, (i * PI) / 2);
          const r = group(g, 0, 0, W / 2 - 0.3, PI / 2);
          roof(r, { w: 1.2, d: 1.5, rise: 1.0, over: 0.12, side: 0.2, fill: M.stone });
          windowUnit(g, { w: 0.4, h: 0.3, x: 0, y: 0.15, z: W / 2 + 0.25, cols: 2, rows: 1, arch: true, sill: false });
        }
        cyl(root, 0.06, 0.06, 0.8, 0, H + 3.9, -W / 2, mat("brass", { metal: 0.7 }), 6);
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mat("brass", { metal: 0.7, rough: 0.35 }));
        place(ball, root, 0, H + 4.05, -W / 2);
        lantern(root, { x: -1.1, y: 2.2, z: 0, arm: 0.4 });
        lantern(root, { x: 1.1, y: 2.2, z: 0, arm: 0.4 });
        ivy(root, { x: 1.55, z: 0.02, y0: 1.5, y1: 7.6, density: 22, spread: 0.25, colors: [M.red, M.leafDark] });
        ivy(root, { x: -1.5, z: 0.02, y0: 3.2, y1: 6.5, density: 12, spread: 0.2 });
        bench(root, { x: 2.8, z: 0.6, w: 1.7 });
        planter(root, { x: -2.2, z: 0.3, r: 0.36, h: 0.55, colors: [M.yellow, M.cream] });
        weathervane(root, 0, H + 4.2, -W / 2);
        box(root, 2.2, 0.25, 0.9, 0, 0.125, 0.45, M.stoneLight);
        box(root, 0.7, 0.42, 0.03, 0, 3.45, 0.04, mat("brass", { metal: 0.6, rough: 0.4 }));
        lettering(root, 0.5, 0.06, 0, 3.52, 0.06, M.timberDark);
        lettering(root, 0.4, 0.05, 0, 3.4, 0.06, M.timberDark);
        lampPost(root, -2.7, 1.1);
        for (let i = 0; i < 4; i++) {
          const G = group(root, 0, 0, -W / 2, (i * PI) / 2);
          // Corbels under the top cornice on every face.
          for (let k = -1.2; k <= 1.21; k += 0.4) box(G, 0.14, 0.22, 0.16, k, H - 0.25, W / 2 + 0.08, M.stoneLight);
          if (i === 0) continue;
          for (const x of [-0.75, 0, 0.75]) windowUnit(G, { w: 0.5, h: 1.0, x, y: 4.6, z: W / 2, cols: 1, rows: 2, arch: true, sill: false });
          box(G, 2.4, 0.1, 0.24, 0, 4.5, W / 2 + 0.12, M.stoneLight);
          windowUnit(G, { w: 0.32, h: 0.8, x: 0, y: 2.0, z: W / 2, cols: 1, rows: 2, arch: true });
        }
        // Noticeboard on the left face.
        const N = group(root, 0, 0, -W / 2, -PI / 2);
        box(N, 1.1, 0.8, 0.08, 0, 1.6, W / 2 + 0.04, M.timberWarm);
        for (let i = 0; i < 4; i++) box(N, 0.22 + rand() * 0.1, 0.26 + rand() * 0.1, 0.01, -0.35 + i * 0.24, 1.6 + jitter(0.12), W / 2 + 0.09, [M.cream, M.pink, M.cream, M.awningB][i]);
      },

      marketStall() {
        const W = 3.0, D = 1.4;
        box(root, W, 0.9, D, 0, 0.45, 0, M.timberWarm);
        for (let i = 0; i < 6; i++) box(root, W / 6 - 0.03, 0.85, 0.03, -W / 2 + W / 12 + (i * W) / 6, 0.45, D / 2 + 0.01, i % 2 ? M.timber : M.timberWarm);
        box(root, W + 0.2, 0.08, D + 0.2, 0, 0.94, 0, M.timberLight);
        for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) cyl(root, 0.06, 0.06, z > 0 ? 2.25 : 2.6, x * (W / 2 + 0.05), (z > 0 ? 2.25 : 2.6) / 2, z * (D / 2 + 0.05), M.timber, 6);
        // Sloped striped canopy with scalloped edge.
        awning(root, { w: W + 0.4, x: 0, y: 2.6, z: -D / 2 - 0.1, depth: D + 0.6, drop: 0.4, stripes: 10, a: M.awningC, b: M.awningB });
        // Baskets of bread and fruit.
        for (const [x, kind] of [[-1.0, "bread"], [0, "fruit"], [1.0, "bread"]]) {
          cyl(root, 0.32, 0.24, 0.22, x, 1.09, 0.1, M.bread, 10);
          if (kind === "bread") {
            for (let i = 0; i < 4; i++) {
              const loaf = new THREE.Mesh(geo("bigloaf", () => new THREE.CapsuleGeometry(0.07, 0.28, 3, 8)), M.bread);
              place(loaf, root, x - 0.12 + i * 0.08, 1.3, 0.1 + jitter(0.06), 0.3 + jitter(0.3), 0, 0.2 + jitter(0.3));
            }
          } else {
            for (let i = 0; i < 9; i++) blob(root, 0.08, x + jitter(0.2), 1.25 + rand() * 0.08, 0.1 + jitter(0.15), i % 3 ? M.yellow : M.red);
          }
        }
        crate(root, -0.9, 0, D / 2 + 0.4, 0.5);
        crate(root, 1.1, 0, D / 2 + 0.35, 0.45);
        barrel(root, 1.9, 0.1);
        planter(root, { x: -2.0, z: 0.5, r: 0.28, h: 0.4, colors: [M.yellow, M.cream] });
        festoon(root, -W / 2 - 0.2, W / 2 + 0.2, 2.0, 1.22, 0.22, 10);
        // Scalloped cloth along the counter front.
        box(root, W * 0.86, 0.26, 0.02, 0, 0.8, D / 2 + 0.11, M.awningB);
        for (let i = 0; i < 9; i++) halfDisc(root, 0.143, 0.02, -W * 0.43 + 0.143 + i * 0.287, 0.67, D / 2 + 0.11, M.awningB).rotation.set(-PI / 2, 0, 0);
        // Brass scale and jam jars on the counter.
        const brass = mat("brass", { metal: 0.6, rough: 0.4 });
        box(root, 0.24, 0.05, 0.16, 0.5, 1.0, 0.55, brass);
        cyl(root, 0.02, 0.02, 0.32, 0.5, 1.18, 0.55, brass, 6);
        box(root, 0.44, 0.025, 0.025, 0.5, 1.34, 0.55, brass);
        for (const s of [-1, 1]) {
          cyl(root, 0.1, 0.07, 0.03, 0.5 + s * 0.2, 1.14, 0.55, brass, 10);
          box(root, 0.01, 0.2, 0.01, 0.5 + s * 0.2, 1.24, 0.55, brass);
        }
        for (let i = 0; i < 4; i++) {
          cyl(root, 0.05, 0.05, 0.11, -0.65 + i * 0.12, 1.035, 0.6, mat(i % 2 ? "red" : "pink", { glow: 0.15 }), 8);
          cyl(root, 0.055, 0.055, 0.03, -0.65 + i * 0.12, 1.1, 0.6, M.cream, 8);
        }
        flowerBucket(root, 0.15, 1.1, [M.pink, M.lavender]);
        flowerBucket(root, 0.5, 1.2, [M.yellow, M.cream]);
        aFrame(root, -1.65, 1.45, 0.25);
        // Herb bundles drying from the rear rail.
        box(root, W + 0.1, 0.05, 0.05, 0, 2.3, -D / 2 - 0.05, M.timber);
        for (let i = 0; i < 6; i++) {
          const hx = -W / 2 + 0.3 + i * (W - 0.6) / 5;
          box(root, 0.01, 0.12, 0.01, hx, 2.22, -D / 2 - 0.05, M.twine);
          cyl(root, 0.08, 0.02, 0.3, hx, 2.0, -D / 2 - 0.05, i % 2 ? M.leaf : M.leafDark, 6);
        }
      },

      terrace() {
        const W = 9.4, D = 6, H = 5.6;
        box(root, W, H, D, 0, H / 2, -D / 2, M.stone);
        box(root, W + 0.1, 0.4, D + 0.1, 0, 0.2, -D / 2, M.stoneDark);
        stonework(root, { x0: -W / 2 + 0.3, x1: W / 2 - 0.3, y0: 0.5, y1: H - 0.3, z: 0, count: 60 });
        box(root, W + 0.2, 0.18, 0.24, 0, H - 0.05, 0.1, M.stoneLight);
        box(root, 0.16, H, 0.16, 0, H / 2, 0.06, M.stoneLight);
        const pipe = mat("iron", { metal: 0.3 });
        cyl(root, 0.05, 0.05, H, -0.2, H / 2, 0.12, pipe, 6);
        for (const [hx, doorM, side] of [[-W / 4, M.doorTeal, 1], [W / 4, M.doorRed, -1]]) {
          const dx = hx + side * 0.95;
          const wx = hx - side * 1.0;
          door(root, { w: 1.0, h: 2.3, x: dx, m: doorM, fanlight: true, panes: false });
          arc(root, 0.68, 0.12, dx, 2.44, 0.06, M.stoneLight);
          windowUnit(root, { w: 1.5, h: 1.5, x: wx, y: 0.85, cols: 3, rows: 2, arch: false, surround: M.stoneLight, frame: M.timberLight });
          halfDisc(root, 0.75, 0.04, wx, 2.37, 0.06, mat("glass", { glow: 1.2 }));
          arc(root, 0.8, 0.1, wx, 2.37, 0.08, M.stoneLight);
          for (const ux of [wx, dx]) windowUnit(root, { w: 1.0, h: 1.4, x: ux, y: 3.5, cols: 2, rows: 2, surround: M.stoneLight, frame: M.timberLight, flowerBox: [M.pink, M.cream] });
          // Climbing roses around each door.
          ivy(root, { x: dx - 0.75, z: 0.06, y0: 0.4, y1: 3.2, density: 9, spread: 0.12, colors: [M.leafDark, M.pink] });
          ivy(root, { x: dx + 0.75, z: 0.06, y0: 0.4, y1: 3.0, density: 9, spread: 0.12, colors: [M.leaf, M.cream] });
          planter(root, { x: dx + side * 0.95, z: 0.5, r: 0.28, h: 0.5, colors: [M.leaf, M.leafDark] });
        }
        const r = group(root, 0, H, -D / 2);
        roof(r, { w: W, d: D, rise: 2.5, over: 0.4, side: 0.35, fill: M.stone });
        for (const x of [-W / 2 + 0.6, -0.9, 0.9, W / 2 - 0.6]) {
          chimney(root, { x, y: H + 1.2, z: -D / 2, h: 1.6, w: Math.abs(x) < 2 ? 1.2 : 0.9, d: 0.8, pots: Math.abs(x) < 2 ? 3 : 2 });
        }
        // Front garden wall with piers and iron railings.
        const fz = 1.9;
        const iron = mat("iron", { metal: 0.4, rough: 0.5 });
        const piers = [-W / 2, -2.1, -0.7, 0.7, 2.1, W / 2];
        for (const px of piers) {
          box(root, 0.45, 1.25, 0.45, px, 0.62, fz, M.stoneLight);
          box(root, 0.55, 0.12, 0.55, px, 1.3, fz, M.stoneLight);
        }
        for (let i = 0; i < piers.length - 1; i++) {
          if (i === 1 || i === 3) continue;
          const x0 = piers[i] + 0.25, x1 = piers[i + 1] - 0.25;
          box(root, x1 - x0, 0.5, 0.35, (x0 + x1) / 2, 0.25, fz, M.stone);
          box(root, x1 - x0, 0.05, 0.05, (x0 + x1) / 2, 1.1, fz, iron);
          for (let x = x0 + 0.1; x < x1; x += 0.16) {
            box(root, 0.03, 0.6, 0.03, x, 0.8, fz, iron);
            cyl(root, 0, 0.03, 0.08, x, 1.14, fz, iron, 4);
          }
          foliage(root, (x0 + x1) / 2, 0.65, fz - 0.6, 0.35, Math.round((x1 - x0) * 3));
          flowers(root, (x0 + x1) / 2, 0.85, fz - 0.6, (x1 - x0) / 2.4, 10, [M.pink, M.lavender, M.cream]);
        }
        // Garden paths to each door.
        for (const hx of [-W / 4, W / 4]) {
          const dx = hx + (hx < 0 ? 1 : -1) * 0.95;
          box(root, 1.2, 0.04, fz, dx, 0.02, fz / 2, M.stoneLight);
        }
        // Open iron gates swung into the gardens.
        for (const s of [-1, 1]) {
          const gate = group(root, s * (2.1 - 0.24), 0, fz, s * -1.0);
          const gw = 0.9;
          for (const gy of [0.25, 1.0]) box(gate, gw, 0.04, 0.04, -s * gw / 2, gy, 0, iron);
          for (let k = 0; k <= 6; k++) {
            box(gate, 0.03, 0.85, 0.03, -s * (k * gw) / 6, 0.62, 0, iron);
            cyl(gate, 0, 0.03, 0.08, -s * (k * gw) / 6, 1.08, 0, iron, 4);
          }
        }
        lampPost(root, 0, 2.5);
        cat(root, -W / 2, 1.36, fz, 0.6, M.catGrey, M.catDark);
        milkBottles(root, -1.0, 0.42, 2);
        for (const [dx, n] of [[-1.4, 3], [1.4, 5]]) {
          box(root, 0.2, 0.2, 0.02, dx - 0.75, 1.65, 0.03, mat("brass", { metal: 0.6, rough: 0.4 }));
          box(root, 0.04, 0.12, 0.012, dx - 0.75, 1.65, 0.045, M.timberDark);
          if (n === 5) box(root, 0.08, 0.03, 0.012, dx - 0.75, 1.7, 0.045, M.timberDark);
          arc(root, 0.06, 0.012, dx, 1.45, 0.2, mat("brass", { metal: 0.6, rough: 0.4 }), PI * 2);
        }
        // Gable ends and the back of the terrace.
        for (const side of ["left", "right"]) {
          const F = face(root, side, W, D);
          const front = side === "left" ? 1 : -1;
          windowUnit(F, { w: 0.9, h: 1.2, x: front * 1.2, y: 1.0, surround: M.stoneLight, frame: M.timberLight });
          windowUnit(F, { w: 0.9, h: 1.2, x: front * 1.2, y: 3.5, surround: M.stoneLight, frame: M.timberLight });
          windowUnit(F, { w: 0.7, h: 0.6, x: 0, y: H + 0.6, cols: 2, rows: 1, arch: true, sill: false });
          downpipe(F, front * 2.85, 0, H);
          stonework(F, { x0: -2.8, x1: 2.8, y0: 0.5, y1: H - 0.3, z: 0, count: 26 });
        }
        const B = face(root, "back", W, D);
        for (const bx of [-3.4, -1.3, 1.3, 3.4]) windowUnit(B, { w: 1.0, h: 1.3, x: bx, y: 3.4, surround: M.stoneLight, frame: M.timberLight });
        for (const bx of [-3.4, 3.4]) windowUnit(B, { w: 1.1, h: 1.3, x: bx, y: 0.95, surround: M.stoneLight, frame: M.timberLight });
        for (const bx of [-1.3, 1.3]) door(B, { w: 0.9, h: 2.1, x: bx, m: M.timber });
        downpipe(B, 0, 0, H);
        stonework(B, { x0: -4.4, x1: 4.4, y0: 0.5, y1: H - 0.3, z: 0, count: 40 });
      },

      cottage() {
        const W = 7.4, D = 5, H = 3.0;
        box(root, W, H, D, 0, H / 2, -D / 2, M.stone);
        box(root, W + 0.1, 0.35, D + 0.1, 0, 0.17, -D / 2, M.stoneDark);
        stonework(root, { x0: -W / 2 + 0.3, x1: W / 2 - 0.3, y0: 0.5, y1: H - 0.2, z: 0, count: 34 });
        // Main roof ridge along X.
        const r = group(root, 0, H, -D / 2);
        roof(r, { w: W, d: D, rise: 2.3, over: 0.4, side: 0.3, fill: M.stone });
        // Projecting gable wing on the left with its own front gable.
        const wx = -1.6, ww = 3.4, wd = 1.4;
        box(root, ww, H, wd, wx, H / 2, wd / 2, M.stone);
        box(root, ww + 0.1, 0.35, wd + 0.1, wx, 0.17, wd / 2, M.stoneDark);
        const wr = group(root, wx, H, -0.6, PI / 2);
        roof(wr, { w: wd * 2 + 1.2, d: ww, rise: 2.0, over: 0.3, side: 0.3, fill: M.stone });
        windowUnit(root, { w: 1.3, h: 1.2, x: wx - 0.75, y: 0.95, z: wd, cols: 2, rows: 2, shutters: mat("doorTeal"), frame: M.timberLight, flowerBox: [M.pink, M.cream] });
        windowUnit(root, { w: 0.8, h: 0.8, x: wx, y: H + 0.35, z: wd, cols: 2, rows: 2, frame: M.timberLight, sill: false });
        door(root, { w: 1.0, h: 2.2, x: wx + 0.85, z: wd, m: M.doorTeal, fanlight: true, panes: false });
        arc(root, 0.68, 0.12, wx + 0.85, 2.34, wd + 0.06, M.stoneLight);
        // Porch beam with wisteria cascading over the door and window.
        box(root, ww + 0.4, 0.14, 0.2, wx, 3.05, wd + 0.2, M.timberWarm);
        wisteria(root, { x0: wx - ww / 2 - 0.1, x1: wx + ww / 2 + 0.1, y: 3.0, z: wd + 0.25 });
        // Right side: small window, door, dormer.
        windowUnit(root, { w: 0.9, h: 0.9, x: 1.6, y: 1.1, cols: 2, rows: 2, frame: M.timberLight, flowerBox: [M.yellow, M.pink] });
        door(root, { w: 0.85, h: 2.0, x: 3.0, m: M.doorTeal, arch: true });
        dormer(root, { x: 2.2, y: H + 0.1, z: -0.6, w: 1.1, h: 1.0, arch: false, flowerBox: true });
        chimney(root, { x: -3.2, y: H + 0.4, z: -2.4, h: 2.2, w: 0.8, d: 0.8, pots: 2 });
        chimney(root, { x: 3.2, y: H + 0.4, z: -2.4, h: 2.0, w: 0.7, d: 0.7, pots: 1 });
        wisteria(root, { x0: 2.6, x1: 3.5, y: 2.6, z: 0.2 });
        ivy(root, { x: 3.6, z: 0.06, y0: 0.3, y1: 2.6, density: 8, spread: 0.15, colors: [M.leaf, M.pink] });
        planter(root, { x: wx + 1.8, z: wd + 0.4, r: 0.3, h: 0.45, colors: [M.lavender, M.pink] });
        foliage(root, 0.9, 0.4, 0.5, 0.45, 8);
        flowers(root, 0.9, 0.7, 0.5, 0.4, 12, [M.pink, M.cream, M.lavender]);
        // Picket fence with gaps for both doors, and stepping stones up to them.
        picketFence(root, -3.7, -1.3, 2.7);
        picketFence(root, -0.2, 2.45, 2.7);
        for (let i = 0; i < 3; i++) cyl(root, 0.22, 0.24, 0.05, -0.75 + jitter(0.06), 0.025, 2.45 - i * 0.3, M.stoneLight, 9);
        for (let i = 0; i < 6; i++) cyl(root, 0.2, 0.22, 0.05, 3.0 + jitter(0.06), 0.025, 2.5 - i * 0.38, M.stoneLight, 9);
        lantern(root, { x: -0.05, y: 2.0, z: wd, arm: 0.35 });
        bench(root, { x: 1.0, z: 1.85, w: 1.4 });
        // Birdhouse on a post.
        cyl(root, 0.04, 0.05, 1.5, 2.2, 0.75, 1.95, M.timberWarm, 6);
        box(root, 0.3, 0.32, 0.26, 2.2, 1.65, 1.95, M.awningB);
        sphere(root, 0.05, 2.2, 1.7, 2.09, M.eye, 1, 1, 0.3);
        box(root, 0.12, 0.02, 0.08, 2.2, 1.58, 2.13, M.timberWarm);
        const bh = group(root, 2.2, 1.81, 1.95, PI / 2);
        roof(bh, { w: 0.3, d: 0.34, rise: 0.16, over: 0.05, side: 0.04, fill: M.awningB, gutter: false, barge: null, ridge: false });
        // Side and back walls.
        const L = face(root, "left", W, D);
        windowUnit(L, { w: 0.9, h: 1.0, x: 0.6, y: 1.0, shutters: M.doorTeal, frame: M.timberLight });
        windowUnit(L, { w: 0.7, h: 0.6, x: 0, y: H + 0.5, cols: 2, rows: 1, arch: true, sill: false });
        downpipe(L, 2.25, 0, H);
        barrel(L, 1.9, 0.4);
        const R = face(root, "right", W, D);
        windowUnit(R, { w: 0.9, h: 1.0, x: -0.6, y: 1.0, shutters: M.doorTeal, frame: M.timberLight, flowerBox: [M.lavender, M.cream] });
        windowUnit(R, { w: 0.7, h: 0.6, x: 0, y: H + 0.5, cols: 2, rows: 1, arch: true, sill: false });
        const B = face(root, "back", W, D);
        for (const bx of [-2.2, 1.0]) windowUnit(B, { w: 1.0, h: 1.0, x: bx, y: 1.0, frame: M.timberLight });
        door(B, { w: 0.9, h: 2.0, x: 2.6, m: M.doorTeal, panes: true });
        stonework(B, { x0: -3.4, x1: 3.4, y0: 0.5, y1: H - 0.2, z: 0, count: 26 });
        ivy(B, { x: -0.6, z: 0, y0: 0.3, y1: 2.8, density: 10, spread: 0.4 });
      },

      station() {
        const W = 8.4, D = 5, H = 3.7;
        box(root, W, H, D, 0, H / 2, -D / 2, M.plaster);
        box(root, W + 0.15, 0.7, D + 0.15, 0, 0.35, -D / 2, M.stoneWarm);
        stonework(root, { x0: -W / 2, x1: W / 2, y0: 0.1, y1: 0.6, z: 0.07, count: 20, m: [M.stoneDark, M.stoneLight] });
        timberFrame(root, { x0: -W / 2 + 0.1, x1: W / 2 - 0.1, y0: 0.72, y1: H - 0.05, z: 0, posts: 8, braces: false });
        box(root, W, 0.12, 0.1, 0, 2.6, 0.06, M.timberWarm);
        // Arched windows either side of the entrance.
        for (const x of [-3.0, -1.9, 1.9, 3.0]) windowUnit(root, { w: 0.85, h: 1.3, x, y: 1.0, cols: 2, rows: 3, arch: true, frame: M.timberWarm, sill: true, flowerBox: [M.pink, M.cream] });
        // Projecting central gable with clock and double doors.
        const gw = 2.8, gd = 0.8;
        box(root, gw, H, gd, 0, H / 2, gd / 2, M.plaster);
        box(root, gw + 0.15, 0.7, gd + 0.15, 0, 0.35, gd / 2, M.stoneWarm);
        timberFrame(root, { x0: -gw / 2 + 0.05, x1: gw / 2 - 0.05, y0: 0.72, y1: H - 0.05, z: gd, posts: 2, braces: false });
        for (const s of [-1, 1]) door(root, { w: 0.75, h: 2.3, x: s * 0.39, z: gd, m: M.doorWarm, step: false, knob: M.brass });
        box(root, 1.8, 0.4, 0.06, 0, 2.62, gd + 0.06, mat("glass", { glow: 1.2 }));
        for (let i = 1; i < 4; i++) box(root, 0.04, 0.4, 0.04, -0.9 + i * 0.45, 2.62, gd + 0.1, M.timberWarm);
        box(root, 2.4, 0.18, 0.6, 0, 0.09, gd + 0.3, M.stoneLight);
        const gr = group(root, 0, H, -0.8, PI / 2);
        roof(gr, { w: 3.2, d: gw, rise: 2.0, over: 0.35, side: 0.3, fill: M.plaster });
        // Timber in the gable: king post and braces around the clock.
        box(root, 0.14, 2.0, 0.1, 0, H + 1.0, gd + 0.06, M.timberWarm);
        for (const s of [-1, 1]) {
          box(root, 0.16, Math.hypot(gw / 2, 2.0) + 0.3, 0.12, s * gw / 4, H + 1.0, gd + 0.32, M.timberWarm, 0, 0, s * Math.atan2(gw / 2, 2.0));
          box(root, 0.1, 1.0, 0.08, s * 0.85, H + 0.4, gd + 0.06, M.timberWarm, 0, 0, s * 0.6);
        }
        const c = group(root, 0, H + 0.8, gd + 0.12);
        cyl(c, 0.55, 0.55, 0.12, 0, 0, 0, M.timberWarm, 24, PI / 2);
        cyl(c, 0.46, 0.46, 0.06, 0, 0, 0.05, mat("clockFace", { glow: 0.6 }), 24, PI / 2);
        for (let h = 0; h < 12; h++) {
          const a = (h / 12) * PI * 2;
          box(c, 0.03, 0.08, 0.02, Math.sin(a) * 0.38, Math.cos(a) * 0.38, 0.09, M.iron, 0, 0, -a);
        }
        box(c, 0.035, 0.26, 0.02, 0.06, 0.1, 0.1, M.iron, 0, 0, -0.5);
        box(c, 0.035, 0.34, 0.02, -0.1, 0.12, 0.11, M.iron, 0, 0, 0.7);
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat("timberWarm"));
        place(finial, root, 0, H + 2.25, gd + 0.25);
        // Main roof.
        const r = group(root, 0, H, -D / 2);
        roof(r, { w: W, d: D, rise: 2.0, over: 0.45, side: 0.25, fill: M.plaster });
        chimney(root, { x: -2.6, y: H + 0.8, z: -1.6, h: 1.8, w: 0.9, d: 0.7, pots: 2, m: M.stoneWarm });
        // Notice board.
        box(root, 1.0, 0.75, 0.08, 3.05, 1.55, 0.6, M.timberWarm);
        box(root, 0.86, 0.6, 0.04, 3.05, 1.55, 0.66, M.cream);
        // Platform canopy on the right.
        const cx = W / 2 + 3.4, cw = 6.4, cd = 3.2, ch = 3.0;
        const can = group(root, cx, 0, -D / 2 + cd / 2 + 0.3);
        box(can, cw, 0.5, cd, 0, 0.25, 0, M.stoneWarm);
        for (let i = 0; i <= 3; i++) {
          const px = -cw / 2 + 0.3 + (i * (cw - 0.6)) / 3;
          box(can, 0.2, ch - 0.5, 0.2, px, 0.5 + (ch - 0.5) / 2, cd / 2 - 0.2, M.timberWarm);
          box(can, 0.3, 0.2, 0.3, px, 0.6, cd / 2 - 0.2, M.stoneLight);
          if (i < 3) {
            const span = (cw - 0.6) / 3;
            arc(can, span / 2 - 0.1, 0.07, px + span / 2, ch - 0.55, cd / 2 - 0.2, M.timberWarm, PI);
          }
        }
        box(can, cw, 0.22, 0.24, 0, ch - 0.05, cd / 2 - 0.2, M.timberWarm);
        const iron = mat("timberWarm");
        for (let x = -cw / 2 + 0.5; x < cw / 2 - 0.4; x += 0.22) box(can, 0.05, 0.7, 0.05, x, 0.85, cd / 2 - 0.25, iron);
        box(can, cw - 0.6, 0.08, 0.1, 0, 1.2, cd / 2 - 0.25, M.timberWarm);
        const cr = group(can, 0, ch, -0.2);
        roof(cr, { w: cw, d: cd + 0.4, rise: 1.1, over: 0.4, side: 0.15 });
        for (let i = 0; i <= 3; i++) box(can, 0.2, ch - 0.5, 0.2, -cw / 2 + 0.3 + (i * (cw - 0.6)) / 3, 0.5 + (ch - 0.5) / 2, -cd / 2 + 0.2, M.timberWarm);
        box(can, cw, 0.22, 0.24, 0, ch - 0.05, -cd / 2 + 0.2, M.timberWarm);
        for (const lx of [-1.4, 1.4]) {
          const iron2 = mat("iron", { metal: 0.4 });
          box(can, 0.02, 0.4, 0.02, lx, ch - 0.45, cd / 2 - 0.35, iron2);
          box(can, 0.26, 0.34, 0.26, lx, ch - 0.8, cd / 2 - 0.35, mat("glassDeep", { glow: 2.2 }));
          cyl(can, 0.04, 0.2, 0.12, lx, ch - 0.58, cd / 2 - 0.35, iron2, 4, 0, PI / 4);
          const l = new THREE.PointLight(0xffb060, 5, 8, 2);
          l.position.set(lx, ch - 0.8, cd / 2 - 0.2);
          l.name = "lantern_light";
          can.add(l);
        }
        bench(can, { x: -0.8, z: 0.2, w: 1.6 });
        planter(can, { x: -2.5, z: 0.6, r: 0.25, h: 0.42, colors: [M.lavender, M.pink] });
        // Climbing rose by the left windows.
        ivy(root, { x: -3.95, z: 0.06, y0: 0.6, y1: 3.4, density: 12, spread: 0.3, colors: [M.leafDark, M.pink] });
        foliage(root, -3.4, 0.4, 0.5, 0.5, 9);
        flowers(root, -3.4, 0.7, 0.5, 0.5, 14, [M.pink, M.cream]);
        planter(root, { x: 1.9, z: 0.55, r: 0.26, h: 0.4, colors: [M.lavender, M.wisteria] });
        cupola(root, 2.2, H + 2.0 - 0.15, -D / 2);
        lampPost(root, -4.7, 1.2);
        // Under the canopy: hanging baskets, luggage trolley, milk churns, name and timetable boards.
        for (const bx of [-2.4, 0, 2.4]) hangingBasket(can, bx, ch - 0.15, cd / 2 - 0.2);
        const tr = group(can, 1.7, 0.5, 0.2, -0.2);
        box(tr, 1.1, 0.06, 0.6, 0, 0.25, 0, M.timberWarm);
        for (const s of [-1, 1]) {
          cyl(tr, 0.12, 0.12, 0.05, 0.3, 0.12, s * 0.32, M.iron, 10, PI / 2);
          box(tr, 0.04, 0.8, 0.04, -0.55, 0.65, s * 0.27, M.iron);
        }
        box(tr, 0.04, 0.04, 0.6, -0.55, 1.05, 0, M.iron);
        trunk(tr, -0.05, 0.28, 0, 0.8, 0.34, 0.5, M.doorRed);
        trunk(tr, 0.0, 0.62, 0, 0.6, 0.26, 0.4, M.signBlue);
        trunk(tr, 0.05, 0.88, 0.02, 0.36, 0.22, 0.14, M.timberWarm);
        for (const [mx, mz] of [[2.75, -0.6], [2.45, -0.85]]) {
          cyl(can, 0.17, 0.2, 0.55, mx, 0.5 + 0.27, mz, mat("zinc", { metal: 0.5, rough: 0.45 }), 10);
          cyl(can, 0.08, 0.17, 0.12, mx, 0.5 + 0.6, mz, mat("zinc", { metal: 0.5, rough: 0.45 }), 10);
          cyl(can, 0.09, 0.09, 0.06, mx, 0.5 + 0.69, mz, mat("zinc", { metal: 0.5, rough: 0.45 }), 10);
        }
        box(can, 2.4, 0.5, 0.06, -0.2, 2.35, -cd / 2 + 0.33, M.cream);
        box(can, 2.3, 0.42, 0.07, -0.2, 2.35, -cd / 2 + 0.33, M.signBlue);
        lettering(can, 1.7, 0.2, -0.2, 2.35, -cd / 2 + 0.37, M.cream);
        // Platform behind the station and the line itself.
        const px0 = -W / 2 - 0.6, px1 = cx + cw / 2 + 0.4;
        box(root, px1 - px0, 0.25, 1.4, (px0 + px1) / 2, 0.125, -D - 0.7, M.stoneWarm);
        box(root, cw + 0.4, 0.25, D - cd - 0.3, cx, 0.125, -D + (D - cd - 0.3) / 2, M.stoneWarm);
        box(root, px1 - px0, 0.02, 0.18, (px0 + px1) / 2, 0.26, -D - 1.3, M.cream);
        track(root, px0 - 1, px1 + 1, -D - 2.85);
        const B = face(root, "back", W, D);
        timberFrame(B, { x0: -W / 2 + 0.1, x1: W / 2 - 0.1, y0: 0.72, y1: H - 0.05, z: 0, posts: 8, braces: false });
        door(B, { w: 1.3, h: 2.3, x: 0, m: M.doorWarm, step: false });
        for (const bx of [-3.0, -1.9, 1.9, 3.0]) windowUnit(B, { w: 0.85, h: 1.3, x: bx, y: 1.0, cols: 2, rows: 3, arch: true, frame: M.timberWarm });
        box(B, 1.2, 0.85, 0.06, -1.15 + 3.6, 1.6, 0.06, M.timberWarm);
        box(B, 1.05, 0.7, 0.03, -1.15 + 3.6, 1.6, 0.1, M.cream);
        for (let i = 0; i < 5; i++) lettering(B, 0.8, 0.05, 2.45, 1.85 - i * 0.12, 0.12, M.timberDark);
        hangLantern(B, -1.0, 3.3, 0.5);
        hangLantern(B, 1.0, 3.3, 0.5);
        bench(B, { x: -2.45, z: 0.9, w: 1.5 });
        const L = face(root, "left", W, D);
        timberFrame(L, { x0: -D / 2 + 0.1, x1: D / 2 - 0.1, y0: 0.72, y1: H - 0.05, z: 0, posts: 4, braces: true });
        for (const lx of [-1.2, 1.2]) windowUnit(L, { w: 0.8, h: 1.2, x: lx, y: 1.0, cols: 2, rows: 3, arch: true, frame: M.timberWarm });
        downpipe(L, 2.4, 0, H);
      },
    };

    if (!builders[id]) throw new Error("Unknown building: " + id);
    builders[id]();
    bakeSurfaceUVs(root);
    root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const info = BUILDINGS.find((b) => b.id === id);
    root.userData = { name: info.name, place: info.place, reference: info.art };
    return root;
  }

  globalThis.MoonmartTown3D = { BUILDINGS, PALETTE, build };
})();
