import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { blogPosts as fallbackBlogPosts } from "../src/data/blogPosts.js";
import { caseStudies as fallbackCaseStudies } from "../src/data/caseStudies.js";
import { jobs as fallbackJobs } from "../src/data/jobs.js";
import {
  buildBlogPostingSchema,
  buildBreadcrumbSchema,
  buildCaseStudySchema,
  buildJobPostingsSchema,
  normalizeCanonical,
  toAbsoluteUrl,
  toIsoDate,
  truncateMetaDescription,
} from "../src/utils/structuredData.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const CLIENT_ROOT = path.resolve(__dirname, "..");

function readEnvFileValue(filePath, key) {
  if (!fs.existsSync(filePath)) return undefined;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;
    const k = line.slice(0, eqIndex).trim();
    if (k !== key) continue;
    const value = line.slice(eqIndex + 1).trim();
    return value.replace(/^['"]|['"]$/g, "");
  }
  return undefined;
}

function getEnvValue(key) {
  return (
    process.env[key] ||
    readEnvFileValue(path.join(CLIENT_ROOT, ".env.production"), key) ||
    readEnvFileValue(path.join(CLIENT_ROOT, ".env"), key)
  );
}

export const SITE_URL = (getEnvValue("VITE_SITE_URL") || "https://www.littroi.com").replace(/\/+$/, "");
const API_BASE = (getEnvValue("VITE_API_URL") || "").replace(/\/+$/, "");

async function fetchJsonWithTimeout(url, timeoutMs = 4000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function unwrapArray(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  return null;
}

function mergeBySlug(primary, fallback, keyFn) {
  const map = new Map();
  for (const item of fallback || []) {
    const key = keyFn(item);
    if (key) map.set(key, item);
  }
  for (const item of primary || []) {
    const key = keyFn(item);
    if (key) map.set(key, { ...(map.get(key) || {}), ...item });
  }
  return Array.from(map.values());
}

export async function loadSeoEntities() {
  let liveBlogs = null;
  let liveStudies = null;
  let liveJobs = null;

  // Only attempt remote fetch when a non-local API URL is explicitly configured
  const shouldFetchRemote = Boolean(API_BASE && /^https?:\/\//i.test(API_BASE) && !/localhost|127\.0\.0\.1/i.test(API_BASE));
  if (shouldFetchRemote) {
    const [blogRes, studyRes, jobRes] = await Promise.all([
      fetchJsonWithTimeout(`${API_BASE}/blog?summary=true`),
      fetchJsonWithTimeout(`${API_BASE}/case-studies`),
      fetchJsonWithTimeout(`${API_BASE}/jobs`),
    ]);
    liveBlogs = unwrapArray(blogRes);
    liveStudies = unwrapArray(studyRes);
    liveJobs = unwrapArray(jobRes);
  }

  const blogPosts = mergeBySlug(liveBlogs, fallbackBlogPosts, (p) => p?.slug || p?.id).filter(
    (p) => p && (p.slug || p.id) && p.isPublished !== false && p.published !== false && p.status !== "draft",
  );
  const caseStudies = mergeBySlug(liveStudies, fallbackCaseStudies, (s) => s?.slug || s?.id).filter(
    (s) => s && s.slug && s.isPublished !== false && s.published !== false && s.status !== "draft",
  );
  const jobs = mergeBySlug(liveJobs, fallbackJobs, (j) => j?.id || j?._id || j?.title).filter(
    (j) => j && j.title && j.isActive !== false && j.active !== false,
  );

  return { blogPosts, caseStudies, jobs, usedRemoteApi: Boolean(liveBlogs || liveStudies || liveJobs) };
}

export function getStaticRoutes(jobs = []) {
  const organizationId = `${SITE_URL}/#organization`;
  return [
    {
      path: "/",
      title: "Littroi — Defining the New Age of Media",
      description:
        "Littroi is the content media agency for brands that refuse to blend in. High-retention podcasts, long-form video, and SaaS content built for brand growth.",
      changefreq: "daily",
      priority: "1.0",
      lastmod: "2026-12-23",
      skipPrerender: false,
      structuredData: [],
    },
    {
      path: "/our-work",
      title: "Our Work | Littroi",
      description:
        "Podcast clips, short-form edits, long-form films and SaaS videos produced by Littroi for brands that refuse to blend in.",
      changefreq: "weekly",
      priority: "0.9",
      lastmod: "2026-12-23",
      structuredData: [
        {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Our Work | Littroi",
          url: `${SITE_URL}/our-work`,
          description:
            "Podcast clips, short-form edits, long-form films and SaaS videos produced by Littroi for brands that refuse to blend in.",
        },
        buildBreadcrumbSchema(
          [
            { name: "Home", path: "/" },
            { name: "Our Work", path: "/our-work" },
          ],
          SITE_URL,
        ),
      ],
    },
    {
      path: "/case-studies",
      title: "Case Studies | Littroi",
      description:
        "Real clients, real challenges, real results — explore how Littroi grows podcasts, YouTube channels, and brand content without fluff.",
      changefreq: "weekly",
      priority: "0.95",
      lastmod: "2026-12-23",
      structuredData: [
        buildBreadcrumbSchema(
          [
            { name: "Home", path: "/" },
            { name: "Case Studies", path: "/case-studies" },
          ],
          SITE_URL,
        ),
      ],
    },
    {
      path: "/about-us",
      title: "About Us | Littroi",
      description:
        "Built for businesses with something worth saying. Littroi turns your expertise into content that earns attention, builds authority, and drives growth.",
      changefreq: "weekly",
      priority: "0.9",
      lastmod: "2026-12-23",
      structuredData: [
        {
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: "About Us | Littroi",
          url: `${SITE_URL}/about-us`,
          about: { "@id": organizationId },
        },
        buildBreadcrumbSchema(
          [
            { name: "Home", path: "/" },
            { name: "About Us", path: "/about-us" },
          ],
          SITE_URL,
        ),
      ],
    },
    {
      path: "/blog",
      title: "Blog & Insights | Littroi",
      description:
        "Straight talk on SEO, branding, content & performance marketing — no fluff, no gatekeeping. Just what actually works.",
      changefreq: "daily",
      priority: "0.9",
      lastmod: "2026-12-23",
      structuredData: [   
        buildBreadcrumbSchema(
          [
            { name: "Home", path: "/" },
            { name: "Blog", path: "/blog" },
          ],
          SITE_URL,
        ),
      ],
    },
    {
      path: "/contact-us",
      title: "Contact Us — Book a Strategy Call | Littroi",
      description:
        "Tell us about your project and we'll get back to you within 24 hours. Or book a 1-on-1 discovery call directly on our calendar.",
      changefreq: "weekly",
      priority: "0.9",
      lastmod: "2026-12-23",
      structuredData: [
        {
          "@context": "https://schema.org",
          "@type": "ContactPage",
          name: "Contact Us — Book a Strategy Call | Littroi",
          url: `${SITE_URL}/contact-us`,
          about: { "@id": organizationId },
        },
        buildBreadcrumbSchema(
          [
            { name: "Home", path: "/" },
            { name: "Contact Us", path: "/contact-us" },
          ],
          SITE_URL,
        ),
      ],
    },
    {
      path: "/testimonials",
      title: "Client Testimonials & Stories | Littroi",
      description:
        "Discover how founders, creators, and podcasters scale their channels with Littroi. Watch client video reviews and read verified testimonials.",
      changefreq: "weekly",
      priority: "0.8",
      lastmod: "2026-12-23",
      structuredData: [
        buildBreadcrumbSchema(
          [
            { name: "Home", path: "/" },
            { name: "Testimonials", path: "/testimonials" },
          ],
          SITE_URL,
        ),
      ],
    },
    {
      path: "/careers",
      title: "Careers | Littroi",
      description:
        "Join the team behind the cut. We are hiring editors, designers, sales, and operations professionals who take their craft seriously.",
      changefreq: "weekly",
      priority: "0.7",
      lastmod: "2026-12-23",
      structuredData: [
        buildBreadcrumbSchema(
          [
            { name: "Home", path: "/" },
            { name: "Careers", path: "/careers" },
          ],
          SITE_URL,
        ),
        ...buildJobPostingsSchema(jobs, SITE_URL),
      ],
    },
    {
      path: "/legal-policies",
      title: "Legal Policies | Littroi",
      description:
        "Official terms of service, privacy protections, retainer refund policy, and zero-tolerance anti-spam standards of Littroi Media.",
      changefreq: "monthly",
      priority: "0.4",
      lastmod: "2026-12-23",
      structuredData: [
        buildBreadcrumbSchema(
          [
            { name: "Home", path: "/" },
            { name: "Legal Policies", path: "/legal-policies" },
          ],
          SITE_URL,
        ),
      ],
    },
  ];
}

export function buildAllRoutes({ blogPosts, caseStudies, jobs }) {
  const routes = [...getStaticRoutes(jobs)];

  for (const post of blogPosts) {
    const slug = post.slug || post.id;
    const postPath = `/blog/${slug}`;
    const publishedTime = toIsoDate(post.publishedAt || post.createdAt || post.date);
    const modifiedTime = toIsoDate(post.updatedAt || post.publishedAt || post.createdAt || post.date);
    const authorName = (typeof post.author === "object" ? post.author?.name : post.author) || "Vishal Singh Mahar";
    const tags = Array.isArray(post.tags)
      ? post.tags.filter(Boolean)
      : typeof post.tags === "string"
        ? post.tags.split(",").map((t) => t.trim()).filter(Boolean)
        : [];
    const title = post.title?.includes("Littroi") ? post.title : `${post.title} | Littroi`;

    routes.push({
      path: postPath,
      title,
      description: truncateMetaDescription(
        post.excerpt || "Insights on video editing, podcasts, and retention strategy from Littroi.",
      ),
      ogImage: toAbsoluteUrl(post.featuredImage || post.coverImage, SITE_URL) || `${SITE_URL}/og-image.png`,
      ogImageAlt: post.title,
      ogType: "article",
      article: {
        publishedTime,
        modifiedTime,
        author: authorName,
        section: post.category,
        tags,
      },
      changefreq: "monthly",
      priority: "0.8",
      lastmod: (modifiedTime || publishedTime || "2026-09-19").slice(0, 10),
      structuredData: [
        buildBlogPostingSchema(post, SITE_URL),
        buildBreadcrumbSchema(
          [
            { name: "Home", path: "/" },
            { name: "Blog", path: "/blog" },
            { name: post.title, path: postPath },
          ],
          SITE_URL,
        ),
      ].filter(Boolean),
    });
  }

  for (const study of caseStudies) {
    const studyPath = `/case-studies/${study.slug}`;
    const modified = toIsoDate(study.updatedAt || study.createdAt);
    const title = study.title?.includes("Littroi") ? study.title : `${study.title} | Littroi`;

    routes.push({
      path: studyPath,
      title,
      description: truncateMetaDescription(
        study.shortDescription || study.description || `Case study for ${study.title} by Littroi.`,
      ),
      ogImage: toAbsoluteUrl(study.coverImage || study.afterImage, SITE_URL) || `${SITE_URL}/og-image.png`,
      ogImageAlt: `${study.title} case study`,
      ogType: "website",
      changefreq: "monthly",
      priority: "0.8",
      lastmod: (modified || "2026-09-19").slice(0, 10),
      structuredData: [
        buildCaseStudySchema(study, SITE_URL),
        buildBreadcrumbSchema(
          [
            { name: "Home", path: "/" },
            { name: "Case Studies", path: "/case-studies" },
            { name: study.title, path: studyPath },
          ],
          SITE_URL,
        ),
      ].filter(Boolean),
    });
  }

  // Deduplicate by normalized canonical URL
  const seen = new Set();
  return routes.filter((route) => {
    const canonical = normalizeCanonical(route.path, SITE_URL);
    if (seen.has(canonical)) return false;
    seen.add(canonical);
    route.canonical = canonical;
    return true;
  });
}
