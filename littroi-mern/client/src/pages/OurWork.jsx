import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useAnimationFrame,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";
import { useLenis, useScrollHold } from "../components/animations/smoothScrollStore";
import { ArrowLeft, ArrowRight, Play } from "lucide-react";
import { SEO } from "../utils/seo";
import { SITE_CONFIG } from "../utils/constants";
import { projectsAPI } from "../services/api";
import { CarouselVideoPlayer } from "../components/ui/CarouselVideoPlayer";
import { PondRipple } from "../components/animations/PondRipple";

const WorkReelScene = lazy(() =>
  import("../components/three/WorkReelScene").then((m) => ({ default: m.WorkReelScene }))
);

const EASE = [0.22, 1, 0.36, 1];
const HEADING_FONT = "'Syne', 'Benzin', sans-serif";
const REEL_PER_FORMAT = 7;
// Sized so every page fills its layout: 4x2 clip wall, featured film + 5 (3x3 grid), big SaaS film + row of 3
const PAGE_SIZE = { portrait: 8, landscape: 6, feature: 4 };
const PAGE_VARIANTS = {
  enter: (dir) => ({ opacity: 0, x: dir * 48 }),
  center: { opacity: 1, x: 0 },
  exit: (dir) => ({ opacity: 0, x: dir * -48 }),
};

const CATEGORIES = [
  {
    slug: "long-form",
    id: "our-projects",
    label: "Podcast Editing",
    eyebrow: "Podcast Editing",
    title: ["Podcast", "Editing"],
    layout: "landscape",
    desc: "Professional long-form podcast editing that keeps conversations engaging and audiences watching.",
  },
  {
    slug: "short-form",
    id: "short-form",
    label: "Short Form",
    eyebrow: "Reels · Shorts · TikTok",
    title: ["Short", "Form"],
    layout: "portrait",
    desc: "Reels, Shorts and TikToks with kinetic captions and sound design made to stop the scroll.",
  },
  {
    slug: "podcast",
    id: "podcast-clips",
    label: "Podcast Clips",
    eyebrow: "Podcast Clips",
    title: ["Podcast", "Clips"],
    layout: "portrait",
    desc: "Vertical moments cut from long conversations, built to hook viewers in the first three seconds.",
  },
  {
    slug: "saas",
    id: "saas-video",
    label: "SaaS Videos",
    eyebrow: "SaaS & Product",
    title: ["SaaS", "Video"],
    layout: "feature",
    desc: "Product walkthroughs and launch films that make complex software easy to grasp in seconds.",
  },
];

const PORTRAIT_CATEGORIES = new Set(["podcast-clips", "short-form"]);
const FILTER_ORDER = ["short-form", "long-form", "podcast", "saas"];
const FILTERS = [
  { slug: "all", label: "All Work" },
  ...FILTER_ORDER.map((slug) => {
    const { label } = CATEGORIES.find((c) => c.slug === slug);
    return { slug, label };
  }),
];

function extractYoutubeId(urlOrId) {
  if (!urlOrId) return "";
  const trimmed = String(urlOrId).trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|shorts\/)|youtu\.be\/|\/v\/)([^#&?]*)/
  );
  return match && match[1] ? match[1] : trimmed;
}

function interleave(a, b) {
  const out = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i]) out.push(a[i]);
    if (b[i]) out.push(b[i]);
  }
  return out;
}

const pad = (n) => String(n).padStart(2, "0");

function useColumnCount(itemCount) {
  const [width, setWidth] = useState(() => (typeof window === "undefined" ? 1280 : window.innerWidth));
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const responsive = width < 640 ? 2 : width < 1024 ? 3 : width < 1440 ? 4 : 5;
  return Math.max(1, Math.min(responsive, Math.ceil(itemCount / 2)));
}

// YouTube thumbnail: sharp maxres for widescreen, falling back when a video has none (YouTube serves a 120px placeholder)
function Thumb({ id, portrait, alt, className }) {
  const hq = `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
  const [src, setSrc] = useState(portrait ? hq : `https://img.youtube.com/vi/${id}/maxresdefault.jpg`);
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setSrc(hq)}
      onLoad={(e) => {
        if (e.currentTarget.naturalWidth <= 120) setSrc(hq);
      }}
      className={className}
    />
  );
}

