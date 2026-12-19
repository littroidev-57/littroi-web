import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import entranceDoorsImg from "../../assets/immersive/Group 1512.webp";
import chamberImg from "../../assets/immersive/Marble Temple Hero in Radiant Silhouette.webp";
import statueModelUrl from "../../assets/immersive/model (1).glb?url";

/**
 * Act III "video orbit": the clips ride a tilted ring around the statue's pedestal,
 * carried by a stream of golden particles. Front of the ring = larger and brighter,
 * back of the ring = smaller, dimmer and hidden behind the statue.
 * The ring turns with scroll and keeps drifting on its own, so the clips always flow.
 */
// const VIDEO_CLIPS = [
//   { src: clipPodcastA, aspect: 16 / 9, phase: 0 },
//   { src: clipShortForm, aspect: 262 / 466, phase: 1.7 },
//   { src: clipLongForm, aspect: 16 / 9, phase: 3.1 },
//   { src: clipPodcastB, aspect: 16 / 9, phase: 4.4 },
// ];

// rx / yc / panelH are fractions of the visible width / height at the ring centre's depth.
// rz and tilt are world units. Desktop keeps the ring's sides below the centred chapter copy;
// mobile raises it above the bottom text block.
const ORBIT = {
  desktop: { rx: 0.34, yc: -0.23, rz: 1.3, tilt: -0.04, panelH: 0.13 },
  mobile: { rx: 0.37, yc: 0.02, rz: 0.85, tilt: -0.14, panelH: 0.075 },
  zc: 0.1, // same depth as the statue planes
  turns: 1.25, // full turns across the Act III scroll
  spin: 0.12, // idle drift in rad/s, so the ring flows even when scrolling stops
};

const FRAME_MARGIN = 0.18; // glow frame extends this fraction of the panel height past each edge

/**
 * Shared ring state for the panels and the particle stream (pure function of scroll + time,
 * so every piece stays in lock-step without extra plumbing).
 */
function getOrbit(cam, p, time, isMobile, reducedMotion) {
  const L = isMobile ? ORBIT.mobile : ORBIT.desktop;
  const dist = Math.max(0.5, cam.position.z - ORBIT.zc);
  const visH = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * dist;
  const visW = visH * cam.aspect;

  const fadeIn = THREE.MathUtils.smoothstep(p, 0.33, 0.43);
  const fadeOut = 1 - THREE.MathUtils.smoothstep(p, 0.72, 0.78);
  // Spiral out of the statue on entry, disperse outward on exit.
  const spread = 0.45 + 0.55 * fadeIn + (1 - fadeOut) * 0.4;
  const theta0 =
    (p - 0.34) * Math.PI * 2 * ORBIT.turns + (reducedMotion ? 0 : time * ORBIT.spin);

  return {
    rx: L.rx * visW * spread,
    rz: L.rz * spread,
    yc: L.yc * visH - (1 - fadeIn) * 0.5,
    tilt: L.tilt,
    zc: ORBIT.zc,
    panelH: L.panelH * visH,
    theta0,
    fadeIn,
    op: fadeIn * fadeOut,
  };
}

/**
 * Soft round sprite for particles (replaces square GL points).
 */
function createDotTexture() {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255, 255, 255, 1)");
  g.addColorStop(0.25, "rgba(255, 255, 255, 0.75)");
  g.addColorStop(0.6, "rgba(255, 255, 255, 0.18)");
  g.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

/**
 * Generates a soft feathered radial glow texture for the golden threshold seam & god-rays.
 */
function createGlowTexture() {
  const w = 256;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.28, "rgba(255, 255, 255, 0.5)");
  grad.addColorStop(0.65, "rgba(255, 255, 255, 0.12)");
  grad.addColorStop(1, "rgba(0, 10, 10, 0)");

  ctx.save();
  ctx.scale(1, h / w);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, w);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/**
 * Rounded-rectangle alphaMap with a soft feathered edge for a video panel.
 */
function createPanelMask(aspect) {
  const w = aspect >= 1 ? 512 : Math.round(512 * aspect);
  const h = aspect >= 1 ? Math.round(512 / aspect) : 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, w, h);

  // Stack inset rounded rects additively so alpha ramps 0 -> 1 across the feather band.
  const feather = 10;
  const radius = Math.min(w, h) * 0.07;
  ctx.globalCompositeOperation = "lighter";
  const step = Math.round(255 / feather);
  ctx.fillStyle = `rgb(${step}, ${step}, ${step})`;
  for (let i = 0; i < feather; i++) {
    roundRectPath(ctx, i, i, w - i * 2, h - i * 2, radius - i);
    ctx.fill();
  }
  return new THREE.CanvasTexture(canvas);
}

/**
 * Thin white rounded outline with a soft outer glow, drawn behind each panel.
 */
