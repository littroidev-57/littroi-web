import React, { useEffect, useRef } from "react";

/**
 * Pond ripple layer: a full-screen WebGL canvas that turns the page background into a
 * water surface. Moving the mouse leaves a trail of small rings, a click or tap drops a big
 * splash. Rings fade as they spread, so the effect stays close to the cursor.
 *
 * It only draws light and shade (white highlights, dark troughs) with transparency, so the
 * page's own gradient shows through. Place it right after the background layer and before the
 * content, the same way as `.home-teal-bg`.
 *
 * Quiet zones: give any element `data-no-ripple` and the ripple stays out of it. The mouse
 * starts no rings over it, and rings spreading in from outside fade out at its edges (e.g. the
 * About page's blurred "Our belief" text, which the ripple would show through).
 *
 * Props:
 *   startRef - optional ref to an element; the effect switches on once that element reaches
 *              the viewport (e.g. a marker placed after a pinned intro). Omit to run at once.
 *   ambient  - add occasional faint raindrops when nobody is touching the surface (default false).
 */

const MAX_DROPS = 18;
const MAX_ZONES = 4; // quiet zones ([data-no-ripple]) masked out at once
const QUIET_SELECTOR = "[data-no-ripple]";
const SPEED = 185.0; // ring speed, CSS px per second
const LIFE = 1.9; // seconds a ring lives

const VERTEX_SHADER = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

// Each drop is a travelling wave packet; the slope of all packets combined gives a surface normal,
// which is lit by a light from the top right (matching the gradient's bright corner).
const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
#define MAX_DROPS ${MAX_DROPS}
#define MAX_ZONES ${MAX_ZONES}
uniform float uScale;              // drawing-buffer pixels per CSS pixel
uniform vec4 uDrops[MAX_DROPS];    // x, y (CSS px, y up), front (CSS px), precomputed amplitude
uniform vec4 uDropMeta[MAX_DROPS]; // w, inv2w2, minR2, maxR2
uniform int uCount;
uniform vec4 uZones[MAX_ZONES];    // quiet zones: left, bottom, right, top (CSS px, y up)
uniform int uZoneCount;

const float K = 0.21;              // wave number, about a 30px wavelength
const float ZONE_FEATHER = 60.0;   // rings fade out over this distance before a quiet zone

// Fast x^64 specular lobe (avoids expensive pow(..., 70.0) per pixel)
float pow64(float x) {
  float x2 = x * x;
  float x4 = x2 * x2;
  float x8 = x4 * x4;
  float x16 = x8 * x8;
  float x32 = x16 * x16;
  return x32 * x32;
}

