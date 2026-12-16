import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLenis } from "../../components/animations/smoothScrollStore";
import { CinematicScene } from "../../components/three/CinematicScene";
import { SITE_CONFIG } from "../../utils/constants";

gsap.registerPlugin(ScrollTrigger);

const CHAPTERS = [
  {
    id: "01",
    eyebrow: "01 / OUR PHILOSOPHY",
    title: "BUILT TO COMMAND ATTENTION.",
    body: "We shape founder conversations and brand stories into engaging podcasts and videos that audiences stay for.",
    side: "left",
    range: [0.36, 0.45],
  },
  {
    id: "02",
    eyebrow: "02 / OUR APPROACH",
    title: "HOOKS. PACING. PRECISION.",
    body: "Every frame, sound cue, and cut is engineered around viewer psychology and platform retention curves.",
    side: "right",
    range: [0.46, 0.55],
  },
  {
    id: "03",
    eyebrow: "03 / WHAT WE CREATE",
    title: "PODCASTS THAT SCALE BRANDS.",
    body: "From full-scale podcast productions to short-form content and SaaS launch videos built around the stories your business has to tell.",
    side: "left",
    range: [0.56, 0.64],
  },
  {
    id: "04",
    eyebrow: "04 / OUR VISION",
    title: "REFUSE TO BLEND IN.",
    body: "We work with companies and media-led personalities looking to build industry authority through strategic media.",
    side: "right",
    range: [0.65, 0.74],
  },
];

function computeOpacity(p, start, end) {
  const fade = 0.025;
  if (p < start || p > end) return 0;
  if (p < start + fade) return (p - start) / fade;
  if (p > end - fade) return (end - p) / fade;
  return 1;
}

function getTickState(p) {
  const show = p >= 0.35 && p <= 0.81;
  let active = 0;
  if (p >= 0.35 && p < 0.455) active = 0;
  else if (p >= 0.455 && p < 0.555) active = 1;
  else if (p >= 0.555 && p < 0.645) active = 2;
  else if (p >= 0.645 && p < 0.745) active = 3;
  else if (p >= 0.745) active = 4;
  return { show, active };
}

function setLayerOpacity(el, opacity, threshold = 0.01) {
  if (!el) return;
  const visible = opacity > threshold;
  el.style.opacity = visible ? String(opacity) : "0";
  el.style.visibility = visible ? "visible" : "hidden";
}

