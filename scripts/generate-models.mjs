import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '../frontend/public/models');

/**
 * Create axis-aligned box geometry (24 vertices with crisp face normals + 36 indices).
 */
function makeBox(sx, sy, sz, tx = 0, ty = 0, tz = 0, rotZ = 0) {
  const hx = sx / 2;
  const hy = sy / 2;
  const hz = sz / 2;
  const c = Math.cos(rotZ);
  const s = Math.sin(rotZ);

  const faces = [
    { n: [0, 0, 1], v: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]] },
    { n: [0, 0, -1], v: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]] },
    { n: [0, 1, 0], v: [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]] },
    { n: [0, -1, 0], v: [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]] },
    { n: [1, 0, 0], v: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]] },
    { n: [-1, 0, 0], v: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]] },
  ];

  const positions = [];
  const normals = [];
  const indices = [];

  faces.forEach((face, fi) => {
    const base = fi * 4;
    const [nx, ny, nz] = face.n;
    const rnx = nx * c - ny * s;
    const rny = nx * s + ny * c;

    for (const [vx, vy, vz] of face.v) {
      const rx = vx * c - vy * s + tx;
      const ry = vx * s + vy * c + ty;
      positions.push(rx, ry, vz + tz);
      normals.push(rnx, rny, nz);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });

  return { positions, normals, indices };
}

/**
 * Build a valid glTF 2.0 binary (.glb) buffer for a multi-part sneaker mesh.
 */
