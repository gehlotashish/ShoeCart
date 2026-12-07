import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  OrbitControls,
  Environment,
  Lightformer,
  ContactShadows,
  useGLTF,
} from '@react-three/drei';
import { RotateCw, Pause, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import Loader from './Loader';

const DEFAULT_MODEL_URL = '/models/hero-sneaker.glb';
const DEFAULT_CAMERA_POS = [0.95, 0.34, 2.22];
const DEFAULT_TARGET = [0.02, -0.05, 0];
const MIN_DISTANCE = 1.45;
const MAX_DISTANCE = 3.85;
const FLOOR_Y = -0.38;

/**
 * Curated studio colorways mapping each sneaker anatomical zone to calibrated PBR colors.
 */
const STUDIO_EDITIONS = {
  'aero-cyan': {
    id: 'aero-cyan',
    label: 'Aero Cyan',
    swatch: '#1294c4',
    hideWings: true,
    aeroShader: true,
    colors: {
      KnitUpper: '#1aa8db',
      CollarSock: '#2e343e',
      CollarPiping: '#373e4a',
      SideWings: '#1394c4',
      WingTrim: '#0e6f96',
      HeelCounter: '#c83238',
      HeelTrim: '#e27e36',
      Midsole: '#edf2f7',
      MidsoleHeel: '#1292c2',
      Outsole: '#0e6f96',
      Eyelets: '#9aa4b2',
      Laces: '#434b57',
      TongueMesh: '#18a3d6',
      TongueWebbing: '#1598c9',
      TonguePiping: '#56c7ee',
      HeelPull: '#19a4d6',
      HeelPullPiping: '#56c7ee',
    },
  },
  'stealth-volt': {
    id: 'stealth-volt',
    label: 'Stealth Volt',
    swatch: '#E5FF00',
    hideWings: false,
    aeroShader: false,
    colors: {
      KnitUpper: '#252933',
      CollarSock: '#181b22',
      CollarPiping: '#20242d',
      SideWings: '#13161d',
      WingTrim: '#343a47',
      HeelCounter: '#ffffff',
      HeelTrim: '#343a47',
      Midsole: '#303540',
      MidsoleHeel: '#161920',
      Outsole: '#0d0f14',
      Eyelets: '#c4ccd8',
      Laces: '#181b22',
      TongueMesh: '#20242d',
      TongueWebbing: '#161920',
      TonguePiping: '#d9f500',
      HeelPull: '#161920',
      HeelPullPiping: '#d9f500',
    },
  },
  'street-crimson': {
    id: 'street-crimson',
    label: 'Street Crimson',
    swatch: '#ef4444',
    hideWings: false,
    aeroShader: false,
    colors: {
      KnitUpper: '#252933',
      CollarSock: '#181b22',
      CollarPiping: '#222630',
      SideWings: '#cf2e23',
      WingTrim: '#7f1d1d',
      HeelCounter: '#ffffff',
      HeelTrim: '#ef4444',
      Midsole: '#e0e4ec',
      MidsoleHeel: '#1a1d24',
      Outsole: '#0f1116',
      Eyelets: '#adb6c4',
      Laces: '#181b22',
      TongueMesh: '#222630',
      TongueWebbing: '#161920',
      TonguePiping: '#ef4444',
      HeelPull: '#161920',
      HeelPullPiping: '#ef4444',
    },
  },
  'midnight-cobalt': {
    id: 'midnight-cobalt',
    label: 'Midnight Cobalt',
    swatch: '#3b82f6',
    hideWings: false,
    aeroShader: false,
    colors: {
      KnitUpper: '#254472',
      CollarSock: '#162134',
      CollarPiping: '#1e2e4a',
      SideWings: '#142138',
      WingTrim: '#3b82f6',
      HeelCounter: '#ffffff',
      HeelTrim: '#3b82f6',
      Midsole: '#dce2ec',
      MidsoleHeel: '#19253b',
      Outsole: '#0f141e',
      Eyelets: '#cbd5e1',
      Laces: '#182234',
      TongueMesh: '#203b64',
      TongueWebbing: '#162033',
      TonguePiping: '#60a5fa',
      HeelPull: '#162033',
      HeelPullPiping: '#60a5fa',
    },
  },
};

const EDITION_LIST = Object.values(STUDIO_EDITIONS);

const TEXTILE_PARTS = new Set([
  'KnitUpper',
  'CollarSock',
  'TongueMesh',
  'TongueWebbing',
  'HeelPull',
]);
const SATIN_TPU_PARTS = new Set(['SideWings', 'HeelCounter']);
const ACCENT_TRIM_PARTS = new Set([
  'WingTrim',
  'HeelTrim',
  'TonguePiping',
  'HeelPullPiping',
  'CollarPiping',
]);
const MIDSOLE_PARTS = new Set(['Midsole', 'MidsoleHeel']);

/**
 * Pick the default studio colorway edition from the passed accent hex.
 */
function resolveDefaultEdition(accentHex = '') {
  const hex = accentHex.toLowerCase();
  if (hex.includes('ef44') || hex.includes('ff4d')) return 'street-crimson';
  if (hex.includes('3b82') || hex.includes('1d4e')) return 'midnight-cobalt';
  return 'aero-cyan';
}

/**
 * Check whether the browser supports WebGL rendering.
 */
function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

function clampByte(val) {
  return val < 0 ? 0 : val > 255 ? 255 : Math.round(val);
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const cleanBaseTextureCache = new WeakMap();
const cleanOrmTextureCache = new WeakMap();
const splitGeometryCache = new WeakMap();

/**
 * Downscale oversized embedded GLB textures to at most maxDim pixels per side
 * before per-pixel canvas filtering, avoiding multi-megapixel main-thread stalls.
 */
function createScaledCanvasFromImage(image, maxDim = 512) {
  const srcW = image.width || maxDim;
  const srcH = image.height || maxDim;
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(srcW * scale));
  canvas.height = Math.max(1, Math.round(srcH * scale));
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return { canvas, ctx };
}

/**
 * Convert an embedded sneaker diffuse texture into a clean, artifact-free neutral
 * luminance texture preserving diamond knit weave, stitching, and leather grain.
 * Results are cached per source texture across all mounted viewers.
 */
function createCleanBaseTexture(sourceTex) {
  if (!sourceTex) return sourceTex;
  if (cleanBaseTextureCache.has(sourceTex)) return cleanBaseTextureCache.get(sourceTex);
  const image = sourceTex.image;
  if (!image) return sourceTex;

  const { canvas, ctx } = createScaledCanvasFromImage(image);

  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;
  const w = canvas.width;
  const h = canvas.height;

  for (let y = 0; y < h; y++) {
    const v = y / (h - 1);
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1);
      const i = (y * w + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      const chromaMask = smoothstep(18, 56, chroma);

      // Continuous monotonic lift keeping diamond knit fibers crisp without banding
      const gammaLum = 248 * Math.pow(Math.max(0, lum) / 255, 0.48);
      const darkMask = 1 - smoothstep(55, 118, lum);
      const knitDetail = Math.max(60, Math.min(242, 92 + (lum - 22) * 2.55));
      const baseGray = gammaLum * (1 - darkMask * 0.68) + knitDetail * (darkMask * 0.68);

      const inHeelPatch = u >= 0.258 && u <= 0.326 && v >= 0.262 && v <= 0.392;
      let val;
      if (inHeelPatch) {
        const patchBase = Math.max(58, Math.min(120, 56 + lum * 0.65));
        val = patchBase * (1 - chromaMask) + 246 * chromaMask;
      } else {
        const neutralAccent = Math.max(182, Math.min(240, 175 + lum * 0.34));
        val = baseGray * (1 - chromaMask * 0.55) + neutralAccent * (chromaMask * 0.55);
      }

      const vb = clampByte(val);
      data[i] = vb;
      data[i + 1] = vb;
      data[i + 2] = vb;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const nextTex = new THREE.CanvasTexture(canvas);
  nextTex.flipY = sourceTex.flipY;
  nextTex.colorSpace = sourceTex.colorSpace;
  nextTex.wrapS = sourceTex.wrapS;
  nextTex.wrapT = sourceTex.wrapT;
  nextTex.anisotropy = 4;
  nextTex.needsUpdate = true;
  cleanBaseTextureCache.set(sourceTex, nextTex);
  return nextTex;
}

/**
 * Clean the embedded ORM texture so non-metallic knit upper surfaces never receive
 * erroneous metalness and dark tongue AO regions do not crush to pure black.
 * Results are cached per source texture across all mounted viewers.
 */
function createCleanOrmTexture(sourceTex) {
  if (!sourceTex) return sourceTex;
  if (cleanOrmTextureCache.has(sourceTex)) return cleanOrmTextureCache.get(sourceTex);
  const image = sourceTex.image;
  if (!image) return sourceTex;

  const { canvas, ctx } = createScaledCanvasFromImage(image);

  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    const ao = data[i];
    const rough = data[i + 1];
    const metal = data[i + 2];

    data[i] = clampByte(Math.max(115, 115 + ao * 0.55));
    data[i + 1] = clampByte(Math.max(65, Math.min(248, rough)));
    data[i + 2] = metal > 210 && rough < 110 ? 245 : 0;
  }

  ctx.putImageData(imgData, 0, 0);
  const nextTex = new THREE.CanvasTexture(canvas);
  nextTex.flipY = sourceTex.flipY;
  nextTex.colorSpace = THREE.NoColorSpace;
  nextTex.wrapS = sourceTex.wrapS;
  nextTex.wrapT = sourceTex.wrapT;
  nextTex.anisotropy = 4;
  nextTex.needsUpdate = true;
  cleanOrmTextureCache.set(sourceTex, nextTex);
  return nextTex;
}

/**
 * Classify a connected mesh component by geometric signature into semantic shoe parts.
 */
function classifyComponent(comp, pos) {
  const count = comp.verts.length;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const vi of comp.verts) {
    const x = pos[vi * 3];
    const y = pos[vi * 3 + 1];
    const z = pos[vi * 3 + 2];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }

  if (count === 630) return 'TongueWebbing';
  if (count === 510) return 'KnitUpper';
  if (count === 495 || count === 467 || count === 311 || count === 182 || count === 40 || count === 36) {
    return 'CollarSock';
  }
  if (count === 377) return minY < -0.3 ? 'Outsole' : 'Laces';
  if (count === 325 || count === 273 || count === 195) return 'Laces';
  if (count === 264 || count === 168) return 'Eyelets';
  if (count === 249) return 'SideWings';
  if (count === 229 || count === 211) return 'TongueMesh';
  if (count === 216) return 'HeelPull';
  if (count === 210) return 'TonguePiping';
  if (count === 207 || count === 198 || count === 108) return 'Midsole';
  if (count === 171 || count === 92 || count === 88 || count === 76 || count === 49) {
    return 'MidsoleHeel';
  }
  if (count === 143) return 'HeelCounter';
  if (count === 72) return minX < -0.65 ? 'HeelPullPiping' : 'Eyelets';
  if (count === 51 || count === 27) return 'WingTrim';
  if (count === 50) return 'CollarPiping';
  if (count === 22 || count === 18) return 'HeelTrim';
  if (count === 20) return 'TongueWebbing';
  if (count === 16) return minX > 0.2 ? 'TongueWebbing' : 'Eyelets';
  return 'CollarSock';
}

