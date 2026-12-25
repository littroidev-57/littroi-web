import React, { useState, useEffect, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { motion, AnimatePresence, MotionConfig, useScroll, useSpring } from "framer-motion";
import { ArrowLeft, Calendar, Clock, Share2, Check, Eye, ChevronUp, ArrowUpRight, Hash } from "lucide-react";
import { SEO } from "../utils/seo";
import { buildBlogPostingSchema, buildBreadcrumbSchema, toIsoDate } from "../utils/structuredData";
import { SITE_CONFIG } from "../utils/constants";
import { blogAPI } from "../services/api";
import { autoFormatTextToHtml } from "../utils/blogFormatter";
import { BlogImage, BlogCard } from "../components/blog/blogShared";
import { RevealLine } from "../components/animations/EditorialText";
import { EASE, HEADING_FONT, formatViews, getAuthorName, getInitials, getPostImage } from "../utils/blogHelpers";
import { PondRipple } from "../components/animations/PondRipple";
import { ArticleSkeleton } from "../components/skeletons/PageSkeletons";

const WIDE = "max-w-6xl 3xl:max-w-7xl mx-auto px-5 sm:px-10 lg:px-12";
const NARROW = "max-w-3xl 3xl:max-w-4xl mx-auto px-5 sm:px-10";

/** Teal background + editorial fonts, shared by the article, its loading state and the not-found state */
function ArticleShell({ children }) {
  return (
    <>
      <div aria-hidden="true" className="home-teal-bg" />
      <PondRipple />
      <div className="home-editorial relative text-white min-h-screen overflow-x-clip">{children}</div>
    </>
  );
}

export function BlogPost() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [relatedPosts, setRelatedPosts] = useState([]);
  const [copied, setCopied] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  // Reading progress bar along the top edge
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 100, damping: 30, restDelta: 0.001 });

  const formattedContent = useMemo(() => autoFormatTextToHtml(post?.content || ""), [post?.content]);

  useEffect(() => {
    const handleScroll = () => setShowBackToTop(window.scrollY > 450);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchPost = async () => {
      setLoading(true);
      try {
        const [found, allPosts] = await Promise.all([
          blogAPI.getBySlug(slug),
          blogAPI.getAll({ summary: "true" })
        ]);
        if (!isMounted) return;
        setPost(found || null);
        if (allPosts && allPosts.length) {
          setRelatedPosts(allPosts.filter((p) => (p.slug || p.id) !== slug).slice(0, 3));
        }
      } catch (err) {
        console.error("Failed to load blog post:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchPost();
    window.scrollTo({ top: 0, behavior: "smooth" });
    return () => {
      isMounted = false;
    };
  }, [slug]);

  // Session-guarded view increment
  useEffect(() => {
    if (!slug) return;
    const sessionKey = `viewed_blog_${slug}`;
    if (!sessionStorage.getItem(sessionKey)) {
      sessionStorage.setItem(sessionKey, "1");
      blogAPI.recordView(slug).then((newViews) => {
        if (newViews !== null && newViews !== undefined) {
          setPost((prev) => (prev ? { ...prev, views: newViews } : prev));
        }
      });
    }
  }, [slug]);

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  if (loading)
    return (
      <ArticleShell>
        <ArticleSkeleton />
      </ArticleShell>
    );

  if (!post) {
    return (
      <ArticleShell>
        <SEO title="Article Not Found" noindex={true} />
        <div className="min-h-screen flex items-center justify-center pt-28 pb-20 px-5 text-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE }}
            className="max-w-md w-full flex flex-col items-center gap-5 p-8 sm:p-10 rounded-3xl bg-[#000A0A]/55 border border-white/12 backdrop-blur-sm"
          >
            <h1 className="m-0 text-white uppercase text-3xl" style={{ fontFamily: HEADING_FONT, fontWeight: 500, letterSpacing: "-0.02em" }}>
              Article <span className="font-syne">not found</span>
            </h1>
            <p className="m-0 font-poppins font-light text-sm text-white/65 leading-relaxed">
              The article you’re looking for may have been updated or moved.
            </p>
            <Link
              to="/blog"
              className="mt-2 inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white text-[#000A0A] font-poppins font-semibold text-[11px] uppercase tracking-[0.18em] transition-all duration-300 hover:bg-white/85 hover:scale-105"
            >
              <ArrowLeft size={14} /> Back to all insights
            </Link>
          </motion.div>
        </div>
      </ArticleShell>
    );
  }

  const authorName = getAuthorName(post.author);
  const coverImg = getPostImage(post);
  const tagsList = Array.isArray(post.tags)
    ? post.tags
    : post.tags
      ? post.tags.split(",").map((t) => t.trim()).filter(Boolean)
      : ["Strategy", "Video", "Retention"];
  const dateLabel = post.date || new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  const postSlug = post.slug || post.id;
  const publishedTime = toIsoDate(post.publishedAt || post.createdAt || post.date);
  const modifiedTime = toIsoDate(post.updatedAt || post.publishedAt || post.createdAt || post.date);
  const structuredData = [
    buildBlogPostingSchema(post),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Blog", path: "/blog" },
      { name: post.title, path: `/blog/${postSlug}` },
    ]),
  ];

  return (
    <MotionConfig reducedMotion="user">
      <SEO
        title={`${post.title} | Littroi`}
        description={post.excerpt}
        ogImage={coverImg}
        ogImageAlt={post.title}
        canonical={`/blog/${postSlug}`}
        ogType="article"
        article={{
          publishedTime,
          modifiedTime,
          author: authorName,
          section: post.category,
          tags: tagsList,
        }}
        structuredData={structuredData}
      />

      {/* Reading progress */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX }}
        className="fixed top-0 left-0 right-0 h-[3px] bg-white origin-left z-[100] shadow-[0_0_12px_rgba(255,255,255,0.6)]"
      />

      <ArticleShell>
        <article className="pt-32 sm:pt-40 pb-28 sm:pb-36">
          {/* ============================== HEADER ============================== */}
          <header className={WIDE}>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: EASE }}
              className="flex items-center justify-between gap-4 mb-10 sm:mb-14"
            >
              <Link
                to="/blog"
                className="group inline-flex items-center gap-3 font-poppins text-[11px] font-medium uppercase tracking-[0.24em] text-white/65 hover:text-white transition-colors"
              >
                <span className="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center transition-all duration-300 group-hover:bg-white group-hover:text-[#000A0A] group-hover:border-white">
                  <ArrowLeft size={15} className="transition-transform duration-300 group-hover:-translate-x-0.5" />
                </span>
                All insights
              </Link>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/20 bg-[#000A0A]/30 font-poppins text-[11px] font-medium uppercase tracking-[0.16em] text-white/80 hover:text-white hover:border-white/50 transition-colors cursor-pointer"
                title="Copy article link"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={copied ? "copied" : "share"}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="inline-flex items-center gap-2"
                  >
                    {copied ? <Check size={13} /> : <Share2 size={13} />}
                    {copied ? "Link copied" : "Share"}
                  </motion.span>
                </AnimatePresence>
              </button>
            </motion.div>

            <div className="max-w-5xl">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
                className="flex flex-wrap items-center gap-2 mb-6 sm:mb-8"
              >
                <span className="px-3.5 py-1 rounded-full border border-white/30 bg-white/8 font-poppins text-[10px] font-semibold uppercase tracking-[0.18em] text-white">
                  {post.category || "Strategy"}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-white/12 font-poppins text-[11px] text-white/65">
                  <Eye size={12} />
                  <span>
                    <span className="text-white font-medium">{formatViews(post.views)}</span> readers
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-white/12 font-poppins text-[11px] text-white/65">
                  <Clock size={12} /> {post.readTime || "4 min read"}
                </span>
              </motion.div>

              <motion.h1
                initial="hidden"
                animate="show"
                className="m-0 text-white text-balance"
                style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(32px, 4.8vw, 68px)", lineHeight: 1.06, letterSpacing: "-0.03em" }}
              >
                <RevealLine delay={0.18}>{post.title}</RevealLine>
              </motion.h1>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.45, ease: EASE }}
                className="mt-8 sm:mt-10 flex flex-wrap items-center gap-x-8 gap-y-4"
              >
                <div className="flex items-center gap-3.5">
                  <span className="w-11 h-11 rounded-full bg-white text-[#000A0A] flex items-center justify-center font-poppins font-semibold text-xs shrink-0">
                    {getInitials(authorName)}
                  </span>
                  <span className="flex flex-col">
                    <span className="font-poppins text-[10px] font-medium uppercase tracking-[0.22em] text-white/45">Written by</span>
                    <span className="font-poppins text-sm sm:text-[15px] font-medium text-white">{authorName}</span>
                  </span>
                </div>
                <span className="hidden sm:block w-px h-9 bg-white/15" />
                <span className="inline-flex items-center gap-2 font-poppins text-[13px] text-white/65">
                  <Calendar size={14} className="text-white/60" />
                  {dateLabel}
                </span>
              </motion.div>
            </div>
          </header>

          {/* ============================== COVER ============================== */}
          <div className={`${WIDE} mt-12 sm:mt-16`}>
            <motion.div
              initial={{ clipPath: "inset(10% 6% 10% 6% round 28px)", opacity: 0 }}
              animate={{ clipPath: "inset(0% 0% 0% 0% round 28px)", opacity: 1 }}
              transition={{ duration: 1.3, delay: 0.35, ease: EASE }}
              className="relative aspect-video rounded-[28px] overflow-hidden bg-[#00302B]/60 border border-white/10 shadow-[0_50px_100px_-40px_rgba(0,0,0,0.9)]"
            >
              <motion.div
                initial={{ scale: 1.14 }}
                animate={{ scale: 1 }}
                transition={{ duration: 1.8, delay: 0.35, ease: EASE }}
                className="absolute inset-0"
              >
                <BlogImage src={coverImg} alt={post.title} fetchPriority="high" className="absolute inset-0 w-full h-full object-cover" />
              </motion.div>
            </motion.div>
          </div>

          {/* ============================== BODY ============================== */}
          <div className={`${NARROW} mt-14 sm:mt-20`}>
            {post.excerpt && (
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.8, ease: EASE }}
                className="m-0 mb-10 sm:mb-14 pl-5 sm:pl-7 border-l-2 border-white/60 font-poppins font-light text-[18px] sm:text-[22px] leading-[1.6] text-white/90 text-pretty"
              >
                {post.excerpt}
              </motion.p>
            )}

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.5, ease: EASE }}
              className="article-body blog-rich-content max-w-none select-text"
              dangerouslySetInnerHTML={{ __html: formattedContent }}
            />

            {tagsList.length > 0 && (
              <div className="mt-12 pt-8 border-t border-white/10 flex flex-wrap items-center gap-2">
                {tagsList.map((tag, tIdx) => (
                  <motion.span
                    key={`${tag}-${tIdx}`}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: tIdx * 0.05, ease: EASE }}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-white/15 font-poppins text-[12px] text-white/70 hover:text-white hover:border-white/40 transition-colors"
                  >
                    <Hash size={11} className="text-white/45" />
                    {tag}
                  </motion.span>
                ))}
              </div>
            )}
          </div>

          {/* ============================== CTA ============================== */}
          <div className={`${WIDE} mt-20 sm:mt-28`}>
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.9, ease: EASE }}
              className="relative overflow-hidden rounded-3xl border border-white/12 px-6 py-14 sm:p-16 text-center shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]"
              style={{ background: "linear-gradient(210deg, #00554B 0%, #00302B 45%, #000A0A 100%)" }}
            >
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-white/[0.04] rounded-full blur-3xl pointer-events-none" />
              <motion.h2
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: "-60px" }}
                className="relative m-0 mx-auto max-w-3xl text-white uppercase text-balance"
                style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(28px, 4vw, 56px)", lineHeight: 1.02, letterSpacing: "-0.03em" }}
              >
                <RevealLine delay={0.1}>Ready to transform</RevealLine>
                <RevealLine delay={0.22}>
                  your <span className="font-syne">content strategy?</span>
                </RevealLine>
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, delay: 0.35, ease: EASE }}
                className="relative m-0 mx-auto mt-6 max-w-lg font-poppins font-light text-white/70 text-sm sm:text-base leading-relaxed"
              >
                Book a 1-on-1 strategic growth session with Littroi Media today.
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, delay: 0.45, ease: EASE }}
                className="relative flex justify-center mt-9"
              >
                <a
                  href={SITE_CONFIG.calendlyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2.5 whitespace-nowrap px-8 sm:px-10 py-4 rounded-full bg-white text-[#000A0A] font-poppins font-semibold text-[11px] sm:text-[12px] uppercase tracking-[0.16em] shadow-[0_12px_30px_-8px_rgba(0,0,0,0.45)] transition-all duration-300 hover:bg-white/85 hover:scale-105"
                >
                  Book a call
                  <ArrowUpRight size={14} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              </motion.div>
            </motion.div>
          </div>

          {/* ============================== RELATED ============================== */}
          {relatedPosts.length > 0 && (
            <section className={`${WIDE} mt-20 sm:mt-28`}>
              <div className="flex flex-wrap items-end justify-between gap-4 mb-8 sm:mb-10">
                <motion.h2
                  initial="hidden"
                  whileInView="show"
                  viewport={{ once: true, margin: "-60px" }}
                  className="m-0 text-white uppercase"
                  style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(28px, 3.4vw, 48px)", lineHeight: 1, letterSpacing: "-0.03em" }}
                >
                  <RevealLine>
                    Keep <span className="font-syne">reading</span>
                  </RevealLine>
                </motion.h2>
                <Link
                  to="/blog"
                  className="group inline-flex items-center gap-2 font-poppins text-[11px] font-semibold uppercase tracking-[0.2em] text-white border-b border-white/30 pb-1 hover:border-white transition-colors"
                >
                  View all
                  <ArrowUpRight size={13} className="transition-transform duration-300 group-hover:rotate-45" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
                {relatedPosts.map((rPost, idx) => (
                  <motion.div
                    key={rPost.id || rPost._id || rPost.slug}
                    initial={{ opacity: 0, y: 36 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.8, delay: idx * 0.08, ease: EASE }}
                    className="h-full"
                  >
                    <BlogCard post={rPost} compact />
                  </motion.div>
                ))}
              </div>
            </section>
          )}
        </article>
      </ArticleShell>

      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            key="to-top"
            type="button"
            initial={{ opacity: 0, scale: 0.7, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.7, y: 12 }}
            transition={{ duration: 0.35, ease: EASE }}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="fixed bottom-6 right-6 sm:bottom-8 sm:right-8 z-40 w-12 h-12 rounded-full bg-[#000A0A]/70 backdrop-blur-md border border-white/25 text-white hover:bg-white hover:text-[#000A0A] shadow-[0_12px_30px_-8px_rgba(0,0,0,0.6)] flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Back to top"
          >
            <ChevronUp size={20} />
          </motion.button>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
