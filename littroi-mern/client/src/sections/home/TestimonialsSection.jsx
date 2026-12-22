import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Star } from "lucide-react";
import { testimonialsAPI } from "../../services/api";
import { cldImage } from "../../utils/cloudinary";

import avatarMarc from "../../assets/Group 1100.webp";
import avatarSpencer from "../../assets/Group 1082.webp";
import avatarHarrison from "../../assets/Group 1079.webp";

function extractVideoId(item) {
  if (!item) return "";
  if (item.videoId) return item.videoId;
  if (!item.videoUrl) return "";
  const match = item.videoUrl.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/
  );
  return match?.[1] || "";
}

function getDistinctAvatar(item, idx) {
  if (item.avatar) return item.avatar;
  if (item.clientImage) return item.clientImage;
  const name = (item.name || item.clientName || "").toLowerCase();
  if (name.includes("spencer")) return avatarSpencer;
  if (name.includes("harrison") || name.includes("harison")) return avatarHarrison;
  const pool = [avatarMarc, avatarSpencer, avatarHarrison];
  return pool[idx % pool.length];
}

export function TestimonialsSection() {
  const [testimonials, setTestimonials] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeIdx, setActiveIdx] = useState(0);
  const [direction, setDirection] = useState(1);
  const [playingId, setPlayingId] = useState(null);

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
      .catch(() => {
        if (isMounted) setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const cards = testimonials.filter((t) => Boolean(extractVideoId(t) || t.quote || t.testimonial));
  const total = cards.length;
  const safeIdx = total > 0 ? ((activeIdx % total) + total) % total : 0;

  const stepCard = (dir) => {
    if (total <= 1) return;
    setDirection(dir);
    setPlayingId(null);
    setActiveIdx((prev) => (prev + dir + total) % total);
  };

  const getOffsetSlot = (idx) => {
    if (total <= 1) return 0;
    let diff = idx - safeIdx;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  const originParam =
    typeof window !== "undefined" && window.location.origin
      ? `&origin=${encodeURIComponent(window.location.origin)}`
      : "";

  return (
    <section
      id="testimonials"
      className="relative text-white py-20 sm:py-28 border-t border-white/10 overflow-hidden select-none"
    >

      <div className="max-w-[1360px] w-full mx-auto px-6 sm:px-10 lg:px-14 relative z-10">
        {/* Top Monumental Heading */}
        <div className="text-center max-w-[820px] mx-auto mb-12 sm:mb-16">


          <h2
            className="m-0 font-inria font-medium text-white"
            style={{
              fontFamily: "'Syne', 'Benzin', sans-serif",
              fontSize: "clamp(38px, 5vw, 72px)",
              lineHeight: 0.96,
              letterSpacing: "-0.02em",
            }}
          >
            Client{" "}
            <span className="font-syne">
              stories
            </span>
          </h2>
        </div>

        {isLoading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-4">
            <div className="w-10 h-10 border-2 border-white border-t-transparent rounded-full animate-spin" />
            <span className="font-poppins text-xs text-white/60 tracking-[0.2em] uppercase">
              Loading client stories...
            </span>
          </div>
        ) : total === 0 ? (
          <div className="py-16 text-center">
            <p className="font-poppins text-sm text-white/60">
              No video testimonials published yet.
            </p>
          </div>
        ) : (
          <>
            {/* Interactive Fanned Split-Card Deck */}
            <div className="relative mx-auto max-w-[1160px] flex items-center justify-center">
              {/* Desktop Left Swap Button */}
              {total > 1 && (
                <button
                  type="button"
                  onClick={() => stepCard(-1)}
                  aria-label="Previous testimonial"
                  className="hidden lg:flex group absolute -left-5 xl:-left-7 top-1/2 -translate-y-1/2 z-40 w-14 h-14 rounded-full border border-white/15 bg-white/[0.06] backdrop-blur-md text-white items-center justify-center hover:bg-white hover:text-[#000A0A] hover:border-white transition-all duration-300 cursor-pointer shadow-[0_14px_30px_-10px_rgba(0,0,0,0.35)]"
                >
                  <ArrowLeft size={20} className="group-hover:-translate-x-0.5 transition-transform" />
                </button>
              )}

              {/* Desktop Right Swap Button */}
              {total > 1 && (
                <button
                  type="button"
                  onClick={() => stepCard(1)}
                  aria-label="Next testimonial"
                  className="hidden lg:flex group absolute -right-5 xl:-right-7 top-1/2 -translate-y-1/2 z-40 w-14 h-14 rounded-full border border-white/15 bg-white/[0.06] backdrop-blur-md text-white items-center justify-center hover:bg-white hover:text-[#000A0A] hover:border-white transition-all duration-300 cursor-pointer shadow-[0_14px_30px_-10px_rgba(0,0,0,0.35)]"
                >
                  <ArrowRight size={20} className="group-hover:translate-x-0.5 transition-transform" />
                </button>
              )}

              {/* Card Stack Container */}
              <div className="relative w-full max-w-[1040px] h-[610px] sm:h-[580px] lg:h-[420px] flex items-center justify-center">
                <AnimatePresence initial={false} mode="popLayout">
                  {cards.map((item, idx) => {
                    const offset = getOffsetSlot(idx);
                    if (Math.abs(offset) > 2) return null;

                    const isFront = offset === 0;
                    const authorName = item.name || item.clientName || "Client";
                    const authorRole = item.role || item.clientRole || "";
                    const quoteText = (item.quote || item.testimonial || "").split("\n")[0];
                    const avatarSrc = getDistinctAvatar(item, idx);
                    const vidId = extractVideoId(item);

                    const xShift = offset * 44;
                    const rotDeg = offset * 3;
                    const scale = 1 - Math.abs(offset) * 0.05;
                    const zIdx = 30 - Math.abs(offset) * 10;
                    const cardBackground =
                      offset === 0
                        ? "linear-gradient(210deg, #00554B 0%, #00302B 45%, #000A0A 100%)"
                        : Math.abs(offset) === 1
                          ? "linear-gradient(210deg, #00302B 0%, #000A0A 100%)"
                          : "#000A0A";

                    return (
                      <motion.div
                        key={item._id || item.id || authorName}
                        style={{ zIndex: zIdx, background: cardBackground }}
                        initial={{
                          scale: 0.92,
                          opacity: 0,
                          x: direction * 90,
                          rotate: direction * 4,
                        }}
                        animate={{
                          scale,
                          opacity: isFront ? 1 : 0.72,
                          x: xShift,
                          rotate: rotDeg,
                        }}
                        exit={{
                          scale: 0.9,
                          opacity: 0,
                          x: -direction * 110,
                          rotate: -direction * 5,
                        }}
                        transition={{
                          type: "spring",
                          stiffness: 260,
                          damping: 26,
                        }}
                        drag={isFront && total > 1 ? "x" : false}
                        dragConstraints={{ left: 0, right: 0 }}
                        dragElastic={0.35}
                        onDragEnd={(_, info) => {
                          if (info.offset.x < -70 || info.velocity.x < -300) {
                            stepCard(1);
                          } else if (info.offset.x > 70 || info.velocity.x > 300) {
                            stepCard(-1);
                          }
                        }}
                        onClick={() => {
                          if (!isFront) {
                            stepCard(offset > 0 ? 1 : -1);
                          }
                        }}
                        className={`absolute inset-0 rounded-2xl border p-5 sm:p-8 lg:p-10 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] overflow-hidden ${isFront
                          ? "border-white/20 cursor-grab active:cursor-grabbing"
                          : "border-white/10 cursor-pointer"
                          }`}
                      >
                        {/* Two Divided Sections: Left/Top = Text, Right/Bottom = Video */}
                        <div
                          className={`h-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center transition-opacity duration-300 ${isFront ? "opacity-100" : "opacity-0 sm:opacity-20 pointer-events-none"
                            }`}
                        >
                          {/* SECTION 1: TEXT (Rating + Editorial Quote + Author) */}
                          <div className="lg:col-span-6 h-full flex flex-col justify-between text-left lg:pr-4 lg:border-r lg:border-white/10">
                            <div className="flex items-center gap-2.5">
                              <span className="font-poppins text-xs sm:text-sm font-medium text-white">
                                5.0
                              </span>
                              <div className="flex items-center gap-1">
                                {[0, 1, 2, 3, 4].map((s) => (
                                  <Star
                                    key={s}
                                    size={14}
                                    className="text-white fill-white"
                                  />
                                ))}
                              </div>
                            </div>

                            <blockquote
                              className="my-4 lg:my-0 font-poppins text-white font-light leading-[1.5] tracking-[-0.01em]"
                              style={{
                                fontSize: "clamp(15px, 1.35vw, 19px)",
                              }}
                            >
                              &ldquo;{quoteText}&rdquo;
                            </blockquote>

                            <div className="pt-4 border-t border-white/10 flex items-center gap-3.5">
                              <img
                                src={cldImage(avatarSrc, 240)}
                                alt={authorName}
                                loading="lazy"
                                decoding="async"
                                className="w-11 h-11 sm:w-12 sm:h-12 rounded-full object-cover border border-white/30 bg-[#000A0A] p-0.5 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span
                                    className="text-base sm:text-lg text-white font-normal truncate"
                                    style={{ fontFamily: "'Syne', 'Benzin', sans-serif" }}
                                  >
                                    {authorName}
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-[10px] font-poppins uppercase tracking-[0.12em] text-white bg-white/10 px-2 py-0.5 rounded-full shrink-0">
                                    <CheckCircle2 size={10} /> Verified
                                  </span>
                                </div>
                                <p className="font-poppins text-xs text-white/60 m-0 mt-0.5 truncate">
                                  {authorRole}
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* SECTION 2: VIDEO SHOWING DIRECTLY */}
                          <div className="lg:col-span-6 w-full">
                            <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-white/15 bg-[#000A0A] shadow-[0_18px_40px_-14px_rgba(0,0,0,0.45)]">
                              {vidId ? (
                                isFront && playingId === vidId ? (
                                  <iframe
                                    src={`https://www.youtube.com/embed/${vidId}?autoplay=1&controls=1&rel=0&playsinline=1&enablejsapi=1${originParam}`}
                                    title={`${authorName} Testimonial`}
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                    allowFullScreen
                                    frameBorder="0"
                                    className="w-full h-full border-none block"
                                  />
                                ) : (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (isFront) setPlayingId(vidId);
                                    }}
                                    aria-label={`Play ${authorName} testimonial video`}
                                    className="group/play relative w-full h-full block cursor-pointer border-0 p-0 bg-[#000A0A]"
                                  >
                                    <img
                                      src={`https://img.youtube.com/vi/${vidId}/hqdefault.jpg`}
                                      alt={`${authorName} Testimonial`}
                                      loading="lazy"
                                      decoding="async"
                                      className={`w-full h-full object-cover transition-transform duration-500 ${isFront ? "opacity-90 group-hover/play:scale-105" : "opacity-70"}`}
                                    />
                                    {isFront && (
                                      <span className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover/play:bg-black/10 transition-colors">
                                        <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white text-[#000A0A] flex items-center justify-center pl-1 shadow-[0_14px_34px_-8px_rgba(0,0,0,0.75)] transition-transform duration-300 group-hover/play:scale-110">
                                          <svg width="20" height="22" viewBox="0 0 20 22" fill="currentColor" aria-hidden="true">
                                            <path d="M18.5 9.27a2 2 0 0 1 0 3.46L4 21.1A2 2 0 0 1 1 19.37V2.63A2 2 0 0 1 4 .9l14.5 8.37Z" />
                                          </svg>
                                        </span>
                                      </span>
                                    )}
                                  </button>
                                )
                              ) : (
                                <div className="w-full h-full flex items-center justify-center font-poppins text-xs text-white/60 uppercase tracking-widest">
                                  Client Story
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>

            {/* Mobile/Tablet Controls + Counter + See More Link */}
            <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-5">
              {total > 1 && (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => stepCard(-1)}
                    aria-label="Previous testimonial"
                    className="lg:hidden w-11 h-11 rounded-full border border-white/15 bg-white/[0.06] text-white flex items-center justify-center hover:bg-white hover:text-[#000A0A] transition-colors cursor-pointer"
                  >
                    <ArrowLeft size={17} />
                  </button>



                  <button
                    type="button"
                    onClick={() => stepCard(1)}
                    aria-label="Next testimonial"
                    className="lg:hidden w-11 h-11 rounded-full border border-white/15 bg-white/[0.06] text-white flex items-center justify-center hover:bg-white hover:text-[#000A0A] transition-colors cursor-pointer"
                  >
                    <ArrowRight size={17} />
                  </button>
                </div>
              )}

              <Link
                to="/testimonials"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                className="group inline-flex items-center gap-2.5 px-7 py-3 rounded-full border border-white/20 bg-white/[0.04] text-white hover:bg-white hover:text-[#000A0A] hover:border-white font-poppins text-[11px] font-medium uppercase tracking-[0.16em] transition-all duration-300"
              >
                <span>See More Testimonials</span>
                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
