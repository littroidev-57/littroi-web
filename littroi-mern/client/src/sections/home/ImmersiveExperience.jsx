import React, { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLenis } from "../../components/animations/smoothScrollStore";
import { SITE_CONFIG } from "../../utils/constants";
import { entranceDoorsSrc } from "../../components/three/doorsImage";
import { DoorsPoster } from "./DoorsPoster";

const CinematicScene = lazy(() =>
  import("../../components/three/CinematicScene").then((m) => ({
    default: m.CinematicScene,
  })),
);

gsap.registerPlugin(ScrollTrigger);

/**
 * If the 3D scene's code can't be downloaded (flaky network, or a deploy replaced the old
 * files while the page was open), render nothing instead of letting the error blank the whole
 * page. The doors poster then simply stays up.
 */
class SceneLoadBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const CHAPTERS = [
  {
    id: "01",
    title: "LET YOUR EXPERTISE SPEAK.",
    body: "You have spent years mastering your industry.\nWe turn that knowledge into business podcasts worth listening to.",
    side: "left",
    range: [0.36, 0.45],
  },
  {
    id: "02",
    title: "EVERY SECOND EARNS ITS PLACE.",
    body: "From the opening hook to the final cut,\nwe shape the conversation so viewers stay for what truly matters.",
    side: "right",
    range: [0.46, 0.55],
  },
  {
    id: "03",
    title: "ONE RECORDING.\nA WIDER REACH.",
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

function computeOpacity(p, start, end) {
  const fade = 0.025;
  if (p < start || p > end) return 0;
  if (p < start + fade) return (p - start) / fade;
  if (p > end - fade) return (end - p) / fade;
  return 1;
}

function getTickState(p) {
  const show = p >= 0.35 && p <= 0.825;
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
  const spotlightRef = useRef(null);
  const finaleRef = useRef(null);
  const heroRef = useRef(null);
  const chapterRefs = useRef([]);
  const [sceneActive, setSceneActive] = useState(true);
  const [ticksState, setTicksState] = useState({ show: false, active: 0 });
  // Static doors poster over the canvas until the 3D scene has drawn its first frame
  const [sceneReady, setSceneReady] = useState(false);
  const [posterGone, setPosterGone] = useState(false);
  const handleSceneReady = useCallback(() => setSceneReady(true), []);

  useEffect(() => {
    if (!sceneReady) return undefined;
    // Unmount once the fade below has finished, so it costs nothing while scrolling
    const timer = window.setTimeout(() => setPosterGone(true), 600);
    return () => window.clearTimeout(timer);
  }, [sceneReady]);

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

    const applyProgress = (p) => {
      scrollProgressRef.current = p;

      const scrollPromptOpacity = p < 0.09 ? 1 - p / 0.09 : 0;
      const finaleOpacity = computeOpacity(p, 0.75, 0.83);
      const heroOpacity = p >= 0.835 ? Math.min(1, (p - 0.835) / 0.08) : 0;
      const statueLight = p >= 0.28 ? Math.min(1, (p - 0.28) / 0.12) : 0;
      const heroShift = p >= 0.82 ? Math.min(1, (p - 0.82) / 0.14) : 0;
      const heroEase = heroShift * heroShift * (3 - 2 * heroShift);

      setLayerOpacity(scrollPromptRef.current, scrollPromptOpacity, 0.02);
      setLayerOpacity(finaleRef.current, finaleOpacity, 0.01);
      setLayerOpacity(heroRef.current, heroOpacity, 0.01);
      if (spotlightRef.current) {
        spotlightRef.current.style.opacity = String(statueLight);
        spotlightRef.current.style.transform = `translate3d(${heroEase * 23}vw, 0, 0)`;
      }

      // Lift edge vignette & mobile scrim during the finale so the words stay bright white
      [vignetteRef.current, scrimRef.current].forEach((el) => {
        if (el) el.style.opacity = String(1 - finaleOpacity);
      });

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
        end: `+=${SCROLL_PX}`,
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
      className="relative w-full h-[100svh] min-h-[540px] bg-[#000908] overflow-hidden select-none"
      style={{
        background:
          "radial-gradient(ellipse 90% 95% at 50% 45%, #001512 0%, #000A09 55%, #000505 100%)",
      }}
    >
      {/* ── Subtle Statue Spotlight (behind text & statue for depth) ── */}
      <div
        ref={spotlightRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 will-change-transform"
        style={{
          opacity: 0,
          background:
            "radial-gradient(ellipse 34% 48% at 50% 43%, rgba(28, 130, 114, 0.22) 0%, rgba(0, 68, 58, 0.11) 42%, transparent 74%)",
        }}
      />

      {/* ── Act III Finale: THINK. CREATE. DOMINATE. (behind statue head, preserving 3D depth overlap) ── */}
      <p className="sr-only">Think. Create. Dominate.</p>
      <div
        ref={finaleRef}
        aria-hidden="true"
        className="finale-line pointer-events-none absolute inset-x-0 top-[clamp(76px,11svh,120px)] lg:top-[clamp(86px,11svh,130px)] z-0 flex flex-wrap md:flex-nowrap items-center justify-center gap-x-[0.5em] lg:gap-x-[0.65em] gap-y-1.5 px-3 sm:px-6 text-center font-syne font-bold uppercase leading-none tracking-[0.04em] text-white"
        style={{ opacity: 0, visibility: "hidden" }}
      >
        <span>THINK.</span>
        <span>CREATE.</span>
        <span>DOMINATE.</span>
      </div>

      {/* ── Live 3D Image-Driven WebGL Canvas ── */}
      <div className="absolute inset-0 z-0">
        <SceneLoadBoundary>
          <Suspense fallback={null}>
            <CinematicScene
              scrollProgressRef={scrollProgressRef}
              active={sceneActive}
              onReady={handleSceneReady}
            />
          </Suspense>
        </SceneLoadBoundary>
        {/* Doors poster (image preloaded from index.html): the 3D scene's first frame, painted as
            soon as the image arrives and kept over the canvas until the 3D doors are drawn, then
            faded out, so the hand-over is invisible. */}
        {!posterGone && <DoorsPoster src={entranceDoorsSrc} hidden={sceneReady} />}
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

      {/* ── Act III: Minimal Right-Side Vertical Progress Indicator ── */}
      {showTicks && (
        <div
          className="hidden lg:flex flex-col gap-2.5 z-20 absolute top-1/2 -translate-y-1/2 right-5 lg:right-6"
          aria-hidden="true"
        >
          {[0, 1, 2, 3, 4].map((idx) => {
            const isActive = idx === activeTick;
            return (
              <div key={idx} className="flex items-center justify-center">
                <span
                  className={`block w-[1.5px] rounded-full transition-all duration-300 ${isActive
                    ? "h-6 bg-white/85"
                    : "h-3 bg-white/20"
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
                className={`max-w-[390px] lg:max-w-[430px] ${isRight ? "lg:ml-auto lg:pr-8 lg:text-right" : "lg:mr-auto text-left"
                  }`}
              >
                <h2 className="font-inria font-medium uppercase text-white text-[30px] sm:text-[38px] lg:text-[44px] leading-[1.08] tracking-[-0.01em] mb-4 whitespace-pre-line">
                  {ch.title}
                </h2>
                <p className="font-poppins font-light text-white/75 text-[14px] sm:text-[15.5px] leading-[1.7] whitespace-pre-line">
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

              <Link
                to="/our-work"
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full border border-white/30 text-white font-poppins text-[12px] font-medium tracking-[0.16em] uppercase hover:border-white hover:bg-white/10 transition-colors duration-300"
              >
                WATCH OUR WORK
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
