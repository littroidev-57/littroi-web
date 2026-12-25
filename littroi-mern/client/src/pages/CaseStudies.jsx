import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import { SEO } from "../utils/seo";
import { buildBreadcrumbSchema } from "../utils/structuredData";
import { cldImage, cldSrcSet } from "../utils/cloudinary";
import { caseStudiesAPI } from "../services/api";
import { caseStudies as fallbackCaseStudies } from "../data/caseStudies";
import { PondRipple } from "../components/animations/PondRipple";

const EASE = [0.16, 1, 0.3, 1];
const PAGE_STEP = 4;

const TABS = [
  { key: "all", label: "All" },
  { key: "instagram-growth", label: "Instagram" },
  { key: "youtube-growth", label: "YouTube" },
  { key: "retention-strategy", label: "Retention" },
  { key: "shorts-growth", label: "Shorts" },
  { key: "thumbnail-seo", label: "Thumbnail & SEO" },
  { key: "channel-growth", label: "Channel growth" },
];

function matchesFilter(study, key) {
  if (key === "all") return true;
  const filters = study.filters || [];
  const cat = (study.category || "").toLowerCase();
  const catKey = (study.catKey || "").toLowerCase();
  return filters.includes(key) || cat.includes(key.replace("-", " ")) || catKey.includes(key);
}

const getThumb = (study) =>
  study.thumbnail || study.coverImage || (Array.isArray(study.images) && study.images[0]) || "";

const studyKey = (study, idx) => study._id || study.id || study.slug || study.name || idx;

// Before/after proofs: the beforeAfter list, or the legacy single pair fields
function getBeforeAfterPairs(study) {
  const pairs = Array.isArray(study.beforeAfter)
    ? study.beforeAfter.filter((p) => p && (p.beforeImage || p.afterImage))
    : [];
  if (pairs.length > 0) return pairs;
  if (study.beforeImage && study.afterImage) {
    return [
      {
        beforeImage: study.beforeImage,
        afterImage: study.afterImage,
        beforeLabel: study.beforeLabel || "BEFORE",
        afterLabel: study.afterLabel || "AFTER",
        title: "",
      },
    ];
  }
  return [];
}

/**
 * Image that fades in once loaded and shows `fallback` if it fails (or has no src).
 * Cloudinary images are served compressed, capped at `maxWidth` px (pass 0 for full size), with
 * smaller copies for phones; `sizes` says how wide the image is shown (default: the full screen).
 */
function SafeImg({ src, fallback = null, className = "", maxWidth = 1600, sizes = "100vw", ...rest }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const [loadedSrc, setLoadedSrc] = useState(null);
  if (!src || failedSrc === src) return fallback;
  return (
    <img
      {...rest}
      src={cldImage(src, maxWidth)}
      srcSet={cldSrcSet(src, maxWidth)}
      sizes={sizes}
      onLoad={() => setLoadedSrc(src)}
      onError={() => setFailedSrc(src)}
      className={`cs-img-fade${loadedSrc === src ? " is-loaded" : ""} ${className}`}
    />
  );
}

/** One heading line that slides up from behind a mask */
function RevealLine({ children, delay = 0 }) {
  return (
    <span className="block overflow-hidden pb-[0.06em]">
      <motion.span
        className="block"
        initial={{ y: "105%" }}
        animate={{ y: "0%" }}
        transition={{ duration: 1.05, delay, ease: EASE }}
      >
        {children}
      </motion.span>
    </span>
  );
}

function CaseStudySkeletonCard() {
  return (
    <div className="cs-card animate-pulse" style={{ cursor: "default", pointerEvents: "none" }}>
      <div className="cs-thumb cs-thumb-fallback" />
      <div className="cs-card-bar">
        <div>
          <div className="h-2.5 w-28 bg-white/15 rounded-full mb-2.5" />
          <div className="h-5 w-44 bg-white/10 rounded-md" />
        </div>
        <div className="cs-card-right">
          <span className="cs-card-arrow opacity-30">
            <ArrowUpRight size={16} />
          </span>
        </div>
      </div>
    </div>
  );
}

