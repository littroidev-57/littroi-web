import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import { Search, ArrowUpRight, ChevronDown, Eye, Clock, X, BookOpen, Flame } from "lucide-react";
import { SEO } from "../utils/seo";
import { buildBreadcrumbSchema } from "../utils/structuredData";
import { blogAPI } from "../services/api";
import { blogPosts as fallbackBlogs } from "../data/blogPosts";
import { BlogImage, BlogCard, BlogCardSkeleton, Pill } from "../components/blog/blogShared";
import { RevealLine } from "../components/animations/EditorialText";
import { EASE, HEADING_FONT, formatViews, getPostSlug, getPostImage, getAuthorName, getInitials } from "../utils/blogHelpers";
import { PondRipple } from "../components/animations/PondRipple";

const CONTAINER =
  "max-w-[1400px] 3xl:max-w-[1720px] 4xl:max-w-[2160px] w-full mx-auto px-5 sm:px-10 lg:px-16 4xl:px-20";

const MARQUEE_WORDS = [
  "GROW FAST",
  "RETENTION ENGINEERING",
  "CREATIVE FREEDOM",
  "DATA-BACKED STRATEGY",
  "ALGORITHM DECODED",
  "HIGH-VELOCITY CREATIVE",
  "PERFORMANCE MARKETING",
  "BAREILLY TO THE WORLD",
];

const SORT_OPTIONS = [
  { value: "date-desc", label: "Latest" },
  { value: "views-desc", label: "Most read" },
  { value: "date-asc", label: "Oldest" },
  { value: "title-asc", label: "A–Z" },
];

