import React, { useRef, useState, useEffect } from "react";
import { motion } from "framer-motion";
import { projectsAPI } from "../../services/api";
import { CarouselVideoPlayer } from "../../components/ui/CarouselVideoPlayer";

function extractYoutubeId(urlOrId) {
  if (!urlOrId) return "";
  const trimmed = String(urlOrId).trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|shorts\/)|youtu\.be\/|\/v\/)([^#&?]*)/);
  return match && match[1] ? match[1] : trimmed;
}

export function SaasVideoSection() {
  const sliderRef = useRef(null);
  const [activeVideo, setActiveVideo] = useState(null);
  const [loadingVideo, setLoadingVideo] = useState(false);
  const [saasList, setSaasList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchSaas = async () => {
      try {
        const data = await projectsAPI.getAll("saas-video");
        if (isMounted && data && Array.isArray(data)) {
          const formatted = data
            .filter((p) => p.isActive !== false)
            .sort((a, b) => {
              const orderA = typeof a.order === "number" ? a.order : 999;
              const orderB = typeof b.order === "number" ? b.order : 999;
              if (orderA !== orderB) return orderA - orderB;
              return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
            })
            .map((p) => {
              const yId = extractYoutubeId(p.youtubeId || p.videoUrl || p.id || p._id);
              return {
                id: yId,
                thumb: p.thumbnail || p.thumb || (yId ? `https://img.youtube.com/vi/${yId}/hqdefault.jpg` : ""),
                title: p.title || "SaaS Video"
              };
            })
            .filter((item) => Boolean(item.id));

          setSaasList(formatted);
        }
      } catch (err) {
        console.warn("SaaS videos fetch notice:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchSaas();
    return () => {
      isMounted = false;
    };
  }, []);

  const moveSlider = (direction) => {
    if (!sliderRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = sliderRef.current;
    const step = Math.min(clientWidth * 0.85, 750);

    if (direction > 0) {
      if (scrollLeft + clientWidth >= scrollWidth - 60) {
        sliderRef.current.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        sliderRef.current.scrollBy({ left: step, behavior: "smooth" });
      }
    } else {
      if (scrollLeft <= 60) {
        sliderRef.current.scrollTo({ left: scrollWidth, behavior: "smooth" });
      } else {
        sliderRef.current.scrollBy({ left: -step, behavior: "smooth" });
      }
    }
  };

  return (
    <section
      className="elementor-element elementor-element-233657b e-con-full e-flex wpr-particle-no wpr-jarallax-no wpr-parallax-no wpr-sticky-section-no wpr-column-slider-no wpr-equal-height-no e-con e-parent e-lazyloaded bg-[#080808] relative py-16 sm:py-24 overflow-hidden select-none"
      data-id="233657b"
      data-element_type="container"
      data-e-type="container"
      id="saas-video"
    >
      {/* Spacer (elementor-element-4cd19a5) */}
      <div
        className="elementor-element elementor-element-4cd19a5 exad-sticky-section-no exad-glass-effect-no elementor-widget elementor-widget-spacer"
        data-id="4cd19a5"
        data-element_type="widget"
        data-widget_type="spacer.default"
      >
        <div className="elementor-spacer h-[20px]">
          <div className="elementor-spacer-inner"></div>
        </div>
      </div>

      {/* Header: Saas Video */}
      <div className="max-w-[1400px] 3xl:max-w-[1720px] 4xl:max-w-[2160px] w-full mx-auto px-6 sm:px-10 lg:px-14 4xl:px-16 mb-8 sm:mb-12 4xl:mb-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 sm:gap-8">
          <motion.div
            initial={{ opacity: 0, x: -80 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
            className="elementor-element elementor-element-b475ecf animated-slow exad-sticky-section-no exad-glass-effect-no elementor-widget elementor-widget-heading"
            data-id="b475ecf"
            data-element_type="widget"
            data-widget_type="heading.default"
          >
            <h2
              className="elementor-heading-title elementor-size-default m-0 text-[#F5F1E8] uppercase 4xl:text-7xl"
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: "clamp(38px, 4.8vw, 62px)",
                fontWeight: 500,
                lineHeight: 1.05,
                letterSpacing: "-0.01em",
              }}
            >
              Saas <span style={{ color: "#C7A878" }}>Video</span>
            </h2>
          </motion.div>

          <div className="max-w-[700px] 4xl:max-w-[900px]">
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 1.4, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              <p
                className="m-0 lg:text-left 4xl:text-[17px]"
                style={{
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: "clamp(13.5px, 1.05vw, 15px)",
                  fontWeight: 300,
                  lineHeight: 1.7,
                  color: "#A5A5A5",
                  letterSpacing: "0.01em",
                }}
              >
                Demystify complex software with sleek product walkthroughs and motion UI.<br className="hidden md:inline" />
                Clear visual demonstrations engineered to boost product adoption and conversions.
              </p>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Video Container Wrapper (elementor-element-74cd85a) */}
      <div className="slider-wrapper relative w-full bg-[#080808]">
        {/* Navigation Left Arrow */}
        {saasList.length >= 2 && (
          <button
            onClick={() => moveSlider(-1)}
            className="nav-arrow arrow-left absolute top-1/2 -translate-y-1/2 left-6 sm:left-10 4xl:left-16 w-[52px] h-[52px] 4xl:w-[68px] 4xl:h-[68px] rounded-full bg-[#141414]/90 border border-[#B6A58C]/25 text-[#F5F1E8] flex items-center justify-center cursor-pointer z-40 transition-all duration-300 hover:bg-[#C7A878] hover:text-[#080808] hover:border-[#C7A878] hover:shadow-[0_0_25px_rgba(199,168,120,0.5)] text-xl 4xl:text-2xl hidden md:flex shadow-2xl active:scale-95"
            aria-label="Previous SaaS Video"
            title="Previous SaaS Video"
          >
            ❮
          </button>
        )}

        {/* Navigation Right Arrow */}
        {saasList.length >= 2 && (
          <button
            onClick={() => moveSlider(1)}
            className="nav-arrow arrow-right absolute top-1/2 -translate-y-1/2 right-6 sm:right-10 4xl:right-16 w-[52px] h-[52px] 4xl:w-[68px] 4xl:h-[68px] rounded-full bg-[#141414]/90 border border-[#B6A58C]/25 text-[#F5F1E8] flex items-center justify-center cursor-pointer z-40 transition-all duration-300 hover:bg-[#C7A878] hover:text-[#080808] hover:border-[#C7A878] hover:shadow-[0_0_25px_rgba(199,168,120,0.5)] text-xl 4xl:text-2xl hidden md:flex shadow-2xl active:scale-95"
            aria-label="Next SaaS Video"
            title="Next SaaS Video"
          >
            ❯
          </button>
        )}

        {/* Horizontal Track */}
        <div
          ref={sliderRef}
          id="videoSlider"
          className="video-slider flex items-center justify-start gap-[30px] 4xl:gap-14 relative bg-[#080808] py-[60px] 4xl:py-[100px] px-6 sm:px-14 4xl:px-24 overflow-x-auto flex-nowrap scroll-smooth no-scrollbar"
          style={{
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          }}
        >
          {loading && saasList.length === 0 ? (
            [1, 2, 3].map((n) => (
              <div
                key={`skel-saas-${n}`}
                className="flex-shrink-0 w-[85vw] sm:w-[680px] md:w-[920px] 3xl:w-[1150px] 4xl:w-[1380px] aspect-video rounded-[20px] border border-white/10 bg-[#141414] animate-pulse flex items-center justify-center"
              >
                <div className="w-12 h-12 rounded-full bg-white/5 border border-white/10" />
              </div>
            ))
          ) : (
            saasList.map((item, idx) => {
              const isPlaying = activeVideo === item.id;
              const isOdd = idx % 2 === 0;

              return (
                <div
                  key={`${item.id}-${idx}`}
                  onClick={() => {
                    if (!isPlaying) {
                      setActiveVideo(item.id);
                      setLoadingVideo(true);
                    }
                  }}
                  className={`video-card flex-shrink-0 w-[85vw] sm:w-[680px] md:w-[920px] 3xl:w-[1150px] 4xl:w-[1380px] aspect-video rounded-[20px] border border-[#B6A58C]/20 bg-[#141414] overflow-hidden cursor-pointer relative transition-all duration-400 group hover:border-[#C7A878] hover:shadow-[0_0_50px_rgba(199,168,120,0.25)] ${isPlaying ? "" : "hover:scale-[1.04] hover:z-10"}`}
                  style={{
                    animation: isPlaying
                      ? "none"
                      : isOdd
                        ? "floatUp 3.6s ease-in-out infinite"
                        : "floatDown 3.6s ease-in-out infinite",
                  }}
                >
                  {isPlaying ? (
                    <CarouselVideoPlayer
                      videoId={item.id}
                      title={item.title || "Saas Video"}
                      loadingLabel="Loading SaaS video..."
                      roundedClassName="rounded-[20px]"
                      sectionId="saas-video"
                      onClose={() => {
                        setActiveVideo(null);
                        setLoadingVideo(false);
                      }}
                    />
                  ) : (
                    <div className="video-overlay w-full h-full relative overflow-hidden bg-[#111111]">
                      {/* Lazy thumbnail with fallback */}
                      <img
                        src={item.thumb}
                        alt={item.title || "Saas Video thumbnail"}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = `https://img.youtube.com/vi/${item.id}/hqdefault.jpg`;
                        }}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />

                      {/* Gradient Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/20 to-black/50 pointer-events-none z-[1]" />

                      {/* Play Button */}
                      <div className="play-btn absolute bottom-5 right-6 w-[45px] h-[45px] rounded-full border border-[#C7A878]/55 bg-[#080808]/55 backdrop-blur-[5px] text-[#C7A878] flex items-center justify-center text-sm transition-all duration-300 z-[2] group-hover:bg-[#C7A878] group-hover:text-[#080808] group-hover:scale-110 group-hover:border-[#C7A878] group-hover:shadow-[0_0_20px_rgba(199,168,120,0.55)]">
                        ▶
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}