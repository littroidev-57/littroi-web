// Shared constants and helpers for the blog list (/blog) and article (/blog/:slug) pages

export const EASE = [0.16, 1, 0.3, 1];
export const HEADING_FONT = "'Syne', 'Benzin', sans-serif";

export function formatViews(num) {
  if (num === null || num === undefined) return "1.2K";
  const n = Number(num);
  if (isNaN(n)) return "1.2K";
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "K";
  return n.toLocaleString();
}

export const getPostSlug = (post) => post.slug || post.id || post._id;
export const getPostImage = (post) => post.featuredImage || post.coverImage;

export const getAuthorName = (author) =>
  (typeof author === "object" ? author?.name : author) || "Vishal Singh Mahar";

export const getInitials = (name) =>
  (name || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase() || "L";