void main() {
  vec2 p = gl_FragCoord.xy / uScale;
  vec2 grad = vec2(0.0);

  for (int i = 0; i < MAX_DROPS; i++) {
    if (i >= uCount) break;
    vec4 d = uDrops[i];
    vec4 m = uDropMeta[i];
    vec2 dv = p - d.xy;
    float d2 = dot(dv, dv);

    // Skip pixels outside the ring's active Gaussian band
    if (d2 > m.w || d2 < m.z) continue;

    float dist = sqrt(d2);
    float x = dist - d.z;
    float env = exp(-(x * x) * m.y) * d.w;
    float phase = x * K;
    float slope = env * (K * cos(phase) - (x * 2.0 * m.y) * sin(phase));
    grad += slope * dv / max(dist, 1.0);
  }

  vec3 n = normalize(vec3(-grad * 4.0, 1.0));
  vec3 L = normalize(vec3(0.35, 0.55, 0.75));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));

  // Lighting relative to a flat surface, so calm water adds nothing
  float spec = max(pow64(max(dot(n, H), 0.0)) - pow64(H.z), 0.0);
  float diff = dot(n, L) - L.z;
  float light = spec * 0.85 + max(diff, 0.0) * 0.5;
  float shade = max(-diff, 0.0) * 0.6;
  float alpha = clamp(light + shade, 0.0, 0.9);

  // Quiet zones: nothing inside, a soft fade just outside
  float keep = 1.0;
  for (int i = 0; i < MAX_ZONES; i++) {
    if (i >= uZoneCount) break;
    vec4 z = uZones[i];
    vec2 outside = max(z.xy - p, p - z.zw);       // > 0 on the side(s) where p is outside
    keep *= smoothstep(0.0, ZONE_FEATHER, max(outside.x, outside.y));
  }
  light *= keep;
  alpha *= keep;

  // Premultiplied: white light over the page, darkening where the surface tilts away
  gl_FragColor = vec4(vec3(min(light, alpha)), alpha);
}
`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn("PondRipple shader:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl) {
  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("PondRipple program:", gl.getProgramInfoLog(program));
    return null;
  }
  return program;
}

export function PondRipple({ startRef, ambient = false }) {
  const layerRef = useRef(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    // Each run makes its own canvas, so cleanup can free its WebGL context straight away
    // (React's dev double-mount would otherwise reuse a context the first cleanup had lost).
    const canvas = document.createElement("canvas");
    canvas.className = "block w-full h-full";
    layer.appendChild(canvas);
    const discard = () => {
      canvas.remove();
      return undefined;
    };

    const gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "default",
    });
    if (!gl) return discard();

    const program = createProgram(gl);
    if (!program) return discard();
    gl.useProgram(program);

    // One triangle that covers the whole screen
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uScale = gl.getUniformLocation(program, "uScale");
    const uDrops = gl.getUniformLocation(program, "uDrops");
    const uDropMeta = gl.getUniformLocation(program, "uDropMeta");
    const uCount = gl.getUniformLocation(program, "uCount");
    const uZones = gl.getUniformLocation(program, "uZones");
    const uZoneCount = gl.getUniformLocation(program, "uZoneCount");
    const dropData = new Float32Array(MAX_DROPS * 4);
    const dropMetaData = new Float32Array(MAX_DROPS * 4);
    const zoneData = new Float32Array(MAX_ZONES * 4);

    let drops = []; // { x, y, t0, s } in CSS px (y down) and seconds
    let cssW = 1;
    let cssH = 1;
    let active = false;
    let raf = 0;
    let nextAmbient = 0;
    let last = null; // last trail drop { x, y, t }
    let zonesDirty = true;
    let cachedZoneCount = 0;

    const nowSec = () => performance.now() / 1000;

    const refreshZones = () => {
      zonesDirty = false;
      let zoneCount = 0;
      for (const el of document.querySelectorAll(QUIET_SELECTOR)) {
        if (zoneCount >= MAX_ZONES) break;
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > cssH || !r.width) continue;
        zoneData[zoneCount * 4] = r.left;
        zoneData[zoneCount * 4 + 1] = cssH - r.bottom;
        zoneData[zoneCount * 4 + 2] = r.right;
        zoneData[zoneCount * 4 + 3] = cssH - r.top;
        zoneCount++;
      }
      cachedZoneCount = zoneCount;
    };

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      // Soft ~30px waves look smoother and cost ~4x less GPU fill at ~0.5-0.7x CSS resolution
      const scale = Math.min(Math.max(dpr * 0.38, 0.45), 0.7);
      cssW = canvas.clientWidth || window.innerWidth;
      cssH = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.max(1, Math.round(cssW * scale));
      canvas.height = Math.max(1, Math.round(cssH * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(uScale, canvas.width / cssW);
      zonesDirty = true;
    };

    const render = () => {
      const t = nowSec();
      // Compact expired drops in place to avoid per-frame array allocations
      let writeIdx = 0;
      for (let i = 0; i < drops.length; i++) {
        if (t - drops[i].t0 < LIFE) {
          drops[writeIdx++] = drops[i];
        }
      }
      drops.length = writeIdx;

      if (ambient && t >= nextAmbient) {
        if (nextAmbient > 0) addDrop(Math.random() * cssW, Math.random() * cssH, 0.28 + Math.random() * 0.2);
        nextAmbient = t + 1.8 + Math.random() * 1.8;
      }

      // When no ripples are alive and ambient rain is off, clear once and pause rAF until the next pointer event
      if (drops.length === 0 && !ambient) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        raf = 0;
        return;
      }

      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        const age = t - d.t0;
        const front = SPEED * age;
        const w = 14.0 + 20.0 * age;
        const inv2w2 = 1.0 / (2.0 * w * w);
        const fade = 1.0 - age / LIFE;
        // Smooth birth ramp so newly spawned mouse-trail drops glide in without popping
        const b = Math.min(1.0, age / 0.11);
        const birth = b * b * (3.0 - 2.0 * b);
        const amp = birth * fade * fade * d.s * Math.exp(-front / 240.0);
        const minR = Math.max(0.0, front - w * 3.0);
        const maxR = front + w * 3.0;

        const base = i * 4;
        dropData[base] = d.x;
        dropData[base + 1] = cssH - d.y;
        dropData[base + 2] = front;
        dropData[base + 3] = amp;

        dropMetaData[base] = w;
        dropMetaData[base + 1] = inv2w2;
        dropMetaData[base + 2] = minR * minR;
        dropMetaData[base + 3] = maxR * maxR;
      }
      gl.uniform4fv(uDrops, dropData);
      gl.uniform4fv(uDropMeta, dropMetaData);
      gl.uniform1i(uCount, drops.length);

      if (zonesDirty) refreshZones();
      gl.uniform4fv(uZones, zoneData);
      gl.uniform1i(uZoneCount, cachedZoneCount);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      raf = requestAnimationFrame(render);
    };

    const start = () => {
      if (raf || !active) return;
      if (drops.length === 0 && !ambient) return;
      nextAmbient = 0;
      raf = requestAnimationFrame(render);
    };

    const addDrop = (x, y, s) => {
      if (drops.length >= MAX_DROPS) drops.shift();
      drops.push({ x, y, t0: nowSec(), s });
      start();
    };

    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      drops = [];
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    };

    const updateActive = () => {
      zonesDirty = true;
      const reached = !startRef || !startRef.current || startRef.current.getBoundingClientRect().top < window.innerHeight;
      const next = reached && document.visibilityState === "visible";
      if (next === active) return;
      active = next;
      layer.style.opacity = active ? "1" : "0";
      if (active && ambient) start();
      else if (!active) stop();
    };

    // Mouse leaves a trail of small rings, faster movement makes stronger ones
    const inQuietZone = (e) => e.target instanceof Element && e.target.closest(QUIET_SELECTOR);

    const onPointerMove = (e) => {
      if (!active || e.pointerType === "touch") return;
      if (inQuietZone(e)) {
        last = null; // restart the trail cleanly on the way out
        return;
      }
      const t = nowSec();
      if (last) {
        const dist = Math.hypot(e.clientX - last.x, e.clientY - last.y);
        if (dist < 28 || t - last.t < 0.028) return;
        const speed = dist / Math.max(t - last.t, 0.016);
        addDrop(e.clientX, e.clientY, Math.min(Math.max(speed / 1800, 0.18), 0.42));
      }
      last = { x: e.clientX, y: e.clientY, t };
    };

    // A click or tap drops a full splash
    const onPointerDown = (e) => {
      if (!active || inQuietZone(e)) return;
      addDrop(e.clientX, e.clientY, 1);
    };

    resize();
    updateActive();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive);
    document.addEventListener("visibilitychange", updateActive);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });

    return () => {
      stop();
      resizeObserver.disconnect();
      window.removeEventListener("scroll", updateActive);
      window.removeEventListener("resize", updateActive);
      document.removeEventListener("visibilitychange", updateActive);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      // Free the context now rather than waiting for GC, so page-to-page navigation never piles them up
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [startRef, ambient]);

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      data-pond-ripple=""
      className="fixed inset-0 z-0 pointer-events-none transition-opacity duration-700 will-change-transform"
      style={{ opacity: 0, transform: "translateZ(0)" }}
    />
  );
}
