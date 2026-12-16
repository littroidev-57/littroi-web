import React, { Component, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

const RING_RADIUS = 4.4;
const PORTRAIT = { w: 1.08, h: 1.92 };
const LANDSCAPE = { w: 2.2, h: 1.24 };

// Plane bent onto the ring's cylinder, centred on its own origin so three.js depth-sorts each card correctly
function bentPlane(w, h, zOffset = 0) {
  const geo = new THREE.PlaneGeometry(w, h, 32, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const phi = pos.getX(i) / RING_RADIUS;
    pos.setXYZ(
      i,
      RING_RADIUS * Math.sin(phi),
      pos.getY(i),
      RING_RADIUS * Math.cos(phi) - RING_RADIUS + zOffset
    );
  }
  geo.computeVertexNormals();
  return geo;
}

function radialTexture(stops, size) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([offset, color]) => g.addColorStop(offset, color));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function useDotTexture() {
  return useMemo(
    () =>
      radialTexture(
        [
          [0, "rgba(255,255,255,1)"],
          [0.35, "rgba(255,255,255,0.55)"],
          [1, "rgba(255,255,255,0)"],
        ],
        64
      ),
    []
  );
}

function seededRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function ReelCard({ item, angle, fit, geos, ringRotRef, hoveredRef, index, onSelect, reduced }) {
  const groupRef = useRef(null);
  const cardMatRef = useRef(null);
  const frameMatRef = useRef(null);
  const loadedRef = useRef(false);
  const fadeRef = useRef(0);
  const scaleRef = useRef(fit);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    let cancelled = false;
    let loaded = null;
    new THREE.TextureLoader().load(item.thumb, (tex) => {
      if (cancelled) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      // hqdefault thumbnails are 4:3 with black bars around the real frame: crop them off
      if (item.portrait) {
        tex.repeat.set(0.42, 1);
        tex.offset.set(0.29, 0);
      } else {
        tex.repeat.set(1, 0.75);
        tex.offset.set(0, 0.125);
      }
      loaded = tex;
      const mat = cardMatRef.current;
      if (mat) {
        mat.map = tex;
        mat.color.set("#ffffff");
        mat.needsUpdate = true;
      }
      loadedRef.current = true;
      invalidate();
    });
    return () => {
      cancelled = true;
      if (loaded) loaded.dispose();
    };
  }, [item.thumb, item.portrait, invalidate]);

  useFrame((_, dt) => {
    const group = groupRef.current;
    const cardMat = cardMatRef.current;
    const frameMat = frameMatRef.current;
    if (!group || !cardMat || !frameMat) return;

    const k = reduced ? 1 : 1 - Math.exp(-dt * 6);
    const hovered = hoveredRef.current === index;
    // 1 when the card faces the camera, -1 at the back of the ring
    const facing = Math.cos(angle + ringRotRef.current);
    const vis = THREE.MathUtils.smoothstep(facing, -0.35, 0.85);

    fadeRef.current += ((loadedRef.current ? 1 : 0.3) - fadeRef.current) * k;
    cardMat.opacity = fadeRef.current * (0.25 + 0.75 * vis);
    frameMat.opacity = 0.04 + 0.05 * (1 - vis) + (hovered ? 0.55 : 0);

    scaleRef.current += ((hovered ? fit * 1.08 : fit) - scaleRef.current) * k;
    group.scale.setScalar(scaleRef.current);
  });

  const portrait = item.portrait;
  return (
    <group
      ref={groupRef}
      position={[RING_RADIUS * Math.sin(angle), 0, RING_RADIUS * Math.cos(angle)]}
      rotation={[0, angle, 0]}
    >
      <mesh geometry={portrait ? geos.portraitFrame : geos.landscapeFrame}>
        <meshBasicMaterial
          ref={frameMatRef}
          color="#ffffff"
          transparent
          opacity={0}
          side={THREE.DoubleSide}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh
        geometry={portrait ? geos.portrait : geos.landscape}
        onPointerOver={(e) => {
          e.stopPropagation();
          hoveredRef.current = index;
          document.body.style.cursor = "pointer";
          invalidate();
        }}
        onPointerOut={() => {
          if (hoveredRef.current === index) hoveredRef.current = -1;
          document.body.style.cursor = "";
          invalidate();
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect?.(item);
        }}
      >
        <meshBasicMaterial ref={cardMatRef} color="#0b3a34" transparent opacity={0} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Reel({ items, onSelect, progress, reduced }) {
  const ringRef = useRef(null);
  const tiltRef = useRef(null);
  const ringRotRef = useRef(0);
  const hoveredRef = useRef(-1);
  const speedRef = useRef(reduced ? 0 : 0.085);

  const geos = useMemo(
    () => ({
      portrait: bentPlane(PORTRAIT.w, PORTRAIT.h),
      portraitFrame: bentPlane(PORTRAIT.w + 0.06, PORTRAIT.h + 0.06, -0.02),
      landscape: bentPlane(LANDSCAPE.w, LANDSCAPE.h),
      landscapeFrame: bentPlane(LANDSCAPE.w + 0.06, LANDSCAPE.h + 0.06, -0.02),
    }),
    []
  );

  // Spread cards around the full circle by arc length; shrink them if they would overlap
  const layout = useMemo(() => {
    const widths = items.map((it) => (it.portrait ? PORTRAIT.w : LANDSCAPE.w));
    const total = widths.reduce((sum, w) => sum + w, 0);
    const circumference = 2 * Math.PI * RING_RADIUS;
    const fit = Math.min(1, circumference / (total + items.length * 0.3));
    const gap = (circumference - total * fit) / Math.max(1, items.length);
    const angles = [];
    let arc = 0;
    for (const w of widths) {
      angles.push((arc + (w * fit) / 2) / RING_RADIUS);
      arc += w * fit + gap;
    }
    return { angles, fit };
  }, [items]);

  useFrame((state, dt) => {
    const p = progress ? progress.get() : 0;
    const target = reduced ? 0 : (hoveredRef.current >= 0 ? 0.015 : 0.085) + p * 0.9;
    speedRef.current += (target - speedRef.current) * (1 - Math.exp(-dt * 2.5));
    ringRotRef.current += speedRef.current * dt;
    if (ringRef.current) ringRef.current.rotation.y = ringRotRef.current;

    if (!reduced && tiltRef.current) {
      const k = 1 - Math.exp(-dt * 2.2);
      const tilt = tiltRef.current.rotation;
      tilt.x += (0.04 - state.pointer.y * 0.06 - tilt.x) * k;
      tilt.z += (-0.035 + state.pointer.x * 0.04 - tilt.z) * k;
    }
  });

  return (
    <group ref={tiltRef} rotation={[0.04, 0, -0.035]}>
      <group ref={ringRef}>
        {items.map((item, i) => (
          <ReelCard
            key={item.reelKey}
            item={item}
            index={i}
            angle={layout.angles[i]}
            fit={layout.fit}
            geos={geos}
            ringRotRef={ringRotRef}
            hoveredRef={hoveredRef}
            onSelect={onSelect}
            reduced={reduced}
          />
        ))}
      </group>
      <Floor reduced={reduced} />
    </group>
  );
}

function Floor({ reduced }) {
  const ticksRef = useRef(null);
  const dot = useDotTexture();
  const glow = useMemo(
    () =>
      radialTexture(
        [
          [0, "rgba(0,85,75,0.85)"],
          [0.4, "rgba(0,48,43,0.35)"],
          [1, "rgba(0,10,10,0)"],
        ],
        256
      ),
    []
  );

  const circle = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 180; i++) {
      const a = (i / 180) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * (RING_RADIUS + 0.5), 0, Math.sin(a) * (RING_RADIUS + 0.5)));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, []);

  const ticks = useMemo(() => {
    const n = 90;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      arr[i * 3] = Math.cos(a) * (RING_RADIUS + 0.95);
      arr[i * 3 + 2] = Math.sin(a) * (RING_RADIUS + 0.95);
    }
    return arr;
  }, []);

  useFrame((_, dt) => {
    if (!reduced && ticksRef.current) ticksRef.current.rotation.y -= dt * 0.03;
  });

  return (
    <group position={[0, -1.45, 0]}>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.01}>
        <planeGeometry args={[18, 18]} />
        <meshBasicMaterial
          map={glow}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <line geometry={circle}>
        <lineBasicMaterial color="#ffffff" transparent opacity={0.22} toneMapped={false} />
      </line>
      <points ref={ticksRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[ticks, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={dot}
          size={0.09}
          sizeAttenuation
          transparent
          opacity={0.6}
          depthWrite={false}
          toneMapped={false}
        />
      </points>
    </group>
  );
}

