import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Eye, ImageOff } from "lucide-react";
import { HEADING_FONT, formatViews, getPostSlug, getPostImage, getAuthorName, getInitials } from "../../utils/blogHelpers";
import { cldImage, cldSrcSet } from "../../utils/cloudinary";

// Shared components for the teal-themed blog list (/blog) and article (/blog/:slug) pages

/**
 * Image that fades in once loaded and shows a quiet placeholder if it is missing or fails.
 * Cloudinary images are served compressed and at most 1600px wide, with smaller copies for
 * phones; `sizes` says how wide the image is shown (default: the full screen width).
 */
export function BlogImage({ src, alt, className = "", sizes = "100vw", ...rest }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const [loadedSrc, setLoadedSrc] = useState(null);

  if (!src || failedSrc === src) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-[#00302B] to-[#000A0A] text-white/25">
        <ImageOff size={26} />
      </div>
    );
  }
  return (
    <img
      {...rest}
      src={cldImage(src, 1600)}
      srcSet={cldSrcSet(src, 1600)}
      sizes={sizes}
      alt={alt}
      onLoad={() => setLoadedSrc(src)}
      onError={() => setFailedSrc(src)}
      className={`transition-[opacity,transform] duration-700 ease-out ${loadedSrc === src ? "opacity-100" : "opacity-0"} ${className}`}
    />
  );
}

export function Pill({ children, className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-white/20 bg-[#000A0A]/55 backdrop-blur-md font-poppins text-[10px] font-semibold uppercase tracking-[0.16em] text-white ${className}`}
    >
      {children}
    </span>
  );
}

/** Article card used in the blog grid and in "related" lists */
export function BlogCard({ post, compact = false }) {
  const authorName = getAuthorName(post.author);

  return (
    <Link
      to={`/blog/${getPostSlug(post)}`}
      className="group flex flex-col h-full rounded-3xl p-4 sm:p-5 bg-[#000A0A]/55 border border-white/10 backdrop-blur-sm transition-all duration-500 hover:border-white/30 hover:-translate-y-1.5 hover:shadow-[0_30px_60px_-25px_rgba(0,0,0,0.9)] focus-visible:outline-none focus-visible:border-white/60"
    >
      <div className="relative aspect-16/10 overflow-hidden rounded-2xl bg-[#00302B]/60">
        <BlogImage
          src={getPostImage(post)}
          alt={post.title}
          loading="lazy"
          sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.06]"
        />
        <div className="absolute inset-0 bg-linear-to-t from-[#000A0A]/70 via-transparent to-transparent opacity-80 transition-opacity duration-500 group-hover:opacity-50" />
        <div className="absolute top-3 left-3">
          <Pill>{post.category || "Insight"}</Pill>
        </div>
        <div className="absolute bottom-3 right-3">
          <Pill className="tracking-normal normal-case font-medium">
            <Eye size={11} className="text-white/70" />
            {formatViews(post.views)}
          </Pill>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 pt-5 px-1 flex-1">
        <h3
          className={`m-0 text-white line-clamp-2 ${compact ? "text-[16px] sm:text-[17px]" : "text-[18px] sm:text-[21px]"}`}
          style={{ fontFamily: HEADING_FONT, fontWeight: 500, lineHeight: 1.25, letterSpacing: "-0.015em" }}
        >
          {post.title}
        </h3>
        {!compact && post.excerpt && (
          <p className="m-0 font-poppins font-light text-[13px] sm:text-sm text-white/60 leading-relaxed line-clamp-3">
            {post.excerpt}
          </p>
        )}
      </div>

      <div className="mt-5 pt-4 px-1 border-t border-white/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {!compact && (
            <span className="w-7 h-7 rounded-full bg-white/10 border border-white/20 flex items-center justify-center font-poppins font-semibold text-[10px] text-white shrink-0">
              {getInitials(authorName)}
            </span>
          )}
          <span className="font-poppins text-[11px] text-white/50 truncate">
            {post.date || "Recent"}
            <span className="mx-1.5 text-white/25">·</span>
            {post.readTime || "4 min read"}
          </span>
        </div>
        <span className="w-9 h-9 rounded-full border border-white/20 text-white flex items-center justify-center shrink-0 transition-all duration-500 group-hover:bg-white group-hover:text-[#000A0A] group-hover:border-white group-hover:rotate-45">
          <ArrowUpRight size={15} />
        </span>
      </div>
    </Link>
  );
}

export function BlogCardSkeleton() {
  return (
    <div className="rounded-3xl p-4 sm:p-5 bg-[#000A0A]/45 border border-white/10 animate-pulse">
      <div className="aspect-16/10 rounded-2xl bg-white/[0.06]" />
      <div className="pt-5 px-1 flex flex-col gap-2.5">
        <div className="h-5 w-full bg-white/12 rounded-md" />
        <div className="h-5 w-3/4 bg-white/12 rounded-md" />
        <div className="h-3 w-full bg-white/6 rounded mt-1" />
        <div className="h-3 w-4/5 bg-white/6 rounded" />
      </div>
      <div className="mt-5 pt-4 px-1 border-t border-white/10 flex items-center justify-between">
        <div className="h-3 w-32 bg-white/10 rounded" />
        <div className="w-9 h-9 rounded-full bg-white/6" />
      </div>
    </div>
  );
}