/**
 * Recompute smooth vertex normals on geometry whose pull-loops were gently tucked.
 */
function recomputeSmoothNormals(posArr, idxList) {
  const acc = new Float32Array(posArr.length);
  for (let t = 0; t < idxList.length; t += 3) {
    const i0 = idxList[t];
    const i1 = idxList[t + 1];
    const i2 = idxList[t + 2];
    const ax = posArr[i1 * 3] - posArr[i0 * 3];
    const ay = posArr[i1 * 3 + 1] - posArr[i0 * 3 + 1];
    const az = posArr[i1 * 3 + 2] - posArr[i0 * 3 + 2];
    const bx = posArr[i2 * 3] - posArr[i0 * 3];
    const by = posArr[i2 * 3 + 1] - posArr[i0 * 3 + 1];
    const bz = posArr[i2 * 3 + 2] - posArr[i0 * 3 + 2];
    const nx = ay * bz - az * by;
    const ny = az * bx - ax * bz;
    const nz = ax * by - ay * bx;
    for (const k of [i0, i1, i2]) {
      acc[k * 3] += nx;
      acc[k * 3 + 1] += ny;
      acc[k * 3 + 2] += nz;
    }
  }
  for (let i = 0; i < acc.length; i += 3) {
    const len = Math.hypot(acc[i], acc[i + 1], acc[i + 2]) || 1;
    acc[i] /= len;
    acc[i + 1] /= len;
    acc[i + 2] /= len;
  }
  return acc;
}