function Dust({ count, reduced }) {
  const ref = useRef(null);
  const dot = useDotTexture();
  const positions = useMemo(() => {
    const rand = seededRandom(7);
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (rand() - 0.5) * 26;
      arr[i * 3 + 1] = (rand() - 0.3) * 12;
      arr[i * 3 + 2] = (rand() - 0.5) * 22;
    }
    return arr;
  }, [count]);

  useFrame((_, dt) => {
    if (!reduced && ref.current) ref.current.rotation.y += dt * 0.012;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={dot}
        size={0.07}
        sizeAttenuation
        transparent
        opacity={0.5}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}

// Keeps the ring in the lower half of the frame (headline sits above it), with mouse parallax and a scroll dolly
function CameraRig({ progress, reduced }) {
  const look = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, dt) => {
    const { camera, size } = state;
    const narrow = size.width / Math.max(1, size.height) < 0.85;
    const fov = narrow ? 52 : 40;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const p = progress ? progress.get() : 0;
    const px = reduced ? 0 : state.pointer.x;
    const py = reduced ? 0 : state.pointer.y;
    const k = reduced ? 1 : 1 - Math.exp(-dt * 2.4);

    camera.position.x += (px * 0.8 - camera.position.x) * k;
    camera.position.y += ((narrow ? 3.3 : 2.6) + py * 0.3 - p * 1.6 - camera.position.y) * k;
    camera.position.z += ((narrow ? 15.5 : 12.8) - p * 2.5 - camera.position.z) * k;
    look.set(0, (narrow ? 2.5 : 1.6) - p * 0.4, 0);
    camera.lookAt(look);
  });

  return null;
}

export function WorkReelScene({ items, onSelect, progress, active = true, reduced = false }) {
  useEffect(() => () => {
    document.body.style.cursor = "";
  }, []);

  if (!items.length) return null;

  return (
    <SceneErrorBoundary>
      <Canvas
        flat
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        camera={{ position: [0, 2.6, 12.8], fov: 40, near: 0.1, far: 60 }}
        frameloop={!active ? "never" : reduced ? "demand" : "always"}
        style={{ background: "transparent" }}
      >
        <CameraRig progress={progress} reduced={reduced} />
        <Reel items={items} onSelect={onSelect} progress={progress} reduced={reduced} />
        <Dust count={240} reduced={reduced} />
      </Canvas>
    </SceneErrorBoundary>
  );
}
