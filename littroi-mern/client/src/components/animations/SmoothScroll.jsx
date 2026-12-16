import React, { useEffect, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
// Locks the page while Lenis is stopped, and lets wheel scrolling pass over iframes mid-scroll
import "lenis/dist/lenis.css";
import { SmoothScrollContext, createScrollStore } from "./smoothScrollStore";

gsap.registerPlugin(ScrollTrigger);

/**
 * One Lenis smooth-scroll instance for the whole site, created by the layout.
 *
 * - Driven by GSAP's ticker so ScrollTrigger pins and scrubs stay in step with it.
 * - Pauses while a popup locks the page (popups set `overflow: hidden` on <body>) or while a
 *   component holds it (useScrollHold). A paused Lenis swallows wheel and touch scrolling of the
 *   page, while scrollable areas inside a popup keep scrolling natively (`allowNestedScroll`).
 * - Off entirely for people who prefer reduced motion: the page scrolls natively.
 *
 * Read it with useLenis() / useScrollHold() from ./smoothScrollStore.
 */

const bodyLocked = () =>
  document.body.style.overflow === "hidden" || document.documentElement.style.overflow === "hidden";

export function SmoothScrollProvider({ children }) {
  const [store] = useState(createScrollStore);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const instance = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      touchMultiplier: 1.4,
      allowNestedScroll: true,
    });
    instance.on("scroll", ScrollTrigger.update);

    const tick = (time) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    let paused = false;
    const sync = () => {
      const shouldPause = store.isHeld() || bodyLocked();
      if (shouldPause === paused) return;
      paused = shouldPause;
      if (paused) instance.stop();
      else instance.start();
    };
    store.setSync(sync);

    const observer = new MutationObserver(sync);
    observer.observe(document.body, { attributes: true, attributeFilter: ["style"] });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });
    sync();

    store.setLenis(instance);
    return () => {
      observer.disconnect();
      store.setSync(() => {});
      store.setLenis(null);
      gsap.ticker.remove(tick);
      instance.destroy();
    };
  }, [store]);

  return <SmoothScrollContext.Provider value={store}>{children}</SmoothScrollContext.Provider>;
}
