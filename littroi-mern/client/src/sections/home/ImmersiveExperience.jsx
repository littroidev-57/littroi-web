import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLenis } from "../../components/animations/smoothScrollStore";
import { SITE_CONFIG } from "../../utils/constants";
import { FINALE_DURATION, FinaleWords } from "./FinaleWords";
import { useStoryStops } from "./useStoryStops";
import entranceDoorsImg from "../../assets/immersive/Group 1512.webp";

const CinematicScene = lazy(() =>
  import("../../components/three/CinematicScene").then((m) => ({
    default: m.CinematicScene,
  })),
);

gsap.registerPlugin(ScrollTrigger);

const CHAPTERS = [
  {
    id: "01",
    title: "LET YOUR EXPERTISE SPEAK.",
    body: "You have spent years mastering your industry. We turn that knowledge into business podcasts worth listening to.",
    side: "left",
    range: [0.36, 0.45],
  },
  {
    id: "02",
    title: "EVERY SECOND EARNS ITS PLACE.",
    body: "From the opening hook to the final cut, we shape the conversation so viewers stay for what truly matters.",
    side: "right",
    range: [0.46, 0.55],
  },
  {
    id: "03",
    title: "ONE RECORDING.  A WIDER REACH.",
    body: "Full episodes, trailers, clips and YouTube optimization. We make every recording work across platforms.",
    side: "left",
    range: [0.56, 0.64],
  },
  {
    id: "04",
    title: "BE THE NAME THEY TURN TO.",
    body: "LITTROI helps business owners build podcasts that put their expertise in front of the people searching for answers.",
    side: "right",
    range: [0.65, 0.74],
  },
];

const SCROLL_PX = 2500;

