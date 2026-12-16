import React, { useEffect, useState, useMemo, useRef } from "react";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import { Link } from "react-router-dom";
import {
  Star,
  Quote,
  CheckCircle2,
  ArrowUpRight,
  Play,
  TrendingUp,
  Video,
  ShieldCheck,
  Layers,
  X,
  Maximize2,
  Plus,
  Loader2,
} from "lucide-react";
import { SEO } from "../utils/seo";
import { testimonialsAPI } from "../services/api";
import { CountUpNumber } from "../components/animations/CountUpNumber";
import { PondRipple } from "../components/animations/PondRipple";

const EASE = [0.16, 1, 0.3, 1];
const HEADING_FONT = "'Syne', 'Benzin', sans-serif";
const PAGE_STEP = 4;
const CONTAINER =
  "max-w-[1400px] 3xl:max-w-[1720px] 4xl:max-w-[2160px] w-full mx-auto px-5 sm:px-10 lg:px-16 4xl:px-20";
const YT_ID = /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/;

const STATS = [
  { label: "Organic views driven", value: "100M+", icon: TrendingUp },
  { label: "Videos mastered", value: "1,200+", icon: Video },
  { label: "Channels scaled", value: "40+", icon: Layers },
  { label: "On-time delivery", value: "100%", icon: ShieldCheck },
];

const getVideoId = (t) => t.videoId || (t.videoUrl ? t.videoUrl.match(YT_ID)?.[1] : "") || "";

const getInitials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

/** Card with a soft white light that follows the cursor. Accepts motion props. */
function SpotlightCard({ children, className = "", ...motionProps }) {
  const ref = useRef(null);

  const handleMouseMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      className={`group/spot relative rounded-3xl overflow-hidden bg-[#000A0A]/55 border border-white/10 backdrop-blur-sm transition-colors duration-500 hover:border-white/25 ${className}`}
      {...motionProps}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover/spot:opacity-100"
        style={{
          background: "radial-gradient(420px circle at var(--mx, 50%) var(--my, 50%), rgba(255,255,255,0.07), transparent 60%)",
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}

/**
 * One heading line that slides up from behind a mask. The parent heading drives it with
 * initial="hidden" and animate/whileInView="show": the masked line itself is clipped,
 * so it can never be the element that watches for scrolling into view.
 * The right padding keeps italic overhang from being clipped.
 */
function RevealLine({ children, delay = 0 }) {
  return (
    <span className="block overflow-hidden pb-[0.06em] pr-[0.12em]">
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

function Eyebrow({ children, delay = 0 }) {
  return (
    <motion.div
      className="flex items-center gap-3.5 font-poppins text-[11px] font-medium uppercase tracking-[0.3em] text-white/70"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8, delay }}
    >
      <motion.span
        className="block w-8 h-px bg-white/50 origin-left"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.9, delay: delay + 0.05, ease: EASE }}
      />
      {children}
    </motion.div>
  );
}

/** Slow, endless strip of client names */
function NameMarquee({ names }) {
  if (names.length === 0) return null;
  // Repeat so one copy is always wider than the screen, then render it twice for a seamless loop
  const base = [];
  while (base.length < 8) base.push(...names);
  const strip = (
    <div className="tm-marquee-strip flex shrink-0 items-center" aria-hidden="true">
      {base.map((name, i) => (
        <span key={i} className="flex items-center">
          <span
            className={`px-6 sm:px-10 uppercase whitespace-nowrap ${i % 2 ? "accent-italic text-white/40" : "text-white/80"}`}
            style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(22px, 3vw, 44px)", letterSpacing: "-0.02em" }}
          >
            {name}
          </span>
          <span className="w-2 h-2 rounded-full bg-white/30 shrink-0" />
        </span>
      ))}
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 1 }}
      className="tm-marquee relative overflow-hidden border-y border-white/10 py-6 sm:py-8 my-6 sm:my-10"
    >
      <p className="sr-only">Clients: {names.join(", ")}</p>
      <div className="tm-marquee-track flex w-max">
        {strip}
        {strip}
      </div>
    </motion.div>
  );
}

