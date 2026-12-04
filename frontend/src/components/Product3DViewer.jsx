import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import {
  OrbitControls,
  Environment,
  Lightformer,
  ContactShadows,
  MeshReflectorMaterial,
  useGLTF,
} from '@react-three/drei';
import { RotateCw, Pause, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import Loader from './Loader';

const DEFAULT_MODEL_URL = '/models/hero-sneaker.glb';
const DEFAULT_CAMERA_POS = [1.55, 0.48, 1.78];
const MIN_DISTANCE = 1.35;
const MAX_DISTANCE = 4.0;
const FLOOR_Y = -0.44;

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

/**
 * Refine the hero GLB baseColorTexture into realistic matte black knit mesh,
 * natural EVA foam midsole, and subtle textured neon-lime accents.
 */
function createStudioBaseTexture(sourceTex, accentHex) {
  const image = sourceTex?.image;
  if (!image) return sourceTex;

  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0);

  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;
  const accentColor = new THREE.Color(accentHex);
  const ar = Math.round(accentColor.r * 235);
  const ag = Math.round(accentColor.g * 235);
  const ab = Math.round(accentColor.b * 235);

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    if (r < 24 && b > 58 && b - g >= 16 && b - r >= 40) {
      // Subtle textured neon-lime accents preserving stitch/edge shading
      const tone = 0.55 + Math.min(0.45, (b - 55) / 140);
      data[i] = Math.round(ar * tone);
      data[i + 1] = Math.round(ag * tone);
      data[i + 2] = Math.round(ab * tone);
    } else if (b > r + 14 && b > g + 6) {
      // Knitted mesh fabric -> deep matte black retaining individual fiber/hole contrast
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const fiber = Math.max(16, Math.min(84, Math.round(lum * 0.44)));
      data[i] = fiber;
      data[i + 1] = fiber;
      data[i + 2] = fiber + 2;
    } else if (r > 195 && g > 195 && b > 195) {
      // Midsole foam -> prevent flat white blowout, preserve natural foam tone
      const grain = ((i * 13) % 7) - 3;
      data[i] = Math.min(238, Math.max(180, Math.round(r * 0.93) + grain));
      data[i + 1] = Math.min(238, Math.max(180, Math.round(g * 0.93) + grain));
      data[i + 2] = Math.min(235, Math.max(178, Math.round(b * 0.91) + grain));
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const nextTex = new THREE.CanvasTexture(canvas);
  nextTex.flipY = sourceTex.flipY;
  nextTex.colorSpace = sourceTex.colorSpace;
  nextTex.wrapS = sourceTex.wrapS;
  nextTex.wrapT = sourceTex.wrapT;
  nextTex.anisotropy = 16;
  nextTex.needsUpdate = true;
  return nextTex;
}

/**
 * Upgrade a GLB material into a physically accurate MeshPhysicalMaterial
 * with fabric sheen, crisp normal detail, and calibrated roughness/AO.
 */
function buildPhysicalSneakerMaterial(srcMat, isHeroModel, accent) {
  const baseMap =
    isHeroModel && srcMat.map ? createStudioBaseTexture(srcMat.map, accent) : srcMat.map;

  if (srcMat.normalMap) {
    srcMat.normalMap.anisotropy = 16;
  }
  if (srcMat.roughnessMap) {
    srcMat.roughnessMap.anisotropy = 16;
  }

  return new THREE.MeshPhysicalMaterial({
    map: baseMap || null,
    normalMap: srcMat.normalMap || null,
    normalScale: new THREE.Vector2(1.55, 1.55),
    roughnessMap: srcMat.roughnessMap || null,
    metalnessMap: srcMat.metalnessMap || null,
    aoMap: srcMat.aoMap || srcMat.roughnessMap || null,
    aoMapIntensity: 1.35,
    roughness: 0.95,
    metalness: 0.12,
    envMapIntensity: 0.58,
    sheen: 0.55,
    sheenRoughness: 0.82,
    sheenColor: new THREE.Color('#272a33'),
    ior: 1.45,
  });
}

/**
 * Load, normalize scale, ground on the studio floor, and apply physical PBR materials.
 */
function GLBSneaker({ url, accent }) {
  const { scene } = useGLTF(url);

  const normalized = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = 2.12 / maxDim;
    clone.scale.setScalar(scale);

    const scaledBox = new THREE.Box3().setFromObject(clone);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);
    clone.position.x -= scaledCenter.x;
    clone.position.z -= scaledCenter.z;
    // Ground the outsole flush on the studio floor
    clone.position.y += FLOOR_Y - scaledBox.min.y;

    const isHeroModel = url.includes('hero-sneaker.glb');

    clone.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
          child.material = buildPhysicalSneakerMaterial(child.material, isHeroModel, accent);
        }
      }
    });

    return clone;
  }, [scene, url, accent]);

  return <primitive object={normalized} rotation={[0, -0.32, 0]} />;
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
  badgeLabel = '360° View',
  showControls = true,
}) {
  const resolvedUrl =
    !modelUrl || modelUrl.startsWith('/models/sneaker-') ? DEFAULT_MODEL_URL : modelUrl;

  const [autoRotate, setAutoRotate] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [webglOk, setWebglOk] = useState(true);

  const controlsRef = useRef(null);
  const cameraRef = useRef(null);

  useEffect(() => {
    setWebglOk(isWebGLAvailable());
  }, []);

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
    controls.target.set(0, 0, 0);
    controls.update();
  }, []);

  const pillBtnStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    padding: '0.32rem 0.65rem',
    borderRadius: 999,
    border: '1px solid rgba(255,255,255,0.16)',
    background: 'rgba(15, 16, 20, 0.72)',
    backdropFilter: 'blur(8px)',
    color: '#f4f4f5',
    fontSize: '0.72rem',
    fontWeight: 700,
    cursor: 'pointer',
    pointerEvents: 'auto',
  };

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        minHeight: 280,
        height,
        background:
          'radial-gradient(circle at 50% 42%, #1e212b 0%, #12141b 60%, #0b0c10 100%)',
        borderRadius: 24,
        overflow: 'hidden',
        touchAction: 'none',
      }}
    >
      {showBadge && (
        <span
          style={{
            position: 'absolute',
            top: 14,
            left: 14,
            zIndex: 3,
            background: 'rgba(255,255,255,0.1)',
            backdropFilter: 'blur(8px)',
            color: '#f4f4f5',
            padding: '0.3rem 0.72rem',
            borderRadius: 999,
            fontSize: '0.72rem',
            fontWeight: 700,
            letterSpacing: '0.04em',
            border: '1px solid rgba(255,255,255,0.14)',
            pointerEvents: 'none',
          }}
        >
          {badgeLabel}
        </span>
      )}

      {showControls && webglOk && (
        <div
          style={{
            position: 'absolute',
            top: 14,
            right: 14,
            zIndex: 4,
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            flexWrap: 'wrap',
            justifyContent: 'flex-end',
            pointerEvents: 'none',
          }}
        >
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            aria-label={autoRotate ? 'Pause rotation' : 'Resume rotation'}
            title={autoRotate ? 'Pause auto-rotation' : 'Resume auto-rotation'}
            style={{
              ...pillBtnStyle,
              background: autoRotate ? 'rgba(229, 255, 0, 0.16)' : pillBtnStyle.background,
              borderColor: autoRotate ? 'rgba(229, 255, 0, 0.45)' : pillBtnStyle.border,
              color: autoRotate ? accent : '#f4f4f5',
            }}
          >
            {autoRotate ? <Pause size={12} /> : <RotateCw size={12} />}
            <span>Rotate</span>
          </button>

          <button
            type="button"
            onClick={() => handleZoom(0.82)}
            aria-label="Zoom in"
            title="Zoom in"
            style={pillBtnStyle}
          >
            <ZoomIn size={13} />
          </button>

          <button
            type="button"
            onClick={() => handleZoom(1.22)}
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
            <span>Reset View</span>
          </button>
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
        ) : (
          <Suspense fallback={<Loader label="Loading 3D Sneaker" />}>
            <Canvas
              shadows
              dpr={[1, 2]}
              gl={{
                antialias: true,
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 0.98,
              }}
              camera={{ position: DEFAULT_CAMERA_POS, fov: 35 }}
              onCreated={({ camera }) => {
                cameraRef.current = camera;
              }}
            >
              {/* Calibrated three-point commercial photography lighting */}
              <ambientLight intensity={0.22} />
              <directionalLight
                position={[3.5, 5.5, 4.0]}
                intensity={1.75}
                color="#fffcf5"
                castShadow
                shadow-mapSize={[2048, 2048]}
                shadow-bias={-0.0004}
              />
              <directionalLight
                position={[-4.0, 2.4, 3.0]}
                intensity={0.48}
                color="#dbe7ff"
              />
              <directionalLight
                position={[-2.2, 3.2, -4.5]}
                intensity={1.05}
                color="#f8fafc"
              />

              <GLBSneaker url={resolvedUrl} accent={accent} />

              {/* Soft studio floor reflection (FrontSide only so underside sole stays visible) */}
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y - 0.004, 0]}>
                <circleGeometry args={[2.6, 64]} />
                <MeshReflectorMaterial
                  blur={[300, 90]}
                  resolution={512}
                  mixBlur={1}
                  mixStrength={12}
                  roughness={0.82}
                  depthScale={1}
                  minDepthThreshold={0.4}
                  maxDepthThreshold={1.4}
                  color="#0d0e13"
                  metalness={0.2}
                  mirror={0.22}
                />
              </mesh>

              <ContactShadows
                position={[0, FLOOR_Y + 0.002, 0]}
                opacity={0.72}
                scale={4.5}
                blur={2.1}
                far={1.8}
              />

              {/* Neutral commercial softbox reflections (no artificial colored glow) */}
              <Environment resolution={256} frames={1}>
                <Lightformer
                  intensity={1.9}
                  rotation-x={Math.PI / 2}
                  position={[0, 4.5, 0]}
                  scale={[7, 4, 1]}
                  color="#ffffff"
                />
                <Lightformer
                  intensity={0.85}
                  rotation-y={Math.PI / 2}
                  position={[-5, 1.5, 0]}
                  scale={[5, 2.5, 1]}
                  color="#e2e8f0"
                />
                <Lightformer
                  intensity={1.2}
                  rotation-y={-Math.PI / 2}
                  position={[5, 2, 0]}
                  scale={[5, 2.5, 1]}
                  color="#f8fafc"
                />
                <Lightformer
                  intensity={0.55}
                  position={[0, 1, 5]}
                  scale={[5, 2.5, 1]}
                  color="#f1f5f9"
                />
              </Environment>

              <OrbitControls
                ref={controlsRef}
                makeDefault
                enableRotate
                enableZoom
                enablePan={false}
                enableDamping
                dampingFactor={0.06}
                rotateSpeed={0.8}
                zoomSpeed={0.85}
                minDistance={MIN_DISTANCE}
                maxDistance={MAX_DISTANCE}
                minPolarAngle={0.05}
                maxPolarAngle={Math.PI - 0.05}
                autoRotate={autoRotate && !isDragging}
                autoRotateSpeed={1.2}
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
