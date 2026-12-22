import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { useLenis } from "./smoothScrollStore";
import { prefetchPage } from "../../routes/pageImports";

/**
 * Teal curtain between pages.
 *
 * Clicking an internal link raises the curtain from the bottom; once it covers the screen the
 * route changes underneath, and when the new page has rendered (React Router waits for lazy
 * pages to load) the curtain carries on upward to reveal it, with the destination's name in the
 * middle. Back/forward and programmatic navigation skip the rise and only reveal.
 *
 * It also scrolls each new page to the top, while the curtain hides the jump.
 * With reduced motion there is no curtain, only the scroll reset.
 */

const EASE_IN_OUT = [0.76, 0, 0.24, 1];
const COVER_S = 0.55;
const REVEAL_S = 0.85;
const MAX_HOLD_MS = 4000; // never leave the curtain down longer than this

const LABELS = {
  "/": "Home",
  "/about-us": "About us",
  "/our-work": "Our work",
  "/case-studies": "Case studies",
  "/testimonials": "Testimonials",
  "/careers": "Careers",
  "/blog": "Blog",
  "/contact-us": "Contact us",
  "/legal-policies": "Legal",
};

function labelFor(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (LABELS[path]) return LABELS[path];
  if (path.startsWith("/blog/")) return "Blog";
  if (path.startsWith("/case-studies/")) return "Case study";
  return "Littroi";
}

const CURTAIN = {
  hidden: { clipPath: "inset(100% 0% 0% 0%)" },
  covered: { clipPath: "inset(0% 0% 0% 0%)" },
  revealed: { clipPath: "inset(0% 0% 100% 0%)" },
};

export function PageTransition() {
  const { pathname, search } = useLocation();
  const skipTopReset =
    pathname === "/our-work" &&
    Boolean(new URLSearchParams(search).get("type"));
  const navigate = useNavigate();
  const lenis = useLenis();
  const reduceMotion = useReducedMotion();

  // idle -> cover (rising) -> held (route changing) -> reveal (lifting) -> idle
  const [phase, setPhase] = useState("idle");
  const [label, setLabel] = useState("");
  const [fromCovered, setFromCovered] = useState(false);
  const targetRef = useRef(null);
  const phaseRef = useRef(phase); // read by the document click listener

  // The route changed: lift the curtain. Adjusting state during render, so it lands in the same
  // commit as the new page and the page is never seen uncovered at the old scroll position.
  const [shownPath, setShownPath] = useState(pathname);
  if (pathname !== shownPath) {
    setShownPath(pathname);
    if (!reduceMotion) {
      if (phase === "idle") {
        // Back/forward or a programmatic navigate(): start fully covered
        setFromCovered(true);
        setLabel(labelFor(pathname));
      }
      setPhase("reveal");
    }
  }

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // Scroll every new page to the top (hidden behind the curtain), unless /our-work?type=... targets #work
  useEffect(() => {
    if (skipTopReset) return;
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo(0, 0);
  }, [pathname, skipTopReset, lenis]);

  // Raise the curtain for internal link clicks, then navigate once the screen is covered
  useEffect(() => {
    if (reduceMotion) return undefined;
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname.startsWith("/studio-hq")) return;
      // Same page (only the query or hash changes): leave it to the page
      if (url.pathname === window.location.pathname) return;

      // React Router's <Link> skips its own navigation when the click is already prevented
      e.preventDefault();
      if (phaseRef.current !== "idle") return;
      // Fetch the page's code while the curtain rises, for links that were not hovered first
      prefetchPage(url.pathname);
      targetRef.current = url.pathname + url.search + url.hash;
      setFromCovered(false);
      setLabel(labelFor(url.pathname));
      setPhase("cover");
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [reduceMotion]);

  // Safety net: if the route never changes (e.g. it redirects back here), lift the curtain anyway
  useEffect(() => {
    if (phase !== "held") return undefined;
    const timer = setTimeout(() => setPhase("reveal"), MAX_HOLD_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  const onAnimationComplete = (definition) => {
    if (definition === "covered" && phase === "cover") {
      setPhase("held");
      navigate(targetRef.current);
    } else if (definition === "revealed") {
      setPhase("idle");
      setFromCovered(false);
    }
  };

  const target = phase === "reveal" ? "revealed" : "covered";

  if (phase === "idle") return null;

  return (
    <motion.div
      key="page-curtain"
      aria-hidden="true"
      variants={CURTAIN}
      initial={fromCovered ? "covered" : "hidden"}
      animate={target}
      transition={{ duration: target === "revealed" ? REVEAL_S : COVER_S, ease: EASE_IN_OUT, delay: target === "revealed" ? 0.12 : 0 }}
      onAnimationComplete={onAnimationComplete}
      className="fixed inset-0 z-[10000] flex items-center justify-center overflow-hidden pointer-events-none select-none"
      style={{ background: "radial-gradient(ellipse 87% 117% at 71% 0%, #00554B 0%, #00302B 37%, #000A0A 92%)" }}
    >
      <motion.span
        initial={fromCovered ? { y: "0%", opacity: 1 } : { y: "60%", opacity: 0 }}
        animate={target === "revealed" ? { y: "-60%", opacity: 0 } : { y: "0%", opacity: 1 }}
        transition={{ duration: target === "revealed" ? 0.6 : 0.5, ease: EASE_IN_OUT, delay: target === "revealed" ? 0.05 : 0.1 }}
        className="block px-6 text-center text-white uppercase"
        style={{
          fontFamily: "'Syne', 'Benzin', sans-serif",
          fontWeight: 500,
          fontSize: "clamp(40px, 7vw, 120px)",
          lineHeight: 1,
          letterSpacing: "-0.03em",
        }}
      >
        {label}
      </motion.span>
    </motion.div>
  );
}