function RevealWords({ text, accent, delay = 0 }) {
  const words = text.split(" ");
  return words.map((word, i) => (
    <React.Fragment key={`${word}-${i}`}>
      {/* extra right padding keeps the slanted italic accent inside the clip box */}
      <span
        className={`inline-block overflow-hidden align-bottom pb-[0.08em] -mb-[0.08em] ${accent === word ? "pr-[0.14em] -mr-[0.08em]" : ""
          }`}
      >
        <motion.span
          className={`inline-block ${accent === word ? "accent-italic" : ""}`}
          variants={{ hidden: { y: "110%" }, show: { y: "0%" } }}
          transition={{ duration: 1, delay: delay + i * 0.08, ease: EASE }}
        >
          {word}
        </motion.span>
      </span>
      {i < words.length - 1 ? " " : null}
    </React.Fragment>
  ));
}

function WorkHero({ reelItems, total, onSelect, reduced }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const textY = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.55], [1, 0]);
  const sceneOpacity = useTransform(scrollYProgress, [0.35, 1], [1, 0]);
  const inView = useInView(ref);

  return (
    <section ref={ref} className="relative h-[100svh] min-h-[640px] overflow-hidden">
      <motion.div className="absolute inset-0" style={{ opacity: sceneOpacity }}>
        <Suspense fallback={null}>
          <WorkReelScene
            items={reelItems}
            onSelect={onSelect}
            progress={scrollYProgress}
            active={inView}
            reduced={reduced}
          />
        </Suspense>
      </motion.div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#000A0A]/85 via-[#000A0A]/40 to-transparent" />

      <motion.div
        style={{ y: textY, opacity: textOpacity }}
        initial="hidden"
        animate="show"
        className="pointer-events-none relative z-10 mx-auto flex max-w-[1180px] flex-col items-center px-6 pt-[13vh] text-center sm:pt-[14vh]"
      >
        <motion.div
          variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}
          transition={{ duration: 0.8, ease: EASE }}
          className="mb-5 inline-flex items-center gap-3"
        >
          <span className="h-px w-8 bg-gradient-to-r from-white/0 to-white/50" />
          <span className="font-poppins text-[10.5px] font-medium uppercase tracking-[0.28em] text-white/65 sm:text-[11px]">
            Our Work
          </span>
          <span className="h-px w-8 bg-gradient-to-l from-white/0 to-white/50" />
        </motion.div>

        <h1
          className="m-0 uppercase text-white"
          style={{
            fontFamily: HEADING_FONT,
            fontSize: "clamp(40px, 6.2vw, 98px)",
            fontWeight: 500,
            lineHeight: 0.98,
            letterSpacing: "-0.035em",
          }}
        >
          <RevealWords text="Work built to hold attention" accent="hold" delay={0.15} />
        </h1>

        <motion.p
          variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}
          transition={{ duration: 0.9, delay: 0.65, ease: EASE }}
          className="mt-5 max-w-[520px] font-poppins text-[14px] font-light leading-[1.7] text-white/70 sm:text-[16px]"
        >
          Podcast clips, short-form edits, long-form films and SaaS videos for brands that refuse to blend in.
        </motion.p>

        <motion.span
          variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
          transition={{ duration: 0.8, delay: 0.85, ease: EASE }}
          className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 font-poppins text-[10px] uppercase tracking-[0.24em] text-white/60 backdrop-blur-sm sm:text-[10.5px]"
        >
          <Play size={10} fill="currentColor" />
          Click a frame to play
        </motion.span>
      </motion.div>
    </section>
  );
}

function wrapRange(min, max, v) {
  const range = max - min;
  return ((((v - min) % range) + range) % range) + min;
}