// Scroll only decides when THINK / CREATE / DOMINATE come and go; they move on their own clock.
const FINALE_IN = 0.75;
const FINALE_OUT = 0.81;
const FINALE_PLAY_S = 1.9;
const FINALE_LEAVE_S = 0.5;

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
  const vignetteRef = useRef(null);
  const scrimRef = useRef(null);
  const finaleSeekRef = useRef(null);
  const finaleTimeRef = useRef(0);
  const { onProgress, onEnterBack } = useStoryStops({
    lenis,
    triggerRef,
    finaleReadyMs: FINALE_PLAY_S * 1000,
  });
  const heroRef = useRef(null);
  const chapterRefs = useRef([]);
  const [sceneActive, setSceneActive] = useState(true);
  const [ticksState, setTicksState] = useState({ show: false, active: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => setSceneActive(entry.isIntersecting),
      { threshold: 0.01 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    let lastShow = false;
    let lastActive = 0;

    const finale = { t: 0 };
    let finaleTarget = 0;

    const renderFinale = () => {
      finaleTimeRef.current = finale.t;
      finaleSeekRef.current?.(finale.t);
      // The edge vignette and phone scrim would grey out the words, so they lift while those are up
      const lift = gsap.utils.clamp(
        0,
        1,
        Math.min(finale.t / 0.1, (FINALE_DURATION - finale.t) / 0.15),
      );
      [vignetteRef.current, scrimRef.current].forEach((el) => {
        if (el) el.style.opacity = String(1 - lift);
      });
    };

    // 0 = not arrived yet, 1 = all three words up, FINALE_DURATION = parted for the hero
    const playFinaleTo = (target) => {
      if (target === finaleTarget) return;
      finaleTarget = target;
      // Rushing past (skip intro) before the words are up: put them away instead of flashing them
      const to = target > 1 && finale.t < 0.5 ? 0 : target;
      gsap.to(finale, {
        t: to,
        duration:
          to === 1 && finale.t < 1
            ? FINALE_PLAY_S * (1 - finale.t)
            : FINALE_LEAVE_S,
        ease: "none",
        overwrite: true,
        onUpdate: renderFinale,
      });
    };

    const applyProgress = (p) => {
      scrollProgressRef.current = p;
      playFinaleTo(p < FINALE_IN ? 0 : p <= FINALE_OUT ? 1 : FINALE_DURATION);

      const scrollPromptOpacity = p < 0.09 ? 1 - p / 0.09 : 0;
      const heroOpacity = p >= 0.835 ? Math.min(1, (p - 0.835) / 0.08) : 0;

      setLayerOpacity(scrollPromptRef.current, scrollPromptOpacity, 0.02);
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

    renderFinale();
    applyProgress(0);

    const ctx = gsap.context(() => {
      triggerRef.current = ScrollTrigger.create({
        trigger: containerRef.current,
        start: "top top",
        end: `+=${SCROLL_PX}`,
        pin: true,
        pinSpacing: true,
        refreshPriority: 10,
        scrub: 0.5,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          applyProgress(self.progress);
          onProgress(self.progress);
        },
        onEnterBack,
      });
    }, containerRef);

    const refreshTimer = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 150);

    return () => {
      clearTimeout(refreshTimer);
      gsap.killTweensOf(finale);
      ctx.revert();
      triggerRef.current = null;
    };
  }, [onProgress, onEnterBack]);

  const skipIntro = () => {
    const targetY = triggerRef.current ? triggerRef.current.end : SCROLL_PX;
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
      {/* ── Act III Finale: THINK. CREATE. DOMINATE. (under the canvas, so the statue covers them) ── */}
      <FinaleWords seekRef={finaleSeekRef} />

      {/* ── Live 3D Image-Driven WebGL Canvas ── */}
      <div className="absolute inset-0 z-0">
        <Suspense
          fallback={
            <img
              src={entranceDoorsImg}
              alt="Littroi Immersive Experience"
              className="w-full h-full object-cover object-center"
              decoding="async"
              fetchPriority="high"
            />
          }
        >
          <CinematicScene
            scrollProgressRef={scrollProgressRef}
            finaleTimeRef={finaleTimeRef}
            active={sceneActive}
          />
        </Suspense>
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
        ref={vignetteRef}
        className="absolute inset-0 z-10 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, transparent 45%, rgba(0,10,10,0.65) 100%)",
        }}
      />
      <div
        ref={scrimRef}
        className="absolute inset-x-0 bottom-0 h-[52%] z-10 pointer-events-none lg:hidden"
        style={{
          background:
            "linear-gradient(to top, rgba(0,10,10,0.97) 0%, rgba(0,10,10,0.78) 58%, transparent 100%)",
        }}
      />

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
          className={`hidden lg:flex flex-col gap-3 z-20 absolute top-1/2 -translate-y-1/2 transition-all duration-300 ${
            activeTick === 1 || activeTick === 3
              ? "left-10 lg:left-14"
              : "right-10 lg:right-14"
          }`}
          aria-hidden="true"
        >
          {[0, 1, 2, 3, 4].map((idx) => {
            const isActive = idx === activeTick;
            return (
              <div key={idx} className="flex items-center justify-center">
                <span
                  className={`block w-[2px] transition-all duration-300 ${
                    isActive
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
                className={`max-w-[390px] lg:max-w-[430px] ${
                  isRight ? "lg:ml-auto lg:text-right" : "lg:mr-auto text-left"
                }`}
              >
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

      {/* ── Act IV (Frames 17–18): Podcast & Creative Agency Hero ── */}
      <div
        ref={heroRef}
        className="absolute inset-0 z-20 flex items-end lg:items-center pb-10 sm:pb-14 lg:pb-0 pointer-events-none"
        style={{ opacity: 0, visibility: "hidden" }}
      >
        <div className="max-w-[1440px] w-full mx-auto px-6 sm:px-10 lg:px-14">
          <div className="max-w-[600px] xl:max-w-[680px] pointer-events-auto">
            <h1 className="font-inria font-medium uppercase text-white whitespace-nowrap text-[min(7vw,56px)] lg:text-[min(4.5vw,74px)] leading-[1.05] tracking-[-0.015em] mb-5 sm:mb-6">
              COMMAND YOUR NICHE.
              <br />
              <span className="font-syne">EARN THEIR TRUST.</span>
            </h1>

            <p className="font-poppins font-light text-white/70 text-[14px] sm:text-[17px] leading-[1.7] max-w-[500px] mb-8 sm:mb-10">
              You know your industry. Let LITTROI make your expertise known. We
              edit, package and optimize your business podcast so the right
              people can discover you.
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