/** YouTube poster with a play button; swaps to the player when clicked */
function VideoFrame({ videoId, videoUrl, title, onCinema }) {
  const [playing, setPlaying] = useState(false);
  const hq = videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : "";
  const [thumb, setThumb] = useState(videoId ? `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg` : "");

  return (
    <div className="group/video relative aspect-video rounded-2xl overflow-hidden border border-white/15 bg-[#000A0A] shadow-[0_25px_70px_-20px_rgba(0,0,0,0.85)] isolate">
      {!videoId ? (
        <iframe
          src={videoUrl}
          title={title}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="absolute inset-0 w-full h-full border-0"
        />
      ) : (
        <AnimatePresence initial={false} mode="wait">
          {playing ? (
            <motion.iframe
              key="player"
              src={`https://www.youtube.com/embed/${videoId}?autoplay=1&controls=1&rel=0&playsinline=1`}
              title={title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="absolute inset-0 w-full h-full border-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            />
          ) : (
            <motion.button
              key="poster"
              type="button"
              onClick={() => setPlaying(true)}
              aria-label={`Play ${title}`}
              className="absolute inset-0 w-full h-full cursor-pointer"
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <img
                src={thumb}
                alt=""
                loading="lazy"
                decoding="async"
                onLoad={(e) => {
                  // YouTube serves a 120px placeholder when there is no max-res thumbnail
                  if (e.currentTarget.naturalWidth <= 120 && thumb !== hq) setThumb(hq);
                }}
                onError={() => thumb !== hq && setThumb(hq)}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/video:scale-105"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-[#000A0A]/85 via-[#000A0A]/15 to-transparent" />
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="relative flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white text-[#000A0A] shadow-[0_12px_40px_-8px_rgba(0,0,0,0.6)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/video:scale-110">
                  <span className="tm-pulse absolute inset-0 rounded-full border border-white/70" />
                  <Play size={22} className="ml-1 fill-current" />
                </span>
              </span>
              <span className="absolute left-4 bottom-4 sm:left-5 sm:bottom-5 font-poppins text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.22em] text-white/80">
                Watch the review
              </span>
            </motion.button>
          )}
        </AnimatePresence>
      )}

      {videoId && (
        <button
          type="button"
          onClick={onCinema}
          className="absolute top-3 right-3 z-20 flex items-center justify-center w-9 h-9 rounded-full bg-[#000A0A]/75 border border-white/20 text-white backdrop-blur-md transition-all duration-300 hover:bg-white hover:text-[#000A0A] lg:opacity-0 lg:group-hover/video:opacity-100 focus-visible:opacity-100"
          title="Open full screen"
          aria-label={`Open ${title} full screen`}
        >
          <Maximize2 size={14} />
        </button>
      )}
    </div>
  );
}

function Avatar({ src, name }) {
  const [failed, setFailed] = useState(false);
  const box = "w-12 h-12 sm:w-14 sm:h-14 rounded-full border border-white/15 shrink-0";
  if (!src || failed) {
    return (
      <span
        className={`${box} flex items-center justify-center bg-[#000A0A] text-white text-sm sm:text-base`}
        style={{ fontFamily: HEADING_FONT, fontWeight: 500 }}
        aria-hidden="true"
      >
        {getInitials(name)}
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={name}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`${box} object-cover bg-white/5 p-0.5`}
    />
  );
}

function StoryCard({ item, index, onCinema }) {
  const name = item.name || item.clientName || "Client";
  const role = item.role || item.clientRole || "";
  const quote = item.quote || item.testimonial || "";
  const avatar = item.avatar || item.clientImage || "";
  const videoId = getVideoId(item);
  const flip = index % 2 === 1;
  const inView = { once: true, margin: "0px 0px -80px 0px" };

  return (
    <SpotlightCard
      className="tm-story p-4 sm:p-7 md:p-10"
      initial={{ opacity: 0, y: 56 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={inView}
      transition={{ duration: 0.9, ease: EASE }}
    >
      <div className={`flex flex-col lg:flex-row items-center gap-6 sm:gap-8 lg:gap-14 ${flip ? "lg:flex-row-reverse" : ""}`}>
        <motion.div
          className="w-full lg:w-1/2"
          initial={{ opacity: 0, x: flip ? 40 : -40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={inView}
          transition={{ duration: 0.9, delay: 0.15, ease: EASE }}
        >
          <VideoFrame
            videoId={videoId}
            videoUrl={item.videoUrl}
            title={`${name} client video review`}
            onCinema={() => onCinema({ ...item, videoId, name })}
          />
        </motion.div>

        <motion.div
          className="w-full lg:w-1/2 flex flex-col gap-5 sm:gap-6"
          initial={{ opacity: 0, x: flip ? -40 : 40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={inView}
          transition={{ duration: 0.9, delay: 0.25, ease: EASE }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex gap-0.5 text-white" aria-label="Rated 5 out of 5">
                {[0, 1, 2, 3, 4].map((sIdx) => (
                  <motion.span
                    key={sIdx}
                    initial={{ opacity: 0, scale: 0.3 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={inView}
                    transition={{ type: "spring", stiffness: 420, damping: 18, delay: 0.45 + sIdx * 0.07 }}
                  >
                    <Star size={15} className="fill-current" />
                  </motion.span>
                ))}
              </div>
              {item.metric && (
                <span className="font-poppins text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.14em] text-white bg-white/10 border border-white/25 px-3 py-1 rounded-full">
                  {item.metric}
                </span>
              )}
            </div>
            <Quote
              size={30}
              className="text-white/15 transition-all duration-500 group-hover/spot:text-white/40 group-hover/spot:-rotate-6 shrink-0"
            />
          </div>

          {quote && (
            <p
              className="font-poppins font-light text-white/85 whitespace-pre-line m-0"
              style={{ fontSize: "clamp(15px, 1.25vw, 19px)", lineHeight: 1.7 }}
            >
              “{quote}”
            </p>
          )}

          <div className="flex items-center gap-3 sm:gap-4 pt-5 border-t border-white/10">
            <Avatar src={avatar} name={name} />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3
                  className="m-0 text-white text-base sm:text-lg truncate"
                  style={{ fontFamily: HEADING_FONT, fontWeight: 500, letterSpacing: "-0.01em" }}
                >
                  {name}
                </h3>
                <span className="inline-flex items-center gap-1 font-poppins text-[9px] sm:text-[10px] font-medium uppercase tracking-[0.14em] text-white/80 bg-white/10 px-2 py-0.5 rounded-full shrink-0">
                  <CheckCircle2 size={10} /> Verified
                </span>
              </div>
              {role && <p className="m-0 mt-1 font-poppins text-xs sm:text-[13px] text-white/55 truncate">{role}</p>}
            </div>
          </div>
        </motion.div>
      </div>
    </SpotlightCard>
  );
}

function StorySkeleton({ flip = false }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-[#000A0A]/55 p-4 sm:p-7 md:p-10 animate-pulse">
      <div className={`flex flex-col lg:flex-row items-center gap-6 sm:gap-8 lg:gap-14 ${flip ? "lg:flex-row-reverse" : ""}`}>
        <div className="w-full lg:w-1/2 aspect-video rounded-2xl border border-white/10 bg-white/[0.04] flex items-center justify-center">
          <span className="w-16 h-16 rounded-full bg-white/10" />
        </div>
        <div className="w-full lg:w-1/2 space-y-5">
          <div className="h-3.5 w-28 rounded-full bg-white/15" />
          <div className="space-y-2.5">
            <div className="h-4 bg-white/10 rounded-md w-full" />
            <div className="h-4 bg-white/10 rounded-md w-[92%]" />
            <div className="h-4 bg-white/10 rounded-md w-[75%]" />
          </div>
          <div className="flex items-center gap-4 pt-5 border-t border-white/10">
            <div className="w-14 h-14 rounded-full bg-white/10" />
            <div className="space-y-2 flex-1">
              <div className="h-4 bg-white/15 rounded w-32" />
              <div className="h-3 bg-white/10 rounded w-44" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CinemaModal({ video, onClose }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-[99999] bg-[#000A0A]/90 backdrop-blur-2xl flex items-center justify-center p-4 sm:p-8"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 24 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0, y: 16 }}
        transition={{ duration: 0.5, ease: EASE }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`${video.name} client review`}
        className="relative w-full max-w-5xl aspect-video rounded-3xl overflow-hidden border border-white/20 shadow-[0_40px_100px_-20px_rgba(0,0,0,0.9)] bg-black isolate"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-11 h-11 rounded-full bg-[#000A0A]/80 border border-white/25 text-white transition-all duration-300 hover:bg-white hover:text-[#000A0A] hover:rotate-90 flex items-center justify-center cursor-pointer"
          aria-label="Close player"
        >
          <X size={20} />
        </button>
        <iframe
          src={`https://www.youtube.com/embed/${video.videoId}?autoplay=1&controls=1&rel=0`}
          title={`${video.name} full client review`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="w-full h-full border-0 block"
        />
      </motion.div>
    </motion.div>
  );
}

export function Testimonials() {
  const [testimonials, setTestimonials] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeCinemaVideo, setActiveCinemaVideo] = useState(null);
  const [visibleVideoCount, setVisibleVideoCount] = useState(PAGE_STEP);
  const [isLoadingMoreVideos, setIsLoadingMoreVideos] = useState(false);

  useEffect(() => {
    let isMounted = true;
    testimonialsAPI
      .getAll()
      .then((data) => {
        if (isMounted) {
          setTestimonials(Array.isArray(data) ? data : []);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        console.error("Failed to load dynamic testimonials:", err);
        if (isMounted) setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // Escape closes the full screen player; page scroll is locked while it is open
  useEffect(() => {
    if (!activeCinemaVideo) return undefined;
    const onKey = (e) => e.key === "Escape" && setActiveCinemaVideo(null);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [activeCinemaVideo]);

  // Only testimonials that have a video
  const videoTestimonials = useMemo(
    () => testimonials.filter((t) => Boolean(getVideoId(t) || (t.type === "video" && t.videoUrl))),
    [testimonials]
  );

  const clientNames = useMemo(
    () => [...new Set(videoTestimonials.map((t) => t.name || t.clientName).filter(Boolean))],
    [videoTestimonials]
  );

  const displayedVideos = videoTestimonials.slice(0, visibleVideoCount);
  const hasMoreVideos = visibleVideoCount < videoTestimonials.length;

  const handleLoadMoreVideos = () => {
    setIsLoadingMoreVideos(true);
    setTimeout(() => {
      setVisibleVideoCount((prev) => Math.min(prev + PAGE_STEP, videoTestimonials.length));
      setIsLoadingMoreVideos(false);
    }, 300);
  };

  return (
    <MotionConfig reducedMotion="user">
      <SEO
        title="Client Testimonials & Stories | Littroi"
        description="Discover how founders, creators, and podcasters scale their channels and content retention with Littroi. Watch client video reviews and read verified testimonials."
        canonical="/testimonials"
      />

      <style>{`
        @keyframes tm-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .tm-marquee-track { animation: tm-marquee 38s linear infinite; }
        .tm-marquee:hover .tm-marquee-track { animation-play-state: paused; }
        .tm-marquee {
          -webkit-mask-image: linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent);
          mask-image: linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent);
        }
        @keyframes tm-pulse {
          0% { transform: scale(1); opacity: 0.7; }
          100% { transform: scale(1.55); opacity: 0; }
        }
        .tm-pulse { animation: tm-pulse 2.2s cubic-bezier(0.16, 1, 0.3, 1) infinite; }
        @media (prefers-reduced-motion: reduce) {
          .tm-marquee-track, .tm-pulse { animation: none; }
        }
      `}</style>

      <AnimatePresence>
        {activeCinemaVideo && (
          <CinemaModal key="cinema" video={activeCinemaVideo} onClose={() => setActiveCinemaVideo(null)} />
        )}
      </AnimatePresence>

      <PondRipple />

      <div className="home-editorial relative text-white min-h-screen select-none overflow-x-clip">
        {/* ============================== HERO ============================== */}
        <section className={`${CONTAINER} pt-36 sm:pt-44 pb-10 sm:pb-14`}>
          <div className="mb-7 sm:mb-9">
            <Eyebrow delay={0.05}>Testimonials</Eyebrow>
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 sm:gap-14 pb-10 sm:pb-12 border-b border-white/10">
            <motion.h1
              initial="hidden"
              animate="show"
              className="m-0 text-white uppercase shrink-0"
              style={{
                fontFamily: HEADING_FONT,
                fontSize: "clamp(44px, 6.4vw, 100px)",
                fontWeight: 500,
                lineHeight: 0.95,
                letterSpacing: "-0.03em",
              }}
            >
              <RevealLine delay={0.15}>Client</RevealLine>
              <RevealLine delay={0.27}>
                <span className="accent-italic">Stories</span>
              </RevealLine>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.4, ease: EASE }}
              className="m-0 max-w-[560px] font-poppins font-light text-white/70 text-[15px] sm:text-[17px] leading-[1.7] text-pretty"
            >
              Real feedback from founders, creators, and brands who scaled their reach with Littroi — where every cut,
              strategy, and frame drives verified retention and real numbers.
            </motion.p>
          </div>

          {/* Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 md:gap-6 pt-8 sm:pt-12">
            {STATS.map((stat, sIdx) => {
              const Icon = stat.icon;
              return (
                <SpotlightCard
                  key={stat.label}
                  className="p-4 sm:p-6 md:p-7"
                  initial={{ opacity: 0, y: 28 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.5 + sIdx * 0.08, ease: EASE }}
                >
                  <div className="flex items-start justify-between gap-2 mb-3 sm:mb-5">
                    <p className="m-0 font-poppins text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.2em] text-white/55 leading-snug">
                      {stat.label}
                    </p>
                    <Icon size={16} className="text-white/35 shrink-0" />
                  </div>
                  <p
                    className="m-0 text-white"
                    style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(26px, 3.2vw, 48px)", lineHeight: 1.05 }}
                  >
                    <CountUpNumber value={stat.value} duration={2.2} delay={0.6 + sIdx * 0.12} />
                  </p>
                </SpotlightCard>
              );
            })}
          </div>
        </section>

        {/* ============================== CLIENT NAMES ============================== */}
        {!isLoading && <NameMarquee names={clientNames} />}

        {/* ============================== VIDEO STORIES ============================== */}
        <section className={`${CONTAINER} py-8 sm:py-14`}>
          {isLoading ? (
            <div className="space-y-10 sm:space-y-16">
              <StorySkeleton />
              <StorySkeleton flip />
            </div>
          ) : videoTestimonials.length === 0 ? (
            <div className="py-20 text-center max-w-lg mx-auto space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-white/5 border border-white/15 flex items-center justify-center text-white">
                <Video size={22} />
              </div>
              <h3 className="m-0 text-xl text-white" style={{ fontFamily: HEADING_FONT, fontWeight: 500 }}>
                No video testimonials yet
              </h3>
              <p className="m-0 font-poppins font-light text-sm text-white/60 leading-relaxed">
                Client video reviews will appear here as soon as they are added in the admin panel.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-10 sm:space-y-16">
                {displayedVideos.map((item, idx) => (
                  <StoryCard key={item._id || item.id || idx} item={item} index={idx} onCinema={setActiveCinemaVideo} />
                ))}
              </div>

              <div className="mt-12 sm:mt-16 pt-8 border-t border-white/10 flex flex-col items-center">
                {hasMoreVideos ? (
                  <button
                    type="button"
                    onClick={handleLoadMoreVideos}
                    disabled={isLoadingMoreVideos}
                    className="group inline-flex items-center gap-2.5 px-7 sm:px-9 py-3.5 sm:py-4 rounded-full border border-white/40 bg-[#000A0A]/35 text-white font-poppins text-[11px] font-semibold uppercase tracking-[0.18em] transition-all duration-300 hover:bg-white hover:text-[#000A0A] hover:border-white hover:-translate-y-0.5 cursor-pointer disabled:opacity-60 disabled:cursor-default"
                  >
                    {isLoadingMoreVideos ? (
                      <>
                        <Loader2 size={15} className="animate-spin" />
                        <span>Loading stories…</span>
                      </>
                    ) : (
                      <>
                        <Plus size={15} className="transition-transform duration-300 group-hover:rotate-90" />
                        <span>See more stories</span>
                      </>
                    )}
                  </button>
                ) : (
                  videoTestimonials.length > PAGE_STEP && (
                    <span className="font-poppins text-[11px] font-medium uppercase tracking-[0.2em] text-white/45">
                      All {videoTestimonials.length} stories shown
                    </span>
                  )
                )}
              </div>
            </>
          )}
        </section>

        {/* ============================== CTA ============================== */}
        <section className={`${CONTAINER} pt-8 sm:pt-12 pb-28 sm:pb-40`}>
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.9, ease: EASE }}
            className="relative overflow-hidden rounded-3xl border border-white/12 px-6 py-14 sm:p-20 text-center shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]"
            style={{ background: "linear-gradient(210deg, #00554B 0%, #00302B 45%, #000A0A 100%)" }}
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-white/[0.04] rounded-full blur-3xl pointer-events-none" />

            <motion.h2
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: "-60px" }}
              className="relative m-0 mx-auto max-w-4xl text-white uppercase text-balance"
              style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(30px, 4.6vw, 68px)", lineHeight: 1.02, letterSpacing: "-0.03em" }}
            >
              <RevealLine delay={0.1}>How much longer will you</RevealLine>
              <RevealLine delay={0.22}>
                <span className="accent-italic">settle for average?</span>
              </RevealLine>
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.35, ease: EASE }}
              className="relative m-0 mx-auto mt-6 sm:mt-8 max-w-xl font-poppins font-light text-white/70 text-sm sm:text-base leading-relaxed text-pretty"
            >
              Book a direct strategy call with our production experts to review your content, audit retention
              bottlenecks, and receive a customized media roadmap.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.45, ease: EASE }}
              className="relative flex justify-center mt-9 sm:mt-11"
            >
              <Link
                to="/contact-us"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                className="group inline-flex items-center gap-2.5 whitespace-nowrap px-7 sm:px-10 py-4 sm:py-4.5 rounded-full bg-white text-[#000A0A] font-poppins font-semibold text-[11px] sm:text-[12px] uppercase tracking-[0.14em] sm:tracking-[0.18em] shadow-[0_12px_30px_-8px_rgba(0,0,0,0.45)] transition-all duration-300 hover:bg-white/85 hover:scale-105"
              >
                Schedule a strategy call
                <ArrowUpRight size={14} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </motion.div>
          </motion.div>
        </section>
      </div>
    </MotionConfig>
  );
}
