// Writes each Bellwether building (and the whole street) to assets/models/town/*.glb, with textures embedded,
// and the shared surface textures to assets/models/town/textures/*.png.
// three.js is not vendored, so point this at any folder where `npm i three@0.170.0` has been run:
//   node tools/town3d/export-glb.mjs --three <folder containing node_modules/three>
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import zlib from "node:zlib";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const arg = process.argv.indexOf("--three");
const threeDir = arg > 0 ? path.resolve(process.argv[arg + 1], "node_modules/three") : null;
const from = (rel) => threeDir ? pathToFileURL(path.join(threeDir, rel)).href : "three/" + rel.replace(/^examples\/jsm\//, "examples/jsm/");
const THREE = await import(threeDir ? from("build/three.module.js") : "three");
const { GLTFExporter } = await import(threeDir ? from("examples/jsm/exporters/GLTFExporter.js") : "three/examples/jsm/exporters/GLTFExporter.js");

// GLTFExporter reads blobs through FileReader, which Node lacks.
globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then((b) => { this.result = b; this.onloadend?.(); }); }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((b) => {
      this.result = `data:${blob.type || "application/octet-stream"};base64,` + Buffer.from(b).toString("base64");
      this.onloadend?.();
    });
  }
};

// Minimal RGBA PNG encoder (Paeth-filtered rows, zlib-compressed).
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (buf) => { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}
function encodePNG(width, height, rgba) {
  const stride = width * 4, raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 4;
    for (let x = 0; x < stride; x++) {
      const i = y * stride + x, a = x >= 4 ? rgba[i - 4] : 0, b = y > 0 ? rgba[i - stride] : 0, c = x >= 4 && y > 0 ? rgba[i - stride - 4] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      raw[y * (stride + 1) + 1 + x] = (rgba[i] - (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

// GLTFExporter draws DataTextures onto an OffscreenCanvas and asks it for a PNG blob.
globalThis.ImageData ??= class { constructor(data, width, height) { Object.assign(this, { data, width, height }); } };
globalThis.OffscreenCanvas ??= class {
  constructor(width, height) { this.width = width; this.height = height; }
  getContext() {
    const canvas = this;
    return { translate() {}, scale() {}, putImageData(image) { canvas.image = image; } };
  }
  async convertToBlob() {
    return new Blob([encodePNG(this.image.width, this.image.height, this.image.data)], { type: "image/png" });
  }
};

// Share the host typed arrays so GLTFExporter recognises the generated UV and pixel buffers.
const context = vm.createContext({ Float32Array, Uint8Array, Uint16Array, Uint32Array, Int32Array, Uint8ClampedArray });
for (const file of ["textures.js", "buildings.js"]) {
  vm.runInContext(fs.readFileSync(path.join(root, "tools/town3d", file), "utf8"), context, { filename: file });
}
const { BUILDINGS, build } = context.MoonmartTown3D;

const outDir = path.join(root, "assets/models/town");
fs.mkdirSync(path.join(outDir, "textures"), { recursive: true });
for (const kind of context.MoonmartTextures.KINDS) {
  const { width, height, data } = context.MoonmartTextures.generate(kind);
  fs.writeFileSync(path.join(outDir, "textures", kind + ".png"), encodePNG(width, height, data));
}
const exporter = new GLTFExporter();
const write = async (name, object) => {
  const glb = await exporter.parseAsync(object, { binary: true });
  fs.writeFileSync(path.join(outDir, name + ".glb"), Buffer.from(glb));
  let meshes = 0, tris = 0;
  object.traverse((o) => {
    if (!o.isMesh) return;
    meshes++;
    const g = o.geometry;
    tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
  });
  console.log(`${name}.glb  ${(glb.byteLength / 1024).toFixed(0)} KB  ${meshes} meshes  ${Math.round(tris)} tris`);
};

const street = new THREE.Group();
street.name = "bellwether_street";
const STREET_X = { moonmart: 0, bookshop: 5.6, postOffice: 11.4, marketStall: 17.6, clockTower: 22.2, terrace: 31.2, cottage: 41, station: 51 };
for (const { id } of BUILDINGS) {
  await write(id, build(THREE, id));
  const b = build(THREE, id);
  b.position.set(STREET_X[id], 0, id === "marketStall" ? 1.6 : 0);
  street.add(b);
}
await write("bellwether_street", street);
