import React, { useState, useRef, useEffect } from "react";
import {
  motion,
  AnimatePresence,
  MotionConfig,
  useScroll,
  useTransform,
  useSpring,
  useVelocity,
  useMotionValue,
  useAnimationFrame,
  useReducedMotion,
} from "framer-motion";
import { Mail, MapPin, ArrowUpRight, Plus, Copy, Check, Video, ShieldCheck, Sparkles, X, ExternalLink, Clock } from "lucide-react";
import { SEO } from "../utils/seo";
import { CountUpNumber } from "../components/animations/CountUpNumber";
import { RevealLine, SplitLetters } from "../components/animations/EditorialText";
import { Magnetic } from "../components/animations/Magnetic";
import { SITE_CONFIG } from "../utils/constants";
import { PondRipple } from "../components/animations/PondRipple";

const EASE = [0.16, 1, 0.3, 1];
const HEADING_FONT = "'Syne', 'Benzin', sans-serif";
const CONTAINER =
  "max-w-[1400px] 3xl:max-w-[1720px] 4xl:max-w-[2160px] w-full mx-auto px-6 sm:px-10 lg:px-16 4xl:px-20";

// Hairline at the top of a section, inset to the same edges as the content
const DIVIDER =
  "relative before:absolute before:top-0 before:h-px before:bg-white/10 before:inset-x-6 sm:before:inset-x-10 lg:before:inset-x-16 4xl:before:inset-x-20";

const FOUNDER_IMG = "https://res.cloudinary.com/eikgki2a/image/upload/v1788583992/Vishal-Singh-Mahar-Founder-scaled.png";
const FOUNDER_IMG_FALLBACK = "https://res.cloudinary.com/eikgki2a/image/upload/v1788584201/Vishal-Singh-Mahar-Founder-685x1024_1.png";

const FAQS = [
  {
    question: "What can I expect from the strategy call?",
    answer:
      "We'll discuss your business, who you want to reach and what you want your podcast to achieve. By the end of the call, you'll have a clear idea of what we recommend, how we'll work together and what it will cost.",
  },
  {
    question: "How quickly can production kick off after our call?",
    answer:
      "Once we align on the right scope and package, onboarding takes less than 48 hours. We configure your private communication channel, ingest your branding guidelines, and begin editing your first batch immediately.",
  },
  {
    question: "What is your typical turnaround time per episode or clip?",
    answer:
      "Short-form clips (Reels/Shorts/TikToks) are typically delivered within 24–48 hours. Full-length multi-camera podcast master episodes with audio mastering, sound design, color grade, and custom lower-thirds are delivered in 3–4 business days.",
  },
  {
    question: "After we record, what’s still on our plate?",
    answer:
      "You record the conversation and share the footage with us. LITTROI handles the editing, trailers, short-form clips, thumbnails, optimization and publishing. Your team can focus on the next conversation.",
  },
  {
    question: "How will you help my podcast reach potential clients?",
    answer:
      "We identify the moments in each episode that address questions your potential clients are already asking. We turn those moments into clips, optimize your episodes for search and distribute your content across the platforms your audience uses.",
  },
];

const AGENDA_STEPS = [
  {
    number: "01",
    title: "UNDERSTANDING YOUR BUSINESS",
    description:
      "We understand your industry, your target audience and what you want to achieve through your content.",
    icon: Sparkles,
  },
  {
    number: "02",
    title: "High-Retention Strategy",
    description:
      "We design a tailored content blueprint — from magnetic hooks and sound design to multi-platform viral distribution.",
    icon: Video,
  },
  {
    number: "03",
    title: "Transparent Scope & Pricing",
    description:
      "No hidden fees or surprises. You receive a structured proposal detailing exact weekly deliverables, timelines, and pricing.",
    icon: ShieldCheck,
  },
];

const FIT_CRITERIA = {
  ideal: [
    "Founders, creators, and brands producing podcasts, YouTube, or SaaS content",
    "Teams seeking hands-off, elite post-production without hiring an in-house department",
    "Creators who care about retention, sound design, and premium motion graphics",
    "Businesses aiming to turn organic video content into scalable pipeline & authority",
  ],
  notIdeal: [
    "Those looking for low-effort, $5 generic template cuts without narrative storytelling",
    "Projects without raw audio/video footage or plans to record",
    "One-off rush jobs with no interest in compounding long-term media presence",
  ],
};

