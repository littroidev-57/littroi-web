import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

class StageErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

/**
 * Shared champagne gold & obsidian glass PBR materials
 */
function useEditorialMaterials() {
  return useMemo(() => {
    const gold = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#FFFFFF"),
      roughness: 0.24,
      metalness: 0.85,
    });
    const brushedStone = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#00302B"),
      roughness: 0.45,
      metalness: 0.35,
    });
    const obsidianGlass = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#000A0A"),
      roughness: 0.16,
      metalness: 0.2,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    const wireGold = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#FFFFFF"),
      wireframe: true,
      transparent: true,
      opacity: 0.32,
    });
    return { gold, brushedStone, obsidianGlass, wireGold };
  }, []);
}

/**
 * 01 — Podcast Editing: Studio Condenser Microphone + Acoustic Orbit Rings
 */
function PodcastArtifact({ mats }) {
  const ring1Ref = useRef();
  const ring2Ref = useRef();

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z = t * 0.45;
      ring1Ref.current.scale.setScalar(1 + Math.sin(t * 2.2) * 0.04);
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z = -t * 0.32;
      ring2Ref.current.scale.setScalar(1 + Math.cos(t * 1.8) * 0.05);
    }
  });

  return (
    <group position={[0, -0.05, 0]}>
      {/* Mic Base */}
      <mesh position={[0, -1.15, 0]} material={mats.brushedStone}>
        <cylinderGeometry args={[0.52, 0.62, 0.14, 32]} />
      </mesh>
      <mesh position={[0, -0.82, 0]} material={mats.gold}>
        <cylinderGeometry args={[0.06, 0.08, 0.56, 20]} />
      </mesh>
      {/* U-Mount Yoke */}
      <mesh position={[0, -0.22, 0]} rotation={[0, 0, Math.PI]} material={mats.gold}>
        <torusGeometry args={[0.56, 0.038, 16, 48, Math.PI]} />
      </mesh>
      {/* Mic Body */}
      <mesh position={[0, -0.1, 0]} material={mats.obsidianGlass}>
        <cylinderGeometry args={[0.32, 0.3, 0.72, 32]} />
      </mesh>
      {/* Gold Collar Ring */}
      <mesh position={[0, 0.28, 0]} material={mats.gold}>
        <cylinderGeometry args={[0.34, 0.34, 0.08, 32]} />
      </mesh>
      {/* Mesh Capsule Grille */}
      <mesh position={[0, 0.56, 0]} material={mats.gold}>
        <sphereGeometry args={[0.32, 24, 24]} />
      </mesh>
      <mesh position={[0, 0.56, 0]} material={mats.wireGold}>
        <sphereGeometry args={[0.345, 14, 14]} />
      </mesh>
      {/* Orbiting Acoustic Waves */}
      <mesh ref={ring1Ref} position={[0, 0.35, 0]} rotation={[Math.PI / 2.6, 0.3, 0]} material={mats.gold}>
        <torusGeometry args={[0.92, 0.015, 12, 64]} />
      </mesh>
      <mesh ref={ring2Ref} position={[0, 0.35, 0]} rotation={[Math.PI / 2.2, -0.45, 0]} material={mats.wireGold}>
        <torusGeometry args={[1.18, 0.018, 12, 64]} />
      </mesh>
    </group>
  );
}

/**
 * 02 — Short Form Content: Vertical 9:16 Glass Frame + Kinetic Gold Play Prism
 */
function ShortFormArtifact({ mats }) {
  const playRef = useRef();
  useFrame((state) => {
    if (playRef.current) {
      playRef.current.position.z = 0.22 + Math.sin(state.clock.elapsedTime * 2.4) * 0.06;
    }
  });
  return (
    <group>
      {/* Outer Gold Trim */}
      <mesh material={mats.gold}>
        <boxGeometry args={[1.22, 2.08, 0.06]} />
      </mesh>
      {/* Inner Obsidian Glass Screen */}
      <mesh position={[0, 0, 0.015]} material={mats.obsidianGlass}>
        <boxGeometry args={[1.12, 1.98, 0.055]} />
      </mesh>
      {/* Floating Gold Play Triangle */}
      <mesh ref={playRef} position={[0.04, 0, 0.22]} rotation={[0, 0, -Math.PI / 2]} material={mats.gold}>
        <coneGeometry args={[0.28, 0.38, 3]} />
      </mesh>
      {/* Accent Halo Ring */}
      <mesh rotation={[0.45, 0.3, 0]} material={mats.wireGold}>
        <torusGeometry args={[1.26, 0.016, 12, 64]} />
      </mesh>
    </group>
  );
}

/**
 * 03 — Long Form YouTube: 16:9 Cinema Frame + Revolving Timeline Rings
 */
