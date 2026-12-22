import React from "react";
import { motion } from "framer-motion";
import heroBannerImg from "../../assets/littroi-wordmark.png";

export function HeroSection() {
  const scrollToVideo = () => {
    const el = document.getElementById("showreel");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      {/* ── elementor-element-7938d47: Hero Full 100vh Viewport Container ── */}
      <section
        className="elementor-element elementor-element-7938d47 e-con-full e-flex wpr-particle-no wpr-jarallax-no wpr-parallax-no wpr-sticky-section-no wpr-column-slider-no wpr-equal-height-no e-con e-parent e-lazyloaded relative bg-[#080808] overflow-hidden flex flex-col items-center justify-between w-full select-none min-h-[100svh] h-[100svh] py-6 sm:py-8 lg:py-10"
        data-id="7938d47"
        data-element_type="container"
        data-e-type="container"
      >
        {/* Spacer for top navigation */}
        <div className="w-full h-12 sm:h-16 flex-shrink-0 pointer-events-none" />

        {/* Semantic H1 & Description for Search Crawlers (Google Indexing) */}
        <div className="sr-only">
          <h1>Littroi — Defining Media in India | Content Media Agency</h1>
          <p>
            Littroi is the content media agency for brands that refuse to blend in. High-retention podcasts, long-form video, and SaaS content built for brand growth.
          </p>
        </div>

        {/* ── elementor-element-7bf9d12 fronttextt: EXACT DEAD CENTER in Viewport ── */}
        <div
          className="elementor-element elementor-element-7bf9d12 fronttextt exad-sticky-section-no exad-glass-effect-no elementor-widget elementor-widget-image flex items-center justify-center overflow-hidden w-full max-w-[1400px] 3xl:max-w-[1720px] 4xl:max-w-[2160px] px-3 sm:px-6 md:px-8 4xl:px-12 text-center select-none my-auto"
          data-id="7bf9d12"
          data-element_type="widget"
          data-widget_type="image.default"
        >
          {/* Gentle subtle floating animation with minimal fade */}
          <motion.img
            initial={{ opacity: 0.85, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            fetchPriority="high"
            decoding="async"
            width={2400}
            height={404}
            src={heroBannerImg}
            srcSet={`${heroBannerImg} 2400w`}
            sizes="(max-width: 2400px) 100vw, 2400px"
            alt="Littroi"
            className="attachment-full size-full wp-image-4133 w-full max-w-full h-auto object-contain block mx-auto opacity-100 visible"
            style={{
              maxHeight: "clamp(160px, 44vh, 380px)",
              userSelect: "none",
              pointerEvents: "none",
              animation: "floatUpDown 4.6s ease-in-out infinite",
            }}
          />
        </div>

        {/* ── elementor-element-5e2e98b: Hero Bottom Text Row — Positioned cleanly beneath LITTROI logo ── */}
        <div
          className="elementor-element elementor-element-5e2e98b e-con-full e-flex wpr-particle-no wpr-jarallax-no wpr-parallax-no wpr-sticky-section-no wpr-column-slider-no wpr-equal-height-no e-con e-child w-[94%] max-w-[1400px] 3xl:max-w-[1720px] 4xl:max-w-[2160px] flex flex-col sm:flex-row items-start sm:items-end justify-between gap-3 sm:gap-6 px-4 sm:px-8 4xl:px-12 4xl:pb-6 pointer-events-auto z-20 flex-shrink-0"
          data-id="5e2e98b"
          data-element_type="container"
          data-e-type="container"
        >
          {/* Left Title: Think. Create. Dominate. */}
          <div
            className="elementor-element elementor-element-55907e1 exad-sticky-section-no exad-glass-effect-no elementor-widget elementor-widget-heading"
            data-id="55907e1"
            data-element_type="widget"
            data-widget_type="heading.default"
          >
            <h2
              className="elementor-heading-title elementor-size-default m-0 4xl:text-[25px]"
              style={{
                fontFamily: "'DM Sans', sans-serif",
                fontSize: "clamp(14px, 1.25vw, 19px)",
                fontWeight: 500,
                color: "#C7A878",
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                lineHeight: 1.3,
              }}
            >
              Think. Create. Dominate.
            </h2>
          </div>

          {/* Right Subtitle: We've killed average for a living since day one */}
          <div
            className="elementor-element elementor-element-76094d2 exad-sticky-section-no exad-glass-effect-no elementor-widget elementor-widget-heading text-left sm:text-right"
            data-id="76094d2"
            data-element_type="widget"
            data-widget_type="heading.default"
          >
            <h2
              className="elementor-heading-title elementor-size-default m-0 4xl:text-[25px]"
              style={{
                fontFamily: "'DM Sans', sans-serif",
                fontSize: "clamp(13px, 1.25vw, 19px)",
                fontWeight: 400,
                color: "#C7A878",
                letterSpacing: "0.02em",
                lineHeight: 1.35,
              }}
            >
              We've killed average for<br className="hidden sm:inline" />{" "}
              a living since day one
            </h2>
          </div>
        </div>
      </section>

      {/* ── elementor-element-40b85c9: The Next Wave of Content Creation ── */}
      <section
        className="elementor-element elementor-element-40b85c9 e-con-full e-flex wpr-particle-no wpr-jarallax-no wpr-parallax-no wpr-sticky-section-no wpr-column-slider-no wpr-equal-height-no e-con e-parent e-lazyloaded bg-[#080808] min-h-[50vh] sm:min-h-[70vh] lg:min-h-screen flex flex-col items-center justify-center text-center px-4 w-full relative overflow-hidden py-14 sm:py-24 lg:py-36 4xl:py-48"
        data-id="40b85c9"
        data-element_type="container"
        data-e-type="container"
      >
        <div className="w-full max-w-6xl 3xl:max-w-7xl 4xl:max-w-[1720px] mx-auto flex flex-col items-center justify-center text-center">

          {/* Main Headline: The Next Wave of Content Creation — exactly 2 crisp balanced lines */}
          <motion.div
            initial={{ opacity: 0, y: 45 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 1.1, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="w-full text-center"
          >
            <h2
              className="elementor-heading-title elementor-size-default m-0 text-center uppercase tracking-tight 4xl:text-[108px]"
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: "clamp(28px, 6.4vw, 88px)",
                fontWeight: 500,
                lineHeight: 1.06,
                color: "#F5F1E8",
                letterSpacing: "-0.015em",
              }}
            >
              <span className="block whitespace-nowrap">
                The <span style={{ color: "#C7A878" }}>Next Wave</span> of
              </span>
              <span className="block whitespace-nowrap mt-1 sm:mt-2.5">
                Content Creation
              </span>
            </h2>
          </motion.div>

          {/* Sub Tagline: Smart strategy backed by precise execution. */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 1.0, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="w-full text-center mt-4 sm:mt-6 lg:mt-8 4xl:mt-12"
          >
            <p
              className="m-0 text-center mx-auto max-w-2xl 4xl:max-w-4xl px-2 4xl:text-[26px]"
              style={{
                fontFamily: "'DM Sans', sans-serif",
                fontSize: "clamp(13px, 1.3vw, 19px)",
                fontWeight: 300,
                color: "#A5A5A5",
                letterSpacing: "0.01em",
                lineHeight: 1.6,
              }}
            >
              Smart strategy backed by precise execution.
            </p>
          </motion.div>

        </div>
      </section>
    </>
  );
}
