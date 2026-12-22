import React from "react";
import { motion } from "framer-motion";

// Valid Client Brand Logos from littroi.com
import g1082 from "../../assets/Group 1082.webp"; // CRTA
import mindset90 from "../../assets/Mindset90.webp"; // Mindset90
import g1076 from "../../assets/Group 1076.webp"; // Social Lite
import g1075 from "../../assets/Group 1075.webp"; // Dream Talks
import g1073 from "../../assets/Group 1073.webp"; // KG Loan Experts
import g1070 from "../../assets/Group 1070.webp"; // Coffee Bike
import g1052 from "../../assets/Group 1052.webp"; // Hair Rescue
import g1049 from "../../assets/Group 1049.webp"; // TC
import g1089 from "../../assets/Group 1089.webp";
import g1085 from "../../assets/Group 1085.webp";
import g1084 from "../../assets/Group 1084.webp";

import g1100 from "../../assets/Group 1100.webp"; // Retail in America
import g1099 from "../../assets/Group 1099.webp"; // Dreams Consultants
import g1098 from "../../assets/Group 1098.webp"; // Maitly.ai
import treeline from "../../assets/TreelinePress.webp"; // TreelinePress
import g1097 from "../../assets/Group 1097.webp"; // OA 70
import g1096 from "../../assets/Group 1096.webp"; // The Podcast Blueprint
import g1094 from "../../assets/Group 1094.webp"; // ReeThink Podcast
import g1093 from "../../assets/Group 1093.webp"; // LOCUS
import g1091 from "../../assets/Group 1091.webp"; // The Journey
import g1090 from "../../assets/Group 1090.webp";
import tst from "../../assets/TST.webp"; // TST
import theBraveTable from "../../assets/TheBraveTable.webp"; // The Brave Table
import cobecOnAir from "../../assets/CobecOnAir.webp"; // Cobec On Air
import forwardFacing from "../../assets/ForwardFacing.webp"; // Forward Facing
import alively from "../../assets/Alively.webp"; // Alively
import roboticsScaled from "../../assets/RoboticsScaled.webp"; // Robotics Scaled
import yanatv from "../../assets/Yanatv.webp"; // YANATV

const ROW1 = [
  { src: g1082, alt: "CRTA" },
  { src: mindset90, alt: "Mindset90" },
  { src: g1076, alt: "Social Lite" },
  { src: g1075, alt: "Dream Talks" },
  { src: g1073, alt: "KG Loan Experts" },
  { src: g1070, alt: "Coffee Bike" },
  { src: g1052, alt: "Hair Rescue" },
  { src: g1049, alt: "TC Brand" },
  { src: g1089, alt: "Client Brand" },
  { src: g1085, alt: "Client Partner" },
  { src: g1084, alt: "Client Logo" },
  { src: theBraveTable, alt: "The Brave Table" },
  { src: alively, alt: "Alively" },
  { src: roboticsScaled, alt: "Robotics Scaled" },
];

const ROW2 = [
  { src: g1100, alt: "Retail in America" },
  { src: g1099, alt: "Dreams Consultants" },
  { src: g1098, alt: "Maitly.ai" },
  { src: treeline, alt: "TreelinePress" },
  { src: g1097, alt: "OA 70" },
  { src: g1096, alt: "The Podcast Blueprint" },
  { src: g1094, alt: "ReeThink Podcast" },
  { src: g1093, alt: "LOCUS" },
  { src: g1091, alt: "The Journey" },
  { src: g1090, alt: "Client Studio" },
  { src: tst, alt: "TST Media" },
  { src: cobecOnAir, alt: "Cobec On Air" },
  { src: forwardFacing, alt: "Forward Facing" },
  { src: yanatv, alt: "YANATV" },
];

