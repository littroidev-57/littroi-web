import { createContext, useContext, useEffect, useSyncExternalStore } from "react";

/**
 * Shared state for the site-wide smooth scroll (see SmoothScrollProvider).
 *
 *   useLenis()            - the Lenis instance, or null when smooth scrolling is off
 *   useScrollHold(active) - pause page scrolling while `active` is true (released on unmount)
 */

export const SmoothScrollContext = createContext(null);

export function createScrollStore() {
  let lenis = null;
  let sync = () => {};
  const listeners = new Set();
  const holds = new Set();

  return {
    getLenis: () => lenis,
    setLenis(instance) {
      lenis = instance;
      listeners.forEach((notify) => notify());
    },
    subscribe(notify) {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    /** The provider registers how to re-check whether scrolling should be paused */
    setSync(fn) {
      sync = fn;
    },
    isHeld: () => holds.size > 0,
    hold() {
      const token = Symbol("scroll-hold");
      holds.add(token);
      sync();
      return () => {
        holds.delete(token);
        sync();
      };
    },
  };
}

const noSubscribe = () => () => {};
const noLenis = () => null;

export function useLenis() {
  const store = useContext(SmoothScrollContext);
  return useSyncExternalStore(store ? store.subscribe : noSubscribe, store ? store.getLenis : noLenis);
}

export function useScrollHold(active) {
  const store = useContext(SmoothScrollContext);
  useEffect(() => {
    if (!active || !store) return undefined;
    return store.hold();
  }, [active, store]);
}