function LongFormArtifact({ mats }) {
  return (
    <group>
      <mesh material={mats.gold}>
        <boxGeometry args={[2.16, 1.26, 0.07]} />
      </mesh>
      <mesh position={[0, 0, 0.015]} material={mats.obsidianGlass}>
        <boxGeometry args={[2.04, 1.14, 0.065]} />
      </mesh>
      {/* Timeline Bars */}
      <mesh position={[-0.35, -0.34, 0.08]} material={mats.gold}>
        <boxGeometry args={[1.05, 0.07, 0.04]} />
      </mesh>
      <mesh position={[0.45, -0.34, 0.08]} material={mats.brushedStone}>
        <boxGeometry args={[0.45, 0.07, 0.04]} />
      </mesh>
      {/* Play Gem */}
      <mesh position={[0.05, 0.08, 0.14]} rotation={[0, 0, -Math.PI / 2]} material={mats.gold}>
        <coneGeometry args={[0.22, 0.3, 3]} />
      </mesh>
      <mesh rotation={[Math.PI / 2.4, 0.2, 0]} material={mats.wireGold}>
        <torusGeometry args={[1.38, 0.015, 12, 72]} />
      </mesh>
    </group>
  );
}

/**
 * 04 — SaaS & Product Video: Layered Floating Isometric UI Planes
 */
function SaasArtifact({ mats }) {
  const layer1 = useRef();
  const layer2 = useRef();
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (layer1.current) layer1.current.position.z = -0.24 + Math.sin(t * 1.6) * 0.05;
    if (layer2.current) layer2.current.position.z = 0.26 - Math.sin(t * 1.6) * 0.05;
  });
  return (
    <group rotation={[0.22, -0.35, 0.08]}>
      <mesh ref={layer1} position={[0, 0, -0.24]} material={mats.brushedStone}>
        <boxGeometry args={[1.65, 1.05, 0.05]} />
      </mesh>
      <mesh position={[0, 0, 0]} material={mats.obsidianGlass}>
        <boxGeometry args={[1.55, 0.96, 0.06]} />
      </mesh>
      <mesh ref={layer2} position={[0.25, 0.16, 0.26]} material={mats.gold}>
        <boxGeometry args={[0.85, 0.52, 0.05]} />
      </mesh>
      <mesh position={[-0.36, -0.2, 0.28]} material={mats.gold}>
        <sphereGeometry args={[0.16, 24, 24]} />
      </mesh>
    </group>
  );
}

/**
 * 05 — Motion Graphics & 3D: Sculpted Gold Torus-Knot + Orbiting Octahedra
 */
function MotionArtifact({ mats }) {
  return (
    <group>
      <mesh material={mats.gold}>
        <torusKnotGeometry args={[0.64, 0.19, 128, 24]} />
      </mesh>
      <mesh material={mats.wireGold}>
        <icosahedronGeometry args={[1.25, 1]} />
      </mesh>
    </group>
  );
}

/**
 * 06 — Thumbnail Creation: Golden Camera Aperture / Lens Blades
 */
function ThumbnailArtifact({ mats }) {
  const blades = [0, 1, 2, 3, 4, 5];
  return (
    <group>
      <mesh material={mats.brushedStone}>
        <torusGeometry args={[0.92, 0.08, 20, 64]} />
      </mesh>
      <mesh position={[0, 0, 0.06]} material={mats.gold}>
        <torusGeometry args={[0.78, 0.025, 16, 64]} />
      </mesh>
      {blades.map((b) => {
        const angle = (b / 6) * Math.PI * 2;
        return (
          <mesh
            key={b}
            position={[Math.cos(angle) * 0.45, Math.sin(angle) * 0.45, 0.02]}
            rotation={[0, 0, angle + 0.45]}
            material={b % 2 === 0 ? mats.obsidianGlass : mats.gold}
          >
            <boxGeometry args={[0.55, 0.24, 0.04]} />
          </mesh>
        );
      })}
      <mesh position={[0, 0, 0.12]} material={mats.gold}>
        <octahedronGeometry args={[0.22, 0]} />
      </mesh>
    </group>
  );
}

/**
 * 07 — Static Creatives & Carousels: Fanned Editorial Card Stack
 */