const STATS = [
  { value: "200M+", label: "Views generated" },
  { value: "10k+", label: "Videos mastered" },
  { value: "50+", label: "Channels scaled" },
];

const SOCIALS = [
  {
    label: "LinkedIn",
    href: SITE_CONFIG.socials.linkedin,
    path: "M416 32H31.9C14.3 32 0 46.5 0 64.3v383.4C0 465.5 14.3 480 31.9 480H416c17.6 0 32-14.5 32-32.3V64.3c0-17.8-14.4-32.3-32-32.3zM135.4 416H69V202.2h66.5V416zm-33.2-243c-21.3 0-38.5-17.3-38.5-38.5S80.9 96 102.2 96c21.2 0 38.5 17.3 38.5 38.5 0 21.3-17.2 38.5-38.5 38.5zm282.1 243h-66.4V312c0-24.8-.5-56.7-34.5-56.7-34.6 0-39.9 27-39.9 54.9V416h-66.4V202.2h63.7v29.2h.9c8.9-16.8 30.6-34.5 62.9-34.5 67.2 0 79.7 44.3 79.7 101.9V416z",
  },
  {
    label: "Instagram",
    href: SITE_CONFIG.socials.instagram,
    path: "M224.1 141c-63.6 0-114.9 51.3-114.9 114.9s51.3 114.9 114.9 114.9S339 319.5 339 255.9 287.7 141 224.1 141zm0 189.6c-41.1 0-74.7-33.5-74.7-74.7s33.5-74.7 74.7-74.7 74.7 33.5 74.7 74.7-33.6 74.7-74.7 74.7zm146.4-194.3c0 14.9-12 26.8-26.8 26.8-14.9 0-26.8-12-26.8-26.8s12-26.8 26.8-26.8 26.8 12 26.8 26.8zm76.1 27.2c-1.7-35.9-9.9-67.7-36.2-93.9-26.2-26.2-58-34.4-93.9-36.2-37-2.1-147.9-2.1-184.9 0-35.8 1.7-67.6 9.9-93.9 36.1s-34.4 58-36.2 93.9c-2.1 37-2.1 147.9 0 184.9 1.7 35.9 9.9 67.7 36.2 93.9s58 34.4 93.9 36.2c37 2.1 147.9 2.1 184.9 0 35.9-1.7 67.7-9.9 93.9-36.2 26.2-26.2 34.4-58 36.2-93.9 2.1-37 2.1-147.8 0-184.8zM398.8 388c-7.8 19.6-22.9 34.7-42.6 42.6-29.5 11.7-99.5 9-132.1 9s-102.7 2.6-132.1-9c-19.6-7.8-34.7-22.9-42.6-42.6-11.7-29.5-9-99.5-9-132.1s-2.6-102.7 9-132.1c7.8-19.6 22.9-34.7 42.6-42.6 29.5-11.7 99.5-9 132.1-9s102.7-2.6 132.1 9c19.6 7.8 34.7 22.9 42.6 42.6 11.7 29.5 9 99.5 9 132.1s2.7 102.7-9 132.1z",
  },
];

/** Card with a soft white light that follows the cursor. Accepts motion props. */
function SpotlightCard({ children, className = "", tilt = false, ...motionProps }) {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();
  const spring = { stiffness: 180, damping: 18 };
  const rotateX = useSpring(0, spring);
  const rotateY = useSpring(0, spring);

  const handleMouseMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    el.style.setProperty("--mx", `${px}px`);
    el.style.setProperty("--my", `${py}px`);
    if (tilt && !reduceMotion) {
      rotateY.set((px / rect.width - 0.5) * 8);
      rotateX.set((0.5 - py / rect.height) * 8);
    }
  };

  const handleMouseLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={tilt ? { rotateX, rotateY, transformPerspective: 1000 } : undefined}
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

