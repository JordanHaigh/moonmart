// Procedural, tileable surface textures for the Bellwether town models.
// Each texture is a near-white detail map (stone courses, slate, wood grain, plaster, fabric...) that multiplies
// the material's palette colour, so one texture serves every colour of that surface.
// Classic script: sets globalThis.MoonmartTextures = { KINDS, SIZE, generate(kind) -> { width, height, data } }.
(function () {
  "use strict";
  const SIZE = 256;
  const TAU = Math.PI * 2;

  function hash(x, y, s) {
    let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  const mod = (a, n) => ((a % n) + n) % n;
  const frac = (a) => a - Math.floor(a);
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // Value noise that wraps every px by py cells, so textures tile.
  function vnoise(x, y, px, py, s) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const x0 = mod(xi, px), x1 = mod(xi + 1, px), y0 = mod(yi, py), y1 = mod(yi + 1, py);
    const a = hash(x0, y0, s), b = hash(x1, y0, s), c = hash(x0, y1, s), d = hash(x1, y1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(u, v, fx, fy, oct, s) {
    let sum = 0, amp = 0.5, norm = 0;
    for (let o = 0; o < oct; o++) {
      sum += amp * vnoise(u * fx, v * fy, fx, fy, s + o * 17);
      norm += amp; amp *= 0.5; fx *= 2; fy *= 2;
    }
    return sum / norm;
  }
  // Tileable Worley cells: distance to the nearest and second-nearest jittered points.
  function cells(u, v, n, s) {
    const x = u * n, y = v * n, xi = Math.floor(x), yi = Math.floor(y);
    let f1 = 9, f2 = 9, id = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const cx = xi + dx, cy = yi + dy, wx = mod(cx, n), wy = mod(cy, n);
        const d = Math.hypot(x - (cx + 0.15 + hash(wx, wy, s) * 0.7), y - (cy + 0.15 + hash(wx, wy, s + 7) * 0.7));
        if (d < f1) { f2 = f1; f1 = d; id = wy * n + wx; } else if (d < f2) f2 = d;
      }
    }
    return { f1, f2, id };
  }
  // Running-bond blocks: returns block indices, position inside the block and distance to the joint (in uv units).
  function bond(u, v, rows, cols, s, jitter = 0.5) {
    const r = Math.floor(v * rows), ly = v * rows - r;
    const x = frac(u + (r % 2) * jitter / cols + hash(r, 0, s) * 0.15 / cols);
    const c = Math.floor(x * cols), lx = x * cols - c;
    return { r, c, lx, ly, d: Math.min(Math.min(lx, 1 - lx) / cols, Math.min(ly, 1 - ly) / rows) };
  }
  const rgb = (val, warm = 0) => [val + warm, val, val - warm * 0.6];

  const KINDS = {
    // Coursed stone walls.
    ashlar(u, v) {
      const b = bond(u, v, 5, 3, 3);
      const n = fbm(u, v, 16, 16, 3, 5) - 0.5;
      if (b.d < 0.01) return rgb(0.62 + n * 0.1);
      const tint = (hash(b.r * 7 + b.c, b.c, 9) - 0.5) * 0.12;
      const edge = 0.84 + 0.16 * smooth(0.01, 0.03, b.d);
      return rgb((0.92 + tint * 0.6 + n * 0.12) * edge, tint * 0.25);
    },
    // Irregular rubble for plinths and chimneys.
    rubble(u, v) {
      const c = cells(u, v, 7, 21), e = c.f2 - c.f1;
      const n = fbm(u, v, 12, 12, 3, 23) - 0.5;
      if (e < 0.07) return rgb(0.56 + n * 0.1);
      const tint = (hash(c.id, 3, 25) - 0.5) * 0.16;
      return rgb((0.8 + 0.18 * smooth(0.07, 0.3, e) + tint * 0.5 + n * 0.12), tint * 0.3);
    },
    // Smooth dressed stone for quoins, sills and surrounds.
    dressed(u, v) {
      const b = bond(u, v, 3, 2, 31);
      const n = fbm(u, v, 8, 8, 4, 33) - 0.5, fine = fbm(u, v, 64, 64, 2, 35) - 0.5;
      if (b.d < 0.006) return rgb(0.74 + n * 0.08);
      const tint = (hash(b.r, b.c, 37) - 0.5) * 0.06;
      return rgb((0.95 + tint + n * 0.07 + fine * 0.05) * (0.9 + 0.1 * smooth(0.006, 0.025, b.d)), tint * 0.3);
    },
    // Slate tiles in staggered courses.
    slate(u, v) {
      const b = bond(u, v, 8, 5, 41, 1);
      const n = fbm(u, v, 24, 6, 3, 43) - 0.5;
      const gapX = Math.min(b.lx, 1 - b.lx) / 5;
      if (gapX < 0.006) return rgb(0.38);
      if (b.ly < 0.07) return rgb(0.5 + n * 0.1);
      const tint = (hash(b.r * 13 + b.c, 1, 45) - 0.5) * 0.2;
      const shade = 0.74 + 0.26 * Math.sin(Math.PI * Math.min(1, (b.ly - 0.07) * 1.15 + 0.05));
      return rgb((0.94 + tint * 0.5 + n * 0.14) * shade, tint * 0.2);
    },
    // Wood grain running along V, with a seam between two boards.
    wood(u, v) {
      const n = fbm(u, v, 6, 1, 4, 51);
      const rings = Math.sin(TAU * (u * 9 + n * 2.6));
      const fine = fbm(u, v, 48, 3, 2, 53) - 0.5;
      const k = cells(u, v, 3, 55);
      const knot = k.f1 < 0.12 ? (0.12 - k.f1) * 2.2 : 0;
      const seam = Math.min(frac(u * 2), 1 - frac(u * 2)) / 2;
      if (seam < 0.006) return rgb(0.5);
      return rgb((0.86 + rings * 0.05 + fine * 0.12 - knot) * (0.9 + 0.1 * smooth(0.006, 0.02, seam)), 0.02);
    },
    // Vertical painted boards for doors and signs.
    planks(u, v) {
      const p = Math.floor(u * 5), lx = u * 5 - p;
      const d = Math.min(lx, 1 - lx) / 5;
      if (d < 0.007) return rgb(0.45);
      const n = fbm(u, v, 10, 2, 4, 61);
      const grain = Math.sin(TAU * (u * 22 + n * 2.2)) * 0.03;
      const tint = (hash(p, 0, 63) - 0.5) * 0.08;
      const wear = smooth(0.62, 0.8, fbm(u, v, 8, 8, 4, 65)) * 0.08;
      return rgb((0.92 + grain + tint + wear) * (0.86 + 0.14 * smooth(0.007, 0.03, d)));
    },
    // Lime plaster with soft mottling.
    plaster(u, v) {
      const n = fbm(u, v, 4, 4, 5, 71) - 0.5, fine = fbm(u, v, 64, 64, 2, 73) - 0.5;
      return rgb(0.94 + n * 0.12 + fine * 0.05, n * 0.04);
    },
    terracotta(u, v) {
      const n = fbm(u, v, 6, 6, 4, 81) - 0.5;
      return rgb(0.9 + n * 0.16 + Math.sin(v * TAU * 24) * 0.02, 0.02);
    },
    // Canvas weave with soft folds, for awnings, curtains and sacks.
    fabric(u, v) {
      const weave = Math.sin(u * TAU * 96) * Math.sin(v * TAU * 96) * 0.04;
      const fold = Math.sin(u * TAU * 3 + fbm(u, v, 2, 2, 2, 91) * 3) * 0.05;
      return rgb(0.92 + weave + fold + (fbm(u, v, 32, 32, 2, 93) - 0.5) * 0.05);
    },
    // Brushed, slightly pitted metal.
    metal(u, v) {
      const brush = fbm(u, v, 2, 48, 3, 101) - 0.5;
      const pit = cells(u, v, 12, 103).f1 < 0.08 ? -0.08 : 0;
      return rgb(0.88 + brush * 0.16 + pit);
    },
    gravel(u, v) {
      const c = cells(u, v, 16, 111), e = c.f2 - c.f1;
      if (e < 0.06) return rgb(0.42);
      const tint = (hash(c.id, 5, 113) - 0.5) * 0.3;
      return rgb(0.95 - c.f1 * 0.35 + tint * 0.5, tint * 0.2);
    },
    // Overlapping leaves for foliage and flower clusters.
    foliage(u, v) {
      const c = cells(u, v, 6, 121);
      if (c.f2 - c.f1 < 0.05) return rgb(0.66);
      const tint = (hash(c.id, 9, 123) - 0.5) * 0.18;
      const vein = Math.abs(frac((u + v) * 6 + c.id * 0.37) - 0.5) < 0.02 ? -0.06 : 0;
      return [1.0 - c.f1 * 0.42 + tint * 0.5 + vein, 1.0 - c.f1 * 0.42 + tint + vein, 0.95 - c.f1 * 0.42 + vein];
    },
    // Baked bread crust.
    crust(u, v) {
      const n = fbm(u, v, 8, 8, 4, 131) - 0.5;
      const fleck = cells(u, v, 18, 133).f1 < 0.1 ? 0.08 : 0;
      return rgb(0.88 + n * 0.2 + fleck, 0.03);
    },
  };

  const cache = new Map();
  function generate(kind) {
    if (cache.has(kind)) return cache.get(kind);
    const fn = KINDS[kind];
    if (!fn) throw new Error("Unknown texture: " + kind);
    const data = new Uint8Array(SIZE * SIZE * 4);
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const c = fn((x + 0.5) / SIZE, (y + 0.5) / SIZE), i = (y * SIZE + x) * 4;
        for (let k = 0; k < 3; k++) data[i + k] = Math.max(0, Math.min(255, Math.round(c[k] * 255)));
        data[i + 3] = 255;
      }
    }
    const out = { width: SIZE, height: SIZE, data };
    cache.set(kind, out);
    return out;
  }

  globalThis.MoonmartTextures = { KINDS: Object.keys(KINDS), SIZE, generate };
})();
