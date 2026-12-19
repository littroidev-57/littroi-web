import { useCallback, useEffect, useRef } from "react";

/**
 * Turns the end of the immersive story into two stops, one scroll gesture apart:
 *
 *   last chapter  ->  finale (THINK. CREATE. DOMINATE.)  ->  hero
 *
 * Reaching either stop glides the page to it. Input is then held until the stop is ready and the
 * gesture that got there has died down, so trackpad inertia never skips a screen. Scrolling up
 * steps back the same way. Without Lenis (reduced motion) the page simply scrolls.
 *
 * `readyAfter.finale` is how long, in ms, the finale needs before it accepts the next scroll.
 */
const FINALE_FROM = 0.745;
const HERO_FROM = 0.88;
const STOPS = { story: 0.695, finale: 0.79, hero: 0.98 };
const GLIDE_MS = { story: 900, finale: 900, hero: 1200 };
const QUIET_MS = 140;
const MAX_QUIET_WAIT_MS = 900;
const SWIPE_PX = 24;

const KEYS = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 };
const placeAt = (p) => (p >= HERO_FROM ? "hero" : p >= FINALE_FROM ? "finale" : "story");
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export function useStoryStops({ lenis, triggerRef, finaleReadyMs }) {
  const lenisRef = useRef(lenis);
  const state = useRef({ at: "story", busy: false, inputAt: 0, inputFor: 0, timer: 0 });

  const glide = useCallback(
    (to) => {
      const s = state.current;
      const trigger = triggerRef.current;
      if (!trigger || !lenisRef.current) return;
      s.at = to;
      s.busy = true;
      lenisRef.current.scrollTo(trigger.start + STOPS[to] * (trigger.end - trigger.start), {
        duration: GLIDE_MS[to] / 1000,
        easing: easeInOut,
        lock: true,
      });

      const ready = performance.now() + Math.max(GLIDE_MS[to], to === "finale" ? finaleReadyMs : 0);
      const release = () => {
        const now = performance.now();
        const settled = now - s.inputAt > QUIET_MS || now > ready + MAX_QUIET_WAIT_MS;
        if (now >= ready && settled) s.busy = false;
        else s.timer = setTimeout(release, 40);
      };
      clearTimeout(s.timer);
      s.timer = setTimeout(release, 40);
    },
    [triggerRef, finaleReadyMs]
  );

  useEffect(() => {
    lenisRef.current = lenis;
    if (!lenis) return undefined;
    const s = state.current;
    let touchY = null;
    let touchHeld = false;

    const block = (e) => {
      if (e.cancelable) e.preventDefault();
      e.stopImmediatePropagation();
    };
    const noteInput = (lastsMs) => {
      s.inputAt = performance.now();
      s.inputFor = lastsMs;
    };
    /** Takes the gesture over when it should move between stops; otherwise the page scrolls */
    const handle = (e, dir, strong) => {
      if (lenis.isStopped || !triggerRef.current?.isActive) return false;
      if (s.busy) {
        block(e);
        return true;
      }
      if (s.at === "story" || (s.at === "hero" && dir > 0)) return false;
      block(e);
      if (strong) glide(s.at === "hero" ? "finale" : dir > 0 ? "hero" : "story");
      return true;
    };

    const onWheel = (e) => {
      if (e.ctrlKey || !e.deltaY) return;
      noteInput(1600);
      handle(e, Math.sign(e.deltaY), Math.abs(e.deltaY) >= 4 || e.deltaMode !== 0);
    };
    const onTouchStart = (e) => {
      touchY = e.touches.length === 1 ? e.touches[0].clientY : null;
      touchHeld = false;
    };
    const onTouchMove = (e) => {
      if (touchY === null) return;
      noteInput(3000);
      const moved = touchY - e.touches[0].clientY;
      // One swipe is one step, however far the finger travels
      if (touchHeld) block(e);
      else if (moved && handle(e, Math.sign(moved), Math.abs(moved) >= SWIPE_PX)) {
        touchHeld = s.busy;
      }
    };
    const onKeyDown = (e) => {
      const onControl = e.target.closest?.("input, textarea, select, button, a, [contenteditable]");
      const dir = e.key === " " ? (e.shiftKey ? -1 : 1) : KEYS[e.key];
      if (!dir || onControl || e.metaKey || e.ctrlKey || e.altKey) return;
      noteInput(1600);
      handle(e, dir, true);
    };
    // A click may start a programmatic scroll (menu links, skip intro), which must not be caught
    const onClick = () => {
      s.inputFor = 0;
    };

    const active = { capture: true, passive: false };
    window.addEventListener("wheel", onWheel, active);
    window.addEventListener("touchstart", onTouchStart, { capture: true, passive: true });
    window.addEventListener("touchmove", onTouchMove, active);
    window.addEventListener("keydown", onKeyDown, active);
    window.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("wheel", onWheel, active);
      window.removeEventListener("touchstart", onTouchStart, true);
      window.removeEventListener("touchmove", onTouchMove, active);
      window.removeEventListener("keydown", onKeyDown, active);
      window.removeEventListener("click", onClick, true);
      clearTimeout(s.timer);
      s.busy = false;
      lenisRef.current = null;
    };
  }, [lenis, triggerRef, glide]);

  /** Call on every scroll update with the story progress */
  const onProgress = useCallback(
    (p) => {
      const s = state.current;
      if (s.busy) return;
      const userDriven = performance.now() - s.inputAt < s.inputFor;
      if (userDriven && s.at === "story" && p >= FINALE_FROM && p < HERO_FROM) glide("finale");
      else s.at = placeAt(p);
    },
    [glide]
  );

  /** Call when the page comes back up into the section: rest on the hero before going further */
  const onEnterBack = useCallback(() => {
    const s = state.current;
    if (!s.busy && performance.now() - s.inputAt < s.inputFor) glide("hero");
  }, [glide]);

  return { onProgress, onEnterBack };
}