function CarouselArtifact({ mats }) {
  const cards = [-1, 0, 1];
  return (
    <group>
      {cards.map((offset) => (
        <group
          key={offset}
          position={[offset * 0.34, Math.abs(offset) * -0.06, offset * 0.18]}
          rotation={[0, offset * -0.18, offset * -0.12]}
        >
          <mesh material={offset === 0 ? mats.gold : mats.brushedStone}>
            <boxGeometry args={[1.05, 1.38, 0.04]} />
          </mesh>
          <mesh position={[0, 0, 0.015]} material={mats.obsidianGlass}>
            <boxGeometry args={[0.96, 1.29, 0.045]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * 08 — Brand Identity Development: Faceted Gold Monolith & Architectural Plinth
 */
function BrandArtifact({ mats }) {
  return (
    <group position={[0, -0.05, 0]}>
      <mesh position={[0, 0.15, 0]} material={mats.gold}>
        <octahedronGeometry args={[0.78, 0]} />
      </mesh>
      <mesh position={[0, 0.15, 0]} material={mats.wireGold}>
        <octahedronGeometry args={[0.98, 0]} />
      </mesh>
      <mesh position={[0, -0.95, 0]} material={mats.brushedStone}>
        <boxGeometry args={[1.15, 0.22, 1.15]} />
      </mesh>
      <mesh position={[0, -0.78, 0]} material={mats.gold}>
        <boxGeometry args={[0.88, 0.08, 0.88]} />
      </mesh>
    </group>
  );
}

function ActiveArtifactRig({ activeIndex }) {
  const groupRef = useRef();
  const prevIndexRef = useRef(activeIndex);
  const spinBurstRef = useRef(0);
  const mats = useEditorialMaterials();

  // Deterministic floating golden motes
  const dustPositions = useMemo(() => {
    const count = 90;
    const arr = new Float32Array(count * 3);
    let seed = 909;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (rand() - 0.5) * 5.2;
      arr[i * 3 + 1] = (rand() - 0.5) * 4.2;
      arr[i * 3 + 2] = (rand() - 0.5) * 3.0;
    }
    return arr;
  }, []);

  useEffect(() => {
    if (prevIndexRef.current !== activeIndex) {
      prevIndexRef.current = activeIndex;
      spinBurstRef.current = Math.PI * 0.9;
    }
  }, [activeIndex]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;

    // Decay spin burst smoothly when switching services
    spinBurstRef.current = THREE.MathUtils.lerp(spinBurstRef.current, 0, Math.min(1, delta * 5.5));

    // Gentle orbital float + mouse tilt parallax
    const targetRotY = t * 0.36 + state.pointer.x * 0.45 + spinBurstRef.current;
    const targetRotX = state.pointer.y * -0.28 + Math.sin(t * 0.8) * 0.06;

    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      targetRotY,
      Math.min(1, delta * 6)
    );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      targetRotX,
      Math.min(1, delta * 6)
    );
    groupRef.current.position.y = Math.sin(t * 1.3) * 0.07;

    // Pop-in scale bounce on switch
    const targetScale = 1 - Math.min(0.28, spinBurstRef.current * 0.1);
    groupRef.current.scale.setScalar(
      THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, Math.min(1, delta * 8))
    );
  });

  const renderArtifact = () => {
    switch (activeIndex) {
      case 0:
        return <PodcastArtifact mats={mats} />;
      case 1:
        return <ShortFormArtifact mats={mats} />;
      case 2:
        return <LongFormArtifact mats={mats} />;
      case 3:
        return <SaasArtifact mats={mats} />;
      case 4:
        return <MotionArtifact mats={mats} />;
      case 5:
        return <ThumbnailArtifact mats={mats} />;
      case 6:
        return <CarouselArtifact mats={mats} />;
      case 7:
      default:
        return <BrandArtifact mats={mats} />;
    }
  };

  return (
    <>
      <color attach="background" args={["#000A0A"]} />
      <ambientLight intensity={0.45} color="#FFFFFF" />
      <spotLight position={[3.5, 4.5, 4.5]} intensity={52} angle={0.55} penumbra={0.85} color="#FFFFFF" />
      <pointLight position={[-3.2, -1.8, 2.5]} intensity={18} color="#00554B" />
      <pointLight position={[0, 2.5, -3]} intensity={24} color="#00554B" />

      <points>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={dustPositions.length / 3}
            array={dustPositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#FFFFFF"
          size={0.03}
          transparent
          opacity={0.5}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <group ref={groupRef}>{renderArtifact()}</group>
    </>
  );
}

function StaticStageFallback({ serviceNum }) {
  return (
    <div className="w-full h-full bg-[#000A0A] flex items-center justify-center relative overflow-hidden">
      <div
        className="w-48 h-48 rounded-full blur-[70px] opacity-35"
        style={{ background: "radial-gradient(circle, #00554B 0%, transparent 70%)" }}
      />
      <span className="absolute font-inria text-6xl text-white/35 font-normal">
        {serviceNum}
      </span>
    </div>
  );
}

export function ServicesStage3D({ activeIndex, serviceNum }) {
  const containerRef = useRef(null);
  const [inView, setInView] = useState(true);
  const [webglReady] = useState(() => {
    if (typeof document === "undefined") return true;
    try {
      const c = document.createElement("canvas");
      return Boolean(c.getContext("webgl") || c.getContext("experimental-webgl"));
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="w-full h-full relative">
      {!webglReady ? (
        <StaticStageFallback serviceNum={serviceNum} />
      ) : (
        <StageErrorBoundary fallback={<StaticStageFallback serviceNum={serviceNum} />}>
          <Canvas
            frameloop={inView ? "always" : "demand"}
            dpr={[1, 2]}
            camera={{ position: [0, 0.1, 4.1], fov: 38 }}
            gl={{
              antialias: true,
              powerPreference: "high-performance",
              toneMapping: THREE.ACESFilmicToneMapping,
            }}
            className="w-full h-full block"
          >
            <Suspense fallback={null}>
              <ActiveArtifactRig activeIndex={activeIndex} />
            </Suspense>
          </Canvas>
        </StageErrorBoundary>
      )}
    </div>
  );
}