// Endless marquee whose speed and direction follow how fast the visitor scrolls
function VelocityRow({ children, baseVelocity, reduced }) {
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(velocity, { damping: 50, stiffness: 400 });
  const factor = useTransform(smoothVelocity, [0, 1000], [0, 4], { clamp: false });
  const x = useTransform(baseX, (v) => `${wrapRange(-25, -50, v)}%`);
  const direction = useRef(1);

  useAnimationFrame((_, delta) => {
    if (reduced) return;
    let moveBy = direction.current * baseVelocity * (delta / 1000);
    const f = factor.get();
    if (f < 0) direction.current = -1;
    else if (f > 0) direction.current = 1;
    moveBy += direction.current * moveBy * f;
    baseX.set(baseX.get() + moveBy);
  });

  return (
    <div className="flex overflow-hidden whitespace-nowrap">
      <motion.div className="flex shrink-0 whitespace-nowrap" style={{ x }}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} aria-hidden={i > 0} className="flex items-center">
            {children}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

function MarqueeBand({ reduced }) {
  const words = ["Podcast Clips", "Short Form", "Long Form", "SaaS Video"];
  const line = (outline) =>
    words.map((w) => (
      <span key={w} className="flex items-center">
        <span
          style={
            outline
              ? { WebkitTextStroke: "1px rgba(255,255,255,0.55)", color: "transparent" }
              : undefined
          }
        >
          {w}
        </span>
        <span className="mx-[0.45em] inline-block h-[0.16em] w-[0.16em] rounded-full bg-white/60" />
      </span>
    ));

  return (
    <section
      aria-label="Formats we produce"
      className="relative select-none overflow-hidden border-y border-white/10 py-6 uppercase text-white sm:py-9"
      style={{
        fontFamily: HEADING_FONT,
        fontSize: "clamp(38px, 7.5vw, 116px)",
        fontWeight: 500,
        lineHeight: 1,
        letterSpacing: "-0.03em",
      }}
    >
      <VelocityRow baseVelocity={-2.2} reduced={reduced}>
        {line(false)}
      </VelocityRow>
      <div className="h-2 sm:h-3" />
      <VelocityRow baseVelocity={2.2} reduced={reduced}>
        {line(true)}
      </VelocityRow>
    </section>
  );
}

function FilterBar({ active, counts, onSelect }) {
  return (
    <div className="sticky top-3 z-30 flex justify-center px-4 sm:top-5">
      <nav
        aria-label="Filter work by format"
        className="flex max-w-full flex-wrap justify-center gap-1 rounded-2xl border border-white/12 bg-[#000A0A]/75 p-1.5 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:rounded-full"
      >
        {FILTERS.map((f) => {
          const selected = f.slug === active;
          return (
            <button
              key={f.slug}
              type="button"
              onClick={() => onSelect(f.slug)}
              aria-pressed={selected}
              className={`relative shrink-0 cursor-pointer rounded-full px-3 py-2 font-poppins text-[10px] font-medium uppercase tracking-[0.14em] transition-colors duration-300 sm:px-5 sm:py-2.5 sm:text-[11px] sm:tracking-[0.16em] ${selected ? "text-[#000A0A]" : "text-white/65 hover:text-white"
                }`}
            >
              {selected && (
                <motion.span
                  layoutId="work-filter-pill"
                  className="absolute inset-0 rounded-full bg-white"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <span className="relative">{f.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function WorkCard({ item, index = 0, label, size = "md", fill = false, className = "", onSelect }) {
  const reduced = useReducedMotion();
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const springRx = useSpring(rx, { stiffness: 200, damping: 18 });
  const springRy = useSpring(ry, { stiffness: 200, damping: 18 });
  const glare = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, rgba(255,255,255,0.22), rgba(255,255,255,0) 55%)`;
  const large = size === "lg";
  const tilt = large ? 3 : 8;

  const onMove = (e) => {
    if (reduced || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    ry.set((px - 0.5) * tilt * 2);
    rx.set((0.5 - py) * tilt * 2);
    gx.set(px * 100);
    gy.set(py * 100);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
  };

  const aspect = item.portrait ? "aspect-[9/16]" : fill ? "aspect-video lg:aspect-auto lg:h-full" : "aspect-video";

  return (
    <motion.div
      className={`${fill ? "lg:h-full" : ""} ${className}`}
      style={{ perspective: 1000 }}
      initial={{ opacity: 0, y: 70 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 0.9, delay: (index % 4) * 0.07, ease: EASE }}
    >
      <motion.button
        type="button"
        onClick={() => onSelect(item)}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={{ rotateX: springRx, rotateY: springRy }}
        aria-label={`Play ${item.title || label}`}
        className={`group relative block w-full ${aspect} cursor-pointer overflow-hidden rounded-2xl border border-white/12 bg-[#000A0A] text-left shadow-[0_24px_50px_-24px_rgba(0,0,0,0.8)] transition-[border-color,box-shadow] duration-500 hover:border-white/50 hover:shadow-[0_30px_60px_-20px_rgba(0,85,75,0.65)]`}
      >
        <Thumb
          id={item.id}
          portrait={item.portrait}
          alt={item.title || label}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
        />
        <span className="absolute inset-0 bg-gradient-to-t from-[#000A0A]/70 via-[#000A0A]/5 to-transparent" />
        <span className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#000A0A]/95 via-[#000A0A]/60 to-transparent sm:h-28" />
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{ background: glare }}
        />



        {large ? (
          <span className="absolute left-1/2 top-[40%] flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center sm:top-1/2 sm:h-28 sm:w-28">
            <span className="absolute inset-0 animate-ping rounded-full border border-white/40 [animation-duration:2.4s]" />
            <span className="relative flex h-full w-full items-center justify-center rounded-full border border-white/70 bg-[#000A0A]/50 text-white backdrop-blur-md transition-all duration-500 group-hover:scale-110 group-hover:bg-white group-hover:text-[#000A0A]">
              <Play className="ml-1 h-5 w-5 sm:h-7 sm:w-7" fill="currentColor" />
            </span>
          </span>
        ) : (
          <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/60 bg-[#000A0A]/55 text-white backdrop-blur-sm transition-all duration-300 group-hover:scale-110 group-hover:bg-white group-hover:text-[#000A0A] sm:bottom-4 sm:right-4 sm:h-10 sm:w-10">
            <Play size={14} className="ml-0.5" fill="currentColor" />
          </span>
        )}
      </motion.button>
    </motion.div>
  );
}

function ParallaxColumn({ index, progress, reduced, children }) {
  const distance = index % 2 === 0 ? 50 : -50;
  const y = useTransform(progress, [0, 1], reduced ? [0, 0] : [distance, -distance]);
  return (
    <motion.div
      style={{ y }}
      className={`flex min-w-0 flex-1 flex-col gap-3 sm:gap-5 lg:gap-6 ${index % 2 ? "pt-10 sm:pt-16" : ""}`}
    >
      {children}
    </motion.div>
  );
}

// Vertical clips in staggered columns that drift against each other while scrolling.
// layoutCount keeps column widths the same on a short last page.
function PortraitWall({ items, label, onSelect, reduced, offset = 0, layoutCount = items.length }) {
  const ref = useRef(null);
  const cols = useColumnCount(layoutCount);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const columns = useMemo(() => {
    const out = Array.from({ length: cols }, () => []);
    items.forEach((item, i) => out[i % cols].push({ item, i }));
    return out;
  }, [items, cols]);

  return (
    <div ref={ref} className="flex gap-3 sm:gap-5 lg:gap-6">
      {columns.map((col, c) => (
        <ParallaxColumn key={c} index={c} progress={scrollYProgress} reduced={reduced}>
          {col.map(({ item, i }) => (
            <WorkCard key={item.key} item={item} index={offset + i} label={label} onSelect={onSelect} />
          ))}
        </ParallaxColumn>
      ))}
    </div>
  );
}

function LandscapeGrid({ items, label, onSelect, featureFirst, offset = 0 }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
      {items.map((item, i) => {
        const featured = featureFirst && i === 0;
        const tabletSpanLast = featureFirst && i === items.length - 1 && items.length % 2 === 0;
        return (
          <WorkCard
            key={item.key}
            item={item}
            index={offset + i}
            label={label}
            onSelect={onSelect}
            fill={featured}
            className={
              featured
                ? "md:col-span-2 lg:row-span-2"
                : tabletSpanLast
                  ? "md:col-span-2 lg:col-span-1"
                  : ""
            }
          />
        );
      })}
    </div>
  );
}

// One cinema-sized film that grows to full width as it scrolls into view
function FeatureReel({ items, label, onSelect, reduced, offset = 0 }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], reduced ? [1, 1] : [0.86, 1]);
  const [first, ...rest] = items;

  return (
    <>
      <motion.div ref={ref} style={{ scale }}>
        <WorkCard item={first} index={offset} label={label} size="lg" onSelect={onSelect} />
      </motion.div>
      {rest.length > 0 && (
        <div className="mt-6">
          <LandscapeGrid items={rest} label={label} onSelect={onSelect} offset={offset + 1} />
        </div>
      )}
    </>
  );
}

// Page numbers with an ellipsis once there are many pages: 01 … 04 05 06 … 12
function pageList(current, count) {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i);
  const keep = [...new Set([0, current - 1, current, current + 1, count - 1])]
    .filter((p) => p >= 0 && p < count)
    .sort((a, b) => a - b);
  return keep.flatMap((p, i) => (i > 0 && p - keep[i - 1] > 1 ? [`gap-${p}`, p] : [p]));
}

function Pagination({ id, page, pageCount, total, pageSize, label, onChange }) {
  const from = page * pageSize + 1;
  const to = Math.min(total, (page + 1) * pageSize);
  const arrow =
    "flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/[0.04] text-white backdrop-blur-sm transition-all duration-300 hover:border-white hover:bg-white hover:text-[#000A0A] disabled:pointer-events-none disabled:opacity-30";

  return (
    <nav
      aria-label={`${label} pages`}
      className="mt-12 flex flex-col-reverse items-center gap-5 border-t border-white/10 pt-8 sm:mt-16 sm:flex-row sm:justify-between"
    >
      <p className="font-poppins text-[10.5px] uppercase tracking-[0.22em] text-white/45 sm:w-52">
        Showing {pad(from)}–{pad(to)} of {pad(total)}
      </p>

      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          aria-label="Previous page"
          disabled={page === 0}
          onClick={() => onChange(page - 1)}
          className={arrow}
        >
          <ArrowLeft size={16} />
        </button>
        <div className="flex items-center gap-1 rounded-full border border-white/12 bg-[#000A0A]/50 p-1 backdrop-blur-sm">
          {pageList(page, pageCount).map((p) =>
            typeof p === "string" ? (
              <span key={p} className="px-1.5 font-poppins text-[11px] text-white/40">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                aria-label={`Page ${p + 1}`}
                aria-current={p === page ? "page" : undefined}
                onClick={() => onChange(p)}
                className={`relative h-9 min-w-9 cursor-pointer rounded-full px-3 font-poppins text-[11px] font-medium tracking-[0.12em] transition-colors duration-300 ${p === page ? "text-[#000A0A]" : "text-white/60 hover:text-white"
                  }`}
              >
                {p === page && (
                  <motion.span
                    layoutId={`page-pill-${id}`}
                    className="absolute inset-0 rounded-full bg-white"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">{pad(p + 1)}</span>
              </button>
            )
          )}
        </div>
        <button
          type="button"
          aria-label="Next page"
          disabled={page === pageCount - 1}
          onClick={() => onChange(page + 1)}
          className={arrow}
        >
          <ArrowRight size={16} />
        </button>
      </div>

      <div className="hidden items-center gap-3 sm:flex sm:w-52">
        <span className="font-poppins text-[10.5px] tracking-[0.22em] text-white/45">
          {pad(page + 1)} / {pad(pageCount)}
        </span>
        <span className="relative h-px flex-1 overflow-hidden bg-white/15">
          <motion.span
            className="absolute inset-y-0 left-0 bg-white"
            initial={false}
            animate={{ width: `${((page + 1) / pageCount) * 100}%` }}
            transition={{ duration: 0.6, ease: EASE }}
          />
        </span>
      </div>
    </nav>
  );
}

function CategoryBlock({ cat, index, items, onSelect, onScrollTo, reduced }) {
  const count = items.length;
  const gridRef = useRef(null);
  const [page, setPage] = useState(0);
  const [direction, setDirection] = useState(1);
  const pageSize = PAGE_SIZE[cat.layout];
  const pageCount = Math.max(1, Math.ceil(count / pageSize));
  const current = Math.min(page, pageCount - 1);
  const offset = current * pageSize;
  const pageItems = items.slice(offset, offset + pageSize);

  const goTo = (next) => {
    if (next === current || next < 0 || next >= pageCount) return;
    setDirection(next > current ? 1 : -1);
    setPage(next);
    // Controls sit under the grid, so bring the top of the new page into view (clear of the sticky filter bar)
    const el = gridRef.current;
    if (el && el.getBoundingClientRect().top < 100) onScrollTo(el, -110);
  };

  return (
    <div className="relative mx-auto max-w-[1440px] px-6 pt-20 sm:px-10 sm:pt-28 lg:px-14">
      <motion.div
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "0px 0px -12% 0px" }}
        className="mb-10 grid gap-6 border-b border-white/10 pb-8 sm:mb-14 lg:grid-cols-12 lg:items-end"
      >
        <div className="lg:col-span-7">
          <motion.div
            variants={{ hidden: { opacity: 0, x: -16 }, show: { opacity: 1, x: 0 } }}
            transition={{ duration: 0.7, ease: EASE }}
            className="mb-4 flex items-center gap-3"
          >
            <span className="font-poppins text-[11px] tracking-[0.24em] text-white/45">{pad(index + 1)}</span>
            <span className="h-px w-10 bg-white/30" />
            <span className="font-poppins text-[11px] font-medium uppercase tracking-[0.24em] text-white/60">
              {cat.eyebrow}
            </span>
          </motion.div>
          <h2
            className="m-0 uppercase text-white"
            style={{
              fontFamily: HEADING_FONT,
              fontSize: "clamp(38px, 5.6vw, 84px)",
              fontWeight: 500,
              lineHeight: 0.98,
              letterSpacing: "-0.035em",
            }}
          >
            <RevealWords text={`${cat.title[0]} ${cat.title[1]}`} accent={cat.title[1]} />
          </h2>
        </div>
        <motion.div
          variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0 } }}
          transition={{ duration: 0.8, delay: 0.2, ease: EASE }}
          className="lg:col-span-5 lg:pb-2"
        >
          <p className="max-w-[440px] font-poppins text-[15px] font-light leading-[1.7] text-white/70">{cat.desc}</p>

        </motion.div>
      </motion.div>

      <div ref={gridRef}>
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={current}
            custom={direction}
            variants={PAGE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.4, ease: EASE }}
          >
            {cat.layout === "portrait" && (
              <PortraitWall
                items={pageItems}
                label={cat.label}
                onSelect={onSelect}
                reduced={reduced}
                offset={offset}
                layoutCount={Math.min(count, pageSize)}
              />
            )}
            {cat.layout === "landscape" && (
              <LandscapeGrid items={pageItems} label={cat.label} onSelect={onSelect} featureFirst offset={offset} />
            )}
            {cat.layout === "feature" && (
              <FeatureReel items={pageItems} label={cat.label} onSelect={onSelect} reduced={reduced} offset={offset} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {pageCount > 1 && (
        <Pagination
          id={cat.id}
          page={current}
          pageCount={pageCount}
          total={count}
          pageSize={pageSize}
          label={cat.label}
          onChange={goTo}
        />
      )}
    </div>
  );
}

function WorkSkeleton() {
  return (
    <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-4 px-6 pt-24 sm:grid-cols-3 sm:px-10 lg:grid-cols-4 lg:px-14">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="aspect-[9/16] animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]" />
      ))}
    </div>
  );
}