function MarqueeGroup({ logos, isReverse = false }) {
  return (
    <div className={`masscie-group ${isReverse ? "reverse" : ""}`}>
      {logos.map((logo, i) => (
        <div key={i} className="masscie-team-member">
          <div className="masscie-team-member-content">
            <div className="masscie-team-member-image">
              <img
                src={logo.src}
                alt={logo.alt}
                width="104"
                height="104"
                loading="lazy"
                decoding="async"
                draggable={false}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ClientsSection() {
  return (
    <section
      className="elementor-element elementor-element-7bba5fd e-con-full e-flex wpr-particle-no wpr-jarallax-no wpr-parallax-no wpr-sticky-section-no wpr-column-slider-no wpr-equal-height-no e-con e-parent e-lazyloaded relative select-none overflow-hidden"
      id="clients"
      data-id="7bba5fd"
      data-element_type="container"
      data-e-type="container"
      style={{ paddingTop: "clamp(60px, 8vw, 110px)", paddingBottom: "clamp(50px, 6vw, 90px)" }}
    >
      {/* Soft fade from the intro's dark backdrop into the page gradient */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-40 pointer-events-none"
        style={{ background: "linear-gradient(to bottom, #000A0A 0%, rgba(0, 10, 10, 0) 100%)" }}
      />
      {/* elementor-element-7bba5fd — Our Clients Header Section */}
      <div className="e-con-inner relative max-w-[1400px] 3xl:max-w-[1720px] 4xl:max-w-[2160px] w-full mx-auto px-6 sm:px-10 lg:px-14 4xl:px-16 mb-12 sm:mb-16 4xl:mb-20">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">

          {/* elementor-element-6bfc39e: Left Heading "Our Clients" with fadeInLeft entrance transition */}
          <div
            className="elementor-element elementor-element-6bfc39e e-flex e-con-boxed wpr-particle-no wpr-jarallax-no wpr-parallax-no wpr-sticky-section-no wpr-column-slider-no wpr-equal-height-no e-con e-child"
            data-id="6bfc39e"
            data-element_type="container"
            data-e-type="container"
          >
            <div className="e-con-inner">
              <motion.div
                initial={{ opacity: 0, x: -90 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
                className="elementor-element elementor-element-5b1fcab animated-slow exad-sticky-section-no exad-glass-effect-no elementor-widget elementor-widget-heading"
                data-id="5b1fcab"
                data-element_type="widget"
                data-widget_type="heading.default"
              >
                <h2
                  className="elementor-heading-title elementor-size-default m-0 uppercase 4xl:text-7xl"
                  style={{
                    fontFamily: "'Syne', 'Benzin', sans-serif",
                    fontSize: "clamp(38px, 4.8vw, 62px)",
                    fontWeight: 500,
                    color: "#FFFFFF",
                    letterSpacing: "-0.01em",
                    lineHeight: 1.05,
                  }}
                >
                  Our{" "}
                  <span className="font-syne">
                    Clients
                  </span>
                </h2>
              </motion.div>
            </div>
          </div>

          {/* elementor-element-fca3cff: Right Text formatted in EXACT 3 lines matching screenshot */}
          <div
            className="elementor-element elementor-element-fca3cff e-flex e-con-boxed wpr-particle-no wpr-jarallax-no wpr-parallax-no wpr-sticky-section-no wpr-column-slider-no wpr-equal-height-no e-con e-child max-w-[700px] 4xl:max-w-[900px]"
            data-id="fca3cff"
            data-element_type="container"
            data-e-type="container"
          >
            <div className="e-con-inner">
              <motion.div
                initial={{ opacity: 0, x: 50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 1.4, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="elementor-element elementor-element-a986dcb elementor-widget__width-initial exad-sticky-section-no exad-glass-effect-no elementor-widget elementor-widget-text-editor"
                data-id="a986dcb"
                data-element_type="widget"
                data-widget_type="text-editor.default"
              >
                <p
                  className="m-0 lg:text-left 4xl:text-[17px]"
                  style={{
                    fontFamily: "'Poppins', sans-serif",
                    fontSize: "clamp(13.5px, 1.05vw, 15px)",
                    fontWeight: 300,
                    lineHeight: 1.7,
                    color: "rgba(255, 255, 255, 0.72)",
                    letterSpacing: "0.01em",
                  }}
                >
                These brands put their trust in
LITTROI. Our work proved them right.
                 
                </p>
              </motion.div>
            </div>
          </div>

        </div>

        {/* Proof Metrics Strip matching Podcast & Media Agency Positioning */}

      </div>

      {/* elementor-element-9676491: Dual Row Masscie Marquee Container with increased vertical gap */}
      <div
        className="elementor-element elementor-element-9676491 e-con-full e-flex wpr-particle-no wpr-jarallax-no wpr-parallax-no wpr-sticky-section-no wpr-column-slider-no wpr-equal-height-no e-con e-parent e-lazyloaded relative space-y-10 sm:space-y-14"
        data-id="9676491"
        data-element_type="container"
        data-e-type="container"
      >
        {/* ROW 1: Forward Marquee (elementor-element-2d0051e) — Fast smooth speed */}
        <div
          className="elementor-element elementor-element-2d0051e exad-sticky-section-no exad-glass-effect-no elementor-widget elementor-widget-masscie-team-members-marquee"
          data-id="2d0051e"
          data-element_type="widget"
          data-widget_type="masscie-team-members-marquee.default"
        >
          <div className="elementor-widget-container">
            <div
              className="masscie-marquee-wrap masscie-mask-edges"
              data-speed="86"
              data-gap="60"
              data-reverse="no"
              data-pause="yes"
              style={{ "--masscie-gap": "60px", "--masscie-duration": "32s" }}
            >
              <div className="masscie-track">
                <MarqueeGroup logos={ROW1} />
                <MarqueeGroup logos={ROW1} />
              </div>
            </div>
          </div>
        </div>

        {/* ROW 2: Reverse Marquee (elementor-element-909c5d7) — Fast smooth speed */}
        <div
          className="elementor-element elementor-element-909c5d7 exad-sticky-section-no exad-glass-effect-no elementor-widget elementor-widget-masscie-team-members-marquee"
          data-id="909c5d7"
          data-element_type="widget"
          data-widget_type="masscie-team-members-marquee.default"
        >
          <div className="elementor-widget-container">
            <div
              className="masscie-marquee-wrap masscie-mask-edges"
              data-speed="86"
              data-gap="60"
              data-reverse="yes"
              data-pause="yes"
              style={{ "--masscie-gap": "60px", "--masscie-duration": "34s" }}
            >
              <div className="masscie-track">
                <MarqueeGroup logos={ROW2} isReverse={true} />
                <MarqueeGroup logos={ROW2} isReverse={true} />
              </div>
            </div>
          </div>
        </div>

        {/* elementor-element-294f273 & 16c2296: Spacers */}
        <div
          className="elementor-element elementor-element-294f273 exad-sticky-section-no exad-glass-effect-no elementor-widget elementor-widget-spacer"
          data-id="294f273"
          data-element_type="widget"
          data-widget_type="spacer.default"
        >
          <div className="elementor-spacer h-[15px]">
            <div className="elementor-spacer-inner"></div>
          </div>
        </div>
      </div>
    </section>
  );
}
