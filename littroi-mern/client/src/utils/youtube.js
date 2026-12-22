/**
 * Widescreen YouTube thumbnail URLs to try in order. The max-res WebP is the same 1280x720
 * picture as the max-res JPG at about half the size; the JPG and then the 480px hq version are
 * fallbacks for videos that lack a size (YouTube then answers with an error or a 120px
 * placeholder, which callers treat as "try the next one").
 */
export function youtubeThumbCandidates(id) {
  return [
    `https://i.ytimg.com/vi_webp/${id}/maxresdefault.webp`,
    `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
    `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
  ];
}

const MAXRES_JPG = /^https?:\/\/(?:img\.youtube\.com|i\.ytimg\.com)\/vi\/([\w-]{6,})\/maxresdefault\.jpg$/;

/**
 * A stored max-res JPG thumbnail URL as its max-res WebP twin (same picture, about half the
 * bytes). Other URLs come back unchanged. Callers keep their own onError fallback for videos
 * without a max-res thumbnail.
 */
export function youtubeWebp(url) {
  const m = typeof url === "string" ? url.match(MAXRES_JPG) : null;
  return m ? `https://i.ytimg.com/vi_webp/${m[1]}/maxresdefault.webp` : url;
}

/** True when a loaded thumbnail is YouTube's 120px "no such size" placeholder */
export const isYoutubePlaceholder = (img) => img.naturalWidth <= 120;