function ClosingCta() {
  return (
    <section className="relative overflow-hidden border-t border-white/10 py-24 sm:py-32">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 70% at 50% 100%, rgba(0,85,75,0.45), rgba(0,48,43,0.15) 50%, rgba(0,10,10,0) 75%)",
        }}
      />
      <motion.div
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "0px 0px -15% 0px" }}
        className="relative mx-auto flex max-w-[1000px] flex-col items-center px-6 text-center"
      >
        <motion.span
          variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}
          transition={{ duration: 0.7, ease: EASE }}
          className="mb-5 font-poppins text-[11px] font-medium uppercase tracking-[0.26em] text-white/60"
        >
          — Your turn
        </motion.span>
        <h2
          className="m-0 uppercase text-white"
          style={{
            fontFamily: HEADING_FONT,
            fontSize: "clamp(36px, 6vw, 92px)",
            fontWeight: 500,
            lineHeight: 0.98,
            letterSpacing: "-0.035em",
          }}
        >
          <RevealWords text="Your brand, THE NEXT FRAME IS YOURS" accent="frame" />
        </h2>
        <motion.p
          variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}
          transition={{ duration: 0.8, delay: 0.35, ease: EASE }}
          className="mt-6 max-w-[480px] font-poppins text-[15px] font-light leading-[1.7] text-white/70"
        >
          Book a strategy call with our production team, or see the results behind the work.
        </motion.p>
        <motion.div
          variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}
          transition={{ duration: 0.8, delay: 0.45, ease: EASE }}
          className="mt-9 flex flex-wrap items-center justify-center gap-3"
        >
          <a
            href={SITE_CONFIG.calendlyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 font-poppins text-[11.5px] font-semibold uppercase tracking-[0.16em] text-[#000A0A] shadow-[0_12px_30px_-8px_rgba(0,0,0,0.45)] transition-all hover:bg-white/85"
          >
            Book a strategy call
            <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
          </a>
          <Link
            to="/case-studies"
            className="rounded-full border border-white/20 bg-white/[0.04] px-7 py-3.5 font-poppins text-[11.5px] font-medium uppercase tracking-[0.16em] text-white backdrop-blur-sm transition-colors hover:border-white/70 hover:bg-white/10"
          >
            Case studies
          </Link>
        </motion.div>
      </motion.div>
    </section>
  );
}

