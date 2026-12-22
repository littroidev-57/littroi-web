/**
 * One import per lazily loaded public page, shared by the router (React.lazy in App.jsx) and the
 * site links (prefetchPage on hover, focus or touch). A page's code then usually finishes
 * downloading before the click lands, so navigating skips the loading skeleton.
 */
export const pageImports = {
  "/about-us": () => import("../pages/About"),
  "/our-work": () => import("../pages/OurWork"),
  "/case-studies": () => import("../pages/CaseStudies"),
  "/testimonials": () => import("../pages/Testimonials"),
  "/careers": () => import("../pages/Careers"),
  "/blog": () => import("../pages/Blog"),
  "/contact-us": () => import("../pages/Contact"),
  "/legal-policies": () => import("../pages/LegalPolicies"),
};

const started = new Set();

/** Start downloading a page's code (once). Unknown paths and failures are ignored. */
export function prefetchPage(path) {
  const load = pageImports[path];
  if (!load || started.has(path)) return;
  started.add(path);
  load().catch(() => started.delete(path));
}

/** Props for a link to `path`: prefetch on mouse hover, keyboard focus or the start of a tap */
export const prefetchHandlers = (path) => {
  const go = () => prefetchPage(path);
  return { onMouseEnter: go, onFocus: go, onTouchStart: go };
};
