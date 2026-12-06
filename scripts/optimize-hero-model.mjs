import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultGlbPath = path.resolve(__dirname, '../frontend/public/models/hero-sneaker.glb');

/**
 * Pad a buffer to a 4-byte boundary using the glTF 2.0 specification byte (0x20 for JSON, 0x00 for BIN).
 */
function padTo4(buf, padByte = 0x00) {
  const rem = buf.length % 4;
  if (rem === 0) return buf;
  return Buffer.concat([buf, Buffer.alloc(4 - rem, padByte)]);
}

/**
 * Losslessly strip unused KHR_materials_variants textures/materials and pack
 * 32-bit triangle indices into 16-bit indices when vertex count fits in Uint16.
 */
function optimizeHeroGlb(targetPath = defaultGlbPath) {
  const raw = fs.readFileSync(targetPath);
  if (raw.readUInt32LE(0) !== 0x46546c67 || raw.readUInt32LE(4) !== 2) {
    throw new Error('Invalid glTF 2.0 binary header');
  }

  const jsonLen = raw.readUInt32LE(12);
  const gltf = JSON.parse(raw.subarray(20, 20 + jsonLen).toString('utf8'));
  const binHeaderOffset = 20 + jsonLen;
  const binLen = raw.readUInt32LE(binHeaderOffset);
  const binData = raw.subarray(binHeaderOffset + 8, binHeaderOffset + 8 + binLen);

  const prim = gltf.meshes?.[0]?.primitives?.[0];
  if (!prim) throw new Error('Expected at least one mesh primitive');

  const idxAcc = gltf.accessors[prim.indices];
  const alreadyCompactIndices = idxAcc.componentType === 5123 || (idxAcc.max?.[0] ?? 0) > 65535;
  const alreadySingleMaterial =
    (gltf.materials?.length || 0) <= 1 &&
    !gltf.extensionsUsed?.includes('KHR_materials_variants') &&
    (gltf.images?.length || 0) <= 3;

  if (alreadyCompactIndices && alreadySingleMaterial) {
    console.log(`Already optimized (${raw.length} bytes).`);
    return;
  }

  const binChunks = [];
  const nextBufferViews = [];
  let byteOffset = 0;

  const appendChunk = (slice, { target, byteStride } = {}) => {
    const viewIdx = nextBufferViews.length;
    const view = { buffer: 0, byteOffset, byteLength: slice.length };
    if (byteStride !== undefined) view.byteStride = byteStride;
    if (target !== undefined) view.target = target;
    nextBufferViews.push(view);
    const padded = padTo4(slice, 0x00);
    binChunks.push(padded);
    byteOffset += padded.length;
    return viewIdx;
  };

  // Copy vertex attribute & index bufferViews (repacking Uint32 -> Uint16 if possible)
  const nextAccessors = gltf.accessors.map((acc, accIdx) => {
    const oldView = gltf.bufferViews[acc.bufferView];
    const sliceStart = (oldView.byteOffset || 0) + (acc.byteOffset || 0);
    const rawSlice = binData.subarray(sliceStart, (oldView.byteOffset || 0) + oldView.byteLength);

    if (accIdx === prim.indices && acc.componentType === 5125) {
      const u32 = new Uint32Array(
        rawSlice.buffer,
        rawSlice.byteOffset,
        acc.count
      );
      let maxIdx = 0;
      for (let i = 0; i < u32.length; i++) {
        if (u32[i] > maxIdx) maxIdx = u32[i];
      }
      if (maxIdx <= 65535) {
        const u16 = new Uint16Array(u32.length);
        for (let i = 0; i < u32.length; i++) u16[i] = u32[i];
        const packedBuf = Buffer.from(u16.buffer, u16.byteOffset, u16.byteLength);
        const bvIdx = appendChunk(packedBuf, { target: oldView.target });
        return {
          ...acc,
          bufferView: bvIdx,
          byteOffset: 0,
          componentType: 5123,
        };
      }
    }

    const bvIdx = appendChunk(rawSlice, {
      target: oldView.target,
      byteStride: oldView.byteStride,
    });
    return { ...acc, bufferView: bvIdx, byteOffset: 0 };
  });

  // Collect only textures & images referenced by the active primary material
  const activeMatIdx = prim.material ?? 0;
  const activeMat = structuredClone(gltf.materials[activeMatIdx]);
  const usedTexRefs = [
    activeMat.pbrMetallicRoughness?.baseColorTexture,
    activeMat.pbrMetallicRoughness?.metallicRoughnessTexture,
    activeMat.normalTexture,
    activeMat.occlusionTexture,
    activeMat.emissiveTexture,
  ].filter(Boolean);

  const texRemap = new Map();
  const imgRemap = new Map();
  const nextTextures = [];
  const nextImages = [];

  for (const ref of usedTexRefs) {
    const oldTexIdx = ref.index;
    if (!texRemap.has(oldTexIdx)) {
      const oldTex = gltf.textures[oldTexIdx];
      const oldImgIdx = oldTex.source;
      if (!imgRemap.has(oldImgIdx)) {
        const oldImg = gltf.images[oldImgIdx];
        const oldBv = gltf.bufferViews[oldImg.bufferView];
        const imgSlice = binData.subarray(
          oldBv.byteOffset || 0,
          (oldBv.byteOffset || 0) + oldBv.byteLength
        );
        const nextBvIdx = appendChunk(imgSlice);
        const nextImgIdx = nextImages.length;
        nextImages.push({ ...oldImg, bufferView: nextBvIdx });
        imgRemap.set(oldImgIdx, nextImgIdx);
      }
      const nextTexIdx = nextTextures.length;
      nextTextures.push({ ...oldTex, source: imgRemap.get(oldImgIdx) });
      texRemap.set(oldTexIdx, nextTexIdx);
    }
    ref.index = texRemap.get(oldTexIdx);
  }

  const nextPrim = { ...prim, material: 0 };
  if (nextPrim.extensions?.KHR_materials_variants) {
    delete nextPrim.extensions.KHR_materials_variants;
    if (Object.keys(nextPrim.extensions).length === 0) delete nextPrim.extensions;
  }

  const nextGltf = {
    ...gltf,
    accessors: nextAccessors,
    bufferViews: nextBufferViews,
    buffers: [{ name: gltf.buffers?.[0]?.name || 'hero-sneaker', byteLength: byteOffset }],
    materials: [activeMat],
    textures: nextTextures,
    images: nextImages,
    meshes: [{ ...gltf.meshes[0], primitives: [nextPrim] }],
  };

  if (nextGltf.extensions?.KHR_materials_variants) {
    delete nextGltf.extensions.KHR_materials_variants;
    if (Object.keys(nextGltf.extensions).length === 0) delete nextGltf.extensions;
  }
  if (Array.isArray(nextGltf.extensionsUsed)) {
    nextGltf.extensionsUsed = nextGltf.extensionsUsed.filter(
      (ext) => ext !== 'KHR_materials_variants'
    );
    if (nextGltf.extensionsUsed.length === 0) delete nextGltf.extensionsUsed;
  }

  const jsonChunk = padTo4(Buffer.from(JSON.stringify(nextGltf), 'utf8'), 0x20);
  const binChunk = Buffer.concat(binChunks);
  const totalLen = 12 + 8 + jsonChunk.length + 8 + binChunk.length;

  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);

  const jsonHdr = Buffer.alloc(8);
  jsonHdr.writeUInt32LE(jsonChunk.length, 0);
  jsonHdr.writeUInt32LE(0x4e4f534a, 4);

  const binHdr = Buffer.alloc(8);
  binHdr.writeUInt32LE(binChunk.length, 0);
  binHdr.writeUInt32LE(0x004e4942, 4);

  const out = Buffer.concat([header, jsonHdr, jsonChunk, binHdr, binChunk]);
  fs.writeFileSync(targetPath, out);

  const savedMB = ((raw.length - out.length) / (1024 * 1024)).toFixed(2);
  console.log(
    `Optimized ${path.basename(targetPath)}: ${(raw.length / 1e6).toFixed(2)} MB -> ${(out.length / 1e6).toFixed(2)} MB (saved ${savedMB} MB, kept ${nextImages.length} active textures).`
  );
}

optimizeHeroGlb();
