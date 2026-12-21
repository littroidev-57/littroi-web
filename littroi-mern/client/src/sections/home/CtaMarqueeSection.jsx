import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SITE_CONFIG } from "../../utils/constants";

gsap.registerPlugin(ScrollTrigger);

// Deterministic pseudo-random wobble per letter index, so any text
// length works without a hand-tuned per-character data array.
function seededWobble(i) {
  const seed = Math.sin(i * 12.9898) * 43758.5453;
  const frac = seed - Math.floor(seed);
  const y = (frac - 0.5) * 120; // -60% to +60%
  const seed2 = Math.sin((i + 1) * 78.233) * 12543.185;
  const frac2 = seed2 - Math.floor(seed2);
  const r = (frac2 - 0.5) * 30; // -15deg to +15deg
  return { y, r };
}

export function CtaMarqueeSection({
  text = "Ready to make your brand impossible to ignore?",
}) {
  const sectionRef = useRef(null);
  const pinRef = useRef(null);
  const textRef = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const section = sectionRef.current;
    const pin = pinRef.current;
    const el = textRef.current;
    if (!section || !pin || !el) return;

    let panTween = null;
    let ctx;
    let cancelled = false; // <-- guards against StrictMode double-invoke

    const setup = () => {
      if (cancelled) return; // effect was already cleaned up, bail out
      ctx = gsap.context(() => {
        el.replaceChildren();
        const letterItems = [];
        let letterIdx = 0;

        for (const ch of text) {
          const span = document.createElement("span");
          if (ch === " ") {
            span.className = "inline-block w-14 h-4 flex-shrink-0";
            span.style.fontFamily = "inherit";
            span.textContent = " ";
          } else {
            const { y, r } = seededWobble(letterIdx++);
            span.className = "letter inline-block";
            span.style.display = "inline-block";
            span.style.transformOrigin = "center center";
            span.style.fontFamily = "inherit";
            span.style.transform = `translate3d(0, ${y}%, 0) rotate(${r}deg)`;
            span.textContent = ch;
            letterItems.push({ el: span, y, r, offsetLeft: 0, lastT: -1 });
          }
          el.appendChild(span);
        }

        let scrollDist = Math.max(0, el.scrollWidth - window.innerWidth);
        let vw = window.innerWidth;

        const measure = () => {
          scrollDist = Math.max(0, el.scrollWidth - window.innerWidth);
          vw = window.innerWidth;
          for (let i = 0; i < letterItems.length; i++) {
            letterItems[i].offsetLeft = letterItems[i].el.offsetLeft;
          }
        };
        measure();

        // Single ScrollTrigger drives all letters (replaces ~38 per-letter ScrollTriggers + GPU layers)
        const updateLetters = (progress) => {
          const xOffset = -progress * scrollDist;
          const enterX = vw;
          const settleX = vw * 0.25;
          const spanRange = enterX - settleX;
          for (let i = 0; i < letterItems.length; i++) {
            const item = letterItems[i];
            const screenX = item.offsetLeft + xOffset;
            const raw = (enterX - screenX) / spanRange;
            const clamped = raw < 0 ? 0 : raw > 1 ? 1 : raw;
            if (clamped === item.lastT) continue;
            item.lastT = clamped;
            // power2.out easing: 1 - (1 - t)^2
            const inv = 1 - clamped;
            const remain = inv * inv;
            item.el.style.transform =
              remain === 0
                ? "translate3d(0, 0, 0)"
                : `translate3d(0, ${(item.y * remain).toFixed(2)}%, 0) rotate(${(item.r * remain).toFixed(2)}deg)`;
          }
        };

        // Cap pin duration so the sentence pans briskly across ~3.5 screens
        const getPinLength = () => Math.min(scrollDist, window.innerHeight * 3.5);

        panTween = gsap.to(el, {
          x: () => -scrollDist,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            pin,
            scrub: 0.5,
            start: "top top",
            end: () => `+=${getPinLength()}`,
            invalidateOnRefresh: true,
            anticipatePin: 1,
            onRefreshInit: measure,
            // A refresh (resize, late font) moves the letters but may not change progress, so
            // onUpdate wouldn't fire: re-apply the wobble against the new positions here.
            onRefresh: (self) => updateLetters(self.progress),
            onUpdate: (self) => updateLetters(self.progress),
          },
        });

        updateLetters(0);

        // Recalculate once everything (fonts/images) has truly settled
        requestAnimationFrame(() => ScrollTrigger.refresh());
      }, section);
    };

    const ready = document.fonts?.ready ?? Promise.resolve();
    ready.then(setup);

    const handleResize = () => ScrollTrigger.refresh();
    window.addEventListener("load", handleResize);
    window.addEventListener("resize", handleResize);

    return () => {
      cancelled = true; // stops a pending setup() from running after unmount
      window.removeEventListener("load", handleResize);
      window.removeEventListener("resize", handleResize);
      panTween?.scrollTrigger?.kill();
      panTween?.kill();
      ctx?.revert();
    };
  }, [text]);

  return (
    <section
      ref={sectionRef}
      id="brand-marquee"
      className="relative overflow-hidden w-full text-white border-t border-white/10"
    >
      <div
        ref={pinRef}
        className="relative flex h-screen w-full flex-col justify-center overflow-hidden select-none"
      >
        <p
          ref={textRef}
          className="relative flex w-max whitespace-nowrap px-[101vw] text-[25vw] leading-[0.9] tracking-tighter will-change-transform lg:text-[16vw] font-extrabold"
          style={{
            fontFamily: "'Syne', 'Benzin', sans-serif",
            fontWeight: 800,
            margin: 0,
            color: "#FFFFFF",
          }}
        >
          {text}
        </p>

        {/* Actionable Closing Conversion Bar */}
        <div className="absolute bottom-10 sm:bottom-14 inset-x-0 z-20 flex flex-wrap items-center justify-center gap-3.5 px-6">
          <a
            href={SITE_CONFIG.calendlyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-7 py-3.5 rounded-full bg-white text-[#000A0A] font-poppins text-[11.5px] font-semibold tracking-[0.18em] uppercase hover:bg-white/85 transition-all shadow-[0_12px_30px_-8px_rgba(0,0,0,0.45)]"
          >
            BOOK A STRATEGY CALL →
          </a>
          <Link
            to="/contact-us"
            className="px-7 py-3.5 rounded-full border border-white/20 bg-white/[0.04] backdrop-blur-sm text-white font-poppins text-[11.5px] font-medium tracking-[0.18em] uppercase hover:border-white/70 hover:bg-white/10 transition-colors"
          >
            START A PROJECT
          </Link>
        </div>
      </div>
    </section>
  );
}