import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SITE_CONFIG } from "../../utils/constants";

gsap.registerPlugin(ScrollTrigger);

// Deterministic pseudo-random wobble per letter index, kept compact so letters
// never drop into the bottom CTA bar on tall or wide screens.
function seededWobble(i) {
  const seed = Math.sin(i * 12.9898) * 43758.5453;
  const frac = seed - Math.floor(seed);
  const y = (frac - 0.5) * 56; // -28% to +28%
  const seed2 = Math.sin((i + 1) * 78.233) * 12543.185;
  const frac2 = seed2 - Math.floor(seed2);
  const r = (frac2 - 0.5) * 24; // -12deg to +12deg
  return { y, r };
}

export function CtaMarqueeSection({
  text = "Ready to make your brand impossible to ignore?",
}) {
  const sectionRef = useRef(null);
  const textRef = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const section = sectionRef.current;
    const el = textRef.current;
    if (!section || !el) return;

    let panTween = null;
    let ctx;
    let resizeObserver;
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
            span.className = "inline-block w-[0.28em] flex-shrink-0";
            span.style.fontFamily = "inherit";
            span.textContent = "\u00A0";
          } else {
            const { y, r } = seededWobble(letterIdx++);
            span.className = "letter inline-block";
            span.style.display = "inline-block";
            span.style.transformOrigin = "center center";
            span.style.fontFamily = "inherit";
            span.style.transform = `translate3d(0, ${y.toFixed(2)}%, 0) rotate(${r.toFixed(2)}deg)`;
            span.textContent = ch;
            letterItems.push({ el: span, y, r, offsetLeft: 0, lastT: -1 });
          }
          el.appendChild(span);
        }

        let scrollDist = Math.max(0, el.scrollWidth - window.innerWidth);
        let vw = window.innerWidth;
        const proxy = { p: 0 };

        const measure = () => {
          vw = window.innerWidth;
          scrollDist = Math.max(0, el.scrollWidth - vw);
          for (let i = 0; i < letterItems.length; i++) {
            letterItems[i].offsetLeft = letterItems[i].el.offsetLeft;
            letterItems[i].lastT = -1;
          }
        };

        // Update BOTH the track's horizontal slide and every letter's wobble from
        // the exact same scrubbed tween value so they never lag or desync.
        const applyFrame = () => {
          const xOffset = -proxy.p * scrollDist;
          el.style.transform = `translate3d(${xOffset.toFixed(2)}px, 0, 0)`;

          const enterX = vw * 1.0;
          const settleX = vw * 0.52;
          const spanRange = Math.max(1, enterX - settleX);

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

        measure();
        applyFrame();

        // Cap pin duration so the sentence pans briskly across ~3.2 screens
        const getPinLength = () => Math.min(scrollDist, window.innerHeight * 3.2);

        panTween = gsap.to(proxy, {
          p: 1,
          ease: "none",
          onUpdate: applyFrame,
          scrollTrigger: {
            trigger: section,
            pin: true,
            pinSpacing: true,
            scrub: 0.35,
            start: "top top",
            end: () => `+=${getPinLength()}`,
            invalidateOnRefresh: true,
            anticipatePin: 1,
            onRefreshInit: measure,
            onRefresh: applyFrame,
          },
        });

        // Re-measure whenever font metrics or viewport width change text width
        if (typeof ResizeObserver !== "undefined") {
          let lastWidth = el.scrollWidth;
          resizeObserver = new ResizeObserver(() => {
            if (el.scrollWidth !== lastWidth) {
              lastWidth = el.scrollWidth;
              ScrollTrigger.refresh();
            }
          });
          resizeObserver.observe(el);
        }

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
      resizeObserver?.disconnect();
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
      className="relative flex h-[100svh] min-h-[560px] w-full flex-col justify-center overflow-clip border-t border-white/10 text-white select-none"
    >
      <div className="relative flex w-full items-center overflow-hidden pb-24 sm:pb-28">
        <p
          ref={textRef}
          className="relative flex w-max items-center whitespace-nowrap text-[22vw] leading-[0.95] tracking-tighter will-change-transform lg:text-[15vw] font-extrabold"
          style={{
            fontFamily: "'Syne', 'Benzin', sans-serif",
            fontWeight: 800,
            margin: 0,
            paddingLeft: "100vw",
            paddingRight: "100vw",
            color: "#FFFFFF",
          }}
        >
          {text}
        </p>
      </div>

      {/* Actionable Closing Conversion Bar — always pinned cleanly above the track */}
      <div className="pointer-events-auto absolute bottom-8 sm:bottom-12 inset-x-0 z-30 flex flex-wrap items-center justify-center gap-3.5 px-6">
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
    </section>
  );
}