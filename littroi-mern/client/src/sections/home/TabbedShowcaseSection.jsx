import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { X } from "lucide-react";
import { projectsAPI } from "../../services/api";
import { CarouselVideoPlayer } from "../../components/ui/CarouselVideoPlayer";
import { SITE_CONFIG } from "../../utils/constants";
import { cldImage } from "../../utils/cloudinary";
import { youtubeWebp } from "../../utils/youtube";

gsap.registerPlugin(ScrollTrigger);

function extractYoutubeId(urlOrId) {
  if (!urlOrId) return "";
  const trimmed = String(urlOrId).trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|shorts\/)|youtu\.be\/|\/v\/)([^#&?]*)/,
  );
  return match && match[1] ? match[1] : trimmed;
}

const SHOWCASE_TABS = [
  {
    id: "our-projects",
    label: "Our Projects",
    headingFirst: "Our",
    headingSecond: "Projects",
    desc: "Business podcasts, sharp edits and quality storytelling. Produced to the standard your expertise deserves.",
  },
  {
    id: "short-form",
    label: "Short Form",
    headingFirst: "Short",
    headingSecond: "Form",
    desc: "High-retention vertical Reels, Shorts, and TikToks designed to stop the scroll.",
  },
  {
    id: "podcast-clips",
    label: "Podcast Clips",
    headingFirst: "Podcast",
    headingSecond: "Clips",
    desc: "A single conversation deserves more than a single audience. LITTROI turns its best moments into clips built for distribution. Drag to explore.",
  },
  {
    id: "saas-video",
    label: "SaaS Video",
    headingFirst: "SaaS",
    headingSecond: "Video",
    desc: "Product walkthroughs and motion UI films built to boost adoption and demo conversions.",
  },
];