/** Section heading: a heading that reveals on scroll, and an optional intro line */
function SectionHeading({ children, intro, className = "" }) {
  return (
    <div className={`flex flex-col gap-5 ${className}`}>
      <motion.h2
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-60px" }}
        className="m-0 text-white uppercase"
        style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(30px, 4vw, 60px)", lineHeight: 1, letterSpacing: "-0.03em" }}
      >
        {children}
      </motion.h2>
      {intro && (
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.2, ease: EASE }}
          className="m-0 max-w-xl font-poppins font-light text-white/65 text-[15px] sm:text-base leading-relaxed text-pretty"
        >
          {intro}
        </motion.p>
      )}
    </div>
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

/** Endless dual-row marquee matching OurWork: reacts to scroll up/down speed and direction */
function ScrollBand() {
  const reduced = useReducedMotion();
  const words = ["Let's talk", "Book a call", "Start a project"];
  const line = (outline) =>
    words.map((word) => (
      <span key={word} className="flex items-center">
        <span
          style={
            outline
              ? { WebkitTextStroke: "1px rgba(255,255,255,0.55)", color: "transparent" }
              : undefined
          }
        >
          {word}
        </span>
        <span className="mx-[0.45em] inline-block h-[0.16em] w-[0.16em] rounded-full bg-white/60" />
      </span>
    ));

  return (
    <section
      aria-hidden="true"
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

function AgendaDot({ progress, at, label }) {
  const fill = useTransform(progress, [at - 0.12, at], ["rgba(255,255,255,0)", "rgba(255,255,255,1)"]);
  const color = useTransform(progress, [at - 0.12, at], ["rgba(255,255,255,0.6)", "rgba(0,10,10,1)"]);
  return (
    <motion.span
      style={{ left: `${at * 100}%`, backgroundColor: fill, color }}
      className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full border border-white/40 flex items-center justify-center font-poppins text-[11px] font-semibold backdrop-blur-sm"
    >
      {label}
    </motion.span>
  );
}

/** Line across the three agenda steps that fills while they scroll by (wide screens only) */
function AgendaProgress({ progress }) {
  return (
    <div aria-hidden="true" className="hidden md:block relative h-9 mb-8">
      <div className="absolute top-1/2 inset-x-0 h-px bg-white/12" />
      <motion.div style={{ scaleX: progress }} className="absolute top-1/2 inset-x-0 h-px bg-white origin-left" />
      {AGENDA_STEPS.map((step, i) => (
        <AgendaDot key={step.number} progress={progress} at={(i * 2 + 1) / 6} label={step.number} />
      ))}
    </div>
  );
}

const rise = (delay = 0) => ({
  initial: { opacity: 0, y: 32 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-40px" },
  transition: { duration: 0.8, delay, ease: EASE },
});

export function Contact() {
  const [activeFaq, setActiveFaq] = useState(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [calendarLoaded, setCalendarLoaded] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );
  const [calendarHeight, setCalendarHeight] = useState(() =>
    typeof window !== "undefined" && window.innerWidth < 640 ? 960 : 780
  );
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e) => setIsDesktop(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Resize the inline calendar container to match Calendly's reported page height
  useEffect(() => {
    const handleMessage = (e) => {
      if (e.origin !== "https://calendly.com") return;
      if (e.data?.event === "calendly.page_height" && e.data?.payload?.height) {
        const parsed = parseInt(String(e.data.payload.height), 10);
        if (Number.isFinite(parsed) && parsed >= 500) {
          setCalendarHeight(parsed);
        }
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  // Hero drifts up at two speeds as it scrolls away (desktop only so it never crowds the eyebrow on mobile)
  const heroRef = useRef(null);
  const { scrollYProgress: heroProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroHeadingY = useTransform(heroProgress, [0, 1], [0, reduceMotion || !isDesktop ? 0 : -110]);
  const heroIntroY = useTransform(heroProgress, [0, 1], [0, reduceMotion || !isDesktop ? 0 : -40]);

  // Agenda line fills as the three steps scroll through the screen
  const agendaRef = useRef(null);
  const { scrollYProgress: agendaScroll } = useScroll({ target: agendaRef, offset: ["start 85%", "end 60%"] });
  const agendaProgress = useSpring(agendaScroll, { stiffness: 120, damping: 30, restDelta: 0.001 });

  // Founder photo moves a little slower than the page
  const founderRef = useRef(null);
  const { scrollYProgress: founderProgress } = useScroll({ target: founderRef, offset: ["start end", "end start"] });
  const founderY = useTransform(founderProgress, [0, 1], reduceMotion ? ["0%", "0%"] : ["-6%", "6%"]);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(SITE_CONFIG.email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2200);
  };

  const toggleFaq = (index) => {
    setActiveFaq((prev) => (prev === index ? null : index));
  };

  const scrollToCalendar = (e) => {
    e.preventDefault();
    document.getElementById("calendar-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const embedDomain = typeof window !== "undefined" ? window.location.hostname : "littroi.com";
  const calendarSrc = `${SITE_CONFIG.calendlyUrl}?embed_domain=${embedDomain}&embed_type=Inline&hide_gdpr_banner=1&background_color=000a0a&text_color=ffffff&primary_color=ffffff`;

  return (
    <MotionConfig reducedMotion="user">
      <SEO
        title="Contact Us | Book a Strategy Call | Littroi"
        description="Tell us about your project and we'll get back to you within 24 hours. Or book a 1-on-1 discovery call directly on our calendar."
        canonical="/contact-us"
      />

      <style>{`
        @keyframes ct-ping {
          0% { transform: scale(1); opacity: 0.75; }
          100% { transform: scale(2.6); opacity: 0; }
        }
        .ct-ping { animation: ct-ping 1.8s cubic-bezier(0.16, 1, 0.3, 1) infinite; }
        @media (prefers-reduced-motion: reduce) {
          .ct-ping { animation: none; }
        }
      `}</style>

      <PondRipple />

      <div className="home-editorial relative text-white min-h-screen select-none overflow-x-clip">
        {/* ============================== HERO ============================== */}
        <section ref={heroRef} className={`${CONTAINER} pt-32 sm:pt-44 pb-12 sm:pb-16`}>


          <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-8 sm:gap-12 pb-10 sm:pb-12">
            <motion.h1
              initial="hidden"
              animate="show"
              className="m-0 text-white uppercase lg:shrink-0"
              style={{
                y: heroHeadingY,
                fontFamily: HEADING_FONT,
                fontSize: "clamp(44px, 6.4vw, 100px)",
                fontWeight: 500,
                lineHeight: 0.95,
                letterSpacing: "-0.03em",
              }}
            >
              <SplitLetters text="Let's work" delay={0.15} className="pb-[0.04em]" />
              <SplitLetters text="together" delay={0.45} className="font-syne" />
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.7, ease: EASE }}
              style={{ y: heroIntroY }}
              className="max-w-[460px] flex flex-col items-start gap-6"
            >
              <p className="m-0 font-poppins font-light text-white/70 text-[15px] sm:text-[17px] leading-[1.7] text-pretty">
                Whether you’re starting a podcast or looking to grow an existing one, let’s discuss how LITTROI can make it work for your business.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Magnetic>
                  <a
                    href="#calendar-section"
                    onClick={scrollToCalendar}
                    className="group inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-white text-[#000A0A] font-poppins font-semibold text-[11px] uppercase tracking-[0.16em] shadow-[0_12px_30px_-8px_rgba(0,0,0,0.45)] transition-all duration-300 hover:bg-white/85 hover:scale-105"
                  >
                    Pick a time
                    <ArrowUpRight size={14} className="transition-transform duration-300 group-hover:rotate-90" />
                  </a>
                </Magnetic>
                <Magnetic>
                  <a
                    href={`mailto:${SITE_CONFIG.email}`}
                    className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full border border-white/30 text-white font-poppins font-semibold text-[11px] uppercase tracking-[0.16em] transition-colors duration-300 hover:border-white hover:bg-white/5"
                  >
                    <Mail size={14} />
                    Email us
                  </a>
                </Magnetic>
              </div>
            </motion.div>
            <motion.span
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 1.4, delay: 0.5, ease: EASE }}
              className="absolute bottom-0 inset-x-0 h-px bg-white/15 origin-left"
            />
          </div>
        </section>

        {/* ============================== CALENDAR ============================== */}
        <section
          id="calendar-section"
          className="max-w-[1400px] 3xl:max-w-[1720px] 4xl:max-w-[2160px] w-full mx-auto px-2.5 sm:px-10 lg:px-16 4xl:px-20 scroll-mt-24 pb-20 sm:pb-28"
        >
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.5, ease: EASE }}
            className="w-full rounded-3xl overflow-hidden bg-[#000A0A]/70 border border-white/15 backdrop-blur-sm shadow-[0_40px_90px_-30px_rgba(0,0,0,0.9)]"
          >
            <div className="flex items-center justify-between gap-2 sm:gap-3 px-4 sm:px-8 py-4 sm:py-5 border-b border-white/10">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <span className="relative flex w-2 h-2 sm:w-2.5 sm:h-2.5 shrink-0">
                  <span className="ct-ping absolute inset-0 rounded-full bg-white" />
                  <span className="relative w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-white" />
                </span>
                <span className="font-poppins text-[10px] sm:text-[12px] font-semibold uppercase tracking-[0.12em] sm:tracking-[0.2em] text-white truncate">
                  Direct booking calendar
                </span>
                <span className="hidden md:inline-flex items-center gap-1.5 ml-2 font-poppins text-[11px] text-white/50 shrink-0">
                  <Clock size={12} /> Reply within 24h
                </span>
              </div>

              <a
                href={SITE_CONFIG.calendlyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group shrink-0 inline-flex items-center gap-1.5 font-poppins text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.12em] sm:tracking-[0.16em] text-white/80 border-b border-white/25 pb-0.5 hover:text-white hover:border-white transition-colors whitespace-nowrap"
              >
                <span className="sm:hidden">Full tab</span>
                <span className="hidden sm:inline">Open in full tab</span>
                <ExternalLink size={11} className="sm:w-3 sm:h-3 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
            </div>

            <div
              className="relative w-full transition-[height] duration-300 ease-out"
              style={{ height: `${calendarHeight}px` }}
            >
              {/* Shown until the booking calendar has loaded */}
              <AnimatePresence>
                {!calendarLoaded && (
                  <motion.div
                    key="cal-loading"
                    initial={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5 }}
                    className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-white/60"
                  >
                    <span className="w-9 h-9 rounded-full border-2 border-white/15 border-t-white animate-spin" />
                    <span className="font-poppins text-[11px] uppercase tracking-[0.2em]">Loading calendar…</span>
                  </motion.div>
                )}
              </AnimatePresence>
              <iframe
                src={calendarSrc}
                title="Schedule a Strategy Call with Littroi"
                onLoad={() => setCalendarLoaded(true)}
                className={`relative w-full h-full border-0 block transition-opacity duration-700 ${calendarLoaded ? "opacity-100" : "opacity-0"}`}
              />
            </div>
          </motion.div>
        </section>

        <ScrollBand />

        {/* ============================== AGENDA ============================== */}
        <section className={`${CONTAINER} py-16 sm:py-24 ${DIVIDER}`}>
          <SectionHeading className="mb-10 sm:mb-14">
            <RevealLine>Our 3-step</RevealLine>
            <RevealLine delay={0.1}>
              <span className="font-syne">discovery agenda</span>
            </RevealLine>
          </SectionHeading>

          <div ref={agendaRef}>
            <AgendaProgress progress={agendaProgress} />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
              {AGENDA_STEPS.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <SpotlightCard tilt key={step.number} className="p-7 sm:p-9" {...rise(idx * 0.1)}>
                    <div className="flex items-start justify-between mb-10 sm:mb-14">
                      <span className="w-12 h-12 rounded-full border border-white/20 bg-white/6 flex items-center justify-center text-white transition-all duration-500 group-hover/spot:bg-white group-hover/spot:text-[#000A0A] group-hover/spot:rotate-12">
                        <Icon size={20} />
                      </span>
                      <span
                        className="md:hidden font-poppins tabular-nums text-white/20 leading-none transition-colors duration-500 group-hover/spot:text-white/55"
                        style={{ fontWeight: 600, fontSize: "clamp(36px, 3.4vw, 52px)" }}
                      >
                        {step.number}
                      </span>
                    </div>
                    <h3
                      className="m-0 mb-3 text-white uppercase"
                      style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(19px, 1.7vw, 24px)", lineHeight: 1.15, letterSpacing: "-0.01em" }}
                    >
                      {step.title}
                    </h3>
                    <p className="m-0 font-poppins font-light text-[14px] sm:text-[15px] text-white/65 leading-relaxed">{step.description}</p>
                  </SpotlightCard>
                );
              })}
            </div>
          </div>
        </section>

        {/* ============================== LEADERSHIP ============================== */}
        <section className={`${CONTAINER} py-16 sm:py-24 ${DIVIDER}`}>
          <div className="flex  gap-10 lg:gap-16 items-center">
            {/* <motion.div
              initial={{ opacity: 0, clipPath: "inset(12% 10% 12% 10% round 24px)" }}
              whileInView={{ opacity: 1, clipPath: "inset(0% 0% 0% 0% round 24px)" }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 1.2, ease: EASE }}
              ref={founderRef}
              className="lg:col-span-5 relative group w-full max-w-[420px] mx-auto lg:mx-0 rounded-3xl overflow-hidden border border-white/15 bg-[#00302B]/60 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)]"
            >
              <motion.img
                style={{ y: founderY, scale: 1.12 }}
                src={FOUNDER_IMG}
                alt="Vishal Singh Mahar"
                loading="lazy"
                className="w-full h-auto object-cover block"
                onError={(e) => {
                  if (e.currentTarget.src !== FOUNDER_IMG_FALLBACK) e.currentTarget.src = FOUNDER_IMG_FALLBACK;
                }}
              />
              <div className="absolute inset-0 bg-linear-to-t from-[#000A0A]/90 via-[#000A0A]/10 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 sm:bottom-6 sm:left-6">
                <span className="block mb-2 font-poppins text-[10px] font-semibold uppercase tracking-[0.24em] text-white/70">
                  Direct strategy session
                </span>
                <h4 className="m-0 text-white uppercase text-2xl" style={{ fontFamily: HEADING_FONT, fontWeight: 500, letterSpacing: "-0.02em" }}>
                  Vishal Singh Mahar
                </h4>
                <p className="m-0 mt-1 font-poppins text-xs text-white/70">Founder &amp; CEO</p>
              </div>
            </motion.div> */}

            <div className="lg:col-span-7 flex flex-col gap-8">
              <SectionHeading>
                <RevealLine>You speak with builders,</RevealLine>
                <RevealLine delay={0.1}>
                  <span className="font-syne">not sales reps.</span>
                </RevealLine>
              </SectionHeading>

              <motion.blockquote
                {...rise(0.15)}
                className="m-0 pl-5 sm:pl-7 border-l-2 border-white/50 font-poppins font-light text-[16px] sm:text-[19px] leading-[1.7] text-white/85 text-pretty"
              >
                “At Littroi, we don't pass you around through layers of SDRs or account executives who have never edited a frame in their
                life. When you schedule a call, you speak directly with the creative leaders who strategize and supervise our editing
                suites.”
              </motion.blockquote>

              <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                {STATS.map((stat, i) => (
                  <SpotlightCard key={stat.label} className="p-3.5 sm:p-6" {...rise(0.2 + i * 0.08)}>
                    <p
                      className="m-0 font-poppins tabular-nums text-white"
                      style={{ fontWeight: 600, fontSize: "clamp(19px, 2.6vw, 40px)", lineHeight: 1.05 }}
                    >
                      <CountUpNumber value={stat.value} duration={2.2} delay={0.1 + i * 0.15} />
                    </p>
                    <p className="m-0 mt-2 font-poppins text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.16em] text-white/55 leading-snug">
                      {stat.label}
                    </p>
                  </SpotlightCard>
                ))}
              </div>

              <motion.div {...rise(0.3)} className="flex items-center gap-3">
                {SOCIALS.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Littroi on ${s.label}`}
                    title={s.label}
                    className="w-11 h-11 rounded-full border border-white/25 text-white flex items-center justify-center transition-all duration-300 hover:bg-white hover:text-[#000A0A] hover:border-white hover:-translate-y-0.5"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 448 512" aria-hidden="true">
                      <path d={s.path} />
                    </svg>
                  </a>
                ))}
              </motion.div>
            </div>
          </div>
        </section>

        {/* ============================== FIT ============================== */}
        <section className={`${CONTAINER} py-16 sm:py-24 ${DIVIDER}`}>
          <SectionHeading
            intro="We operate as an agile creative content arm for a selected number of brands and creators at any given time."
            className="mb-10 sm:mb-14"
          >
            <RevealLine>Is Littroi the</RevealLine>
            <RevealLine delay={0.1}>
              <span className="font-syne">right fit</span> for you?
            </RevealLine>
          </SectionHeading>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <SpotlightCard className="p-7 sm:p-10 border-white/25" {...rise(0)}>
              <h3
                className="m-0 mb-7 text-white uppercase"
                style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(20px, 1.8vw, 26px)", letterSpacing: "-0.01em" }}
              >
                We are your <span className="font-syne">ideal partner</span> if:
              </h3>
              <ul className="m-0 p-0 list-none flex flex-col gap-4">
                {FIT_CRITERIA.ideal.map((point, idx) => (
                  <motion.li key={idx} {...rise(0.1 + idx * 0.06)} className="flex items-start gap-3.5">
                    <span className="mt-0.5 w-6 h-6 rounded-full bg-white text-[#000A0A] flex items-center justify-center shrink-0">
                      <Check size={13} strokeWidth={3} />
                    </span>
                    <span className="font-poppins font-light text-[14px] sm:text-[15px] text-white/85 leading-relaxed">{point}</span>
                  </motion.li>
                ))}
              </ul>
            </SpotlightCard>

            <SpotlightCard className="p-7 sm:p-10 bg-[#000A0A]/35" {...rise(0.1)}>
              <h3
                className="m-0 mb-7 text-white/80 uppercase"
                style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(20px, 1.8vw, 26px)", letterSpacing: "-0.01em" }}
              >
                We may <span className="font-syne">not</span> be a fit if:
              </h3>
              <ul className="m-0 p-0 list-none flex flex-col gap-4">
                {FIT_CRITERIA.notIdeal.map((point, idx) => (
                  <motion.li key={idx} {...rise(0.2 + idx * 0.06)} className="flex items-start gap-3.5">
                    <span className="mt-0.5 w-6 h-6 rounded-full border border-white/25 text-white/55 flex items-center justify-center shrink-0">
                      <X size={12} strokeWidth={2.5} />
                    </span>
                    <span className="font-poppins font-light text-[14px] sm:text-[15px] text-white/55 leading-relaxed">{point}</span>
                  </motion.li>
                ))}
              </ul>
            </SpotlightCard>
          </div>
        </section>

        {/* ============================== FAQ ============================== */}
        <section className={`${CONTAINER} py-16 sm:py-24 ${DIVIDER}`}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <SectionHeading
              intro="Everything you need to know about our strategy calls, production workflows, and turnaround times."
              className="lg:col-span-5 lg:sticky lg:top-32"
            >
              <RevealLine>Frequently</RevealLine>
              <RevealLine delay={0.1}>
                asked <span className="font-syne">questions</span>
              </RevealLine>
            </SectionHeading>

            <div className="lg:col-span-7 flex flex-col gap-3 sm:gap-4">
              {FAQS.map((faq, index) => {
                const isOpen = activeFaq === index;
                const panelId = `faq-panel-${index}`;
                return (
                  <motion.div
                    key={faq.question}
                    {...rise(index * 0.06)}
                    className={`rounded-2xl border backdrop-blur-sm overflow-hidden transition-colors duration-500 ${isOpen ? "border-white/30 bg-[#000A0A]/65" : "border-white/10 bg-[#000A0A]/45 hover:border-white/20"
                      }`}
                  >
                    <button
                      onClick={() => toggleFaq(index)}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      className="w-full p-5 sm:p-7 text-left flex items-center justify-between gap-5 cursor-pointer"
                    >
                      <span
                        className="text-white"
                        style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(16px, 1.3vw, 19px)", lineHeight: 1.35, letterSpacing: "-0.01em" }}
                      >
                        {faq.question}
                      </span>
                      <motion.span
                        animate={{ rotate: isOpen ? 45 : 0 }}
                        transition={{ duration: 0.4, ease: EASE }}
                        className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 transition-colors duration-300 ${isOpen ? "bg-white text-[#000A0A] border-white" : "border-white/20 text-white/70"
                          }`}
                      >
                        <Plus size={16} />
                      </motion.span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={panelId}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ height: { duration: 0.45, ease: EASE }, opacity: { duration: 0.3 } }}
                          className="overflow-hidden"
                        >
                          <p className="m-0 px-5 sm:px-7 pb-6 sm:pb-7 font-poppins font-light text-[14px] sm:text-[15px] text-white/70 leading-[1.75]">
                            {faq.answer}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ============================== DIRECT CONTACT ============================== */}
        <section className={`${CONTAINER} pt-16 sm:pt-24 pb-28 sm:pb-40 ${DIVIDER}`}>
          <SectionHeading
            intro="If you don't need a call right now, reach our desk directly below."
            className="mb-10 sm:mb-14"
          >
            <RevealLine>
              Direct studio <span className="font-syne">coordinates</span>
            </RevealLine>
          </SectionHeading>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <SpotlightCard tilt className="p-7 sm:p-10" {...rise(0)}>
              <div className="flex flex-col h-full gap-8">
                <div className="flex items-start justify-between gap-4">
                  <span className="w-12 h-12 rounded-full border border-white/20 bg-white/6 flex items-center justify-center text-white">
                    <Mail size={20} />
                  </span>
                  <span className="font-poppins text-[10px] font-semibold uppercase tracking-[0.2em] text-white/50">Direct email</span>
                </div>
                <div className="flex flex-col gap-2">
                  <p className="m-0 font-poppins text-[13px] text-white/55">Guaranteed response within 12 business hours.</p>
                  <a
                    href={`mailto:${SITE_CONFIG.email}`}
                    className="font-poppins text-white break-all hover:opacity-80 transition-opacity"
                    style={{ fontWeight: 500, fontSize: "clamp(20px, 2.2vw, 30px)", letterSpacing: "-0.02em" }}
                  >
                    {SITE_CONFIG.email}
                  </a>
                </div>
                <div className="mt-auto flex items-center gap-3">
                  <a
                    href={`mailto:${SITE_CONFIG.email}`}
                    className="group flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-full bg-white text-[#000A0A] font-poppins font-semibold text-[11px] uppercase tracking-[0.16em] transition-all duration-300 hover:bg-white/85"
                  >
                    Compose email
                    <ArrowUpRight size={14} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="relative w-12 h-12 rounded-full border border-white/25 text-white flex items-center justify-center transition-colors duration-300 hover:bg-white hover:text-[#000A0A] cursor-pointer"
                    title="Copy email to clipboard"
                    aria-label={copiedEmail ? "Email copied" : "Copy email"}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={copiedEmail ? "done" : "copy"}
                        initial={{ scale: 0.4, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.4, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="flex"
                      >
                        {copiedEmail ? <Check size={16} /> : <Copy size={16} />}
                      </motion.span>
                    </AnimatePresence>
                  </button>
                </div>
              </div>
            </SpotlightCard>

            <SpotlightCard tilt className="p-7 sm:p-10" {...rise(0.1)}>
              <div className="flex flex-col h-full gap-8">
                <div className="flex items-start justify-between gap-4">
                  <span className="w-12 h-12 rounded-full border border-white/20 bg-white/6 flex items-center justify-center text-white">
                    <MapPin size={20} />
                  </span>
                  <span className="font-poppins text-[10px] font-semibold uppercase tracking-[0.2em] text-white/50">Production HQ</span>
                </div>
                <div className="flex flex-col gap-2">
                  <p className="m-0 font-poppins text-[13px] text-white/55">Our core post-production studio.</p>
                  <p
                    className="m-0 font-poppins text-white"
                    style={{ fontWeight: 500, fontSize: "clamp(18px, 1.8vw, 24px)", lineHeight: 1.35, letterSpacing: "-0.01em" }}
                  >
                    {SITE_CONFIG.address}
                  </p>
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SITE_CONFIG.address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group mt-auto self-start inline-flex items-center gap-2 py-3.5 px-6 rounded-full border border-white/25 text-white font-poppins font-semibold text-[11px] uppercase tracking-[0.16em] transition-colors duration-300 hover:bg-white hover:text-[#000A0A] hover:border-white"
                >
                  Open in maps
                  <ArrowUpRight size={14} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              </div>
            </SpotlightCard>
          </div>
        </section>
      </div>
    </MotionConfig>
  );
}
