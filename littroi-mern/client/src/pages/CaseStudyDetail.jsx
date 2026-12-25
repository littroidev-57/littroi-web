import React, { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { motion, MotionConfig, useScroll, useTransform } from "framer-motion";
import { ArrowLeft, ArrowUpRight, Check, ImageOff, Quote } from "lucide-react";
import { SEO } from "../utils/seo";
import { buildBreadcrumbSchema, buildCaseStudySchema } from "../utils/structuredData";
import { SITE_CONFIG } from "../utils/constants";
import { cldImage, cldSrcSet } from "../utils/cloudinary";
import { RevealLine } from "../components/animations/EditorialText";
import { PondRipple } from "../components/animations/PondRipple";
import { caseStudiesAPI } from "../services/api";
import { CaseStudyDetailSkeleton } from "../components/skeletons/PageSkeletons";
import { caseStudies as fallbackCaseStudies } from "../data/caseStudies";

const EASE = [0.16, 1, 0.3, 1];
const HEADING_FONT = "'Syne', 'Benzin', sans-serif";
const CONTAINER =
  "max-w-[1400px] 3xl:max-w-[1720px] 4xl:max-w-[2160px] w-full mx-auto px-5 sm:px-10 lg:px-16 4xl:px-20";
const BODY = "m-0 font-poppins font-light text-white/75 text-[15px] sm:text-[17px] leading-[1.8] text-pretty";

const rise = (delay = 0) => ({
  initial: { opacity: 0, y: 32 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-40px" },
  transition: { duration: 0.8, delay, ease: EASE },
});

// Before/after proofs: the beforeAfter list, or the legacy single pair fields
function getBeforeAfterPairs(study) {
  const pairs = Array.isArray(study.beforeAfter)
    ? study.beforeAfter.filter((p) => p && (p.beforeImage || p.afterImage))
    : [];
  if (pairs.length > 0) return pairs;
  if (study.beforeImage && study.afterImage) {
    return [{ beforeImage: study.beforeImage, afterImage: study.afterImage, beforeLabel: study.beforeLabel, afterLabel: study.afterLabel }];
  }
  return [];
}

// "608 → 1.6K" becomes { from: "608", to: "1.6K" } so the result can be shown brighter than the start
function splitMetric(value) {
  const text = String(value ?? "").trim();
  const parts = text.split(/\s*(?:→|->)\s*/);
  return parts.length === 2 ? { from: parts[0], to: parts[1] } : { from: null, to: text };
}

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
        style={{ background: "radial-gradient(420px circle at var(--mx, 50%) var(--my, 50%), rgba(255,255,255,0.07), transparent 60%)" }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}

/**
 * Image that fades in once loaded; calls onFail and renders nothing if it cannot load.
 * Cloudinary images are served compressed and at most 1600px wide, with smaller copies for phones.
 */
function FadeImage({ src, alt, className = "", onFail }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <img
      src={cldImage(src, 1600)}
      srcSet={cldSrcSet(src, 1600)}
      sizes="100vw"
      alt={alt}
      loading="lazy"
      onLoad={() => setLoaded(true)}
      onError={() => onFail?.(src)}
      className={`transition-opacity duration-700 ${loaded ? "opacity-100" : "opacity-0"} ${className}`}
    />
  );
}

/** Small section label: number, line and title, e.g. "01 —— The challenge" */
function SectionLabel({ index, children }) {
  return (
    <div className="flex items-center gap-4 font-poppins text-[11px] font-medium uppercase tracking-[0.25em] text-white/55">
      <span className="text-white">{index}</span>
      <span aria-hidden="true" className="h-px w-10 bg-white/30" />
      <span>{children}</span>
    </div>
  );
}

/** Before/after screenshots. Pairs whose images both fail to load are dropped; if none are left, nothing renders. */
function BeforeAfter({ pairs }) {
  const [failed, setFailed] = useState(() => new Set());
  const markFailed = (src) => setFailed((prev) => new Set(prev).add(src));
  const usable = (src) => Boolean(src) && !failed.has(src);
  const visible = pairs.filter((p) => usable(p.beforeImage) || usable(p.afterImage));
  if (visible.length === 0) return null;

  const side = (src, label, isAfter, pIdx) => (
    <figure className="m-0 flex flex-col gap-3">
      <figcaption>
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 font-poppins text-[10px] font-semibold uppercase tracking-[0.2em] ${
            isAfter ? "bg-white text-[#000A0A]" : "border border-white/25 text-white/70"
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${isAfter ? "bg-[#000A0A]" : "bg-white/60"}`} />
          {label || (isAfter ? "After" : "Before")}
        </span>
      </figcaption>
      <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/10 bg-black/40">
        {usable(src) ? (
          <FadeImage src={src} alt={`${isAfter ? "After" : "Before"} proof ${pIdx + 1}`} onFail={markFailed} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-white/35">
            <ImageOff size={22} />
            <span className="font-poppins text-xs">Image unavailable</span>
          </div>
        )}
      </div>
    </figure>
  );

  return (
    <section className={`${CONTAINER} pb-20 sm:pb-28`}>
      <SpotlightCard {...rise()} className="p-6 sm:p-10 lg:p-12">
        <div className="mb-8 flex flex-col gap-4 sm:mb-10">
          <h2
            className="m-0 text-white uppercase"
            style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(26px, 3vw, 44px)", lineHeight: 1.02, letterSpacing: "-0.03em" }}
          >
            Before <span className="font-syne">vs</span> after
          </h2>
        </div>
        <div className="flex flex-col gap-10">
          {visible.map((pair, pIdx) => (
            <div key={pIdx} className="flex flex-col gap-4">
              {pair.title && <p className="m-0 font-poppins text-sm font-medium text-white/80">{pair.title}</p>}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {side(pair.beforeImage, pair.beforeLabel, false, pIdx)}
                {side(pair.afterImage, pair.afterLabel, true, pIdx)}
              </div>
            </div>
          ))}
        </div>
      </SpotlightCard>
    </section>
  );
}

/** Cover image: unmasks on load, then drifts gently against the scroll */
function Cover({ src, alt, onFail }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);
  return (
    <section className={`${CONTAINER} pb-16 sm:pb-24`}>
      <motion.div
        ref={ref}
        initial={{ clipPath: "inset(12% 6% 12% 6% round 24px)", opacity: 0 }}
        animate={{ clipPath: "inset(0% 0% 0% 0% round 24px)", opacity: 1 }}
        transition={{ duration: 1.3, delay: 0.45, ease: EASE }}
        className="relative aspect-video overflow-hidden rounded-3xl border border-white/10 bg-black/40 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]"
      >
        <motion.div style={{ y }} className="absolute -inset-y-[7%] inset-x-0">
          <FadeImage src={src} alt={alt} onFail={onFail} className="h-full w-full object-cover" />
        </motion.div>
      </motion.div>
    </section>
  );
}

export function CaseStudyDetail() {
  const { slug } = useParams();
  const [remoteState, setRemoteState] = useState({ slug: null, data: null, loaded: false });
  const [coverFailed, setCoverFailed] = useState(null);

  useEffect(() => {
    let isMounted = true;
    caseStudiesAPI
      .getBySlug(slug)
      .then((data) => {
        if (isMounted) {
          setRemoteState({ slug, data, loaded: true });
        }
      })
      .catch((err) => {
        console.error("Failed to load case study detail:", err);
        if (isMounted) {
          setRemoteState({
            slug,
            data: fallbackCaseStudies.find((s) => s.slug === slug) || null,
            loaded: true,
          });
        }
      });
    return () => {
      isMounted = false;
    };
  }, [slug]);

  const isLoading = !remoteState.loaded || remoteState.slug !== slug;
  const study =
    remoteState.slug === slug && remoteState.loaded
      ? remoteState.data
      : fallbackCaseStudies.find((s) => s.slug === slug) || null;

  if (!isLoading && !study) {
    return shell(
      <div className="min-h-screen flex items-center justify-center pt-28 pb-20 px-5 text-center">
        <SEO title="Case Study Not Found" noindex={true} />
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE }}
          className="max-w-md w-full flex flex-col items-center gap-5 p-8 sm:p-10 rounded-3xl bg-[#000A0A]/55 border border-white/12 backdrop-blur-sm"
        >
          <h1
            className="m-0 text-white uppercase text-3xl"
            style={{ fontFamily: HEADING_FONT, fontWeight: 500, letterSpacing: "-0.02em" }}
          >
            Case study <span className="font-syne">not found</span>
          </h1>
          <p className="m-0 font-poppins font-light text-sm text-white/65 leading-relaxed">
            The case study you’re looking for may have been updated or moved.
          </p>
          <Link
            to="/case-studies"
            className="mt-2 inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white text-[#000A0A] font-poppins font-semibold text-[11px] uppercase tracking-[0.18em] transition-all duration-300 hover:bg-white/85 hover:scale-105"
          >
            <ArrowLeft size={14} /> Back to case studies
          </Link>
        </motion.div>
      </div>
    );
  }

  const shell = (children) => (
    <MotionConfig reducedMotion="user">
      <div aria-hidden="true" className="home-teal-bg" />
      <PondRipple />
      <div className="home-editorial relative text-white min-h-screen overflow-x-clip">{children}</div>
    </MotionConfig>
  );

  if (!study) {
    // Waiting for a study that isn't in the bundled data: a quiet skeleton in the page's shape
    return shell(<CaseStudyDetailSkeleton />);
  }

  const metrics = (study.metrics?.length ? study.metrics : study.stats || []).map((m) => ({ label: m.label, ...splitMetric(m.value ?? m.num) }));
  const pairs = getBeforeAfterPairs(study);
  const solution = study.solution || study.approach;
  const tags = Array.isArray(study.tags) ? study.tags.filter(Boolean) : [];
  const showCover = study.coverImage && coverFailed !== study.coverImage;

  return shell(
    <>
      <SEO
        title={study.title}
        description={study.shortDescription}
        ogImage={study.coverImage}
        ogImageAlt={`${study.title} case study`}
        canonical={`/case-studies/${study.slug}`}
        structuredData={[
          buildCaseStudySchema(study),
          buildBreadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Case Studies", path: "/case-studies" },
            { name: study.title, path: `/case-studies/${study.slug}` },
          ]),
        ]}
      />

      {/* ============================== HERO ============================== */}
      <section className={`${CONTAINER} pt-32 sm:pt-40 pb-10 sm:pb-14`}>
        <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, ease: EASE }}>
          <Link
            to="/case-studies"
            className="group inline-flex items-center gap-2.5 font-poppins text-[11px] font-medium uppercase tracking-[0.2em] text-white/60 transition-colors hover:text-white"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 transition-colors group-hover:border-white">
              <ArrowLeft size={14} className="transition-transform duration-300 group-hover:-translate-x-0.5" />
            </span>
            All case studies
          </Link>
        </motion.div>

        <div className="mt-10 sm:mt-14 relative flex flex-col lg:flex-row lg:items-end justify-between gap-8 sm:gap-12 pb-10 sm:pb-12">
          <motion.h1
            initial="hidden"
            animate="show"
            className="m-0 text-white uppercase text-balance"
            style={{ fontFamily: HEADING_FONT, fontSize: "clamp(40px, 6.4vw, 100px)", fontWeight: 500, lineHeight: 0.95, letterSpacing: "-0.03em" }}
          >
            <RevealLine delay={0.2}>{study.title}</RevealLine>
          </motion.h1>

          <motion.dl
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.4, ease: EASE }}
            className="m-0 flex flex-col gap-4 lg:min-w-[260px] lg:items-end lg:text-right"
          >
            {study.client && (
              <div>
                <dt className="font-poppins text-[10px] font-semibold uppercase tracking-[0.25em] text-white/45">Client</dt>
                <dd className="m-0 mt-1 font-poppins text-base text-white">{study.client}</dd>
              </div>
            )}
            {tags.length > 0 && (
              <div>
                <dt className="sr-only">Services</dt>
                <dd className="m-0 flex flex-wrap gap-2 lg:justify-end">
                  {tags.map((tag) => (
                    <span key={tag} className="rounded-full border border-white/20 px-3 py-1 font-poppins text-[11px] text-white/75">
                      {tag}
                    </span>
                  ))}
                </dd>
              </div>
            )}
          </motion.dl>

          <motion.span
            aria-hidden="true"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 1.4, delay: 0.5, ease: EASE }}
            className="absolute bottom-0 inset-x-0 h-px bg-white/15 origin-left"
          />
        </div>
      </section>

      {/* ============================== COVER ============================== */}
      {showCover && <Cover src={study.coverImage} alt={study.title} onFail={setCoverFailed} />}

      {/* ============================== RESULTS ============================== */}
      {metrics.length > 0 && (
        <section className={`${CONTAINER} pb-20 sm:pb-28`}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-5">
            {metrics.map((m, idx) => (
              <SpotlightCard key={`${m.label}-${idx}`} {...rise(idx * 0.08)} className="p-7 sm:p-8">
                <p className="m-0 font-poppins text-[10px] font-semibold uppercase tracking-[0.25em] text-white/50">{m.label}</p>
                <p
                  className="m-0 mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-poppins tabular-nums text-white"
                  style={{ fontWeight: 600, letterSpacing: "-0.03em", lineHeight: 1 }}
                >
                  {m.from && (
                    <>
                      <span className="text-white/40 text-[clamp(20px,2vw,28px)]">{m.from}</span>
                      <ArrowUpRight aria-label="to" size={20} className="self-center text-white/50" />
                    </>
                  )}
                  <span className="text-[clamp(34px,3.4vw,52px)]">{m.to}</span>
                </p>
              </SpotlightCard>
            ))}
          </div>
        </section>
      )}

      {/* ============================== BEFORE / AFTER ============================== */}
      {pairs.length > 0 && <BeforeAfter pairs={pairs} />}

      {/* ============================== CHALLENGE / APPROACH ============================== */}
      {(study.challenge || solution) && (
        <section className={`${CONTAINER} pb-20 sm:pb-28`}>
          <div className="grid grid-cols-1 gap-14 md:grid-cols-2 md:gap-16 lg:gap-24">
            {study.challenge && (
              <motion.div {...rise()} className="flex flex-col gap-6">
                <SectionLabel index="01">The challenge</SectionLabel>
                <h2
                  className="m-0 text-white uppercase"
                  style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(26px, 2.8vw, 40px)", lineHeight: 1.02, letterSpacing: "-0.03em" }}
                >
                  The <span className="font-syne">friction</span>
                </h2>
                <p className={BODY}>{study.challenge}</p>
              </motion.div>
            )}
            {solution && (
              <motion.div {...rise(0.12)} className="flex flex-col gap-6">
                <SectionLabel index={study.challenge ? "02" : "01"}>Our approach</SectionLabel>
                <h2
                  className="m-0 text-white uppercase"
                  style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(26px, 2.8vw, 40px)", lineHeight: 1.02, letterSpacing: "-0.03em" }}
                >
                  The <span className="font-syne">execution</span>
                </h2>
                <p className={BODY}>{solution}</p>
              </motion.div>
            )}
          </div>
        </section>
      )}

      {/* ============================== DELIVERABLES ============================== */}
      {(study.deliverables || []).length > 0 && (
        <section className={`${CONTAINER} pb-20 sm:pb-28`}>
          <SpotlightCard {...rise()} className="p-7 sm:p-10">
            <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2">
              {study.deliverables.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3 font-poppins text-[15px] font-light text-white/80">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[#000A0A]">
                    <Check size={12} strokeWidth={3} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </SpotlightCard>
        </section>
      )}

      {/* ============================== TESTIMONIAL ============================== */}
      {study.testimonial?.quote && (
        <section className={`${CONTAINER} pb-20 sm:pb-28`}>
          <SpotlightCard {...rise()} className="p-8 sm:p-12 lg:p-16">
            <Quote aria-hidden="true" className="absolute -bottom-6 -right-4 h-32 w-32 text-white/[0.06]" />
            <blockquote className="m-0">
              <p
                className="m-0 font-poppins font-light text-white text-balance"
                style={{ fontSize: "clamp(18px, 2vw, 28px)", lineHeight: 1.45, letterSpacing: "-0.01em" }}
              >
                “{study.testimonial.quote}”
              </p>
              <footer className="mt-8 border-t border-white/10 pt-6">
                <p className="m-0 font-poppins text-base font-medium text-white">{study.testimonial.author}</p>
                {study.testimonial.role && <p className="m-0 mt-1 font-poppins text-sm font-light text-white/55">{study.testimonial.role}</p>}
              </footer>
            </blockquote>
          </SpotlightCard>
        </section>
      )}

      {/* ============================== CTA ============================== */}
      <section className={`${CONTAINER} pb-28 sm:pb-40 select-none`}>
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.9, ease: EASE }}
          className="relative overflow-hidden rounded-3xl border border-white/12 px-6 py-14 sm:p-16 text-center shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]"
          style={{ background: "linear-gradient(210deg, #00554B 0%, #00302B 45%, #000A0A 100%)" }}
        >
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-white/[0.04] rounded-full blur-3xl pointer-events-none" />
          <motion.h2
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-60px" }}
            className="relative m-0 mx-auto max-w-3xl text-white uppercase text-balance"
            style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(28px, 4vw, 56px)", lineHeight: 1.02, letterSpacing: "-0.03em" }}
          >
            <RevealLine delay={0.1}>Ready for similar</RevealLine>
            <RevealLine delay={0.22}>
              <span className="font-syne">outcomes?</span>
            </RevealLine>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.35, ease: EASE }}
            className="relative m-0 mx-auto mt-6 max-w-xl font-poppins font-light text-white/70 text-sm sm:text-base leading-relaxed text-pretty"
          >
            Schedule a scoping session with our creative directors to discuss your media objectives.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.45, ease: EASE }}
            className="relative flex flex-wrap justify-center gap-3 mt-9"
          >
            <a
              href={SITE_CONFIG.calendlyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-white text-[#000A0A] font-poppins font-semibold text-[11px] sm:text-[12px] uppercase tracking-[0.16em] shadow-[0_12px_30px_-8px_rgba(0,0,0,0.45)] transition-all duration-300 hover:bg-white/85 hover:scale-105"
            >
              Book a call
              <ArrowUpRight size={14} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
            <Link
              to="/case-studies"
              className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full border border-white/30 text-white font-poppins font-semibold text-[11px] sm:text-[12px] uppercase tracking-[0.16em] transition-colors duration-300 hover:border-white hover:bg-white/5"
            >
              More case studies
            </Link>
          </motion.div>
        </motion.div>
      </section>
    </>
  );
}
