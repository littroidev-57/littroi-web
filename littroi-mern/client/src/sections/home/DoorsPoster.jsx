import React, { useEffect, useRef } from "react";
import { paintDoorHalf } from "../../components/three/doorPainter";

// The 3D doors cover the screen 4% past its edges (getCoverSize in CinematicScene)
const COVER_OVERSCAN = 1.04;
// Same breakpoint CinematicScene uses to pick its lighter mobile door textures
const MOBILE_MAX_WIDTH = 768;

/**
 * Loading poster for the entrance doors: the first frame of the 3D scene, drawn on a plain 2D
 * canvas with the same painter and the same cover fit, so the 3D scene can take over with no
 * visible change. (The raw image shows the doors apart with a dark gap; the 3D scene closes it.)
 *
 * Props:
 *   src    - the doors image (preloaded from index.html on the home page)
 *   hidden - fade out, once the 3D scene has drawn its first frame
 */
export function DoorsPoster({ src, hidden }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.decoding = "async";

    const draw = () => {
      const canvas = canvasRef.current;
      if (cancelled || !canvas || !img.naturalWidth) return;
      const isMobile = window.innerWidth < MOBILE_MAX_WIDTH;
      const left = paintDoorHalf(img, "left", isMobile);
      const right = paintDoorHalf(img, "right", isMobile);
      canvas.width = left.width + right.width;
      canvas.height = left.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(left, 0, 0);
      ctx.drawImage(right, left.width, 0);
    };

    img.onload = draw;
    img.src = src;
    if (img.complete) draw();

    return () => {
      cancelled = true;
      img.onload = null;
    };
  }, [src]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none transition-opacity duration-500"
      style={{ transform: `scale(${COVER_OVERSCAN})`, opacity: hidden ? 0 : 1 }}
    />
  );
}