function CaseStudyCardBody({ study, index }) {
  const thumb = getThumb(study);
  const pairs = getBeforeAfterPairs(study);
  const stats = study.stats || [];
  const tags = study.tags || [];
  const numStr = study.num || String(index + 1).padStart(2, "0");

  return (
    <div className="cs-card">
      <div className="cs-thumb">
        <div className="cs-thumb-fallback absolute inset-0" />
        <SafeImg
          src={thumb}
          alt={study.name || study.title || "Case study thumbnail"}
          loading="lazy"
          decoding="async"
          sizes="(min-width: 769px) 50vw, 100vw"
          className="cs-thumb-img"
        />
        <div className="cs-thumb-overlay" />
      </div>

      {/* Hover detail above the bar */}
      <div className="cs-card-detail">
        {pairs.length > 0 && (
          <div className="cs-card-ba-pill">
            <span className="dot" />
            <span>{pairs.length > 1 ? `${pairs.length} before & after proofs` : "Before & after proof"}</span>
          </div>
        )}

        {stats.length > 0 && (
          <div className="cs-detail-stats">
            {stats.slice(0, 2).map((s, sIdx) => (
              <div key={sIdx}>
                <div className="cs-detail-num">{s.num}</div>
                <div className="cs-detail-label">{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {tags.length > 0 && (
          <div className="cs-detail-tags">
            {tags.slice(0, 2).map((t, tIdx) => (
              <span key={tIdx} className="cs-detail-tag">
                {t}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="cs-card-bar">
        <div className="min-w-0">
          <p className="cs-card-cat">{study.cardCat || study.category || "Case study"}</p>
          <h3 className="cs-card-name">{study.name || study.title}</h3>
        </div>
        <div className="cs-card-right">
          <span className="cs-card-arrow">
            <ArrowUpRight size={16} />
          </span>
        </div>
      </div>
    </div>
  );
}

function BeforeAfterShowcase({ pairs, onZoom }) {
  if (pairs.length === 0) return null;

  return (
    <div className="cs-before-after-wrap">
      <div className="cs-ba-header">
        <span className="cs-ba-tag">Transformation proof</span>
        <h4 className="cs-ba-title">
          {pairs.length > 1 ? `Before vs after performance (${pairs.length} comparisons)` : "Before vs after performance"}
        </h4>
      </div>

      <div className="space-y-6">
        {pairs.map((pair, pIdx) => (
          <div key={pIdx} className="cs-ba-pair-block">
            {pair.title && (
              <div className="text-xs font-medium text-white/80 mb-2.5 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                <span>{pair.title}</span>
              </div>
            )}
            <div className="cs-ba-grid">
              <button
                type="button"
                className="cs-ba-card is-before"
                onClick={() => pair.beforeImage && onZoom(pair.beforeImage)}
              >
                <span className="cs-ba-badge before">
                  <span className="dot" />
                  <span>{pair.beforeLabel || "BEFORE"}</span>
                </span>
                <span className="cs-ba-img-wrap">
                  <SafeImg
                    src={pair.beforeImage}
                    alt={`Before proof ${pIdx + 1}`}
                    fallback={<span className="cs-img-missing">Image unavailable</span>}
                  />
                  <span className="cs-ba-zoom">Click to expand ↗</span>
                </span>
              </button>

              <div className="cs-ba-arrow-indicator">
                <span>→</span>
              </div>

              <button
                type="button"
                className="cs-ba-card is-after"
                onClick={() => pair.afterImage && onZoom(pair.afterImage)}
              >
                <span className="cs-ba-badge after">
                  <span className="dot" />
                  <span>{pair.afterLabel || "AFTER"}</span>
                </span>
                <span className="cs-ba-img-wrap">
                  <SafeImg
                    src={pair.afterImage}
                    alt={`After proof ${pIdx + 1}`}
                    fallback={<span className="cs-img-missing">Image unavailable</span>}
                  />
                  <span className="cs-ba-zoom">Click to expand ↗</span>
                </span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CaseStudyModal({ study, onClose, onZoom }) {
  const pairs = getBeforeAfterPairs(study);
  const rise = (delay) => ({
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, delay, ease: EASE },
  });

  return (
    <motion.div
      className="cs-modal-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        className="cs-modal"
        role="dialog"
        aria-modal="true"
        aria-label={study.name || study.title}
        initial={{ opacity: 0, y: 40, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.98 }}
        transition={{ duration: 0.55, ease: EASE }}
      >
        <button type="button" className="cs-modal-close" onClick={onClose} aria-label="Close case study">
          <X size={16} />
        </button>

        {/* Left: story, tags, stats, challenge and approach */}
        <div className="cs-modal-left">
          <motion.p className="cs-modal-eyebrow" {...rise(0.12)}>
            {study.category || "Instagram + YouTube · Editing & Distribution"}
          </motion.p>
          <motion.h2 className="cs-modal-title" {...rise(0.18)}>
            {study.name || study.title}
          </motion.h2>
          {(study.handle || study.client) && (
            <motion.p className="cs-modal-handle" {...rise(0.22)}>
              {study.handle || study.client}
            </motion.p>
          )}

          {study.tags && study.tags.length > 0 && (
            <motion.div className="cs-modal-tags" {...rise(0.26)}>
              {study.tags.map((t, idx) => (
                <span key={idx} className="cs-modal-tag">
                  {t}
                </span>
              ))}
            </motion.div>
          )}

          {study.stats && study.stats.length > 0 && (
            <div className="cs-modal-stats">
              {study.stats.map((s, idx) => (
                <motion.div key={idx} className="cs-modal-stat" {...rise(0.3 + idx * 0.06)}>
                  <div className="cs-modal-stat-num">{s.num}</div>
                  <div className="cs-modal-stat-label">{s.label}</div>
                </motion.div>
              ))}
            </div>
          )}

          {study.challenge && (
            <motion.div className="cs-modal-section" {...rise(0.42)}>
              <p className="cs-modal-section-title">The challenge</p>
              <p className="cs-modal-section-body">{study.challenge}</p>
            </motion.div>
          )}

          {study.approach && (
            <motion.div className="cs-modal-section" {...rise(0.48)}>
              <p className="cs-modal-section-title">Our approach</p>
              <p className="cs-modal-section-body">{study.approach}</p>
            </motion.div>
          )}
        </div>

        {/* Right: before/after proof and result screenshots */}
        <motion.div className="cs-modal-right" {...rise(0.24)}>
          <BeforeAfterShowcase pairs={pairs} onZoom={onZoom} />

          <p className="cs-modal-shots-title">Results in the data</p>
          <div className="cs-modal-shots">
            {study.images && study.images.length > 0 ? (
              study.images.map((src, idx) => (
                <SafeImg
                  key={idx}
                  src={src}
                  alt={`Screenshot ${idx + 1}`}
                  loading="lazy"
                  onClick={() => onZoom(src)}
                />
              ))
            ) : (
              <div className="p-8 text-center text-white/35 text-xs">No additional data screenshots uploaded.</div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

export function CaseStudies() {
  const [studies, setStudies] = useState(fallbackCaseStudies);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [activeModalStudy, setActiveModalStudy] = useState(null);
  const [lightboxImg, setLightboxImg] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const loadStudies = async () => {
      try {
        const data = await caseStudiesAPI.getAll();
        if (isMounted && Array.isArray(data)) {
          setStudies(data);
        }
      } catch (err) {
        console.error("Failed to load case studies", err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };
    loadStudies();
    return () => {
      isMounted = false;
    };
  }, []);

  // ESC closes the lightbox first, then the modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (lightboxImg) setLightboxImg(null);
      else if (activeModalStudy) setActiveModalStudy(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxImg, activeModalStudy]);

  // Lock page scroll while the modal or lightbox is open
  useEffect(() => {
    document.body.style.overflow = activeModalStudy || lightboxImg ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [activeModalStudy, lightboxImg]);

  const counts = useMemo(() => {
    const out = {};
    for (const tab of TABS) out[tab.key] = studies.filter((s) => matchesFilter(s, tab.key)).length;
    return out;
  }, [studies]);

  const filteredStudies = studies.filter((study) => matchesFilter(study, activeFilter));
  const visibleStudies = filteredStudies.slice(0, visibleCount);
  const hasMore = visibleCount < filteredStudies.length;

  const selectFilter = (key) => {
    setActiveFilter(key);
    setVisibleCount(PAGE_STEP);
  };

  const handleSeeMore = () => {
    setIsLoadingMore(true);
    setTimeout(() => {
      setVisibleCount((prev) => prev + PAGE_STEP);
      setIsLoadingMore(false);
    }, 350);
  };

  const openStudy = (study) => setActiveModalStudy(study);

  return (
    <MotionConfig reducedMotion="user">
      <SEO
        title="Case Studies"
        description="Real clients, real challenges, real results — explore how Littroi grows podcasts, YouTube channels, and brand content without fluff."
        canonical="/case-studies"
        structuredData={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Case Studies", path: "/case-studies" },
        ])}
      />

      <style>{`
        .cs-page-root {
          position: relative;
          min-height: 100vh;
          color: #fff;
        }

        /* Hero */
        .cs-hero-container {
          max-width: 1400px;
          margin: 0 auto;
          padding: 160px 48px 56px;
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          flex-wrap: wrap;
          gap: 28px;
        }
        .cs-eyebrow {
          display: flex;
          align-items: center;
          gap: 14px;
          font-family: 'Poppins', sans-serif;
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.3em;
          text-transform: uppercase;
          color: rgba(255,255,255,0.7);
        }
        .cs-eyebrow-line {
          display: block;
          width: 32px;
          height: 1px;
          background: rgba(255,255,255,0.5);
          transform-origin: left center;
        }
        .cs-hero-title {
          font-family: 'Syne', 'Benzin', sans-serif;
          font-size: clamp(44px, 6.4vw, 100px);
          font-weight: 500;
          line-height: 0.95;
          letter-spacing: -0.03em;
          text-transform: uppercase;
          color: #fff;
        }
        .cs-hero-sub {
          font-family: 'Poppins', sans-serif;
          color: rgba(255,255,255,0.7);
          font-size: 17px;
          font-weight: 300;
          line-height: 1.7;
          text-align: right;
          max-width: 340px;
          text-wrap: pretty;
        }

        /* Filter tabs */
        .cs-tabs-wrap {
          max-width: 1400px;
          margin: 0 auto;
          padding: 8px 48px 40px;
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }
        .cs-tab-btn {
          position: relative;
          flex: 0 0 auto;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-family: 'Poppins', sans-serif;
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.16em;
          text-transform: uppercase;
          padding: 10px 18px;
          border-radius: 999px;
          border: 1px solid rgba(255,255,255,0.14);
          background: rgba(0,10,10,0.35);
          color: rgba(255,255,255,0.7);
          cursor: pointer;
          white-space: nowrap;
          transition: color 0.3s ease, border-color 0.3s ease;
        }
        .cs-tab-btn:hover:not(.is-active) {
          border-color: rgba(255,255,255,0.4);
          color: #fff;
        }
        .cs-tab-btn.is-active {
          border-color: #fff;
          color: #000A0A;
        }
        .cs-tab-btn:focus-visible {
          outline: 2px solid #fff;
          outline-offset: 3px;
        }
        .cs-tab-pill {
          position: absolute;
          inset: -1px;
          border-radius: inherit;
          background: #fff;
          z-index: 0;
        }
        .cs-tab-label,
        .cs-tab-count {
          position: relative;
          z-index: 1;
        }
        .cs-tab-count {
          font-size: 9.5px;
          letter-spacing: 0.08em;
          opacity: 0.55;
        }

        /* Grid */
        .cs-grid-container {
          max-width: 1400px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 28px;
          padding: 0 48px;
        }
        .cs-card-shell {
          border-radius: 18px;
          outline: none;
        }
        .cs-card-shell:focus-visible {
          outline: 2px solid #fff;
          outline-offset: 4px;
        }
        .cs-card {
          position: relative;
          height: 100%;
          min-height: 380px;
          aspect-ratio: 16 / 10;
          border-radius: 18px;
          overflow: hidden;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          background: rgba(0,10,10,0.6);
          border: 1px solid rgba(255,255,255,0.1);
          --bar-h: 96px;
          transition: transform 0.5s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.4s ease, box-shadow 0.5s ease;
        }
        .cs-card:hover {
          transform: translateY(-4px);
          border-color: rgba(255,255,255,0.32);
          box-shadow: 0 30px 60px -30px rgba(0,0,0,0.9);
        }
        .cs-thumb {
          position: absolute;
          top: 0; left: 0; right: 0;
          bottom: var(--bar-h);
          z-index: 0;
          overflow: hidden;
          background: #000A0A;
        }
        .cs-img-fade { opacity: 0; }
        .cs-img-fade.is-loaded { opacity: 1; }
        .cs-img-missing {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 100%;
          min-height: 120px;
          padding: 24px;
          font-family: 'Poppins', sans-serif;
          font-size: 12px;
          color: rgba(255,255,255,0.45);
          text-align: center;
        }
        .cs-thumb-img {
          position: absolute;
          inset: 0;
          z-index: 1;
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center;
          transition: transform 0.9s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.6s ease;
        }
        .cs-card:hover .cs-thumb-img {
          transform: scale(1.05);
        }
        /* Extra shade on hover so the stats stay readable over busy screenshots */
        .cs-thumb::after {
          content: "";
          position: absolute;
          inset: 0;
          z-index: 2;
          pointer-events: none;
          background: linear-gradient(180deg, rgba(0,10,10,0) 10%, rgba(0,10,10,0.78) 58%, rgba(0,10,10,0.96) 100%);
          opacity: 0;
          transition: opacity 0.45s ease;
        }
        .cs-card:hover .cs-thumb::after { opacity: 1; }
        .cs-thumb-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(180deg, rgba(0,10,10,0.05) 0%, rgba(0,10,10,0.4) 55%, rgba(0,10,10,0.92) 100%);
          pointer-events: none;
          z-index: 1;
        }
        .cs-thumb-fallback {
          background:
            radial-gradient(circle at 70% 20%, rgba(255,255,255,0.08), transparent 60%),
            linear-gradient(160deg, #00302B 0%, #000A0A 100%);
        }

        .cs-card-detail {
          position: absolute;
          bottom: calc(var(--bar-h) + 14px);
          left: 0; right: 0;
          z-index: 3;
          padding: 0 24px 12px;
          transform: translateY(12px);
          opacity: 0;
          transition: opacity 0.4s ease, transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
          pointer-events: none;
        }
        .cs-card:hover .cs-card-detail {
          transform: translateY(0);
          opacity: 1;
        }
        .cs-detail-stats {
          display: flex;
          gap: 22px;
          flex-wrap: wrap;
          margin-bottom: 10px;
        }
        .cs-detail-num {
          font-family: 'Poppins', sans-serif;
          font-variant-numeric: tabular-nums;
          font-size: 20px;
          font-weight: 600;
          color: #fff;
          line-height: 1;
        }
        .cs-detail-label {
          font-family: 'Poppins', sans-serif;
          font-size: 9px;
          color: rgba(255,255,255,0.55);
          text-transform: uppercase;
          letter-spacing: 0.14em;
          margin-top: 4px;
        }
        .cs-detail-tags {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }
        .cs-detail-tag,
        .cs-modal-tag {
          font-family: 'Poppins', sans-serif;
          font-size: 9px;
          font-weight: 500;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          padding: 4px 10px;
          border-radius: 100px;
          background: rgba(255,255,255,0.08);
          color: rgba(255,255,255,0.8);
          border: 1px solid rgba(255,255,255,0.15);
          backdrop-filter: blur(6px);
        }
        .cs-card-ba-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 5px 11px;
          border-radius: 50px;
          background: rgba(255,255,255,0.1);
          border: 1px solid rgba(255,255,255,0.3);
          color: #fff;
          font-family: 'Poppins', sans-serif;
          font-size: 9.5px;
          font-weight: 500;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          margin-bottom: 10px;
          backdrop-filter: blur(6px);
        }
        .cs-card-ba-pill .dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #fff;
          box-shadow: 0 0 8px rgba(255,255,255,0.7);
        }

        .cs-card-bar {
          position: relative;
          z-index: 7;
          min-height: var(--bar-h);
          box-sizing: border-box;
          padding: 16px 24px;
          border-top: 1px solid rgba(255,255,255,0.08);
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: rgba(0,10,10,0.72);
          backdrop-filter: blur(10px);
        }
        .cs-card-cat {
          font-family: 'Poppins', sans-serif;
          font-size: 10px;
          font-weight: 500;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: rgba(255,255,255,0.55);
          margin-bottom: 6px;
        }
        .cs-card-name {
          font-family: 'Syne', 'Benzin', sans-serif;
          font-size: 20px;
          font-weight: 500;
          color: #fff;
          line-height: 1.15;
          letter-spacing: -0.01em;
        }
        .cs-card-right {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 8px;
          flex-shrink: 0;
          margin-left: 12px;
        }
        .cs-card-arrow {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 38px;
          height: 38px;
          border-radius: 50%;
          border: 1px solid rgba(255,255,255,0.25);
          color: #fff;
          transition: background 0.35s ease, color 0.35s ease, border-color 0.35s ease;
        }
        .cs-card-arrow svg {
          transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .cs-card:hover .cs-card-arrow {
          background: #fff;
          border-color: #fff;
          color: #000A0A;
        }
        .cs-card:hover .cs-card-arrow svg {
          transform: rotate(45deg);
        }
        .cs-card-num {
          font-family: 'Poppins', sans-serif;
          font-size: 10px;
          font-weight: 500;
          color: rgba(255,255,255,0.3);
          letter-spacing: 0.14em;
        }

        .cs-empty {
          grid-column: 1 / -1;
          padding: 72px 20px;
          text-align: center;
          font-family: 'Poppins', sans-serif;
          font-size: 14px;
          font-weight: 300;
          color: rgba(255,255,255,0.55);
          border: 1px dashed rgba(255,255,255,0.15);
          border-radius: 18px;
        }

        .cs-view-all {
          max-width: 1400px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          text-align: center;
          padding: 56px 48px 140px;
        }
        .cs-btn-all {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 15px 34px;
          border: 1px solid rgba(255,255,255,0.4);
          color: #fff;
          border-radius: 50px;
          background: rgba(0,10,10,0.35);
          cursor: pointer;
          font-family: 'Poppins', sans-serif;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          transition: background 0.3s ease, color 0.3s ease, border-color 0.3s ease, transform 0.3s ease;
        }
        .cs-btn-all:hover:not(:disabled) {
          background: #fff;
          border-color: #fff;
          color: #000A0A;
          transform: translateY(-2px);
        }
        .cs-btn-all:disabled {
          opacity: 0.6;
          cursor: default;
        }
        .cs-spinner {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: currentColor;
          animation: cs-spin 0.7s linear infinite;
        }
        @keyframes cs-spin { to { transform: rotate(360deg); } }
        .cs-count-note {
          font-family: 'Poppins', sans-serif;
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: rgba(255,255,255,0.45);
        }

        /* Modal */
        .cs-modal-overlay {
          position: fixed !important;
          inset: 0 !important;
          z-index: 999999 !important;
          background: rgba(0,10,10,0.8);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: clamp(16px, 3.5vw, 48px);
        }
        .cs-modal {
          background: linear-gradient(210deg, #00302B 0%, #001614 45%, #000A0A 100%);
          width: 100%;
          max-width: 1380px;
          height: min(88vh, 900px);
          border-radius: 24px;
          border: 1px solid rgba(255,255,255,0.12);
          box-shadow: 0 40px 100px -20px rgba(0,0,0,0.9);
          position: relative;
          display: grid;
          grid-template-columns: 420px 1fr;
          overflow: hidden;
        }
        .cs-modal-close {
          position: absolute;
          top: 22px; right: 22px;
          z-index: 20;
          width: 38px; height: 38px;
          border-radius: 50%;
          background: rgba(255,255,255,0.06);
          border: 1px solid rgba(255,255,255,0.2);
          color: #fff;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.25s ease, color 0.25s ease, transform 0.35s ease;
        }
        .cs-modal-close:hover {
          background: #fff;
          color: #000A0A;
          transform: rotate(90deg);
        }
        .cs-modal-left {
          padding: 56px 36px 36px;
          overflow-y: auto;
          border-right: 1px solid rgba(255,255,255,0.1);
        }
        .cs-modal-eyebrow {
          font-family: 'Poppins', sans-serif;
          font-size: 10.5px;
          font-weight: 500;
          letter-spacing: 0.22em;
          text-transform: uppercase;
          color: rgba(255,255,255,0.6);
          margin-bottom: 12px;
        }
        .cs-modal-title {
          font-family: 'Syne', 'Benzin', sans-serif;
          font-size: 34px;
          font-weight: 500;
          color: #fff;
          line-height: 1.05;
          letter-spacing: -0.02em;
          margin-bottom: 6px;
        }
        .cs-modal-handle {
          font-family: 'Poppins', sans-serif;
          font-size: 13px;
          color: rgba(255,255,255,0.5);
          margin-bottom: 18px;
        }
        .cs-modal-tags {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
          margin-bottom: 24px;
        }
        .cs-modal-tag {
          padding: 5px 12px;
        }
        .cs-modal-stats {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 12px;
          margin-bottom: 30px;
        }
        .cs-modal-stat {
          background: rgba(0,10,10,0.5);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 12px;
          padding: 16px;
        }
        .cs-modal-stat-num {
          font-family: 'Poppins', sans-serif;
          font-variant-numeric: tabular-nums;
          font-size: 22px;
          font-weight: 600;
          color: #fff;
          line-height: 1.1;
          margin-bottom: 6px;
        }
        .cs-modal-stat-label {
          font-family: 'Poppins', sans-serif;
          font-size: 9.5px;
          color: rgba(255,255,255,0.5);
          text-transform: uppercase;
          letter-spacing: 0.14em;
        }
        .cs-modal-section { margin-bottom: 24px; }
        .cs-modal-section-title,
        .cs-modal-shots-title {
          display: flex;
          align-items: center;
          gap: 10px;
          font-family: 'Poppins', sans-serif;
          font-size: 10.5px;
          font-weight: 500;
          color: rgba(255,255,255,0.6);
          text-transform: uppercase;
          letter-spacing: 0.22em;
          margin-bottom: 10px;
        }
        .cs-modal-section-title::before,
        .cs-modal-shots-title::before {
          content: "";
          width: 18px;
          height: 1px;
          background: rgba(255,255,255,0.45);
        }
        .cs-modal-section-body {
          font-family: 'Poppins', sans-serif;
          font-size: 14px;
          line-height: 1.7;
          color: rgba(255,255,255,0.75);
          font-weight: 300;
        }

        /* Before / after: muted before, solid white after */
        .cs-before-after-wrap {
          margin-bottom: 30px;
          padding: 20px;
          border-radius: 18px;
          background: rgba(0,10,10,0.35);
          border: 1px solid rgba(255,255,255,0.1);
        }
        .cs-ba-header { margin-bottom: 14px; }
        .cs-ba-tag {
          font-family: 'Poppins', sans-serif;
          font-size: 9.5px;
          font-weight: 500;
          color: rgba(255,255,255,0.6);
          letter-spacing: 0.22em;
          text-transform: uppercase;
        }
        .cs-ba-title {
          font-family: 'Syne', 'Benzin', sans-serif;
          font-size: 16px;
          font-weight: 500;
          color: #fff;
          margin-top: 4px;
        }
        .cs-ba-grid {
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          gap: 14px;
          align-items: center;
        }
        .cs-ba-card {
          position: relative;
          display: block;
          width: 100%;
          padding: 0;
          text-align: left;
          border-radius: 14px;
          overflow: hidden;
          background: #000A0A;
          border: 1px solid rgba(255,255,255,0.15);
          cursor: zoom-in;
          transition: transform 0.35s ease, border-color 0.35s ease, box-shadow 0.35s ease;
        }
        .cs-ba-card:hover {
          transform: translateY(-2px);
          border-color: rgba(255,255,255,0.6);
          box-shadow: 0 14px 30px -12px rgba(0,0,0,0.8);
        }
        .cs-ba-card.is-before img { filter: saturate(0.6) brightness(0.85); }
        .cs-ba-card.is-after { border-color: rgba(255,255,255,0.4); }
        .cs-ba-badge {
          position: absolute;
          top: 10px;
          left: 10px;
          z-index: 10;
          padding: 4px 10px;
          border-radius: 50px;
          font-family: 'Poppins', sans-serif;
          font-size: 9.5px;
          font-weight: 600;
          letter-spacing: 0.14em;
          display: flex;
          align-items: center;
          gap: 6px;
          backdrop-filter: blur(8px);
        }
        .cs-ba-badge .dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
        }
        .cs-ba-badge.before {
          background: rgba(0,10,10,0.8);
          color: rgba(255,255,255,0.7);
          border: 1px solid rgba(255,255,255,0.25);
        }
        .cs-ba-badge.before .dot { border: 1px solid rgba(255,255,255,0.7); }
        .cs-ba-badge.after {
          background: #fff;
          color: #000A0A;
          border: 1px solid #fff;
        }
        .cs-ba-badge.after .dot { background: #000A0A; }
        .cs-ba-img-wrap {
          position: relative;
          display: block;
          aspect-ratio: 16 / 10;
          width: 100%;
        }
        .cs-ba-img-wrap img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: opacity 0.5s ease;
        }
        .cs-ba-zoom {
          position: absolute;
          bottom: 8px;
          right: 8px;
          padding: 3px 8px;
          border-radius: 6px;
          background: rgba(0,10,10,0.75);
          color: rgba(255,255,255,0.75);
          font-family: 'Poppins', sans-serif;
          font-size: 9px;
          opacity: 0;
          transition: opacity 0.2s;
        }
        .cs-ba-card:hover .cs-ba-zoom { opacity: 1; }
        .cs-ba-arrow-indicator {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: rgba(255,255,255,0.08);
          border: 1px solid rgba(255,255,255,0.25);
          color: #fff;
          font-size: 14px;
        }
        .cs-ba-pair-block + .cs-ba-pair-block {
          margin-top: 20px;
          padding-top: 20px;
          border-top: 1px dashed rgba(255,255,255,0.12);
        }
        @media (max-width: 768px) {
          .cs-ba-grid {
            grid-template-columns: 1fr;
            gap: 12px;
          }
          .cs-ba-arrow-indicator {
            transform: rotate(90deg);
            margin: 0 auto;
          }
        }

        .cs-modal-right {
          padding: 64px 40px 40px;
          overflow-y: auto;
          background: rgba(0,0,0,0.22);
        }
        .cs-modal-shots-title { margin-bottom: 16px; }
        .cs-modal-shots {
          display: grid;
          grid-template-columns: 1fr;
          gap: 16px;
        }
        .cs-modal-shots img {
          width: 100%;
          display: block;
          border-radius: 12px;
          border: 1px solid rgba(255,255,255,0.1);
          cursor: zoom-in;
          transition: opacity 0.25s ease, transform 0.35s ease;
        }
        .cs-modal-shots img:hover {
          opacity: 0.88;
          transform: translateY(-2px);
        }

        /* Lightbox */
        .cs-lightbox {
          position: fixed !important;
          inset: 0 !important;
          z-index: 9999999 !important;
          background: rgba(0,10,10,0.94);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
        }
        .cs-lightbox-frame {
          display: flex;
          align-items: center;
          justify-content: center;
          max-width: 100%;
          max-height: 92vh;
        }
        .cs-lightbox img {
          max-width: 100%;
          max-height: 92vh;
          border-radius: 10px;
          box-shadow: 0 20px 60px rgba(0,0,0,0.9);
          transition: opacity 0.4s ease;
        }
        .cs-lightbox-close {
          position: absolute;
          top: 20px; right: 20px;
          width: 40px; height: 40px;
          border-radius: 50%;
          background: rgba(255,255,255,0.08);
          border: 1px solid rgba(255,255,255,0.2);
          color: #fff;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.25s ease, color 0.25s ease, transform 0.35s ease;
        }
        .cs-lightbox-close:hover {
          background: #fff;
          color: #000A0A;
          transform: rotate(90deg);
        }

        /* Large displays */
        @media (min-width: 1920px) {
          .cs-hero-container,
          .cs-tabs-wrap,
          .cs-grid-container,
          .cs-view-all {
            max-width: 1720px;
            padding-left: 64px;
            padding-right: 64px;
          }
          .cs-modal { max-width: 1600px; }
        }
        @media (min-width: 2560px) {
          .cs-hero-container,
          .cs-tabs-wrap,
          .cs-grid-container,
          .cs-view-all {
            max-width: 2160px;
            padding-left: 80px;
            padding-right: 80px;
          }
          .cs-hero-title { font-size: 120px; }
          .cs-hero-sub { font-size: 19px; max-width: 440px; }
          .cs-grid-container { gap: 36px; }
          .cs-card-name { font-size: 26px; }
          .cs-modal {
            max-width: 1920px;
            grid-template-columns: 500px 1fr;
          }
        }

        /* Tablet landscape */
        @media (max-width: 1024px) {
          .cs-hero-container { padding: 140px 32px 40px; }
          .cs-tabs-wrap { padding: 8px 32px 32px; }
          .cs-grid-container { padding: 0 32px; gap: 20px; }
          .cs-view-all { padding: 48px 32px 100px; }
          .cs-card { min-height: 320px; }
          .cs-modal { grid-template-columns: 360px 1fr; }
        }

        /* Tablet portrait / compact laptops */
        @media (max-width: 900px) {
          .cs-modal-overlay { padding: clamp(10px, 2.5vw, 24px); }
          .cs-modal {
            grid-template-columns: 1fr;
            height: 90vh;
            max-height: 90vh;
            overflow-y: auto;
            -webkit-overflow-scrolling: touch;
            border-radius: 20px;
          }
          .cs-modal-left {
            border-right: none;
            border-bottom: 1px solid rgba(255,255,255,0.1);
            padding: 52px 24px 28px;
            overflow-y: visible;
            height: auto;
          }
          .cs-modal-right {
            padding: 28px 24px 44px;
            overflow-y: visible;
            height: auto;
          }
          .cs-modal-shots {
            grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
            gap: 14px;
          }
        }

        /* Mobile */
        @media (max-width: 768px) {
          .cs-hero-container { padding: 120px 20px 28px; gap: 20px; }
          .cs-hero-sub { text-align: left; max-width: 100%; font-size: 15px; }
          .cs-tabs-wrap { padding: 4px 20px 24px; gap: 8px; }
          .cs-tab-btn { font-size: 10px; padding: 8px 14px; letter-spacing: 0.14em; }
          .cs-grid-container { grid-template-columns: 1fr; padding: 0 20px; gap: 18px; }
          .cs-view-all { padding: 40px 20px 80px; }
          .cs-card { aspect-ratio: unset; min-height: unset; border-radius: 16px; }
          .cs-card-shell { border-radius: 16px; }
          .cs-thumb { position: relative; inset: auto; width: 100%; aspect-ratio: 16 / 9; }
          .cs-card-detail { display: none; }
          .cs-card-bar { position: relative; padding: 14px 18px; min-height: unset; }
          .cs-card-name { font-size: 17px; }
          .cs-card-cat { font-size: 9px; }
          .cs-card-right { margin-left: 8px; }
          .cs-card-arrow { width: 34px; height: 34px; }
        }

        /* Small mobile: modal becomes a full screen sheet */
        @media (max-width: 600px) {
          .cs-modal-overlay {
            padding: 0;
            align-items: flex-end;
          }
          .cs-modal {
            height: 100vh;
            max-height: 100vh;
            border-radius: 0;
            border: none;
          }
          .cs-modal-close {
            top: 16px;
            right: 16px;
            width: 36px;
            height: 36px;
            position: fixed;
            z-index: 50;
          }
          .cs-modal-left { padding: 60px 20px 24px; }
          .cs-modal-right { padding: 24px 20px 40px; }
          .cs-modal-title { font-size: 26px; }
          .cs-modal-stats { gap: 10px; }
          .cs-modal-stat-num { font-size: 18px; }
          .cs-modal-shots {
            grid-template-columns: 1fr;
            gap: 12px;
          }
          .cs-lightbox { padding: 12px; }
          .cs-lightbox-close {
            top: 14px;
            right: 14px;
            width: 36px;
            height: 36px;
          }
        }
      `}</style>

      <div aria-hidden="true" className="home-teal-bg" />
      <PondRipple />

      <div className="cs-page-root home-editorial">
        {/* ==================== HERO ==================== */}
        <section className="cs-hero-container">
          <div>

            <h1 className="cs-hero-title">
              <RevealLine delay={0.15}>Work that</RevealLine>
              <RevealLine delay={0.27}>
                <span className="font-syne">speaks.</span>
              </RevealLine>
            </h1>
          </div>
          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.4, ease: EASE }}
            className="cs-hero-sub"
          >
            Real clients, real challenges, real results — no fluff.
          </motion.p>
        </section>

        {/* ==================== FILTER TABS ==================== */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5, ease: EASE }}
          className="cs-tabs-wrap"
          role="tablist"
          aria-label="Filter case studies"
        >
          {TABS.map((tab) => {
            const active = activeFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectFilter(tab.key)}
                className={`cs-tab-btn${active ? " is-active" : ""}`}
              >
                {active && (
                  <motion.span
                    layoutId="cs-tab-pill"
                    className="cs-tab-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 36 }}
                  />
                )}
                <span className="cs-tab-label">{tab.label}</span>
              </button>
            );
          })}
        </motion.div>

        {/* ==================== CARD GRID ==================== */}
        <section className="cs-grid-container">
          {isLoading ? (
            [0, 1, 2, 3].map((idx) => <CaseStudySkeletonCard key={idx} />)
          ) : filteredStudies.length === 0 ? (
            <p className="cs-empty">No case studies in this category yet.</p>
          ) : (
            <AnimatePresence mode="popLayout">
              {visibleStudies.map((study, idx) => (
                <motion.article
                  key={studyKey(study, idx)}
                  layout
                  role="button"
                  tabIndex={0}
                  aria-label={`Open case study: ${study.name || study.title}`}
                  className="cs-card-shell"
                  onClick={() => openStudy(study)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openStudy(study);
                    }
                  }}
                  initial={{ opacity: 0, y: 48 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "0px 0px -60px 0px" }}
                  exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.25 } }}
                  transition={{
                    duration: 0.8,
                    ease: EASE,
                    delay: (idx % 2) * 0.08,
                    layout: { duration: 0.55, ease: EASE },
                  }}
                >
                  <CaseStudyCardBody study={study} index={idx} />
                </motion.article>
              ))}
            </AnimatePresence>
          )}
        </section>

        {/* ==================== SEE MORE ==================== */}
        <motion.div layout="position" className="cs-view-all">
          {!isLoading && hasMore && (
            <button type="button" className="cs-btn-all" disabled={isLoadingMore} onClick={handleSeeMore}>
              {isLoadingMore && <span className="cs-spinner" />}
              <span>{isLoadingMore ? "Loading…" : "See more"}</span>
            </button>
          )}
          {!isLoading && !hasMore && filteredStudies.length > PAGE_STEP && (
            <p className="cs-count-note">All {filteredStudies.length} case studies shown</p>
          )}
        </motion.div>

        {/* ==================== CASE STUDY MODAL ==================== */}
        <AnimatePresence>
          {activeModalStudy && (
            <CaseStudyModal
              key="cs-modal"
              study={activeModalStudy}
              onClose={() => setActiveModalStudy(null)}
              onZoom={setLightboxImg}
            />
          )}
        </AnimatePresence>

        {/* ==================== LIGHTBOX ==================== */}
        <AnimatePresence>
          {lightboxImg && (
            <motion.div
              key="cs-lightbox"
              className="cs-lightbox"
              onClick={() => setLightboxImg(null)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <button
                type="button"
                className="cs-lightbox-close"
                onClick={() => setLightboxImg(null)}
                aria-label="Close image"
              >
                <X size={18} />
              </button>
              <motion.div
                className="cs-lightbox-frame"
                onClick={(e) => e.stopPropagation()}
                initial={{ scale: 0.94, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.96, opacity: 0 }}
                transition={{ duration: 0.4, ease: EASE }}
              >
                <SafeImg
                  maxWidth={0}
                  src={lightboxImg}
                  alt="Enlarged screenshot"
                  fallback={<span className="cs-img-missing">This image could not be loaded.</span>}
                />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
