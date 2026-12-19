import React, { useEffect, useRef } from "react";
import gsap from "gsap";

/**
 * Act III finale: THINK. / CREATE. / DOMINATE. on one horizontal line behind the statue.
 *
 * The words live in a layer *under* the transparent 3D canvas, so the marble really covers them:
 * their letters come out from behind it. CREATE is centred on the statue and opens around it so it
 * stays readable. On phones and portrait tablets the words stack and each opens around the marble.
 * The layout is in index.css (`.finale-*`).
 *
 * The parent plays it by calling `seekRef.current(t)`:
 *   t = 0 -> 1                       the words arrive, one beat each
 *   t = 1 -> FINALE_DURATION         the line parts and clears for the hero
 */
export const FINALE_DURATION = 1.25;

/** Horizontal centre of an element inside `root`, ignoring any transform in progress */
function layoutCenterX(el, root) {
  let x = el.offsetWidth / 2;
  let node = el;
  while (node && node !== root) {
    x += node.offsetLeft;
    node = node.offsetParent;
  }
  return x;
}

function Letters({ text }) {
  return Array.from(text).map((ch, i) => (
    <span key={i} data-letter className="inline-block will-change-transform">
      {ch}
    </span>
  ));
}

/** Each letter twice: a hairline outline, and the solid glyph that fills it from the base up */
function CarvedLetters({ text }) {
  return Array.from(text).map((ch, i) => (
    <span key={i} data-letter className="relative inline-block will-change-transform">
      <span
        data-outline
        className="block text-transparent"
        style={{ WebkitTextStroke: "1px rgba(255,255,255,0.85)" }}
      >
        {ch}
      </span>
      <span data-fill className="absolute inset-0 block">
        {ch}
      </span>
    </span>
  ));
}

/** A word in two halves, with the statue's gap between them */
function Word({ wordRef, name, halves, children: Half }) {
  return (
    <div ref={wordRef} className={`finale-word finale-${name}`}>
      <span className="justify-self-end">
        <Half text={halves[0]} />
      </span>
      <span className="justify-self-start">
        <Half text={halves[1]} />
      </span>
    </div>
  );
}

export function FinaleWords({ seekRef }) {
  const rootRef = useRef(null);
  const thinkRef = useRef(null);
  const createRef = useRef(null);
  const dominateRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const think = thinkRef.current;
    const create = createRef.current;
    const dominate = dominateRef.current;
    const letters = (word) => Array.from(word.querySelectorAll("[data-letter]"));

    let timeline = null;
    let time = 0;
    let shown = null;

    const render = () => {
      const visible = time > 0.001 && time < FINALE_DURATION - 0.001;
      if (visible !== shown) {
        shown = visible;
        root.style.visibility = visible ? "visible" : "hidden";
        // Measure again on every entry, so late fonts and resizes never leave stale offsets
        if (visible && timeline) timeline.time(0).invalidate();
      }
      if (timeline) timeline.time(time);
    };

    seekRef.current = (t) => {
      if (t === time && shown !== null) return;
      time = t;
      render();
    };

    const remeasure = () => {
      if (!timeline) return;
      timeline.time(0).invalidate();
      render();
    };

    const mm = gsap.matchMedia();
    mm.add(
      {
        motion: "(prefers-reduced-motion: no-preference)",
        reduced: "(prefers-reduced-motion: reduce)",
      },
      ({ conditions }) => {
        const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
        const words = [think, create, dominate];

        if (conditions.reduced) {
          words.forEach((word, i) => {
            tl.fromTo(word, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.16 }, 0.06 + i * 0.26);
          });
          tl.to(words, { autoAlpha: 0, duration: 0.2 }, 1);
        } else {
          const toStatue = (_, el) => root.offsetWidth / 2 - layoutCenterX(el, root);

          // THINK: a thought coming into focus, drifting out of the marble to the left
          const thinkLetters = letters(think);
          tl.fromTo(
            thinkLetters,
            { x: toStatue, filter: "blur(12px)" },
            { x: 0, filter: "blur(0px)", duration: 0.24, ease: "power3.out", stagger: 0.022 },
            0.03
          );
          tl.fromTo(
            thinkLetters,
            { opacity: 0 },
            { opacity: 1, duration: 0.06, stagger: 0.022 },
            0.03
          );

          // CREATE: outlines assemble from above and below, then fill from the base up
          const createLetters = letters(create);
          const at = 0.3;
          tl.fromTo(
            createLetters,
            { yPercent: (i) => (i % 2 ? 110 : -110), opacity: 0 },
            { yPercent: 0, opacity: 1, duration: 0.15, ease: "power3.out", stagger: 0.014 },
            at
          );
          tl.fromTo(
            create.querySelectorAll("[data-fill]"),
            { clipPath: "inset(100% -10% 0% -10%)" },
            {
              clipPath: "inset(0% -10% 0% -10%)",
              duration: 0.13,
              ease: "power2.inOut",
              stagger: 0.016,
            },
            at + 0.12
          );
          // The stroke thickens the glyphs, so it goes once they are filled
          tl.fromTo(
            create.querySelectorAll("[data-outline]"),
            { opacity: 1 },
            { opacity: 0, duration: 0.08, stagger: 0.016 },
            at + 0.25
          );

          // DOMINATE: letters leave the statue as tall as its columns and slam down to size
          const dominateLetters = letters(dominate);
          const lead = { each: 0.012, from: "end" };
          tl.fromTo(
            dominateLetters,
            { x: toStatue, scaleY: 3.4 },
            { x: 0, duration: 0.2, ease: "expo.out", stagger: lead },
            0.56
          );
          tl.to(dominateLetters, { scaleY: 1, duration: 0.12, ease: "power4.in", stagger: lead }, 0.63);
          tl.fromTo(
            dominateLetters,
            { opacity: 0 },
            { opacity: 1, duration: 0.05, ease: "power1.in", stagger: lead },
            0.56
          );

          // Exit: the line parts around the statue
          const away = () => root.offsetWidth * 0.16;
          tl.to(think, { x: () => -away(), autoAlpha: 0, duration: 0.22, ease: "power2.in" }, 1);
          tl.to(dominate, { x: away, autoAlpha: 0, duration: 0.22, ease: "power2.in" }, 1);
          tl.to(create, { scale: 1.12, autoAlpha: 0, duration: 0.2, ease: "power2.in" }, 1);
        }

        tl.set({}, {}, FINALE_DURATION);
        timeline = tl;
        render();
        return () => {
          timeline = null;
        };
      }
    );

    window.addEventListener("resize", remeasure);
    return () => {
      window.removeEventListener("resize", remeasure);
      mm.revert();
      seekRef.current = null;
    };
  }, [seekRef]);

  return (
    <>
      <p className="sr-only">Think. Create. Dominate.</p>

      <div
        ref={rootRef}
        aria-hidden="true"
        className="finale-line absolute inset-0 z-0 overflow-hidden pointer-events-none font-inria font-semibold uppercase text-white leading-none tracking-[-0.01em]"
        style={{ visibility: "hidden" }}
      >
        <Word wordRef={thinkRef} name="think" halves={["TH", "INK."]}>
          {Letters}
        </Word>
        <Word wordRef={createRef} name="create" halves={["CRE", "ATE."]}>
          {CarvedLetters}
        </Word>
        <Word wordRef={dominateRef} name="dominate" halves={["DOMI", "NATE."]}>
          {Letters}
        </Word>
      </div>
    </>
  );
}