function buildSneakerGLB({ upper, sole, accent, lace }) {
  const parts = [
    { geo: makeBox(2.05, 0.12, 0.82, 0, -0.26, 0), mat: 1 }, // Outsole
    { geo: makeBox(1.98, 0.17, 0.78, 0, -0.12, 0), mat: 3 }, // Midsole
    { geo: makeBox(1.22, 0.24, 0.72, -0.34, 0.05, 0, -0.14), mat: 0 }, // Vamp / Toe
    { geo: makeBox(0.82, 0.48, 0.7, 0.48, 0.2, 0), mat: 0 }, // Heel & Collar
    { geo: makeBox(0.46, 0.36, 0.46, 0.1, 0.36, 0, -0.45), mat: 0 }, // Tongue
    { geo: makeBox(0.95, 0.07, 0.04, -0.05, 0.14, 0.37, 0.18), mat: 2 }, // Left Stripe
    { geo: makeBox(0.95, 0.07, 0.04, -0.05, 0.14, -0.37, 0.18), mat: 2 }, // Right Stripe
    { geo: makeBox(0.14, 0.18, 0.24, 0.88, 0.46, 0, -0.28), mat: 2 }, // Heel Pull-Tab
    { geo: makeBox(0.08, 0.05, 0.46, -0.28, 0.21, 0, -0.15), mat: 3 }, // Lace 1
    { geo: makeBox(0.08, 0.05, 0.46, -0.12, 0.27, 0, -0.15), mat: 3 }, // Lace 2
    { geo: makeBox(0.08, 0.05, 0.46, 0.04, 0.33, 0, -0.15), mat: 3 }, // Lace 3
  ];

  const materials = [
    { name: 'Upper', pbrMetallicRoughness: { baseColorFactor: upper, metallicFactor: 0.05, roughnessFactor: 0.55 } },
    { name: 'Outsole', pbrMetallicRoughness: { baseColorFactor: sole, metallicFactor: 0.1, roughnessFactor: 0.4 } },
    {
      name: 'Accent',
      pbrMetallicRoughness: { baseColorFactor: accent, metallicFactor: 0.15, roughnessFactor: 0.3 },
      emissiveFactor: [accent[0] * 0.18, accent[1] * 0.18, accent[2] * 0.18],
    },
    { name: 'Midsole', pbrMetallicRoughness: { baseColorFactor: lace, metallicFactor: 0.02, roughnessFactor: 0.45 } },
  ];

  const binChunks = [];
  let byteOffset = 0;
  const bufferViews = [];
  const accessors = [];
  const primitives = [];

  for (const part of parts) {
    const posArr = new Float32Array(part.geo.positions);
    const normArr = new Float32Array(part.geo.normals);
    const idxArr = new Uint16Array(part.geo.indices);

    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < posArr.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], posArr[i + k]);
        max[k] = Math.max(max[k], posArr[i + k]);
      }
    }

    const posBuf = Buffer.from(posArr.buffer);
    const posViewIdx = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset, byteLength: posBuf.length, target: 34962 });
    binChunks.push(posBuf);
    byteOffset += posBuf.length;
    const posAccIdx = accessors.length;
    accessors.push({ bufferView: posViewIdx, componentType: 5126, count: posArr.length / 3, type: 'VEC3', min, max });

    const normBuf = Buffer.from(normArr.buffer);
    const normViewIdx = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset, byteLength: normBuf.length, target: 34962 });
    binChunks.push(normBuf);
    byteOffset += normBuf.length;
    const normAccIdx = accessors.length;
    accessors.push({ bufferView: normViewIdx, componentType: 5126, count: normArr.length / 3, type: 'VEC3' });

    const idxRaw = Buffer.from(idxArr.buffer);
    const idxPad = (4 - (idxRaw.length % 4)) % 4;
    const idxBuf = idxPad ? Buffer.concat([idxRaw, Buffer.alloc(idxPad)]) : idxRaw;
    const idxViewIdx = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset, byteLength: idxRaw.length, target: 34963 });
    binChunks.push(idxBuf);
    byteOffset += idxBuf.length;
    const idxAccIdx = accessors.length;
    accessors.push({ bufferView: idxViewIdx, componentType: 5123, count: idxArr.length, type: 'SCALAR' });

    primitives.push({
      attributes: { POSITION: posAccIdx, NORMAL: normAccIdx },
      indices: idxAccIdx,
      material: part.mat,
    });
  }

  const binBuffer = Buffer.concat(binChunks);
  const gltf = {
    asset: { version: '2.0', generator: 'ShoeKart GLB Generator' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: 'Sneaker' }],
    meshes: [{ name: 'SneakerMesh', primitives }],
    materials,
    buffers: [{ byteLength: binBuffer.length }],
    bufferViews,
    accessors,
  };

  const jsonRaw = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonPad = (4 - (jsonRaw.length % 4)) % 4;
  const jsonBuffer = jsonPad ? Buffer.concat([jsonRaw, Buffer.alloc(jsonPad, 0x20)]) : jsonRaw;

  const totalLength = 12 + 8 + jsonBuffer.length + 8 + binBuffer.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLength, 8);

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonBuffer.length, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4);

  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binBuffer.length, 0);
  binHeader.writeUInt32LE(0x004e4942, 4);

  return Buffer.concat([header, jsonHeader, jsonBuffer, binHeader, binBuffer]);
}

fs.mkdirSync(outDir, { recursive: true });

const variants = [
  {
    file: 'sneaker-volt.glb',
    upper: [0.08, 0.09, 0.11, 1],
    sole: [0.9, 1.0, 0.0, 1],
    accent: [0.9, 1.0, 0.0, 1],
    lace: [0.96, 0.96, 0.98, 1],
  },
  {
    file: 'sneaker-crimson.glb',
    upper: [0.1, 0.1, 0.12, 1],
    sole: [0.15, 0.15, 0.18, 1],
    accent: [1.0, 0.3, 0.19, 1],
    lace: [0.98, 0.98, 0.99, 1],
  },
  {
    file: 'sneaker-classic.glb',
    upper: [0.93, 0.94, 0.96, 1],
    sole: [0.14, 0.38, 0.92, 1],
    accent: [0.14, 0.38, 0.92, 1],
    lace: [0.1, 0.1, 0.14, 1],
  },
];

for (const v of variants) {
  const buf = buildSneakerGLB(v);
  fs.writeFileSync(path.join(outDir, v.file), buf);
  console.log(`Generated ${v.file} (${buf.length} bytes)`);
}