/**
 * Compute and cache anatomical BufferGeometry partitions for a unified sneaker mesh
 * so multiple viewer instances share geometry buffers without duplicating CPU work.
 */
function getSplitSneakerGeometries(geo) {
  if (splitGeometryCache.has(geo)) return splitGeometryCache.get(geo);

  const posAttr = geo.attributes.position;
  const normAttr = geo.attributes.normal;
  const uvAttr = geo.attributes.uv;
  const idxAttr = geo.index;

  if (!posAttr || !idxAttr) return null;

  const pos = posAttr.array;
  const norm = normAttr.array;
  const uv = uvAttr.array;
  const idx = idxAttr.array;
  const vertCount = posAttr.count;

  const parent = Int32Array.from({ length: vertCount }, (_, i) => i);
  const find = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const union = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  };
  for (let i = 0; i < idx.length; i += 3) {
    union(idx[i], idx[i + 1]);
    union(idx[i + 1], idx[i + 2]);
  }

  const compMap = new Map();
  for (let i = 0; i < vertCount; i++) {
    const r = find(i);
    if (!compMap.has(r)) compMap.set(r, { verts: [], tris: [] });
    compMap.get(r).verts.push(i);
  }
  for (let t = 0; t < idx.length; t += 3) {
    compMap.get(find(idx[t])).tris.push(idx[t], idx[t + 1], idx[t + 2]);
  }

  const grouped = new Map();
  for (const comp of compMap.values()) {
    const partName = classifyComponent(comp, pos);
    if (!grouped.has(partName)) grouped.set(partName, []);
    grouped.get(partName).push(comp);
  }

  const partDefs = [];
  for (const [partName, comps] of grouped.entries()) {
    const remap = new Map();
    const posList = [];
    const normList = [];
    const uvList = [];
    const idxList = [];
    const tuckTongue = partName === 'TongueWebbing' || partName === 'TonguePiping';
    const tuckHeel = partName === 'HeelPull' || partName === 'HeelPullPiping';

    for (const comp of comps) {
      for (const oldVi of comp.tris) {
        if (!remap.has(oldVi)) {
          remap.set(oldVi, posList.length / 3);
          let x = pos[oldVi * 3];
          let y = pos[oldVi * 3 + 1];
          const z = pos[oldVi * 3 + 2];

          if (tuckTongue && y > 0.34) {
            y = 0.34 + (y - 0.34) * 0.4;
            x += (0.04 - x) * 0.08 * Math.min(1, (y - 0.34) / 0.08);
          }
          if (tuckHeel && y > 0.18) {
            y = 0.18 + (y - 0.18) * 0.44;
          }

          posList.push(x, y, z);
          normList.push(norm[oldVi * 3], norm[oldVi * 3 + 1], norm[oldVi * 3 + 2]);
          uvList.push(uv[oldVi * 2], uv[oldVi * 2 + 1]);
        }
        idxList.push(remap.get(oldVi));
      }
    }

    const posArr = new Float32Array(posList);
    const normArr =
      tuckTongue || tuckHeel
        ? recomputeSmoothNormals(posArr, idxList)
        : new Float32Array(normList);

    const partGeo = new THREE.BufferGeometry();
    partGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    partGeo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    partGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvList), 2));
    partGeo.setIndex(idxList);
    partGeo.computeBoundingBox();
    partGeo.computeBoundingSphere();

    partDefs.push({ partName, geometry: partGeo });
  }

  splitGeometryCache.set(geo, partDefs);
  return partDefs;
}

/**
 * Assemble a Three.js Group of anatomical sub-meshes from cached sneaker partitions.
 */