function ShowcaseLockup({ meta, className = "" }) {
  return (
    <div className={`flex flex-col items-center text-center ${className}`}>
      <h2
        className="m-0 uppercase text-white max-w-[820px]"
        style={{
          fontFamily: "'Syne', 'Benzin', sans-serif",
          fontSize: "clamp(26px, 3.6vw, 52px)",
          fontWeight: 500,
          lineHeight: 1.0,
          letterSpacing: "-0.015em",
        }}
      >
        {meta.headingFirst}{" "}
        <span className="font-syne">{meta.headingSecond}</span>
      </h2>

      <p
        className="mt-3 mb-5 max-w-[490px] text-white/70"
        style={{
          fontFamily: "'Poppins', sans-serif",
          fontSize: "clamp(13px, 1vw, 15.5px)",
          fontWeight: 300,
          lineHeight: 1.6,
        }}
      >
        {meta.desc}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3 pointer-events-auto">
        <a
          href={SITE_CONFIG.calendlyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="px-7 py-3.5 rounded-full bg-white text-[#000A0A] font-poppins text-[11.5px] font-semibold tracking-[0.16em] uppercase hover:bg-white/85 transition-all shadow-[0_12px_30px_-8px_rgba(0,0,0,0.45)]"
        >
          BOOK A STRATEGY CALL →
        </a>
        <Link
          to="/case-studies"
          className="px-6 py-3.5 rounded-full border border-white/20 bg-white/[0.04] backdrop-blur-sm text-white font-poppins text-[11.5px] font-medium tracking-[0.16em] uppercase hover:border-white/70 hover:bg-white/10 transition-colors"
        >
          CASE STUDIES
        </Link>
      </div>
    </div>
  );
}

const LANDSCAPE_SLOTS = 16;

function getShowcaseLayout(width, height = 900) {
  const isShortLaptop = width > 1024 && height <= 820;

  if (width <= 479) {
    return {
      landscapeRadius: 340,
      portraitRadius: 340,
      portraitSlots: 20,
      portraitWidth: 74,
      landscapeWidth: 112,
      landscapeTopPad: 82,
      portraitTopPad: 98,
      landscapeHeight: 490,
      portraitHeight: 545,
    };
  }
  if (width <= 768) {
    return {
      landscapeRadius: 430,
      portraitRadius: 440,
      portraitSlots: 20,
      portraitWidth: 96,
      landscapeWidth: 170,
      landscapeTopPad: 108,
      portraitTopPad: 128,
      landscapeHeight: 545,
      portraitHeight: 615,
    };
  }
  if (width <= 1024) {
    return {
      landscapeRadius: 520,
      portraitRadius: 540,
      portraitSlots: 22,
      portraitWidth: 108,
      landscapeWidth: 196,
      landscapeTopPad: 118,
      portraitTopPad: 142,
      landscapeHeight: 590,
      portraitHeight: 650,
    };
  }
  // Short wide laptops (e.g. ASUS TUF 15.6" 1920x1080 @ 125%-150% scaling: 1280-1536 x 620-800 CSS px)
  if (isShortLaptop) {
    return {
      landscapeRadius: 640,
      portraitRadius: 640,
      portraitSlots: 24,
      portraitWidth: 110,
      landscapeWidth: 186,
      landscapeTopPad: 104,
      portraitTopPad: 132,
      landscapeHeight: 515,
      portraitHeight: 595,
    };
  }
  return {
    landscapeRadius: 680,
    portraitRadius: 680,
    portraitSlots: 24,
    portraitWidth: 132,
    landscapeWidth: 220,
    landscapeTopPad: 126,
    portraitTopPad: 158,
    landscapeHeight: 605,
    portraitHeight: 700,
  };
}

export function TabbedShowcaseSection() {
  const sectionRef = useRef(null);
  const wheelRef = useRef(null);

  const [activeTab, setActiveTab] = useState("our-projects");
  const [allItems, setAllItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVideo, setModalVideo] = useState(null);
  const [layout, setLayout] = useState(() =>
    getShowcaseLayout(
      typeof window !== "undefined" ? window.innerWidth : 1280,
      typeof window !== "undefined" ? window.innerHeight : 900,
    ),
  );

  // Mutable animation refs (60fps rAF + ScrollTrigger + Pointer Drag without React re-renders)
  const scrollRotationRef = useRef(0);
  const idleRotationRef = useRef(0);
  const dragVelocityRef = useRef(0);
  const dragStateRef = useRef({
    isDragging: false,
    startAngle: 0,
    lastAngle: 0,
    movedDist: 0,
    startX: 0,
    startY: 0,
  });

  useEffect(() => {
    let isMounted = true;
    projectsAPI
      .getAll()
      .then((data) => {
        if (isMounted && Array.isArray(data)) {
          setAllItems(data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // Responsive orbit radius and heights matching both width & short-laptop viewport heights
  useEffect(() => {
    const updateLayout = () =>
      setLayout(getShowcaseLayout(window.innerWidth, window.innerHeight));
    updateLayout();
    window.addEventListener("resize", updateLayout);
    return () => window.removeEventListener("resize", updateLayout);
  }, []);

  const currentMeta = useMemo(
    () => SHOWCASE_TABS.find((t) => t.id === activeTab) || SHOWCASE_TABS[0],
    [activeTab],
  );

  const isPortrait =
    activeTab === "short-form" || activeTab === "podcast-clips";
  const slotCount = isPortrait ? layout.portraitSlots : LANDSCAPE_SLOTS;
  const angleStep = 360 / slotCount;
  const activeRadius = isPortrait
    ? layout.portraitRadius
    : layout.landscapeRadius;

  // Actual sorted items for the active tab (never padded with duplicates when < 4)
  const baseItems = useMemo(() => {
    return allItems
      .filter((p) => p.isActive !== false && p.category === activeTab)
      .sort((a, b) => {
        const orderA = typeof a.order === "number" ? a.order : 999;
        const orderB = typeof b.order === "number" ? b.order : 999;
        if (orderA !== orderB) return orderA - orderB;
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      })
      .map((p) => {
        const yId = extractYoutubeId(
          p.youtubeId || p.videoUrl || p.id || p._id,
        );
        return {
          id: yId,
          // A custom thumbnail uploaded in the admin panel is served compressed by Cloudinary
          thumb:
            youtubeWebp(cldImage(p.thumbnail || p.thumb, 800)) ||
            (yId ? `https://img.youtube.com/vi/${yId}/hqdefault.jpg` : ""),
          title: p.title || currentMeta.label,
        };
      })
      .filter((item) => Boolean(item.id));
  }, [allItems, activeTab, currentMeta.label]);

  const isCompact = !loading && baseItems.length > 0 && baseItems.length < 4;

  // Fill all radial slots when there are 4+ videos; for <4 videos we render a clean compact row instead
  const wheelItems = useMemo(() => {
    if (baseItems.length < 4) return [];
    const filled = [];
    for (let i = 0; i < slotCount; i++) {
      filled.push({ ...baseItems[i % baseItems.length], slotIndex: i });
    }
    return filled;
  }, [baseItems, slotCount]);

  // Combined ScrollTrigger Scrub + Gentle Idle Drift + Drag Momentum rAF loop
  useEffect(() => {
    if (isCompact) return undefined;
    const section = sectionRef.current;
    const wheel = wheelRef.current;
    if (!section || !wheel) return undefined;

    let inView = false;
    let rafId = null;
    let lastTime = performance.now();

    const applyTransform = () => {
      const totalRot = scrollRotationRef.current + idleRotationRef.current;
      wheel.style.transform = `translate3d(-50%, 0, 0) rotate(${totalRot}deg)`;
    };

    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!dragStateRef.current.isDragging) {
        // Gentle Halo-Lab-style idle drift (1.6 deg/sec) + decaying drag momentum
        idleRotationRef.current += 1.6 * dt + dragVelocityRef.current * dt;
        dragVelocityRef.current *= Math.pow(0.06, dt);
        if (Math.abs(dragVelocityRef.current) < 0.05)
          dragVelocityRef.current = 0;
      }

      applyTransform();

      if (inView || Math.abs(dragVelocityRef.current) > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const ensureLoop = () => {
      if (rafId == null) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        scrub: true,
        onUpdate: (self) => {
          // Scroll drives a crisp 55deg sweep across the arc
          scrollRotationRef.current = (self.progress - 0.5) * 55;
          applyTransform();
        },
      });
    }, section);

    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) {
          ensureLoop();
        } else if (rafId != null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      },
      { threshold: 0.02 },
    );
    observer.observe(section);

    return () => {
      if (rafId != null) cancelAnimationFrame(rafId);
      observer.disconnect();
      ctx.revert();
    };
  }, [isCompact]);

  // Pointer drag around orbit center
  const getPointerAngle = (clientX, clientY) => {
    const wheel = wheelRef.current;
    if (!wheel) return 0;
    const rect = wheel.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
  };

  const resetDragState = () => {
    dragStateRef.current.isDragging = false;
    dragStateRef.current.movedDist = 0;
  };

  const closeModal = () => {
    resetDragState();
    setModalVideo(null);
  };

  const handlePointerDown = (e) => {
    resetDragState();
    if (modalVideo || isCompact || e.target.closest("button, a")) return;
    const ang = getPointerAngle(e.clientX, e.clientY);
    dragStateRef.current = {
      isDragging: true,
      startAngle: ang,
      lastAngle: ang,
      movedDist: 0,
      startX: e.clientX,
      startY: e.clientY,
    };
    dragVelocityRef.current = 0;
  };

  const handlePointerMove = (e) => {
    const ds = dragStateRef.current;
    if (modalVideo || !ds.isDragging) return;
    const ang = getPointerAngle(e.clientX, e.clientY);
    let delta = ang - ds.lastAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    idleRotationRef.current += delta;
    dragVelocityRef.current = delta * 30;
    ds.lastAngle = ang;
    ds.movedDist = Math.hypot(e.clientX - ds.startX, e.clientY - ds.startY);
  };

  const handlePointerUp = () => {
    dragStateRef.current.isDragging = false;
    requestAnimationFrame(() => {
      if (!dragStateRef.current.isDragging) {
        dragStateRef.current.movedDist = 0;
      }
    });
  };

  // Close Video Modal on Escape
  useEffect(() => {
    if (!modalVideo) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        dragStateRef.current.isDragging = false;
        dragStateRef.current.movedDist = 0;
        setModalVideo(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalVideo]);

  return (
    <section
      ref={sectionRef}
      id="projects"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      className={`relative text-white border-t border-white/10 overflow-clip select-none ${isCompact ? "" : "cursor-grab active:cursor-grabbing"}`}
    >
      {/* Soft teal halo (palette #00554B / #00302B) framing the video arch */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 70% 55% at 50% 42%, rgba(0, 85, 75, 0.45) 0%, rgba(0, 48, 43, 0.2) 45%, rgba(0, 10, 10, 0) 75%)",
        }}
      />
      {/* ── Top Category Filter Bar ── */}
      <div className="relative z-20 max-w-[1400px] mx-auto px-4 sm:px-8 pt-7 sm:pt-9 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        {SHOWCASE_TABS.map((tab) => {
          const selected = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 sm:px-5 py-2 rounded-full font-poppins text-[10.5px] sm:text-[11.5px] font-medium tracking-[0.15em] uppercase transition-all duration-300 cursor-pointer ${
                selected
                  ? "bg-white text-[#000A0A] font-semibold shadow-[0_10px_26px_-8px_rgba(0,0,0,0.6)]"
                  : "bg-white/[0.04] backdrop-blur-sm text-white/70 border border-white/15 hover:border-white/50 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {isCompact ? (
        /* ── Compact Centered Showcase (< 4 videos: no repeated arch boxes) ── */
        <div className="relative z-10 max-w-[1400px] mx-auto px-4 sm:px-8 pt-10 sm:pt-14 pb-16 sm:pb-20 flex flex-col items-center gap-10 sm:gap-12">
          <div className="w-full flex flex-wrap items-center justify-center gap-5 sm:gap-7">
            {baseItems.map((item, i) => (
              <button
                key={`${activeTab}-compact-${item.id}-${i}`}
                type="button"
                onClick={() => setModalVideo(item)}
                aria-label={`Play ${item.title}`}
                className={`group relative block overflow-hidden rounded-2xl border border-white/15 bg-[#000A0A] shadow-[0_18px_40px_-12px_rgba(0,0,0,0.7)] transition-all duration-300 hover:scale-[1.03] hover:border-white/60 hover:shadow-[0_24px_50px_-10px_rgba(0,85,75,0.6)] cursor-pointer ${
                  isPortrait
                    ? "w-[170px] sm:w-[205px] md:w-[230px] aspect-[9/16]"
                    : "w-full max-w-[380px] sm:w-[320px] md:w-[360px] aspect-video"
                }`}
              >
                <img
                  src={item.thumb}
                  alt={item.title}
                  loading="lazy"
                  draggable={false}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = `https://img.youtube.com/vi/${item.id}/hqdefault.jpg`;
                  }}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#000A0A]/75 via-[#000A0A]/15 to-transparent" />
                <div className="absolute bottom-3 right-3 w-9 h-9 rounded-full border border-white/70 bg-[#000A0A]/70 backdrop-blur-sm text-white flex items-center justify-center text-xs group-hover:bg-white group-hover:text-[#000A0A] transition-colors">
                  ▶
                </div>
              </button>
            ))}
          </div>

          <ShowcaseLockup meta={currentMeta} className="px-2" />
        </div>
      ) : (
        /* ── Radial Rotating Video Wheel (Clipped at Bottom to Form Arch) ── */
        <div
          className="relative w-full pointer-events-none"
          style={{
            height: `${isPortrait ? layout.portraitHeight : layout.landscapeHeight}px`,
          }}
        >
          <div
            ref={wheelRef}
            className="absolute left-1/2 pointer-events-none will-change-transform"
            style={{
              top: `${activeRadius + (isPortrait ? layout.portraitTopPad : layout.landscapeTopPad)}px`,
              width: "1px",
              height: "1px",
              transform: "translate3d(-50%, 0, 0) rotate(0deg)",
            }}
          >
            {loading && wheelItems.length === 0
              ? Array.from({ length: slotCount }).map((_, i) => {
                  const angle = i * angleStep - 90;
                  return (
                    <div
                      key={`skel-arc-${i}`}
                      className={`absolute left-0 top-0 rounded-xl bg-white/[0.04] border border-white/10 animate-pulse ${
                        isPortrait ? "aspect-[9/16]" : "aspect-[4/3]"
                      }`}
                      style={{
                        width: `${isPortrait ? layout.portraitWidth : layout.landscapeWidth}px`,
                        transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(-${activeRadius}px)`,
                      }}
                    />
                  );
                })
              : wheelItems.map((item, i) => {
                  const angle = i * angleStep - 90;
                  return (
                    <div
                      key={`${activeTab}-slot-${i}`}
                      className="absolute left-0 top-0 pointer-events-auto"
                      style={{
                        transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(-${activeRadius}px)`,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (dragStateRef.current.movedDist < 8) {
                            setModalVideo(item);
                          }
                        }}
                        aria-label={`Play ${item.title}`}
                        className={`group relative block rounded-xl overflow-hidden border border-white/15 bg-[#000A0A] shadow-[0_18px_40px_-12px_rgba(0,0,0,0.7)] transition-all duration-300 hover:scale-105 hover:border-white/60 hover:shadow-[0_24px_50px_-10px_rgba(0,85,75,0.6)] cursor-pointer ${
                          isPortrait ? "aspect-[9/16]" : "aspect-[4/3]"
                        }`}
                        style={{
                          width: `${isPortrait ? layout.portraitWidth : layout.landscapeWidth}px`,
                        }}
                      >
                        <img
                          src={item.thumb}
                          alt={item.title}
                          loading="lazy"
                          draggable={false}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = `https://img.youtube.com/vi/${item.id}/hqdefault.jpg`;
                          }}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#000A0A]/75 via-[#000A0A]/15 to-transparent" />
                        <div className="absolute bottom-2.5 right-2.5 w-8 h-8 rounded-full border border-white/70 bg-[#000A0A]/70 backdrop-blur-sm text-white flex items-center justify-center text-[11px] group-hover:bg-white group-hover:text-[#000A0A] transition-colors">
                          ▶
                        </div>
                      </button>
                    </div>
                  );
                })}
          </div>

          {/* ── Center Hero Lockup Inside the Negative Space of the Arch ── */}
          <ShowcaseLockup
            meta={currentMeta}
            className="absolute inset-x-0 bottom-7 sm:bottom-10 z-10 px-6 pointer-events-none"
          />
        </div>
      )}

      {/* ── Video Theater Modal when Clicking Any Arc Card ── */}
      {modalVideo && (
        <div
          className="fixed inset-0 z-[10000] bg-[#000A0A]/90 backdrop-blur-xl flex items-center justify-center p-4 sm:p-8"
          onPointerDown={(e) => e.stopPropagation()}
          onPointerMove={(e) => e.stopPropagation()}
          onClick={closeModal}
        >
          <div
            className="relative w-full max-w-[960px] aspect-video rounded-2xl overflow-hidden border border-white/15 bg-[#000A0A] shadow-[0_0_60px_rgba(0,85,75,0.35)]"
            onClick={(e) => e.stopPropagation()}
          >
            <CarouselVideoPlayer
              videoId={modalVideo.id}
              title={modalVideo.title}
              loadingLabel="Loading showcase video..."
              roundedClassName="rounded-2xl"
              sectionId={activeTab}
              onClose={closeModal}
            />
            <button
              type="button"
              onClick={closeModal}
              aria-label="Close modal"
              className="sr-only"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
