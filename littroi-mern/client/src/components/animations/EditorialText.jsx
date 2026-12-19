import React from "react";
import { motion } from "framer-motion";

// Heading animations shared by the teal-themed pages

const EASE = [0.16, 1, 0.3, 1];

/**
 * One heading line that slides up from behind a mask. The parent heading drives it with
 * initial="hidden" and animate/whileInView="show": the masked line itself is clipped,
 * so it can never be the element that watches for scrolling into view.
 * The right padding keeps italic overhang from being clipped.
 */
export function RevealLine({ children, delay = 0 }) {
  return (
    <span className="block overflow-hidden pb-[0.08em] pr-[0.12em]">
      <motion.span
        className="block"
        variants={{
          hidden: { y: "105%" },
          show: { y: "0%", transition: { duration: 1.05, delay, ease: EASE } },
        }}
      >
        {children}
      </motion.span>
    </span>
  );
}

// Deterministic per-letter offset (-60%..60% and -15deg..15deg), so letters scatter the same way every time
function letterWobble(i) {
  const a = Math.sin(i * 12.9898) * 43758.5453;
  const b = Math.sin((i + 1) * 78.233) * 12543.185;
  return { y: (a - Math.floor(a) - 0.5) * 120, r: (b - Math.floor(b) - 0.5) * 30 };
}

/**
 * Text whose letters rise into place one after another from slightly scattered positions.
 * Driven by the parent's initial="hidden" and animate/whileInView="show". Screen readers get the plain text.
 */
export function SplitLetters({ text, delay = 0, stagger = 0.03, className = "" }) {
  const words = text.split(" ");
  let index = 0;
  return (
    <span className={`block ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, w) => (
          <React.Fragment key={w}>
            <span className="inline-block whitespace-nowrap">
              {[...word].map((ch) => {
                const i = index++;
                const { y, r } = letterWobble(i);
                return (
                  <motion.span
                    key={i}
                    className="inline-block will-change-transform"
                    variants={{
                      hidden: { opacity: 0, y: `${70 + y}%`, rotate: r },
                      show: {
                        opacity: 1,
                        y: "0%",
                        rotate: 0,
                        transition: { duration: 1, delay: delay + i * stagger, ease: EASE },
                      },
                    }}
                  >
                    {ch}
                  </motion.span>
                );
              })}
            </span>
            {w < words.length - 1 && " "}
          </React.Fragment>
        ))}
      </span>
    </span>
  );
}