function VideoModal({ item, onClose }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={item.title || "Video"}
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-[#000A0A]/90 p-4 backdrop-blur-xl sm:p-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      onClick={onClose}
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.92, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.45, ease: EASE }}
        className={`relative overflow-hidden rounded-2xl border border-white/15 bg-[#000A0A] shadow-[0_0_80px_rgba(0,85,75,0.4)] ${item.portrait ? "aspect-[9/16]" : "aspect-video"
          }`}
        style={{
          width: item.portrait ? "min(92vw, calc(86vh * 0.5625))" : "min(100%, 1100px, calc(86vh * 1.7778))",
        }}
      >
        <CarouselVideoPlayer
          videoId={item.id}
          title={item.title || "Littroi work"}
          loadingLabel="Loading video..."
          roundedClassName="rounded-2xl"
          sectionId="our-work"
          onClose={onClose}
        />
      </motion.div>
    </motion.div>
  );
}

export function OurWork() {
  const reduced = useReducedMotion();
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get("type");
  const active = FILTERS.some((f) => f.slug === requested) ? requested : "all";

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [playing, setPlaying] = useState(null);
  const lenis = useLenis();
  const worksRef = useRef(null);
  const fromFilterBarRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    projectsAPI
      .getAll()
      .then((data) => {
        if (mounted && Array.isArray(data)) setProjects(data);
      })
      .catch(() => { })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Page scrolling pauses while a video plays (smooth scrolling itself is site-wide)
  useScrollHold(Boolean(playing));

  const byCategory = useMemo(() => {
    const map = Object.fromEntries(CATEGORIES.map((c) => [c.id, []]));
    projects.forEach((p) => {
      if (p.isActive === false || !map[p.category]) return;
      const id = extractYoutubeId(p.youtubeId || p.videoUrl || p.id || p._id);
      if (!id) return;
      map[p.category].push({
        key: p._id || id,
        id,
        title: p.title || "",
        portrait: PORTRAIT_CATEGORIES.has(p.category),
        order: typeof p.order === "number" ? p.order : 999,
        createdAt: p.createdAt,
      });
    });
    Object.values(map).forEach((list) =>
      list.sort((a, b) => a.order - b.order || new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    );
    return map;
  }, [projects]);

  const counts = useMemo(() => {
    const out = { all: 0 };
    CATEGORIES.forEach((c) => {
      out[c.slug] = byCategory[c.id].length;
      out.all += out[c.slug];
    });
    return out;
  }, [byCategory]);

  const reelItems = useMemo(() => {
    const portraits = interleave(byCategory["podcast-clips"], byCategory["short-form"]);
    const landscapes = interleave(byCategory["saas-video"], byCategory["our-projects"]);
    const pick = (list) =>
      list.length ? Array.from({ length: REEL_PER_FORMAT }, (_, i) => list[i % list.length]) : [];
    return interleave(pick(portraits), pick(landscapes)).map((item, i) => ({
      ...item,
      reelKey: `${i}-${item.key}`,
      thumb: `https://img.youtube.com/vi/${item.id}/hqdefault.jpg`,
    }));
  }, [byCategory]);

  const visible = CATEGORIES.filter(
    (c) => (active === "all" || c.slug === active) && byCategory[c.id].length > 0
  );

  const scrollToElement = useCallback(
    (el, offset) => {
      if (lenis) lenis.scrollTo(el, { offset, duration: 0.9 });
      else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + offset });
    },
    [lenis]
  );

  // When arriving with ?type=<category> (e.g. from Services "Explore our work" or a direct link),
  // jump straight to the #work section so the filtered projects are shown immediately.
  useEffect(() => {
    if (fromFilterBarRef.current) {
      fromFilterBarRef.current = false;
      return undefined;
    }
    const hasFilter = Boolean(requested && FILTERS.some((f) => f.slug === requested && f.slug !== "all"));
    if (!hasFilter) return undefined;

    const raf = requestAnimationFrame(() => {
      const el = worksRef.current;
      if (!el) return;
      if (lenis) {
        lenis.scrollTo(el, { offset: -8, immediate: true, force: true });
      } else {
        const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 8);
        window.scrollTo({ top, behavior: "auto" });
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [requested, lenis]);

  const selectFilter = (slug) => {
    fromFilterBarRef.current = true;
    setSearchParams(slug === "all" ? {} : { type: slug }, { replace: true });
    const el = worksRef.current;
    if (el && el.getBoundingClientRect().top < 0) scrollToElement(el, -8);
  };

  const openVideo = useCallback((item) => setPlaying(item), []);
  const closeVideo = useCallback(() => setPlaying(null), []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="home-editorial text-white">
        <SEO
          title="Our work"
          description="Podcast clips, short-form edits, long-form films and SaaS videos produced by Littroi for brands that refuse to blend in."
          canonical="/our-work"
        />
        <PondRipple />

        <WorkHero reelItems={reelItems} total={counts.all} onSelect={openVideo} reduced={reduced} />

        <MarqueeBand reduced={reduced} />

        <section ref={worksRef} id="work" className="relative pb-16 pt-14 sm:pb-20 sm:pt-20">
          <FilterBar active={active} counts={counts} onSelect={selectFilter} />
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -24 }}
              transition={{ duration: 0.5, ease: EASE }}
            >
              {loading ? (
                <WorkSkeleton />
              ) : (
                visible.map((cat) => (
                  <CategoryBlock
                    key={cat.id}
                    cat={cat}
                    index={CATEGORIES.indexOf(cat)}
                    items={byCategory[cat.id]}
                    onSelect={openVideo}
                    onScrollTo={scrollToElement}
                    reduced={reduced}
                  />
                ))
              )}
            </motion.div>
          </AnimatePresence>
        </section>

        <ClosingCta />

        <AnimatePresence>
          {playing && <VideoModal key={playing.key} item={playing} onClose={closeVideo} />}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