/** Slow strip of topic words between the hero and the articles */
function TopicMarquee() {
  // Two identical halves, each wider than the screen, so the -50% loop is seamless
  const half = [...MARQUEE_WORDS, ...MARQUEE_WORDS];
  return (
    <div className="bl-marquee relative border-y border-white/10 py-4 sm:py-5 overflow-hidden whitespace-nowrap select-none" aria-hidden="true">
      <div className="flex w-max animate-marquee" style={{ "--marquee-speed": "60s" }}>
        {[0, 1].map((copy) => (
          <div key={copy} className="flex items-center shrink-0">
            {half.map((word, i) => (
              <span key={`${copy}-${i}`} className="flex items-center">
                <span
                  className={`px-6 sm:px-9 uppercase ${i % 2 ? "font-syne text-white/35" : "text-white/70"}`}
                  style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(15px, 1.5vw, 22px)", letterSpacing: "0.02em" }}
                >
                  {word}
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-white/35 shrink-0" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function FeaturedPost({ post }) {
  const authorName = getAuthorName(post.author);
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.9, ease: EASE }}
    >
      <Link
        to={`/blog/${getPostSlug(post)}`}
        className="group relative grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center p-4 sm:p-6 rounded-[32px] bg-[#000A0A]/55 border border-white/10 backdrop-blur-sm transition-all duration-500 hover:border-white/30 hover:shadow-[0_40px_90px_-30px_rgba(0,0,0,0.9)] focus-visible:outline-none focus-visible:border-white/60"
      >
        <div className="relative lg:col-span-7 aspect-16/10 overflow-hidden rounded-3xl bg-[#00302B]/60">
          <BlogImage
            src={getPostImage(post)}
            alt={post.title}
            fetchPriority="high"
            sizes="(min-width: 1024px) 60vw, 100vw"
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.05]"
          />
          <div className="absolute inset-0 bg-linear-to-t from-[#000A0A]/70 via-transparent to-transparent opacity-80 transition-opacity duration-500 group-hover:opacity-50" />
          <div className="absolute top-4 left-4">
            <Pill>
              <Flame size={12} />
              Featured
            </Pill>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-5 sm:gap-6 px-2 sm:px-2 lg:pr-6 pb-2 lg:pb-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full border border-white/25 bg-white/6 font-poppins text-[10px] font-semibold uppercase tracking-[0.16em] text-white">
              {post.category || "Strategy"}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-white/10 font-poppins text-[11px] text-white/65">
              <Eye size={12} /> {formatViews(post.views)} reads
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-white/10 font-poppins text-[11px] text-white/65">
              <Clock size={12} /> {post.readTime || "4 min read"}
            </span>
          </div>

          <h2
            className="m-0 text-white text-pretty"
            style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(24px, 2.6vw, 40px)", lineHeight: 1.12, letterSpacing: "-0.02em" }}
          >
            {post.title}
          </h2>

          {post.excerpt && (
            <p className="m-0 font-poppins font-light text-[14px] sm:text-[16px] text-white/65 leading-[1.7] line-clamp-3">
              {post.excerpt}
            </p>
          )}

          <div className="pt-5 border-t border-white/10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-full bg-white text-[#000A0A] flex items-center justify-center font-poppins font-semibold text-xs shrink-0">
                {getInitials(authorName)}
              </span>
              <div className="flex flex-col min-w-0">
                <span className="font-poppins text-sm font-medium text-white truncate">{authorName}</span>
                <span className="font-poppins text-[11px] text-white/50">{post.date || "Recent"}</span>
              </div>
            </div>
            <span className="inline-flex items-center gap-2 pl-5 pr-2 py-2 rounded-full border border-white/25 font-poppins text-[11px] font-semibold uppercase tracking-[0.16em] text-white transition-all duration-500 group-hover:bg-white group-hover:text-[#000A0A] group-hover:border-white shrink-0">
              Read
              <span className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center transition-transform duration-500 group-hover:rotate-45 group-hover:bg-[#000A0A]/10">
                <ArrowUpRight size={14} />
              </span>
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export function Blog() {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("date-desc"); // 'date-desc' | 'views-desc' | 'date-asc' | 'title-asc'
  const [posts, setPosts] = useState(fallbackBlogs);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadPosts = async () => {
      try {
        const data = await blogAPI.getAll();
        if (data && data.length) {
          setPosts(data);
        }
      } catch (e) {
        console.warn("Failed to load blog posts:", e);
      } finally {
        setIsLoading(false);
      }
    };
    loadPosts();
  }, []);

  // Only categories that exist in the loaded posts
  const categories = useMemo(() => {
    const list = [{ key: "all", label: "All" }];
    const seen = new Set();
    posts.forEach((p) => {
      const rawCat = (p.category || "").trim();
      if (!rawCat) return;
      const lower = rawCat.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        list.push({ key: lower, label: rawCat });
      }
    });
    return list;
  }, [posts]);

  // Fall back to "all" if the selected category is no longer present in the loaded posts
  const activeCategory = categories.some((c) => c.key === selectedCategory) ? selectedCategory : "all";

  // Filter & Sort Posts
  const filteredAndSortedPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const result = posts.filter((p) => {
      const postCat = (p.category || "").trim().toLowerCase();
      const matchCat = activeCategory === "all" || postCat === activeCategory;
      const matchSearch =
        !q ||
        p.title?.toLowerCase().includes(q) ||
        p.excerpt?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q) ||
        (Array.isArray(p.tags) && p.tags.some((t) => t.toLowerCase().includes(q)));
      return matchCat && matchSearch;
    });

    if (sortBy === "date-desc") {
      result.sort((a, b) => new Date(b.createdAt || b.date || 0) - new Date(a.createdAt || a.date || 0));
    } else if (sortBy === "views-desc") {
      result.sort((a, b) => (Number(b.views) || 0) - (Number(a.views) || 0));
    } else if (sortBy === "date-asc") {
      result.sort((a, b) => new Date(a.createdAt || a.date || 0) - new Date(b.createdAt || b.date || 0));
    } else if (sortBy === "title-asc") {
      result.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
    }

    return result;
  }, [posts, activeCategory, searchQuery, sortBy]);

  const featuredPost = filteredAndSortedPosts[0] || null;
  const standardPosts = filteredAndSortedPosts.slice(1);
  const isFiltering = Boolean(searchQuery.trim()) || activeCategory !== "all";

  const resetFilters = () => {
    setSelectedCategory("all");
    setSearchQuery("");
  };

  return (
    <MotionConfig reducedMotion="user">
      <SEO
        title="Blog & Insights"
        description="Straight talk on SEO, branding, content & performance marketing — no fluff, no gatekeeping. Just what actually works."
        canonical="/blog"
        structuredData={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
        ])}
      />

      <style>{`
        .bl-marquee {
          -webkit-mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
          mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
        }
        @media (prefers-reduced-motion: reduce) {
          .bl-marquee .animate-marquee { animation: none; }
        }
      `}</style>

      <div aria-hidden="true" className="home-teal-bg" />
      <PondRipple />

      <div className="home-editorial relative text-white min-h-screen select-none overflow-x-clip">
        {/* ============================== HERO ============================== */}
        <section className={`${CONTAINER} pt-36 sm:pt-44 pb-12 sm:pb-16`}>


          <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-8 sm:gap-12">
            <motion.h1
              initial="hidden"
              animate="show"
              className="m-0 text-white uppercase xl:shrink-0"
              style={{
                fontFamily: HEADING_FONT,
                fontSize: "clamp(44px, 6.4vw, 100px)",
                fontWeight: 500,
                lineHeight: 0.95,
                letterSpacing: "-0.03em",
              }}
            >
              <RevealLine delay={0.15}>Ideas that</RevealLine>
              <RevealLine delay={0.27}>
                <span className="font-syne">move</span> markets.
              </RevealLine>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.4, ease: EASE }}
              className="m-0 max-w-[560px] xl:max-w-[460px] font-poppins font-light text-white/70 text-[15px] sm:text-[17px] leading-[1.7] text-pretty"
            >
              Straight talk on <span className="font-medium text-white">SEO, video retention, creative strategy &amp; performance marketing</span>{" "}
              — zero fluff, zero gatekeeping. Just what delivers outsized ROI.
            </motion.p>
          </div>
        </section>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.55 }}>
          <TopicMarquee />
        </motion.div>

        {/* ============================== ARTICLES ============================== */}
        <section className={`${CONTAINER} pt-10 sm:pt-14 pb-28 sm:pb-40`}>
          {/* Filter, search and sort */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6, ease: EASE }}
            className="flex flex-col lg:flex-row lg:items-start justify-between gap-5 lg:gap-10 mb-8 sm:mb-10"
          >
            <div role="tablist" aria-label="Article categories" className="flex items-center gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible -mx-5 px-5 sm:mx-0 sm:px-0 pb-1 sm:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {categories.map((cat) => {
                const isActive = activeCategory === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedCategory(cat.key)}
                    className={`relative shrink-0 whitespace-nowrap px-4 sm:px-5 py-2.5 rounded-full border font-poppins text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors duration-300 cursor-pointer ${isActive
                      ? "border-white text-[#000A0A]"
                      : "border-white/15 bg-[#000A0A]/30 text-white/70 hover:text-white hover:border-white/40"
                      }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="bl-tab-pill"
                        className="absolute -inset-px rounded-full bg-white"
                        transition={{ type: "spring", stiffness: 420, damping: 36 }}
                      />
                    )}
                    <span className="relative">{cat.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto shrink-0">
              <div className="relative w-full sm:w-72">
                <Search size={15} className="absolute z-10 left-4 top-1/2 -translate-y-1/2 text-white/55 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search articles & topics…"
                  aria-label="Search articles"
                  className="w-full pl-10 pr-10 py-3 rounded-full bg-[#000A0A]/40 border border-white/15 backdrop-blur-sm text-white font-poppins text-[13px] placeholder:text-white/40 outline-none transition-all duration-300 hover:border-white/30 focus:border-white/70 [&::-webkit-search-cancel-button]:hidden"
                />
                <AnimatePresence>
                  {searchQuery && (
                    <motion.button
                      type="button"
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.6 }}
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-white/60 hover:text-[#000A0A] hover:bg-white transition-colors cursor-pointer"
                      aria-label="Clear search"
                    >
                      <X size={13} />
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>

              <label className="relative flex items-center justify-between sm:justify-start gap-3 pl-4 pr-2 py-1 rounded-full border border-white/15 bg-[#000A0A]/40 backdrop-blur-sm font-poppins text-[10px] font-semibold uppercase tracking-[0.2em] text-white/50 hover:border-white/30 transition-colors">
                Sort
                <span className="relative">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="appearance-none bg-transparent text-white font-poppins text-[12px] font-medium normal-case tracking-normal pl-2 pr-7 py-2 cursor-pointer outline-none"
                  >
                    {SORT_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value} className="bg-[#00302B] text-white">
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-white/60 pointer-events-none" />
                </span>
              </label>
            </div>
          </motion.div>

          {/* Result count while filtering */}
          <AnimatePresence initial={false}>
            {isFiltering && !isLoading && (
              <motion.div
                key="summary"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.35, ease: EASE }}
                className="overflow-hidden"
              >
                <div className="flex items-center justify-between pb-6 font-poppins text-[12px] text-white/55">
                  <span>
                    Showing <span className="text-white font-medium">{filteredAndSortedPosts.length}</span> article
                    {filteredAndSortedPosts.length === 1 ? "" : "s"}
                  </span>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-white border-b border-white/30 hover:border-white transition-colors cursor-pointer"
                  >
                    Reset filters
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {isLoading ? (
            <div className="flex flex-col gap-8 sm:gap-10">
              <div className="rounded-[32px] p-4 sm:p-6 bg-[#000A0A]/45 border border-white/10 animate-pulse grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 aspect-16/10 rounded-3xl bg-white/[0.06]" />
                <div className="lg:col-span-5 flex flex-col gap-4">
                  <div className="h-5 w-40 rounded-full bg-white/10" />
                  <div className="h-9 w-full rounded-xl bg-white/12" />
                  <div className="h-9 w-3/4 rounded-xl bg-white/12" />
                  <div className="h-3.5 w-full rounded bg-white/6" />
                  <div className="h-3.5 w-5/6 rounded bg-white/6" />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                {[0, 1, 2].map((i) => (
                  <BlogCardSkeleton key={i} />
                ))}
              </div>
            </div>
          ) : filteredAndSortedPosts.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="text-center py-20 px-6 rounded-3xl border border-dashed border-white/20 bg-[#000A0A]/30 flex flex-col items-center gap-4"
            >
              <div className="w-14 h-14 rounded-full bg-white/6 border border-white/15 flex items-center justify-center text-white/70">
                <BookOpen size={22} />
              </div>
              <h3 className="m-0 text-white text-xl" style={{ fontFamily: HEADING_FONT, fontWeight: 500 }}>
                No articles match your search
              </h3>
              <p className="m-0 font-poppins font-light text-sm text-white/55 max-w-sm">
                Try different keywords like “video”, “retention”, “SaaS” or “SEO”.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-2 px-7 py-3 rounded-full bg-white text-[#000A0A] font-poppins font-semibold text-[11px] uppercase tracking-[0.18em] transition-all duration-300 hover:bg-white/85 hover:scale-105 cursor-pointer"
              >
                Reset filters
              </button>
            </motion.div>
          ) : (
            <div className="flex flex-col gap-8 sm:gap-10">
              <AnimatePresence mode="wait" initial={false}>
                {featuredPost && <FeaturedPost key={getPostSlug(featuredPost)} post={featuredPost} />}
              </AnimatePresence>

              {standardPosts.length > 0 && (
                <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                  <AnimatePresence mode="popLayout">
                    {standardPosts.map((post, idx) => (
                      <motion.div
                        key={post.id || post._id || getPostSlug(post)}
                        layout
                        initial={{ opacity: 0, y: 36 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: "-40px" }}
                        exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.25 } }}
                        transition={{ duration: 0.8, delay: (idx % 3) * 0.08, ease: EASE }}
                        className="h-full"
                      >
                        <BlogCard post={post} />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </motion.div>
              )}
            </div>
          )}
        </section>
      </div>
    </MotionConfig>
  );
}
