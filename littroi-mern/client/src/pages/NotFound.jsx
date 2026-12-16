import React from "react";
import { Link } from "react-router-dom";
import { motion, MotionConfig } from "framer-motion";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { SEO } from "../utils/seo";
import { RevealLine, Eyebrow, SplitLetters } from "../components/animations/EditorialText";
import { PondRipple } from "../components/animations/PondRipple";

const EASE = [0.16, 1, 0.3, 1];
const HEADING_FONT = "'Syne', 'Benzin', sans-serif";

const SUGGESTIONS = [
  { label: "Our work", to: "/our-work" },
  { label: "Case studies", to: "/case-studies" },
  { label: "Blog", to: "/blog" },
  { label: "Contact", to: "/contact-us" },
];

export function NotFound() {
  return (
    <MotionConfig reducedMotion="user">
      <SEO title="404 — Page Not Found" noindex={true} />

      <PondRipple ambient />

      <div className="home-editorial relative text-white overflow-x-clip">
        <section className="relative mx-auto flex min-h-[100svh] w-full max-w-[1400px] flex-col items-center justify-center px-5 pt-32 pb-20 text-center sm:px-10">
          <Eyebrow delay={0.05}>Error 404</Eyebrow>

          <motion.p
            aria-hidden="true"
            initial="hidden"
            animate="show"
            className="m-0 mt-6 select-none text-white/90"
            style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(120px, 26vw, 360px)", lineHeight: 0.85, letterSpacing: "-0.05em" }}
          >
            <SplitLetters text="404" delay={0.1} stagger={0.09} />
          </motion.p>

          <motion.h1
            initial="hidden"
            animate="show"
            className="m-0 mt-8 sm:mt-10 text-white uppercase"
            style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(28px, 4vw, 56px)", lineHeight: 1, letterSpacing: "-0.03em" }}
          >
            <RevealLine delay={0.45}>
              Frame <span className="accent-italic">not found</span>
            </RevealLine>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6, ease: EASE }}
            className="m-0 mt-6 max-w-md font-poppins text-[15px] font-light leading-relaxed text-white/65 sm:text-base"
          >
            The page you’re looking for has been moved, renamed, or was cut in the edit.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.72, ease: EASE }}
            className="mt-10 flex flex-wrap justify-center gap-3"
          >
            <Link
              to="/"
              className="group inline-flex items-center gap-2.5 rounded-full bg-white px-8 py-4 font-poppins text-[11px] font-semibold uppercase tracking-[0.16em] text-[#000A0A] shadow-[0_12px_30px_-8px_rgba(0,0,0,0.45)] transition-all duration-300 hover:scale-105 hover:bg-white/85 sm:text-[12px]"
            >
              <ArrowLeft size={14} className="transition-transform duration-300 group-hover:-translate-x-0.5" />
              Back to home
            </Link>
          </motion.div>

          <motion.nav
            aria-label="Popular pages"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.9 }}
            className="mt-14 flex flex-wrap justify-center gap-x-7 gap-y-3"
          >
            {SUGGESTIONS.map((s) => (
              <Link
                key={s.to}
                to={s.to}
                className="group inline-flex items-center gap-1.5 font-poppins text-[11px] font-medium uppercase tracking-[0.2em] text-white/55 transition-colors hover:text-white"
              >
                {s.label}
                <ArrowUpRight size={12} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            ))}
          </motion.nav>
        </section>
      </div>
    </MotionConfig>
  );
}