function splitUnifiedSneakerMesh(mesh, cleanBaseMap, cleanOrmMap, normalMap) {
  const partDefs = getSplitSneakerGeometries(mesh.geometry);
  if (!partDefs) return null;

  const group = new THREE.Group();
  group.name = 'SplitSneaker';

  for (const { partName, geometry } of partDefs) {
    const partMesh = new THREE.Mesh(geometry);
    partMesh.name = partName;
    partMesh.userData.partName = partName;
    partMesh.userData.texSources = {
      map: cleanBaseMap,
      aoMap: cleanOrmMap,
      normalMap,
    };
    partMesh.castShadow = true;
    partMesh.receiveShadow = true;
    group.add(partMesh);
  }

  return group;
}

/**
 * Inject GPU shader overlays for the Aero Cyan colorway: dynamic crimson & amber
 * side speed blades, satin cyan toe mudguard, and sculpted two-tone cyan/white sole.
 */
function attachAeroShaderOverlay(mat, partName, aeroUniformRef) {
  if (partName !== 'KnitUpper' && partName !== 'Midsole' && partName !== 'MidsoleHeel') {
    return;
  }

  mat.userData.uAeroEnabled = aeroUniformRef;
  mat.customProgramCacheKey = () => `shoekart-aero-${partName}`;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uAeroEnabled = aeroUniformRef;

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSneakerPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSneakerPos = position;');

    if (partName === 'KnitUpper') {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vSneakerPos;\nuniform float uAeroEnabled;'
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float aeroOverlayRough = 0.0;
          if (uAeroEnabled > 0.5) {
            float sx = vSneakerPos.x;
            float sy = vSneakerPos.y;
            float sz = abs(vSneakerPos.z + 0.02);
            float weaveShade = clamp(0.66 + dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * 0.85, 0.58, 1.05);

            // Satin Cyan Toe Mudguard & Lower Perimeter Cage (keeps open mesh across top vamp)
            float toeLine = 0.68 + 0.12 * smoothstep(-0.32, -0.10, sy);
            float toeCap = smoothstep(toeLine - 0.04, toeLine + 0.03, sx) * smoothstep(0.06, -0.04, sy);
            float lowerMudguard = smoothstep(-0.25, -0.31, sy);
            float mudguard = clamp(max(toeCap, lowerMudguard), 0.0, 1.0);

            // Sweeping Crimson Speed Blade along lateral/medial quarter
            float tBlade = clamp((-sx + 0.18) / 0.94, 0.0, 1.0);
            float yBlade = -0.185 + 0.17 * pow(tBlade, 1.32);
            float wBlade = 0.012 + 0.036 * sin(tBlade * 3.14159);
            float sidePresence = smoothstep(0.14, 0.21, sz) * smoothstep(0.22, 0.11, sx) * smoothstep(-0.88, -0.72, sx);
            float crimsonBlade = smoothstep(wBlade + 0.008, wBlade - 0.006, abs(sy - yBlade)) * sidePresence;

            // Sunset Copper-Amber Rear Speed Accent
            float tAmber = clamp((-sx - 0.34) / 0.52, 0.0, 1.0);
            float yAmber = -0.08 + 0.16 * tAmber;
            float wAmber = 0.008 + 0.022 * sin(tAmber * 3.14159);
            float amberPresence = smoothstep(0.14, 0.21, sz) * smoothstep(-0.32, -0.42, sx) * smoothstep(-0.92, -0.78, sx);
            float amberBlade = smoothstep(wAmber + 0.008, wAmber - 0.006, abs(sy - yAmber)) * amberPresence;

            // Dark Teal TPU framing groove hugging the blades
            float bladeHalo = smoothstep(wBlade + 0.036, wBlade + 0.008, abs(sy - yBlade)) * sidePresence;
            float amberHalo = smoothstep(wAmber + 0.03, wAmber + 0.008, abs(sy - yAmber)) * amberPresence;
            float frameMask = clamp(max(bladeHalo, amberHalo) - max(crimsonBlade, amberBlade), 0.0, 1.0);

            vec3 satinCyan = vec3(0.005, 0.24, 0.48) * weaveShade;
            vec3 tpuFrame = vec3(0.002, 0.08, 0.18) * weaveShade;
            vec3 crimsonCol = vec3(0.56, 0.022, 0.036) * (0.85 + 0.18 * weaveShade);
            vec3 amberCol = vec3(0.78, 0.205, 0.035) * (0.85 + 0.18 * weaveShade);

            diffuseColor.rgb = mix(diffuseColor.rgb, satinCyan, mudguard * 0.72);
            diffuseColor.rgb = mix(diffuseColor.rgb, tpuFrame, frameMask * 0.65);
            diffuseColor.rgb = mix(diffuseColor.rgb, crimsonCol, crimsonBlade);
            diffuseColor.rgb = mix(diffuseColor.rgb, amberCol, amberBlade * (1.0 - crimsonBlade * 0.5));
            aeroOverlayRough = clamp(max(mudguard * 0.5, max(crimsonBlade, amberBlade)), 0.0, 1.0);
          }`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          if (uAeroEnabled > 0.5) {
            roughnessFactor = mix(roughnessFactor, 0.28, aeroOverlayRough);
          }`
        );
    } else {
      // Sculpted two-tone Cyan + Alabaster White Midsole with Crimson heel wedge
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vSneakerPos;\nuniform float uAeroEnabled;'
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          if (uAeroEnabled > 0.5) {
            float mx = vSneakerPos.x;
            float my = vSneakerPos.y;
            float soleLum = clamp(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * 1.15, 0.75, 1.05);

            // Sculpted wave separating upper cyan bridge & toe bumper from white EVA cushion
            float archWave = -0.39 - 0.06 * exp(-pow((mx + 0.05) * 3.4, 2.0)) + 0.08 * smoothstep(-0.2, -0.75, mx) - 0.04 * smoothstep(0.35, 0.85, mx);
            float cyanBand = smoothstep(archWave - 0.015, archWave + 0.015, my);
            float toeWrap = smoothstep(0.68, 0.82, mx);
            float cyanMask = clamp(max(cyanBand, toeWrap), 0.0, 1.0);

            // Crimson heel stabilizer accent tucked right under the rear heel collar
            float heelClip = smoothstep(-0.68, -0.82, mx) * smoothstep(-0.34, -0.29, my);

            vec3 whiteEva = vec3(0.84, 0.88, 0.93) * soleLum;
            vec3 cyanEva = vec3(0.007, 0.30, 0.54) * soleLum;
            vec3 crimsonClip = vec3(0.56, 0.025, 0.036) * soleLum;

            vec3 sculptedSole = mix(whiteEva, cyanEva, cyanMask);
            sculptedSole = mix(sculptedSole, crimsonClip, heelClip);
            diffuseColor.rgb = sculptedSole;
          }`
        );
    }
  };
}

/**
 * Create a calibrated MeshStandardMaterial tailored to the anatomical sneaker zone.
 * Standard PBR shaders compile much faster than physical clearcoat/sheen variants
 * while retaining studio specular highlights, roughness variation, and Aero overlays.
 */
function buildPartPhysicalMaterial(srcMat, partName, colorHex, aeroUniformRef) {
  for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) {
    if (srcMat?.[key]) {
      srcMat[key].anisotropy = 4;
    }
  }

  const common = {
    color: new THREE.Color(colorHex || '#ffffff'),
    normalMap: srcMat.normalMap || null,
    aoMap: srcMat.aoMap || null,
  };

  let mat;
  if (partName === 'Eyelets') {
    mat = new THREE.MeshStandardMaterial({
      ...common,
      map: null,
      normalScale: new THREE.Vector2(0.45, 0.45),
      metalness: 0.94,
      roughness: 0.18,
      aoMapIntensity: 0.55,
      envMapIntensity: 1.85,
    });
  } else if (SATIN_TPU_PARTS.has(partName)) {
    mat = new THREE.MeshStandardMaterial({
      ...common,
      map: srcMat.map || null,
      normalScale: new THREE.Vector2(0.85, 0.85),
      metalness: 0.08,
      roughness: 0.24,
      aoMapIntensity: 0.7,
      envMapIntensity: 1.45,
    });
  } else if (ACCENT_TRIM_PARTS.has(partName)) {
    mat = new THREE.MeshStandardMaterial({
      ...common,
      map: srcMat.map || null,
      normalScale: new THREE.Vector2(0.75, 0.75),
      metalness: 0.22,
      roughness: 0.28,
      aoMapIntensity: 0.65,
      envMapIntensity: 1.35,
    });
  } else if (MIDSOLE_PARTS.has(partName)) {
    mat = new THREE.MeshStandardMaterial({
      ...common,
      map: srcMat.map || null,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: srcMat.aoMap || null,
      metalness: 0.0,
      roughness: 0.5,
      aoMapIntensity: 0.6,
      envMapIntensity: 1.2,
    });
  } else if (partName === 'Outsole') {
    mat = new THREE.MeshStandardMaterial({
      ...common,
      map: srcMat.map || null,
      normalScale: new THREE.Vector2(1.15, 1.15),
      metalness: 0.0,
      roughness: 0.7,
      aoMapIntensity: 0.75,
      envMapIntensity: 0.95,
    });
  } else if (partName === 'Laces') {
    mat = new THREE.MeshStandardMaterial({
      ...common,
      map: srcMat.map || null,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: srcMat.aoMap || null,
      metalness: 0.0,
      roughness: 0.9,
      aoMapIntensity: 0.82,
      envMapIntensity: 0.75,
    });
  } else if (TEXTILE_PARTS.has(partName)) {
    mat = new THREE.MeshStandardMaterial({
      ...common,
      map: srcMat.map || null,
      normalScale: new THREE.Vector2(1.22, 1.22),
      roughnessMap: srcMat.aoMap || null,
      metalness: 0.0,
      roughness: 0.88,
      aoMapIntensity: 0.75,
      envMapIntensity: 0.88,
    });
  } else {
    mat = new THREE.MeshStandardMaterial({
      map: srcMat.map || null,
      color: srcMat.color ? srcMat.color.clone() : new THREE.Color('#ffffff'),
      normalMap: srcMat.normalMap || null,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: srcMat.roughnessMap || null,
      metalnessMap: srcMat.metalnessMap || null,
      aoMap: srcMat.aoMap || null,
      aoMapIntensity: 0.85,
      roughness: typeof srcMat.roughness === 'number' ? srcMat.roughness : 0.65,
      metalness: typeof srcMat.metalness === 'number' ? srcMat.metalness : 0.05,
      envMapIntensity: 1.05,
    });
  }

  attachAeroShaderOverlay(mat, partName, aeroUniformRef);
  return mat;
}

/**
 * Subtle studio bokeh lights in the dark background matching luxury sneaker photography.
 */
function StudioBokeh() {
  const pointsRef = useRef(null);

  const { geometry, texture } = useMemo(() => {
    const count = 42;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const cyan = new THREE.Color('#22d3ee');
    const amber = new THREE.Color('#f59e0b');

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.4;
      const radius = 2.6 + (i % 5) * 0.55;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = -0.15 + ((i * 7) % 11) * 0.22;
      positions[i * 3 + 2] = -2.2 - (i % 4) * 0.65;

      const c = i % 4 === 0 ? amber : cyan;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.38)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    const tex = new THREE.CanvasTexture(canvas);
    return { geometry: geo, texture: tex };
  }, []);

  useFrame(({ clock }) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.08) * 0.08;
    }
  });

  useEffect(() => {
    return () => {
      geometry.dispose();
      texture.dispose();
    };
  }, [geometry, texture]);

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        size={0.18}
        map={texture}
        vertexColors
        transparent
        opacity={0.42}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/**
 * Circular brushed dark-chrome studio turntable plinth with glowing metallic rim.
 */
function StudioTurntablePlinth() {
  return (
    <group position={[0, FLOOR_Y, 0]}>
      {/* Main brushed dark-chrome podium disc */}
      <mesh position={[0, -0.028, 0]} receiveShadow>
        <cylinderGeometry args={[1.38, 1.44, 0.05, 72]} />
        <meshStandardMaterial
          color="#16222a"
          metalness={0.78}
          roughness={0.32}
          envMapIntensity={1.25}
        />
      </mesh>

      {/* Lightweight glossy dark-chrome top platter (avoids extra MeshReflectorMaterial pass) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
        <circleGeometry args={[1.36, 48]} />
        <meshStandardMaterial
          color="#101b22"
          metalness={0.82}
          roughness={0.22}
          envMapIntensity={1.35}
        />
      </mesh>

      {/* Polished chrome-cyan perimeter bevel ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]}>
        <torusGeometry args={[1.39, 0.011, 16, 96]} />
        <meshStandardMaterial
          color="#bae6fd"
          metalness={0.95}
          roughness={0.14}
          emissive="#0ea5e9"
          emissiveIntensity={0.28}
        />
      </mesh>
    </group>
  );
}

/**
 * Load, normalize scale, split unified shoe geometry if needed, ground on the turntable,
 * and apply physical PBR materials across every anatomical zone.
 */
function GLBSneaker({ url, editionId }) {
  const { scene } = useGLTF(url);
  const invalidate = useThree((state) => state.invalidate);
  const edition = STUDIO_EDITIONS[editionId] || STUDIO_EDITIONS['aero-cyan'];
  const initialEditionRef = useRef(edition);
  const aeroUniformRef = useMemo(() => ({ value: initialEditionRef.current.aeroShader ? 1.0 : 0.0 }), []);

  const { normalized, partRecords } = useMemo(() => {
    const meshes = [];
    scene.traverse((c) => {
      if (c.isMesh) meshes.push(c);
    });

    const isUnifiedHero =
      url.includes('hero-sneaker.glb') &&
      meshes.length === 1 &&
      (!meshes[0].material?.name || meshes[0].material.name === 'phong1SG');

    let rootObj;
    if (isUnifiedHero) {
      const srcMat = meshes[0].material;
      const cleanBaseMap = createCleanBaseTexture(srcMat.map);
      const cleanOrmMap = createCleanOrmTexture(srcMat.aoMap || srcMat.roughnessMap);
      rootObj = splitUnifiedSneakerMesh(meshes[0], cleanBaseMap, cleanOrmMap, srcMat.normalMap);
    }

    if (!rootObj) {
      rootObj = scene.clone(true);
    }

    const box = new THREE.Box3().setFromObject(rootObj);
    const size = new THREE.Vector3();
    box.getSize(size);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = 2.04 / maxDim;
    rootObj.scale.setScalar(scale);

    const scaledBox = new THREE.Box3().setFromObject(rootObj);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);
    rootObj.position.x -= scaledCenter.x;
    rootObj.position.z -= scaledCenter.z;
    rootObj.position.y += FLOOR_Y - scaledBox.min.y;

    const tracked = [];
    const initialEd = initialEditionRef.current;
    rootObj.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        const partName = child.userData?.partName || child.material?.name || '';
        if (partName === 'SideWings' || partName === 'WingTrim') {
          child.visible = !initialEd.hideWings;
        }
        const srcMat = child.userData?.texSources || child.material;
        if (srcMat) {
          const colorHex = initialEd.colors[partName];
          const physMat = buildPartPhysicalMaterial(
            srcMat,
            partName,
            colorHex,
            aeroUniformRef
          );
          child.material = physMat;
          tracked.push({ mesh: child, partName, material: physMat });
        }
      }
    });

    return {
      normalized: rootObj,
      partRecords: tracked,
    };
  }, [scene, url, aeroUniformRef]);

  useEffect(() => {
    aeroUniformRef.value = edition.aeroShader ? 1.0 : 0.0;
    for (const { mesh, partName, material } of partRecords) {
      if (partName === 'SideWings' || partName === 'WingTrim') {
        mesh.visible = !edition.hideWings;
      }
      const nextHex = edition.colors[partName];
      if (nextHex) {
        material.color.set(nextHex);
      }
    }
    invalidate();
  }, [edition, partRecords, aeroUniformRef, invalidate]);

  useEffect(() => {
    return () => {
      for (const { material } of partRecords) material.dispose();
    };
  }, [partRecords]);

  return <primitive object={normalized} rotation={[0.02, -0.26, 0]} />;
}

class WebGLErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem',
            textAlign: 'center',
            color: '#d4d4d8',
            gap: '0.75rem',
          }}
        >
          <p style={{ margin: 0, fontWeight: 700 }}>3D preview unavailable on this device.</p>
          <img
            src="/images/shoe-3d-volt.jpg"
            alt="Athletic Sneaker"
            style={{ maxHeight: 200, objectFit: 'contain', borderRadius: 12 }}
          />
        </div>
      );
    }
    return this.props.children;
  }
}

export default function Product3DViewer({
  modelUrl = DEFAULT_MODEL_URL,
  accent = '#E5FF00',
  className = '',
  height = '100%',
  showBadge = true,
  badgeLabel = '360° Studio',
  showControls = true,
  deferMount = false,
}) {
  const resolvedUrl =
    !modelUrl || modelUrl.startsWith('/models/sneaker-') ? DEFAULT_MODEL_URL : modelUrl;

  const isHeroModel = resolvedUrl.includes('hero-sneaker.glb');

  const [editionId, setEditionId] = useState(() => resolveDefaultEdition(accent));
  const [autoRotate, setAutoRotate] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [webglOk, setWebglOk] = useState(true);
  const [inView, setInView] = useState(!deferMount);
  const [hasEnteredView, setHasEnteredView] = useState(!deferMount);
  const [pageVisible, setPageVisible] = useState(
    () => typeof document === 'undefined' || document.visibilityState !== 'hidden'
  );

  const containerRef = useRef(null);
  const controlsRef = useRef(null);
  const cameraRef = useRef(null);

  useEffect(() => {
    setWebglOk(isWebGLAvailable());
  }, []);

  useEffect(() => {
    const onVisChange = () => setPageVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setHasEnteredView(true);
      setInView(true);
      return undefined;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setHasEnteredView(true);
      },
      { rootMargin: deferMount ? '320px' : '20px', threshold: 0.01 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [deferMount]);

  const isRenderActive = inView && pageVisible;

  const handleZoom = useCallback((factor) => {
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    if (!controls || !camera) return;

    const offset = camera.position.clone().sub(controls.target);
    const nextLength = THREE.MathUtils.clamp(
      offset.length() * factor,
      MIN_DISTANCE,
      MAX_DISTANCE
    );
    offset.setLength(nextLength);
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }, []);

  const handleResetView = useCallback(() => {
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    if (!controls || !camera) return;

    camera.position.set(...DEFAULT_CAMERA_POS);
    controls.target.set(...DEFAULT_TARGET);
    controls.update();
  }, []);

  const activeEdition = STUDIO_EDITIONS[editionId] || STUDIO_EDITIONS['aero-cyan'];

  const pillBtnStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    padding: '0.32rem 0.65rem',
    borderRadius: 999,
    border: '1px solid rgba(255,255,255,0.14)',
    background: 'rgba(8, 15, 20, 0.72)',
    backdropFilter: 'blur(10px)',
    color: '#f4f4f5',
    fontSize: '0.72rem',
    fontWeight: 700,
    cursor: 'pointer',
    pointerEvents: 'auto',
  };

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        minHeight: 280,
        height,
        background:
          editionId === 'aero-cyan'
            ? 'radial-gradient(ellipse at 52% 40%, #102a36 0%, #091821 48%, #050a0f 100%)'
            : 'radial-gradient(ellipse at 54% 38%, #1f232e 0%, #11131a 56%, #0a0b0f 100%)',
        borderRadius: 24,
        overflow: 'hidden',
        touchAction: 'none',
      }}
    >
      {(showBadge || (showControls && webglOk)) && (
        <div className="viewer-3d__hud">
          <div className="viewer-3d__hud-left">
            {showBadge && (
              <span
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  backdropFilter: 'blur(10px)',
                  color: '#f4f4f5',
                  padding: '0.3rem 0.74rem',
                  borderRadius: 999,
                  fontSize: '0.71rem',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  border: '1px solid rgba(255,255,255,0.14)',
                  pointerEvents: 'none',
                }}
              >
                {badgeLabel}
              </span>
            )}

            {isHeroModel && showControls && webglOk && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.28rem 0.58rem',
                  borderRadius: 999,
                  background: 'rgba(8, 15, 20, 0.72)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  pointerEvents: 'auto',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.34rem' }}>
                  {EDITION_LIST.map((ed) => {
                    const selected = ed.id === editionId;
                    return (
                      <button
                        key={ed.id}
                        type="button"
                        onClick={() => setEditionId(ed.id)}
                        aria-label={`Finish: ${ed.label}`}
                        aria-pressed={selected}
                        title={ed.label}
                        style={{
                          width: 14,
                          height: 14,
                          padding: 0,
                          borderRadius: '50%',
                          background: ed.swatch,
                          border: selected
                            ? '2px solid #ffffff'
                            : '1px solid rgba(255,255,255,0.28)',
                          boxShadow: selected ? '0 0 0 2px rgba(56, 189, 248, 0.4)' : 'none',
                          cursor: 'pointer',
                          transition: 'transform 0.15s ease',
                          transform: selected ? 'scale(1.12)' : 'scale(1)',
                        }}
                      />
                    );
                  })}
                </div>
                <span
                  className="viewer-3d__edition-label"
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 600,
                    color: '#d4d4d8',
                    letterSpacing: '0.02em',
                    paddingLeft: 2,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {activeEdition.label}
                </span>
              </div>
            )}
          </div>

          {showControls && webglOk && (
            <div className="viewer-3d__hud-controls">
              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                aria-label={autoRotate ? 'Pause rotation' : 'Resume rotation'}
                aria-pressed={autoRotate}
                title={autoRotate ? 'Pause auto-rotation' : 'Resume auto-rotation'}
                style={{
                  ...pillBtnStyle,
                  background: autoRotate ? 'rgba(56, 189, 248, 0.16)' : pillBtnStyle.background,
                  borderColor: autoRotate ? 'rgba(56, 189, 248, 0.45)' : pillBtnStyle.border,
                  color: autoRotate ? '#7dd3fc' : '#f4f4f5',
                }}
              >
                {autoRotate ? <Pause size={12} /> : <RotateCw size={12} />}
                <span className="viewer-3d__btn-label">Rotate</span>
              </button>

              <button
                type="button"
                onClick={() => handleZoom(0.84)}
                aria-label="Zoom in"
                title="Zoom in"
                style={pillBtnStyle}
              >
                <ZoomIn size={13} />
              </button>

              <button
                type="button"
                onClick={() => handleZoom(1.2)}
                aria-label="Zoom out"
                title="Zoom out"
                style={pillBtnStyle}
              >
                <ZoomOut size={13} />
              </button>

              <button
                type="button"
                onClick={handleResetView}
                aria-label="Reset camera view"
                title="Reset view"
                style={pillBtnStyle}
              >
                <RotateCcw size={12} />
                <span className="viewer-3d__btn-label">Reset View</span>
              </button>
            </div>
          )}
        </div>
      )}

      <WebGLErrorBoundary>
        {!webglOk ? (
          <div
            style={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '2rem',
              color: '#d4d4d8',
            }}
          >
            <img
              src="/images/shoe-3d-volt.jpg"
              alt="Athletic Sneaker"
              style={{ maxHeight: 220, objectFit: 'contain' }}
            />
          </div>
        ) : !hasEnteredView ? (
          <Loader label="Loading 3D Sneaker" />
        ) : (
          <Suspense fallback={<Loader label="Loading 3D Sneaker" />}>
            <Canvas
              frameloop={isRenderActive ? 'always' : 'demand'}
              shadows
              dpr={[1, 1.5]}
              gl={{
                antialias: true,
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.08,
              }}
              camera={{ position: DEFAULT_CAMERA_POS, fov: 32 }}
              onCreated={({ camera }) => {
                cameraRef.current = camera;
              }}
            >
              <fog attach="fog" args={['#061017', 4.6, 9.2]} />

              {/* Three-point commercial studio key, fill, and crisp rim lighting */}
              <ambientLight intensity={0.22} />
              <directionalLight
                position={[3.6, 5.4, 4.2]}
                intensity={1.95}
                color="#fffcf7"
                castShadow
                shadow-mapSize={[512, 512]}
                shadow-bias={-0.0003}
              />
              <directionalLight
                position={[-4.2, 2.2, 3.2]}
                intensity={0.62}
                color="#bae6fd"
              />
              <directionalLight
                position={[-2.4, 3.4, -4.6]}
                intensity={1.4}
                color="#f8fafc"
              />

              <GLBSneaker url={resolvedUrl} editionId={editionId} />
              <StudioTurntablePlinth />
              {editionId === 'aero-cyan' && <StudioBokeh />}

              <ContactShadows
                position={[0, FLOOR_Y + 0.002, 0]}
                opacity={0.84}
                scale={3.4}
                blur={1.65}
                far={1.15}
                frames={1}
                resolution={256}
                color="#000000"
              />

              {/* High-contrast commercial softbox & rim strip HDR reflections */}
              <Environment resolution={256} frames={1}>
                <Lightformer
                  intensity={4.2}
                  rotation-x={Math.PI / 2}
                  position={[0, 5.0, 0.5]}
                  scale={[8.5, 3.5, 1]}
                  color="#ffffff"
                />
                <Lightformer
                  intensity={5.0}
                  position={[-2.2, 2.6, -4.8]}
                  scale={[7.5, 2.2, 1]}
                  color="#e0f2fe"
                />
                <Lightformer
                  intensity={3.0}
                  rotation-y={-Math.PI / 2}
                  position={[5.0, 2.4, 1.8]}
                  scale={[5.5, 2.8, 1]}
                  color="#fffcf7"
                />
                <Lightformer
                  intensity={1.5}
                  rotation-y={Math.PI / 2}
                  position={[-5.0, 1.4, 2.2]}
                  scale={[5.5, 2.5, 1]}
                  color="#bae6fd"
                />
                <Lightformer
                  intensity={0.75}
                  rotation-x={-Math.PI / 2}
                  position={[0, -2.5, 0]}
                  scale={[6, 6, 1]}
                  color="#7dd3fc"
                />
              </Environment>

              <OrbitControls
                ref={controlsRef}
                makeDefault
                target={DEFAULT_TARGET}
                enableRotate
                enableZoom
                enablePan={false}
                enableDamping
                dampingFactor={0.06}
                rotateSpeed={0.78}
                zoomSpeed={0.85}
                minDistance={MIN_DISTANCE}
                maxDistance={MAX_DISTANCE}
                minPolarAngle={0.08}
                maxPolarAngle={Math.PI / 2 + 0.06}
                autoRotate={autoRotate && !isDragging && isRenderActive}
                autoRotateSpeed={1.1}
                onStart={() => setIsDragging(true)}
                onEnd={() => setIsDragging(false)}
              />
            </Canvas>
          </Suspense>
        )}
      </WebGLErrorBoundary>
    </div>
  );
}
