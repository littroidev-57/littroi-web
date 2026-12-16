import React, { useRef } from "react";
import { motion, useSpring, useReducedMotion } from "framer-motion";

/** Wrapper that leans its child toward the mouse while hovered, then springs back. Mouse only. */
export function Magnetic({ children, strength = 0.3, className = "" }) {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();
  const spring = { stiffness: 220, damping: 16, mass: 0.4 };
  const x = useSpring(0, spring);
  const y = useSpring(0, spring);

  const handleMove = (e) => {
    if (reduceMotion || e.pointerType !== "mouse" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    x.set((e.clientX - (rect.left + rect.width / 2)) * strength);
    y.set((e.clientY - (rect.top + rect.height / 2)) * strength);
  };

  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div ref={ref} onPointerMove={handleMove} onPointerLeave={reset} style={{ x, y }} className={`inline-flex ${className}`}>
      {children}
    </motion.div>
  );
}