function createPanelFrame(aspect) {
  const pw = aspect >= 1 ? 512 : Math.round(512 * aspect);
  const ph = aspect >= 1 ? Math.round(512 / aspect) : 512;
  const m = Math.round(Math.min(pw, ph) * FRAME_MARGIN);
  const canvas = document.createElement("canvas");
  canvas.width = pw + m * 2;
  canvas.height = ph + m * 2;
  const ctx = canvas.getContext("2d");
  const radius = Math.min(pw, ph) * 0.07;

  ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
  ctx.shadowColor = "rgba(255, 255, 255, 0.6)";
  ctx.shadowBlur = m * 0.7;
  ctx.lineWidth = 3;
  roundRectPath(ctx, m + 4, m + 4, pw - 8, ph - 8, radius);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * One video panel riding the orbit. Starts loading just before Act III, plays only while
 * visible, and sits behind or in front of the statue depending on where it is on the ring.
 */
function VideoParticle({ cfg, index, count, scrollProgressRef, isMobile, reducedMotion }) {
  const groupRef = useRef();
  const panelRef = useRef();
  const frameRef = useRef();
  const loadedRef = useRef(false);
  const playStateRef = useRef({ pending: false, lastTry: -10, lastFrameTime: -1 });

  const { video, videoTex, maskTex, frameTex } = useMemo(() => {
    const v = document.createElement("video");
    v.muted = true;
    v.defaultMuted = true;
    v.loop = true;
    v.playsInline = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");
    v.preload = "none";

    const t = new THREE.VideoTexture(v);
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = false;

    return {
      video: v,
      videoTex: t,
      maskTex: createPanelMask(cfg.aspect),
      frameTex: createPanelFrame(cfg.aspect),
    };
  }, [cfg.aspect]);

  useEffect(() => {
    return () => {
      video.pause();
      video.removeAttribute("src");
      video.load();
      videoTex.dispose();
      maskTex.dispose();
      frameTex.dispose();
    };
  }, [video, videoTex, maskTex, frameTex]);

  const baseColor = useMemo(() => new THREE.Color("#FFFFFF"), []);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group) return;
    const p = scrollProgressRef.current;

    // Fetch the clip just before the statue act so it never delays first paint.
    if (!loadedRef.current && p > 0.18) {
      loadedRef.current = true;
      video.src = cfg.src;
      video.load();
    }

    const now = state.clock.elapsedTime;
    const orbit = getOrbit(state.camera, p, now, isMobile, reducedMotion);
    const visible = orbit.op > 0.005;
    group.visible = visible;

    // Play only while on screen; retry a blocked autoplay at most once a second.
    const ps = playStateRef.current;
    if (visible && loadedRef.current && video.paused && !ps.pending && now - ps.lastTry > 1) {
      ps.pending = true;
      ps.lastTry = now;
      const res = video.play();
      if (res && typeof res.then === "function") {
        res.catch(() => {}).finally(() => {
          ps.pending = false;
        });
      } else {
        ps.pending = false;
      }
    } else if (!visible && !video.paused) {
      video.pause();
    }
    if (!visible) return;

    // Push new frames ourselves: requestVideoFrameCallback (which VideoTexture relies on)
    // does not fire reliably in Chrome for videos that are not attached to the DOM.
    if (video.readyState >= 2 && video.currentTime !== ps.lastFrameTime) {
      ps.lastFrameTime = video.currentTime;
      videoTex.needsUpdate = true;
    }

    const motion = reducedMotion ? 0 : 1;
    const ph = cfg.phase;
    const theta =
      orbit.theta0 + (index / count) * Math.PI * 2 + Math.sin(now * 0.4 + ph) * 0.07 * motion;
    const sinT = Math.sin(theta);
    const depth = Math.cos(theta); // 1 = front of the ring, -1 = behind the statue

    const x = orbit.rx * sinT;
    const z = orbit.zc + orbit.rz * depth;
    const y = orbit.yc + orbit.tilt * depth + Math.sin(now * 0.8 + ph) * 0.03 * motion;
    group.position.set(x, y, z);

    // Angle each card along the ring a little, but keep it readable from the front.
    group.rotation.set(
      -0.06 + Math.sin(now * 0.5 + ph) * 0.04 * motion,
      -sinT * 0.5,
      Math.sin(now * 0.37 + ph) * 0.03 * motion
    );

    // Behind the statue plane -> draw before it so the statue covers it.
    const order = z < orbit.zc ? -1 : 1;

    const front = THREE.MathUtils.smoothstep(depth, -0.75, 0.35);
    const op = orbit.op * (0.2 + 0.8 * front);
    const bright = 0.5 + 0.5 * THREE.MathUtils.smoothstep(depth, -0.5, 0.85);

    const h = orbit.panelH * (cfg.aspect < 1 ? 1.3 : 1);
    const w = h * cfg.aspect;
    const s = 0.7 + 0.3 * orbit.fadeIn;
    group.scale.set(s, s, 1);

    if (panelRef.current) {
      panelRef.current.renderOrder = order;
      panelRef.current.scale.set(w, h, 1);
      panelRef.current.material.opacity = op;
      panelRef.current.material.color.copy(baseColor).multiplyScalar(bright);
    }
    if (frameRef.current) {
      frameRef.current.renderOrder = order;
      const m = Math.min(w, h) * FRAME_MARGIN;
      frameRef.current.scale.set(w + m * 2, h + m * 2, 1);
      frameRef.current.material.opacity = op * (0.35 + 0.45 * front);
    }
  });

  return (
    <group ref={groupRef} visible={false}>
      <mesh ref={frameRef} position={[0, 0, -0.002]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={frameTex}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh ref={panelRef}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={videoTex}
          alphaMap={maskTex}
          color="#FFFFFF"
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

const RIVER_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  uniform float uTime;
  uniform float uScale;
  varying float vTwinkle;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    vTwinkle = 0.55 + 0.45 * sin(uTime * (1.4 + aSeed) + aSeed * 6.2831);
    gl_PointSize = aSize * uScale / max(0.001, -mv.z);
  }
`;

const RIVER_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vTwinkle;
  void main() {
    vec4 tex = texture2D(uMap, gl_PointCoord);
    gl_FragColor = vec4(uColor * tex.rgb * vTwinkle, tex.a * uOpacity);
  }
`;

/**
 * The golden particle stream the clips ride on. Each mote has its own speed, so the
 * stream visibly flows past the panels. Positions are split every frame into a front
 * layer (drawn over the statue) and a back layer (drawn before it, so it is hidden).
 */
function OrbitRiver({ scrollProgressRef, isMobile, reducedMotion, dotTex }) {
  const count = isMobile ? 420 : 900;
  const frontRef = useRef();
  const backRef = useRef();

  const { seeds, layers } = useMemo(() => {
    let seed = 4242;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5;
    const data = {
      angle: new Float32Array(count),
      radius: new Float32Array(count),
      lift: new Float32Array(count),
      speed: new Float32Array(count),
      size: new Float32Array(count),
      seed: new Float32Array(count),
    };
    for (let i = 0; i < count; i++) {
      data.angle[i] = rand() * Math.PI * 2;
      data.radius[i] = 1 + gauss() * 0.09;
      data.lift[i] = gauss();
      data.speed[i] = 0.6 + rand() * 0.9;
      const spark = rand() < 0.07;
      data.size[i] = spark ? 0.09 + rand() * 0.05 : 0.025 + rand() * 0.035;
      data.seed[i] = rand();
    }
    const makeLayer = () => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
      geo.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(count), 1));
      geo.setAttribute("aSeed", new THREE.BufferAttribute(new Float32Array(count), 1));
      geo.setDrawRange(0, 0);
      const mat = new THREE.ShaderMaterial({
        vertexShader: RIVER_VERT,
        fragmentShader: RIVER_FRAG,
        uniforms: {
          uMap: { value: dotTex },
          uColor: { value: new THREE.Color(1.0, 1.0, 1.0) },
          uOpacity: { value: 0 },
          uTime: { value: 0 },
          uScale: { value: 500 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      return { geo, mat };
    };
    return { seeds: data, layers: { front: makeLayer(), back: makeLayer() } };
  }, [count, dotTex]);

  useEffect(() => {
    return () => {
      layers.front.geo.dispose();
      layers.front.mat.dispose();
      layers.back.geo.dispose();
      layers.back.mat.dispose();
    };
  }, [layers]);

  useFrame((state) => {
    const p = scrollProgressRef.current;
    const now = state.clock.elapsedTime;
    const orbit = getOrbit(state.camera, p, now, isMobile, reducedMotion);
    const visible = orbit.op > 0.005;
    if (frontRef.current) frontRef.current.visible = visible;
    if (backRef.current) backRef.current.visible = visible;
    if (!visible) return;

    const motion = reducedMotion ? 0 : 1;
    const band = isMobile ? 0.12 : 0.17;
    const f = layers.front;
    const b = layers.back;
    const fPos = f.geo.attributes.position.array;
    const fSize = f.geo.attributes.aSize.array;
    const fSeed = f.geo.attributes.aSeed.array;
    const bPos = b.geo.attributes.position.array;
    const bSize = b.geo.attributes.aSize.array;
    const bSeed = b.geo.attributes.aSeed.array;
    let nf = 0;
    let nb = 0;

    for (let i = 0; i < count; i++) {
      const a = seeds.angle[i] + orbit.theta0 + now * 0.07 * seeds.speed[i] * motion;
      const r = seeds.radius[i];
      const ca = Math.cos(a);
      const x = orbit.rx * r * Math.sin(a);
      const z = orbit.zc + orbit.rz * r * ca;
      const y =
        orbit.yc +
        orbit.tilt * ca +
        seeds.lift[i] * band +
        Math.sin(now * 0.6 + seeds.seed[i] * 20) * 0.02 * motion;
      if (z >= orbit.zc) {
        fPos[nf * 3] = x;
        fPos[nf * 3 + 1] = y;
        fPos[nf * 3 + 2] = z;
        fSize[nf] = seeds.size[i];
        fSeed[nf] = seeds.seed[i];
        nf++;
      } else {
        bPos[nb * 3] = x;
        bPos[nb * 3 + 1] = y;
        bPos[nb * 3 + 2] = z;
        bSize[nb] = seeds.size[i];
        bSeed[nb] = seeds.seed[i];
        nb++;
      }
    }

    // Physical point size: world size * (drawing-buffer height / view height at distance 1).
    const pxPerUnit =
      (state.size.height * state.gl.getPixelRatio()) /
      (2 * Math.tan(THREE.MathUtils.degToRad(state.camera.fov) / 2));

    [
      [f, nf, 0.9],
      [b, nb, 0.4],
    ].forEach(([layer, n, strength]) => {
      layer.geo.setDrawRange(0, n);
      layer.geo.attributes.position.needsUpdate = true;
      layer.geo.attributes.aSize.needsUpdate = true;
      layer.geo.attributes.aSeed.needsUpdate = true;
      layer.mat.uniforms.uOpacity.value = orbit.op * strength;
      layer.mat.uniforms.uTime.value = now;
      layer.mat.uniforms.uScale.value = pxPerUnit;
    });
  });

  return (
    <>
      <points
        ref={backRef}
        geometry={layers.back.geo}
        material={layers.back.mat}
        renderOrder={-1}
        frustumCulled={false}
        visible={false}
      />
      <points
        ref={frontRef}
        geometry={layers.front.geo}
        material={layers.front.mat}
        renderOrder={1}
        frustumCulled={false}
        visible={false}
      />
    </>
  );
}

/**
 * Builds left or right door texture from Group 1512.png, filling the center void behind the
 * hands with a recessed veined-marble inner door leaf and soft contact shadow so the closed
 * doors meet cleanly at a narrow glowing vertical seam.
 */
function buildDoorTexture(sourceTex, side, isMobile = false) {
  const img = sourceTex.image;
  if (!img || !img.width || !img.height) {
    return splitDoorTexture(sourceTex, side);
  }

  const fullW = img.width;
  const fullH = img.height;
  const srcHalfW = Math.floor(fullW / 2);
  const srcX0 = side === "left" ? 0 : srcHalfW;
  // Normalize hardcoded crop coordinates from the original 8284x2681 master
  const rx = fullW / 8284;
  const ry = fullH / 2681;

  // Use 1024px on mobile and 1536px on desktop for fast upload and crisp edges
  const outW = isMobile ? 1024 : 1536;
  const outH = Math.round((outW * fullH) / srcHalfW);
  const sx = outW / srcHalfW;
  const sy = outH / fullH;

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");

  const isLeft = side === "left";
  const frameEdge = Math.round(3725 * rx * sx);
  const seamMargin = 4; // ~4px per side (~8px total center slit)
  const innerStart = isLeft ? frameEdge - 16 : seamMargin;
  const innerEnd = isLeft ? outW - seamMargin : outW - frameEdge + 16;
  const innerW = Math.max(1, innerEnd - innerStart);

  // 1. Paint recessed inner marble leaf across the gap region using clean marble & moldings
  ctx.save();
  ctx.beginPath();
  ctx.rect(innerStart, 0, innerW, outH);
  ctx.clip();

  // Sample clean veined marble & matching horizontal bands (scaled to current image dimensions)
  const cleanColX = Math.round((isLeft ? 3310 : 8284 - 3405) * rx);
  const cleanColW = Math.max(1, Math.round(95 * rx));
  const moldColX = Math.round((isLeft ? 2980 : 8284 - 3400) * rx);
  const moldColW = Math.max(1, Math.round(420 * rx));

  // Helper to tile a horizontal band smoothly (mirrored alternating passes to avoid seams)
  const tileBand = (srcBandX, srcBandW, srcBandY, srcBandH, dstY, dstH) => {
    const tileW = Math.max(48, Math.round(srcBandW * sx));
    const count = Math.ceil(innerW / tileW) + 1;
    for (let i = 0; i < count; i++) {
      const dx = innerStart + i * tileW;
      ctx.save();
      if (i % 2 === 1) {
        ctx.translate(dx + tileW, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, srcBandX, srcBandY, srcBandW, srcBandH, 0, dstY, tileW, dstH);
      } else {
        ctx.drawImage(img, srcBandX, srcBandY, srcBandW, srcBandH, dx, dstY, tileW, dstH);
      }
      ctx.restore();
    }
  };

  const topCorniceH = Math.round(175 * ry);
  const midStartY = Math.round(860 * ry);
  const midSrcH = Math.round(1040 * ry);
  const midDstH = Math.round(1775 * ry * sy);
  const dadoStartY = Math.round(1950 * ry);

  // Top cornice
  tileBand(moldColX, moldColW, 0, topCorniceH, 0, Math.round(topCorniceH * sy));
  // Upper + middle clean marble field
  tileBand(cleanColX, cleanColW, midStartY, midSrcH, Math.round(topCorniceH * sy), midDstH);
  // Egg-and-dart + lower veined dado
  tileBand(moldColX, moldColW, dadoStartY, fullH - dadoStartY, Math.round(dadoStartY * sy), outH - Math.round(dadoStartY * sy));

  // Subtle recess darkening so the inner panel sits naturally behind the raised acanthus frame
  ctx.fillStyle = "rgba(4, 10, 12, 0.30)";
  ctx.fillRect(innerStart, 0, innerW, outH);

  // Subtle inner vertical bevel shadow along the center seam
  const seamGrad = isLeft
    ? ctx.createLinearGradient(innerEnd - 34, 0, innerEnd, 0)
    : ctx.createLinearGradient(innerStart, 0, innerStart + 34, 0);
  if (isLeft) {
    seamGrad.addColorStop(0, "rgba(0, 6, 8, 0)");
    seamGrad.addColorStop(0.65, "rgba(0, 6, 8, 0.35)");
    seamGrad.addColorStop(1, "rgba(0, 6, 8, 0.78)");
  } else {
    seamGrad.addColorStop(0, "rgba(0, 6, 8, 0.78)");
    seamGrad.addColorStop(0.35, "rgba(0, 6, 8, 0.35)");
    seamGrad.addColorStop(1, "rgba(0, 6, 8, 0)");
  }
  ctx.fillStyle = seamGrad;
  ctx.fillRect(innerStart, 0, innerW, outH);
  ctx.restore();

  // 2. Soft contact shadow cast by the raised door frame and marble hands onto the recessed leaf
  if (!isMobile) {
    ctx.save();
    ctx.shadowColor = "rgba(0, 5, 7, 0.78)";
    ctx.shadowBlur = 20;
    ctx.shadowOffsetX = isLeft ? 6 : -6;
    ctx.shadowOffsetY = 8;
    ctx.drawImage(img, srcX0, 0, srcHalfW, fullH, 0, 0, outW, outH);
    ctx.restore();
  }

  // 3. Sharp foreground carved door + gripping marble hand
  ctx.drawImage(img, srcX0, 0, srcHalfW, fullH, 0, 0, outW, outH);

  // 4. Keep a clean razor-thin center seam margin transparent so the temple glow peeks through
  ctx.clearRect(isLeft ? outW - seamMargin : 0, 0, seamMargin, outH);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isMobile ? 2 : 4;
  tex.needsUpdate = true;
  return tex;
}

function getCoverSize(cam, zPos, imgAspect) {
  const dist = Math.max(0.5, cam.position.z - zPos);
  const visH = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * dist;
  const visW = visH * cam.aspect;
  if (visW / visH > imgAspect) {
    return { w: visW * 1.04, h: (visW * 1.04) / imgAspect };
  }
  return { w: visH * 1.04 * imgAspect, h: visH * 1.04 };
}

// Base Y rotation (radians) so model.glb faces the camera at scroll start.
const STATUE_BASE_YAW = -Math.PI / 2;

function ImmersiveRig({ scrollProgressRef, finaleTimeRef, isMobile, isCompact }) {
  const textures = useLoader(THREE.TextureLoader, [entranceDoorsImg, chamberImg]);
  const gltf = useLoader(GLTFLoader, statueModelUrl);

  const [entranceDoorsTex, chamberTex] = textures;

  const {
    leftDoorTex,
    rightDoorTex,
    glowTex,
    dustPositions,
  } = useMemo(() => {
    // Deterministic floating golden dust particles
    const count = 200;
    const arr = new Float32Array(count * 3);
    let seed = 1337;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (nextRand() - 0.5) * 10;
      arr[i * 3 + 1] = (nextRand() - 0.5) * 6;
      arr[i * 3 + 2] = nextRand() * 4.5 - 1.5;
    }

    return {
      leftDoorTex: buildDoorTexture(entranceDoorsTex, "left", isMobile),
      rightDoorTex: buildDoorTexture(entranceDoorsTex, "right", isMobile),
      glowTex: createGlowTexture(),
      dustPositions: arr,
    };
  }, [entranceDoorsTex, isMobile]);

  useEffect(() => {
    return () => {
      leftDoorTex.dispose();
      rightDoorTex.dispose();
      glowTex.dispose();
    };
  }, [leftDoorTex, rightDoorTex, glowTex]);

  // Clone and normalize model.glb to unit height centered at the origin
  const { statueModel, statueMaterials, normOffset, normScale } = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    const mats = [];

    cloned.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material = obj.material.map((m) => {
            const copy = m.clone();
            mats.push(copy);
            return copy;
          });
        } else {
          const copy = obj.material.clone();
          obj.material = copy;
          mats.push(copy);
        }
      }
    });

    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = size.y > 0 ? 1 / size.y : 1;

    return {
      statueModel: cloned,
      statueMaterials: mats,
      normOffset: [-center.x * scale, -center.y * scale, -center.z * scale],
      normScale: scale,
    };
  }, [gltf]);

  useEffect(() => {
    return () => {
      statueMaterials.forEach((m) => m.dispose());
    };
  }, [statueMaterials]);

  useEffect(() => {
    if (chamberTex.colorSpace !== THREE.SRGBColorSpace) {
      chamberTex.colorSpace = THREE.SRGBColorSpace;
      chamberTex.needsUpdate = true;
    }
  }, [chamberTex]);

  const leftDoorRef = useRef();
  const rightDoorRef = useRef();
  const seamGlowRef = useRef();
  const chamberRef = useRef();
  const statueGroupRef = useRef();
  const dustRef = useRef();
  const ambientLightRef = useRef();
  const hemiLightRef = useRef();
  const keyLightRef = useRef();
  const rimWarmLightRef = useRef();
  const rimCoolLightRef = useRef();

  const pointerSmooth = useRef({ x: 0, y: 0 });
  const viewOffsetRef = useRef({ active: false, ox: 0, w: 0, h: 0 });
  const lastStatueAlphaRef = useRef({ fading: null, opacity: -1 });
  const dotTex = useMemo(() => createDotTexture(), []);
  useEffect(() => () => dotTex.dispose(), [dotTex]);
  const reducedMotion = useMemo(
    () =>
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    []
  );

  useFrame((state, delta) => {
    const p = scrollProgressRef.current;
    const cam = state.camera;

    // Smooth mouse/pointer 3D tilt parallax
    pointerSmooth.current.x = THREE.MathUtils.lerp(
      pointerSmooth.current.x,
      state.pointer.x,
      Math.min(1, delta * 3.5)
    );
    pointerSmooth.current.y = THREE.MathUtils.lerp(
      pointerSmooth.current.y,
      state.pointer.y,
      Math.min(1, delta * 3.5)
    );

    // Camera fly-through across Acts I -> IV
    const baseCamZ = 6.2;
    const enterT = THREE.MathUtils.smoothstep(p, 0.06, 0.34);
    const targetCamZ = THREE.MathUtils.lerp(baseCamZ, 4.7, enterT);
    const parallaxScale = isMobile ? 0.08 : 0.22;

    cam.position.x = THREE.MathUtils.lerp(
      cam.position.x,
      pointerSmooth.current.x * parallaxScale,
      Math.min(1, delta * 4)
    );
    cam.position.y = THREE.MathUtils.lerp(
      cam.position.y,
      pointerSmooth.current.y * parallaxScale * 0.6,
      Math.min(1, delta * 4)
    );
    cam.position.z = THREE.MathUtils.lerp(cam.position.z, targetCamZ, Math.min(1, delta * 6));
    cam.lookAt(0, 0, -1.5);

    // ── ACT I (0.00 -> 0.25): UV-split 3D Carved Doors parting in perspective ──
    const doorT = THREE.MathUtils.smoothstep(p, 0.01, 0.24);
    const doorAspect =
      (entranceDoorsTex.image?.width || 8284) / (entranceDoorsTex.image?.height || 2681);
    const doorSize = getCoverSize(cam, 2.2, doorAspect);
    const doorDist = Math.max(0.5, cam.position.z - 2.2);
    const doorVisW =
      2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * doorDist * cam.aspect;
    const halfW = doorSize.w / 2;
    const slideDist = doorT * Math.min(halfW * 1.18, doorVisW * 0.68);
    const swingAngle = doorT * 0.28;
    const doorOpacity = 1 - THREE.MathUtils.smoothstep(p, 0.2, 0.27);

    if (leftDoorRef.current && rightDoorRef.current) {
      leftDoorRef.current.visible = doorOpacity > 0.01;
      rightDoorRef.current.visible = doorOpacity > 0.01;

      leftDoorRef.current.scale.set(halfW, doorSize.h, 1);
      rightDoorRef.current.scale.set(halfW, doorSize.h, 1);

      leftDoorRef.current.position.set(-halfW / 2 - slideDist, 0, 2.2 + doorT * 0.8);
      rightDoorRef.current.position.set(halfW / 2 + slideDist, 0, 2.2 + doorT * 0.8);

      leftDoorRef.current.rotation.y = swingAngle;
      rightDoorRef.current.rotation.y = -swingAngle;

      leftDoorRef.current.material.opacity = doorOpacity;
      rightDoorRef.current.material.opacity = doorOpacity;
    }

    // Soft temple light flaring through the opening gap
    if (seamGlowRef.current) {
      const glowIn = THREE.MathUtils.smoothstep(p, 0.0, 0.14);
      const glowOut = 1 - THREE.MathUtils.smoothstep(p, 0.18, 0.34);
      const glowOp = THREE.MathUtils.lerp(0.6, 0.92, glowIn) * glowOut;
      seamGlowRef.current.visible = glowOp > 0.01;
      seamGlowRef.current.material.opacity = glowOp;
      seamGlowRef.current.scale.set(0.9 + doorT * 4.4, doorSize.h * 1.05, 1);
    }

    // ── ACT II (0.04 -> 0.42): Ancient Greek Chamber Reveal & Push-In ──
    if (chamberRef.current) {
      const chAspect =
        (chamberTex.image?.width || 16) / (chamberTex.image?.height || 9);
      const chSize = getCoverSize(cam, -0.4, chAspect);
      const zoomScale = 1.08 + THREE.MathUtils.smoothstep(p, 0.08, 0.38) * 0.34;
      const chIn = THREE.MathUtils.smoothstep(p, 0.02, 0.18);
      const chOut = 1 - THREE.MathUtils.smoothstep(p, 0.3, 0.41);
      const chOpacity = chIn * chOut;

      chamberRef.current.visible = chOpacity > 0.01;
      chamberRef.current.scale.set(chSize.w * zoomScale, chSize.h * zoomScale, 1);
      chamberRef.current.material.opacity = chOpacity;
    }

    // ── ACT III & IV (0.31 -> 1.00): 360° 3D Statue Turntable & Modern Hero Shift ──
    const heroT = THREE.MathUtils.smoothstep(p, 0.82, 0.96);

    // Keep camera optically centered on the statue while using lens shift (setViewOffset)
    // in Act IV on desktop so the statue sits on the right without perspective skew or unequal sides.
    const vw = state.size.width;
    const vh = state.size.height;
    const targetOffsetX = !isCompact && heroT > 0.001 ? -heroT * vw * 0.23 : 0;
    const vo = viewOffsetRef.current;
    if (Math.abs(targetOffsetX) > 0.5) {
      if (!vo.active || Math.abs(vo.ox - targetOffsetX) > 0.25 || vo.w !== vw || vo.h !== vh) {
        cam.setViewOffset(vw, vh, targetOffsetX, 0, vw, vh);
        vo.active = true;
        vo.ox = targetOffsetX;
        vo.w = vw;
        vo.h = vh;
      }
    } else if (vo.active) {
      cam.clearViewOffset();
      vo.active = false;
      vo.ox = 0;
    }

    if (statueGroupRef.current) {
      const statueIn = THREE.MathUtils.smoothstep(p, 0.31, 0.4);
      const statueVisible = statueIn > 0.01;
      statueGroupRef.current.visible = statueVisible;

      const dist = cam.position.z - 0.1;
      const visH = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * dist;
      const sHeight = isMobile ? visH * 0.8 : isCompact ? visH * 0.76 : visH * 0.88;

      statueGroupRef.current.scale.setScalar(sHeight);

      // Keep x centered in world space (desktop right-shift is handled via camera lens shift above)
      const targetX = 0;
      const targetY = isCompact ? (p > 0.36 ? 0.22 : 0) : -0.04;
      statueGroupRef.current.position.x = THREE.MathUtils.lerp(
        statueGroupRef.current.position.x,
        targetX,
        Math.min(1, delta * 6)
      );
      statueGroupRef.current.position.y = THREE.MathUtils.lerp(
        statueGroupRef.current.position.y,
        targetY,
        Math.min(1, delta * 6)
      );

      // Smooth full 360° turntable rotation across Act III, landing dead-straight facing front in Act IV
      const turnT = THREE.MathUtils.smoothstep(p, 0.4, 0.82);
      const targetYaw =
        STATUE_BASE_YAW - turnT * Math.PI * 2 + pointerSmooth.current.x * 0.04 * (1 - heroT);
      statueGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        statueGroupRef.current.rotation.y,
        targetYaw,
        Math.min(1, delta * 6)
      );

      // Fade opacity during Act II->III transition, then keep opaque and dim lights in Act IV
      const isFading = statueIn < 0.995;
      const nextOpacity = isFading ? Math.round(statueIn * 100) / 100 : 1;
      const prevAlpha = lastStatueAlphaRef.current;
      if (prevAlpha.fading !== isFading || prevAlpha.opacity !== nextOpacity) {
        prevAlpha.fading = isFading;
        prevAlpha.opacity = nextOpacity;
        statueMaterials.forEach((mat) => {
          mat.transparent = isFading;
          mat.opacity = nextOpacity;
          mat.depthWrite = true;
        });
      }

      const heroDim = isCompact ? 1 - heroT * 0.72 : 1 - heroT * 0.25;
      const lightScale = statueIn * heroDim;

      // Finale: the front light falls away so the type reads over the marble, then the rim
      // lights flare around the silhouette as DOMINATE lands (see FinaleWords).
      const ft = finaleTimeRef?.current ?? 0;
      const finaleOut = 1 - THREE.MathUtils.smoothstep(ft, 1, 1.25);
      const front =
        lightScale * (1 - 0.68 * THREE.MathUtils.smoothstep(ft, 0, 0.3) * finaleOut);
      const rim =
        lightScale * (1 + 4 * THREE.MathUtils.smoothstep(ft, 0.68, 0.84) * finaleOut);
      if (ambientLightRef.current) ambientLightRef.current.intensity = 0.35 * front;
      if (hemiLightRef.current) hemiLightRef.current.intensity = 0.55 * front;
      if (keyLightRef.current) keyLightRef.current.intensity = 2.2 * front;
      if (rimWarmLightRef.current) rimWarmLightRef.current.intensity = 1.6 * rim;
      if (rimCoolLightRef.current) rimCoolLightRef.current.intensity = 0.6 * rim;
    }

    // Floating golden dust motes
    if (dustRef.current) {
      dustRef.current.rotation.y = state.clock.elapsedTime * 0.02;
      dustRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.35) * 0.08;
    }
  });

  return (
    <>
      {/* No scene background: the canvas stays transparent over the section's #000A0A, so the
          finale words can sit behind it and be covered by the statue. */}

      {/* ── Studio Lighting for the 3D Statue (meshBasicMaterial planes ignore lights) ── */}
      <ambientLight ref={ambientLightRef} intensity={0.35} color="#f5f8fa" />
      <hemisphereLight ref={hemiLightRef} args={["#f4f7f9", "#0a1414", 0.55]} />
      <directionalLight ref={keyLightRef} position={[-3, 4.5, 5]} intensity={2.2} color="#f7f9fb" />
      <directionalLight ref={rimWarmLightRef} position={[3.5, 3, -3]} intensity={1.6} color="#ffffff" />
      <directionalLight ref={rimCoolLightRef} position={[-3.5, 1.5, -2.5]} intensity={0.6} color="#8fb8b8" />

      {/* ── Floating 3D Golden Dust Motes ── */}
      <points ref={dustRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={dustPositions.length / 3}
            array={dustPositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          map={dotTex}
          color="#FFFFFF"
          size={0.045}
          transparent
          opacity={0.48}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* ── ACT II: Ancient Greek Chamber Plane ── */}
      <mesh ref={chamberRef} position={[0, 0, -0.4]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={chamberTex} transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* ── ACT III & IV: 360° 3D Statue Turntable ── */}
      <group ref={statueGroupRef} position={[0, 0, 0.1]} visible={false}>
        <group position={normOffset} scale={normScale}>
          <primitive object={statueModel} />
        </group>
      </group>

      {/* ── ACT III: Video clips orbiting the statue on a stream of golden particles ── */}
      {/* <OrbitRiver
        scrollProgressRef={scrollProgressRef}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        dotTex={dotTex}
      /> */}
      {/* {VIDEO_CLIPS.map((cfg, idx) => (
        <VideoParticle
          key={cfg.src}
          cfg={cfg}
          index={idx}
          count={VIDEO_CLIPS.length}
          scrollProgressRef={scrollProgressRef}
          isMobile={isMobile}
          reducedMotion={reducedMotion}
        />
      ))} */}

      {/* ── ACT I: Soft Golden Threshold Seam Glow ── */}
      <mesh ref={seamGlowRef} position={[0, 0, 1.8]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={glowTex}
          color="#FFFFFF"
          transparent
          opacity={0.35}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* ── ACT I: UV-Split 3D Temple Doors (Left & Right) ── */}
      <mesh ref={leftDoorRef} position={[-1, 0, 2.2]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={leftDoorTex} transparent opacity={1} depthWrite={false} />
      </mesh>
      <mesh ref={rightDoorRef} position={[1, 0, 2.2]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={rightDoorTex} transparent opacity={1} depthWrite={false} />
      </mesh>
    </>
  );
}

function StaticImageFallback() {
  return (
    <div className="w-full h-full bg-[#000A0A] relative overflow-hidden">
      <img
        src={entranceDoorsImg}
        alt="Littroi Immersive Experience"
        className="w-full h-full object-cover object-center"
      />
    </div>
  );
}

export function CinematicScene({ scrollProgressRef, finaleTimeRef, active = true }) {
  const [viewport, setViewport] = useState(() => ({
    isMobile: typeof window !== "undefined" ? window.innerWidth < 768 : false,
    isCompact: typeof window !== "undefined" ? window.innerWidth < 1024 : false,
  }));
  const { isMobile, isCompact } = viewport;
  const [webglReady] = useState(() => {
    if (typeof document === "undefined") return true;
    try {
      const canvas = document.createElement("canvas");
      return Boolean(canvas.getContext("webgl") || canvas.getContext("experimental-webgl"));
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const checkViewport = () =>
      setViewport({
        isMobile: window.innerWidth < 768,
        isCompact: window.innerWidth < 1024,
      });
    window.addEventListener("resize", checkViewport);
    return () => window.removeEventListener("resize", checkViewport);
  }, []);

  if (!webglReady) {
    return <StaticImageFallback />;
  }

  return (
    <WebGLErrorBoundary fallback={<StaticImageFallback />}>
      <Canvas
        dpr={isMobile ? [1, 1.5] : [1, 2]}
        frameloop={active ? "always" : "never"}
        camera={{ position: [0, 0, 6.2], fov: isMobile ? 48 : 38, near: 0.1, far: 40 }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.NoToneMapping,
        }}
        className="w-full h-full block"
      >
        <Suspense fallback={null}>
          <ImmersiveRig
            scrollProgressRef={scrollProgressRef}
            finaleTimeRef={finaleTimeRef}
            isMobile={isMobile}
            isCompact={isCompact}
          />
        </Suspense>
      </Canvas>
    </WebGLErrorBoundary>
  );
}
