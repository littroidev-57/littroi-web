const UPLOAD = "/image/upload/";
// First path segment after /upload/ that is already a transformation, e.g. "f_auto,q_auto/" or "w_640,c_limit/"
const HAS_TRANSFORM = /^(?:f|q|w|h|c|g|e|t|ar|dpr|fl)_[^/]*\//;

/**
 * Asks Cloudinary for a compressed copy of an uploaded image instead of the original file:
 * the best format the browser supports (WebP/AVIF), automatic visually-lossless quality and,
 * when `maxWidth` is given, no wider than that (never upscaled). The originals are often
 * multi-megabyte PNGs; this serves the same picture at a tenth of the size or less.
 *
 * Anything that isn't a Cloudinary image upload (local assets, YouTube thumbnails, data URLs)
 * is returned unchanged, as is a Cloudinary URL that already carries a transformation.
 * Works the same for URLs from the static data files and from the API/admin panel.
 */
export function cldImage(url, maxWidth) {
  if (typeof url !== "string" || !url.includes("res.cloudinary.com")) return url;
  const at = url.indexOf(UPLOAD);
  if (at === -1) return url;
  const head = url.slice(0, at + UPLOAD.length);
  const rest = url.slice(at + UPLOAD.length);
  if (HAS_TRANSFORM.test(rest)) return url;
  const parts = ["f_auto", "q_auto"];
  if (maxWidth) parts.push(`w_${Math.round(maxWidth)}`, "c_limit");
  return `${head}${parts.join(",")}/${rest}`;
}

// Widths offered to the browser. Few on purpose: each one is a separate copy Cloudinary makes once.
const SRCSET_STEPS = [480, 800, 1200, 1600, 2000];

/**
 * A srcset of compressed copies up to `maxWidth`, so phones download a copy sized for their
 * screen instead of the desktop one. Pair it with `sizes` (how wide the image is shown); the
 * browser then picks the smallest copy that is still sharp for the screen's pixel density, and
 * desktop screens keep getting the `maxWidth` copy. undefined when cldImage would leave the URL
 * as it is (not a Cloudinary upload, or already transformed).
 */
export function cldSrcSet(url, maxWidth) {
  if (!maxWidth || cldImage(url, maxWidth) === url) return undefined;
  const widths = [...SRCSET_STEPS.filter((w) => w < maxWidth), maxWidth];
  return widths.map((w) => `${cldImage(url, w)} ${w}w`).join(", ");
}
