import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SITE_CONFIG } from "../../utils/constants";
const showreelVideo = SITE_CONFIG.showreelUrl;

gsap.registerPlugin(ScrollTrigger);

export function VideoPinSection() {
  const sectionRef = useRef(null);
  const vidWrapRef = useRef(null);
  const vidRef = useRef(null);
  const dockTargetRef = useRef(null);
  const contentRef = useRef(null);
  const mobileVidRef = useRef(null);
  const [isMuted, setIsMuted] = useState(true);

  // Toggle audio on / off
  const toggleSound = () => {
    const vid = vidRef.current;
    if (!vid) return;

    if (vid.muted) {
      vid.muted = false;
      setIsMuted(false);
      if (vid.paused) {
        vid.play().catch(() => { });
      }
    } else {
      vid.muted = true;
      setIsMuted(true);
    }
  };

  useEffect(() => {
    const section = sectionRef.current;
    const vidWrap = vidWrapRef.current;
    const vid = vidRef.current;
    const dock = dockTargetRef.current;
    const content = contentRef.current;

    if (!section || !vidWrap || !vid) return;

    // Autoplay muted video when section comes into view
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            vid.play().catch(() => { });
          } else {
            vid.pause();
          }
        });
      },
      { threshold: 0.15 }
    );
    observer.observe(section);

    // GSAP ScrollTrigger for desktop (>768px)
    let ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(min-width: 769px)", () => {
        const calculateDock = () => {
          if (!section || !dock) return { x: 40, y: 180, sx: 0.25, sy: 0.25 };
          const sRect = section.getBoundingClientRect();
          const dRect = dock.getBoundingClientRect();
          return {
            x: dRect.left - sRect.left,
            y: dRect.top - sRect.top,
            sx: dRect.width / (sRect.width || window.innerWidth),
            sy: dRect.height / (sRect.height || window.innerHeight),
          };
        };

        // Hardware-accelerated initial setup
        gsap.set(vidWrap, {
          x: 0,
          y: 0,
          scaleX: 1,
          scaleY: 1,
          borderRadius: 0,
          force3D: true,
          transformOrigin: "left top",
        });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "+=2000",
            scrub: 0.8,
            pin: section,
            pinSpacing: true,
            anticipatePin: 1,
            fastScrollEnd: true,
            preventOverlaps: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (self.progress > 0.03 && vid.paused) {
                vid.play().catch(() => { });
              }
            },
          },
        });

        // 1. Silky smooth GPU-accelerated translation and scaling
        tl.to(
          vidWrap,
          {
            x: () => calculateDock().x,
            y: () => calculateDock().y,
            scaleX: () => calculateDock().sx,
            scaleY: () => calculateDock().sy,
            borderRadius: 16,
            force3D: true,
            ease: "power1.inOut",
          },
          0
        );

        // 2. Fade in the surrounding editorial content
        if (content) {
          tl.fromTo(
            content,
            {
              opacity: 0,
              y: 35,
            },
            {
              opacity: 1,
              y: 0,
              force3D: true,
              ease: "power1.out",
            },
            0.15
          );
        }
      });
    }, section);

    // Observe mobile video so it pauses when out of view
    const mobileVid = mobileVidRef.current;
    let mobileObserver;
    if (mobileVid) {
      mobileObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting && !mobileVid.paused) {
              mobileVid.pause();
            }
          });
        },
        { threshold: 0.15 }
      );
      mobileObserver.observe(mobileVid);
    }

    return () => {
      observer.disconnect();
      if (mobileObserver) mobileObserver.disconnect();
      ctx.revert();
    };
  }, []);

  return (
    <section
      id="showreel"
      className="relative w-full bg-[#080808] overflow-hidden select-none"
    >
      {/* ── DESKTOP: GSAP Scroll-Pinned Fullscreen-to-Dock Video with Rich Editorial Content ── */}
      <div
        id="video-pin-section"
        ref={sectionRef}
        className="hidden md:block relative w-full h-screen bg-[#080808] overflow-hidden"
        style={{
          fontFamily: "'DM Sans', sans-serif",
        }}
      >
        {/* Fullscreen Video Wrapper that docks seamlessly via GPU transforms */}
        <div
          id="vps-vid-wrap"
          ref={vidWrapRef}
          className="absolute top-0 left-0 w-full h-full z-20 overflow-hidden cursor-pointer shadow-[0_20px_50px_rgba(0,0,0,0.8)] border border-white/10"
          style={{
            transformOrigin: "left top",
            willChange: "transform, border-radius",
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "translateZ(0)",
          }}
          onClick={toggleSound}
          title="Click to toggle sound"
        >
          <video
            id="vps-vid"
            ref={vidRef}
            src={showreelVideo}
            muted
            loop
            playsInline
            preload="metadata"
            className="w-full h-full object-cover block cursor-pointer"
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              transform: "translateZ(0)",
            }}
          />
        </div>

        {/* Floating Sound Toggle Button */}
        <button
          type="button"
          id="vps-sound-status"
          onClick={(e) => {
            e.stopPropagation();
            toggleSound();
          }}
          className={`absolute bottom-6 right-6 z-30 flex items-center gap-2.5 px-4 py-2 rounded-full text-xs font-medium tracking-wide backdrop-blur-md border transition-all duration-300 shadow-2xl cursor-pointer ${isMuted
            ? "bg-[#080808]/75 text-[#F5F1E8]/90 border-[#B6A58C]/25 hover:border-[#C7A878] hover:text-[#C7A878] hover:bg-[#080808]/95"
            : "bg-[#C7A878] text-[#080808] border-[#C7A878] font-semibold hover:bg-[#D4B88B]"
            }`}
        >
          <span className="relative flex h-2 w-2">
            {!isMuted && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-black opacity-75"></span>
            )}
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${isMuted ? "bg-white/40" : "bg-black"
                }`}
            ></span>
          </span>
          <span>
            {isMuted ? "🔇 Tap for sound" : "🔊 Sound ON · Tap to mute"}
          </span>
        </button>

        {/* Dynamic Editorial Content Revealing with Text Floating Around the Docked Video */}
        <div
          id="vps-content"
          ref={contentRef}
          className="absolute inset-0 z-10 w-full h-full flex flex-col justify-center px-6 lg:px-14 xl:px-20 4xl:px-24 py-12 max-w-[1440px] 3xl:max-w-[1760px] 4xl:max-w-[2200px] mx-auto pointer-events-auto"
          style={{ opacity: 0 }}
        >
          {/* Top Eyebrow Tag */}
          <div
            className="w-fit rounded-full text-xs sm:text-sm 3xl:text-base 4xl:text-lg font-medium text-[#C7A878] tracking-[0.2em] uppercase mb-6 lg:mb-8 4xl:mb-12"
            style={{ fontFamily: "'DM Sans', sans-serif" }}
          >
            [ ! ] Be the brand they never stop talking about
          </div>

          {/* Headline with Float-Left Dock Box for Video */}
          <div className="w-full">
            {/* The reserved float box that the video tweens into — text wraps naturally around it */}
            <div
              ref={dockTargetRef}
              className="float-left w-[260px] md:w-[300px] lg:w-[360px] xl:w-[420px] 3xl:w-[500px] 4xl:w-[600px] aspect-video mr-6 lg:mr-8 4xl:mr-12 mb-4 4xl:mb-8 rounded-2xl opacity-0 pointer-events-none"
            />

            <h2
              className="text-3xl md:text-4xl lg:text-[3.1rem] xl:text-[3.6rem] 3xl:text-[4.2rem] 4xl:text-[4.8rem] text-[#F5F1E8] font-light leading-[1.12] tracking-[-0.015em] m-0"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              Smart strategy backed by precise execution, because ideas alone are never enough.{" "}
              <span style={{ color: "#C7A878" }}>Get seen. Get trusted. Get chosen.</span>
            </h2>
            <div className="clear-both" />
          </div>
        </div>
      </div>

      {/* ── MOBILE (<=768px): Inline Video & Matching Rich Content Layout ── */}
      <div className="block md:hidden w-full px-5 py-12 space-y-8 bg-[#080808]">
        <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-[#B6A58C]/15 shadow-2xl bg-[#080808]">
          <video
            ref={mobileVidRef}
            src={showreelVideo}
            controls
            preload="none"
            playsInline
            className="w-full h-full object-cover"
          />
        </div>

        <div className="space-y-6">
          <div
            className="text-xs font-medium text-[#C7A878] tracking-[0.18em] uppercase"
            style={{ fontFamily: "'DM Sans', sans-serif" }}
          >
            [ ! ] Be the brand they never stop talking about
          </div>

          <h2
            className="text-2xl sm:text-3xl font-light text-[#F5F1E8] leading-snug tracking-tight m-0"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            Smart strategy backed by precise execution, because ideas alone are never enough.{" "}
            <span style={{ color: "#C7A878" }}>Get seen. Get trusted. Get chosen.</span>
          </h2>

          <div className="bg-white/15 h-[1px] w-full" />


        </div>
      </div>
    </section>
  );
}