export function ImmersiveExperience() {
  const containerRef = useRef(null);
  const scrollProgressRef = useRef(0);
  // Smooth scrolling is site-wide now (SmoothScrollProvider in the layout)
  const lenis = useLenis();
  const triggerRef = useRef(null);
  const scrollPromptRef = useRef(null);
  const gridRef = useRef(null);
  const frame16Ref = useRef(null);
  const heroRef = useRef(null);
  const chapterRefs = useRef([]);
  const [sceneActive, setSceneActive] = useState(true);
  const [ticksState, setTicksState] = useState({ show: false, active: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => setSceneActive(entry.isIntersecting),
      { threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    let lastShow = false;
    let lastActive = 0;

    const applyProgress = (p) => {
      scrollProgressRef.current = p;

      const scrollPromptOpacity = p < 0.09 ? 1 - p / 0.09 : 0;
      const gridOpacity = p >= 0.8 ? Math.min(1, (p - 0.8) / 0.1) : 0;
      const frame16Opacity = computeOpacity(p, 0.75, 0.83);
      const heroOpacity = p >= 0.835 ? Math.min(1, (p - 0.835) / 0.08) : 0;

      setLayerOpacity(scrollPromptRef.current, scrollPromptOpacity, 0.02);
      setLayerOpacity(gridRef.current, gridOpacity, 0.005);
      setLayerOpacity(frame16Ref.current, frame16Opacity, 0.01);
      setLayerOpacity(heroRef.current, heroOpacity, 0.01);

      CHAPTERS.forEach((ch, idx) => {
        const op = computeOpacity(p, ch.range[0], ch.range[1]);
        setLayerOpacity(chapterRefs.current[idx], op, 0.01);
      });

      const nextTicks = getTickState(p);
      if (nextTicks.show !== lastShow || nextTicks.active !== lastActive) {
        lastShow = nextTicks.show;
        lastActive = nextTicks.active;
        setTicksState(nextTicks);
      }
    };

    applyProgress(0);

    const ctx = gsap.context(() => {
      triggerRef.current = ScrollTrigger.create({
        trigger: containerRef.current,
        start: "top top",
        end: "+=2500",
        pin: true,
        pinSpacing: true,
        refreshPriority: 10,
        scrub: 0.5,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => applyProgress(self.progress),
      });
    }, containerRef);

    const refreshTimer = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 150);

    return () => {
      clearTimeout(refreshTimer);
      ctx.revert();
      triggerRef.current = null;
    };
  }, []);

  const skipIntro = () => {
    const targetY = triggerRef.current ? triggerRef.current.end : 2500;
    if (lenis) {
      lenis.scrollTo(targetY, { duration: 1.1 });
    } else {
      window.scrollTo({ top: targetY, behavior: "smooth" });
    }
  };

  const { show: showTicks, active: activeTick } = ticksState;

  return (
    <section
      ref={containerRef}
      id="immersive-entrance"
      className="relative w-full h-[100svh] min-h-[640px] bg-[#000A0A] overflow-hidden select-none"
    >
      {/* ── Live 3D Image-Driven WebGL Canvas ── */}
      <div className="absolute inset-0 z-0">
        <CinematicScene scrollProgressRef={scrollProgressRef} active={sceneActive} />
      </div>

      {/* ── Subtle Top Navbar Scrim, Radial Edge Vignette & Mobile Bottom Readability Scrim ── */}
      <div
        className="absolute inset-x-0 top-0 h-28 z-10 pointer-events-none"
        style={{
          background:
            "linear-gradient(to bottom, rgba(0,10,10,0.75) 0%, rgba(0,10,10,0.32) 55%, transparent 100%)",
        }}
      />
      <div
        className="absolute inset-0 z-10 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, transparent 45%, rgba(0,10,10,0.65) 100%)",
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-[52%] z-10 pointer-events-none lg:hidden"
        style={{
          background:
            "linear-gradient(to top, rgba(0,10,10,0.97) 0%, rgba(0,10,10,0.78) 58%, transparent 100%)",
        }}
      />

      {/* ── Architectural Thin Vertical Grid Hairlines (Act IV) ── */}
      <div
        ref={gridRef}
        className="absolute inset-0 z-10 pointer-events-none transition-opacity duration-500"
        style={{ opacity: 0, visibility: "hidden" }}
      >
        <div className="max-w-[1440px] mx-auto h-full px-6 sm:px-10 lg:px-14 relative">
          <div className="absolute inset-y-0 left-6 sm:left-10 lg:left-14 w-px bg-white/12" />
          <div className="hidden lg:block absolute inset-y-0 left-1/3 w-px bg-white/10" />
          <div className="hidden lg:block absolute inset-y-0 left-2/3 w-px bg-white/10" />
          <div className="absolute inset-y-0 right-6 sm:right-10 lg:right-14 w-px bg-white/12" />
        </div>
      </div>

      {/* ── Act I: Bottom "SCROLL TO ENTER" + Quick "SKIP INTRO" Cue ── */}
      <div
        ref={scrollPromptRef}
        className="absolute bottom-14 inset-x-0 z-20 px-6 sm:px-10 lg:px-14 flex items-end justify-end gap-3 pointer-events-none"
        style={{ opacity: 1 }}
      >
        <div className="flex gap-3 pointer-events-auto">
          <button
            type="button"
            onClick={skipIntro}
            className="font-poppins text-[10px] sm:text-[11px] tracking-[0.22em] uppercase text-white bg-[#000A0A]/70 backdrop-blur-sm border border-white/35 px-4 py-1.5 rounded-full hover:bg-white hover:text-[#000A0A] transition-colors cursor-pointer"
          >
            SKIP INTRO ↓
          </button>
        </div>
        <div className="w-px h-7 bg-gradient-to-b from-white/70 to-transparent" />
      </div>

      {/* ── Act III: 5-Tick Chapter Progress Indicator ── */}
      {showTicks && (
        <div
          className={`hidden lg:flex flex-col gap-3 z-20 absolute top-1/2 -translate-y-1/2 transition-all duration-300 ${activeTick === 1 || activeTick === 3 ? "left-10 lg:left-14" : "right-10 lg:right-14"
            }`}
          aria-hidden="true"
        >
          {[0, 1, 2, 3, 4].map((idx) => {
            const isActive = idx === activeTick;
            return (
              <div key={idx} className="flex items-center justify-center">
                <span
                  className={`block w-[2px] transition-all duration-300 ${isActive
                    ? "h-8 bg-white shadow-[0_0_12px_rgba(255,255,255,0.5)]"
                    : "h-4 bg-white/25"
                    }`}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* ── Act III: Editorial Chapters 01–04 ── */}
      {CHAPTERS.map((ch, idx) => {
        const isRight = ch.side === "right";
        return (
          <div
            key={ch.id}
            ref={(el) => {
              chapterRefs.current[idx] = el;
            }}
            className="absolute inset-0 z-20 pointer-events-none flex items-end lg:items-center pb-12 lg:pb-0"
            style={{ opacity: 0, visibility: "hidden" }}
          >
            <div
              className="hidden lg:block absolute inset-y-0 w-[42%] pointer-events-none"
              style={{
                [isRight ? "right" : "left"]: 0,
                background: isRight
                  ? "linear-gradient(to left, rgba(0,10,10,0.88) 0%, rgba(0,10,10,0.5) 65%, transparent 100%)"
                  : "linear-gradient(to right, rgba(0,10,10,0.88) 0%, rgba(0,10,10,0.5) 65%, transparent 100%)",
              }}
            />
            <div className="relative z-10 max-w-[1440px] w-full mx-auto px-6 sm:px-10 lg:px-14">
              <div
                className={`max-w-[390px] lg:max-w-[430px] ${isRight ? "lg:ml-auto lg:text-right" : "lg:mr-auto text-left"
                  }`}
              >
                <div
                  className={`flex items-center gap-3 mb-4 ${isRight ? "lg:justify-end" : "justify-start"
                    }`}
                >
                  {!isRight && <span className="w-7 h-px bg-white/40" />}
                  <span className="font-poppins text-[11px] sm:text-[12px] font-medium tracking-[0.22em] uppercase text-white/70">
                    {ch.eyebrow}
                  </span>
                  {isRight && <span className="hidden lg:inline-block w-7 h-px bg-white/40" />}
                </div>
                <h2 className="font-inria font-medium uppercase text-white text-[30px] sm:text-[38px] lg:text-[44px] leading-[1.08] tracking-[-0.01em] mb-4">
                  {ch.title}
                </h2>
                <p className="font-poppins font-light text-white/75 text-[14px] sm:text-[15.5px] leading-[1.7]">
                  {ch.body}
                </p>
              </div>
            </div>
          </div>
        );
      })}

      {/* ── Act III Finale (Frame 16): THINK. CREATE. DOMINATE. ── */}
      <div
        ref={frame16Ref}
        className="absolute inset-x-0 bottom-0 pt-24 pb-10 sm:pb-14 z-20 pointer-events-none px-6 text-center"
        style={{
          opacity: 0,
          visibility: "hidden",
          background:
            "linear-gradient(to top, rgba(0,10,10,0.94) 0%, rgba(0,10,10,0.72) 55%, transparent 100%)",
        }}
      >
        <p className="font-inria font-medium uppercase text-white text-[26px] sm:text-[36px] lg:text-[46px] tracking-[0.06em] leading-[1.08] max-w-[1100px] mx-auto">
          THINK. CREATE. DOMINATE.
        </p>
      </div>

      {/* ── Act IV (Frames 17–18): Podcast & Creative Agency Hero ── */}
      <div
        ref={heroRef}
        className="absolute inset-0 z-20 flex items-end lg:items-center pb-10 sm:pb-14 lg:pb-0 pointer-events-none"
        style={{ opacity: 0, visibility: "hidden" }}
      >
        <div className="max-w-[1440px] w-full mx-auto px-6 sm:px-10 lg:px-14">
          <div className="max-w-[600px] xl:max-w-[680px] pointer-events-auto">
            <div className="flex items-center gap-3 mb-4 sm:mb-5">
              <span className="w-8 h-px bg-white/40" />
              <span className="font-poppins text-[11px] sm:text-[12px] font-medium tracking-[0.22em] uppercase text-white/70">
                PODCAST &amp; CREATIVE MEDIA AGENCY
              </span>
            </div>

            <h1 className="font-inria font-medium uppercase text-white text-[38px] sm:text-[56px] lg:text-[74px] leading-[1.0] tracking-[-0.015em] mb-5 sm:mb-6">
              PODCASTS BUILT
              <br />
              <span className="accent-italic">TO SCALE.</span>
            </h1>

            <p className="font-poppins font-light text-white/70 text-[14px] sm:text-[17px] leading-[1.7] max-w-[500px] mb-8 sm:mb-10">
              End-to-end podcast editing, viral short-form clips, long-form YouTube, and SaaS video production for brands that refuse to blend in.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 sm:gap-4">
              <a
                href={SITE_CONFIG.calendlyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-white text-[#000A0A] font-poppins text-[12px] font-semibold tracking-[0.16em] uppercase hover:bg-white/85 transition-colors duration-300"
              >
                BOOK A STRATEGY CALL
                <span aria-hidden="true">→</span>
              </a>

              <a
                href="/our-work"
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full border border-white/30 text-white font-poppins text-[12px] font-medium tracking-[0.16em] uppercase hover:border-white hover:bg-white/10 transition-colors duration-300"
              >
                WATCH OUR WORK
                <span aria-hidden="true">→</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
