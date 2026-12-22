import doorsDesktop from "../../assets/immersive/Group 1512.webp";
import doorsMobile from "../../assets/immersive/Group 1512-mobile.webp";

/**
 * The entrance doors image, picked once per page load: phones get a 1536px copy (139 KB instead
 * of 272 KB), exactly the pixels paintDoorHalf draws there (two 768px halves). The poster and
 * the 3D doors both read it from here, so they always paint from the same picture.
 *
 * Same width test as the preload script that vite.config.js puts in index.html: keep them equal,
 * or a phone downloads both copies.
 */
export const MOBILE_DOORS_MAX_WIDTH = 768;

export const entranceDoorsSrc =
  typeof window !== "undefined" && window.innerWidth < MOBILE_DOORS_MAX_WIDTH ? doorsMobile : doorsDesktop;
