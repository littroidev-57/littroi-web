const DEFAULT_SITE_URL = "https://www.littroi.com";
export const SITE_URL = (import.meta?.env?.VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, "");

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

export function toAbsoluteUrl(url, baseUrl = SITE_URL) {
  if (!url) return undefined;
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith("//")) return `https:${url}`;
  const path = url.startsWith("/") ? url : `/${url}`;
  return `${baseUrl.replace(/\/+$/, "")}${path}`;
}

export function normalizeCanonical(canonical, baseUrl = SITE_URL) {
  if (!canonical) return undefined;
  const cleanBase = baseUrl.replace(/\/+$/, "");
  if (/^https?:\/\//i.test(canonical)) {
    const parsed = new URL(canonical);
    const pathname = parsed.pathname === "/" ? "/" : parsed.pathname.replace(/\/+$/, "");
    return `${parsed.origin}${pathname}`;
  }
  const pathOnly = canonical.split(/[?#]/)[0] || "/";
  const withSlash = pathOnly.startsWith("/") ? pathOnly : `/${pathOnly}`;
  if (withSlash === "/") return `${cleanBase}/`;
  return `${cleanBase}${withSlash.replace(/\/+$/, "")}`;
}

export function toIsoDate(value) {
  if (!value) return undefined;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString();
}

export function truncateMetaDescription(text, maxLen = 160) {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  if (!clean || clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen - 1);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > Math.floor(maxLen * 0.6) ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[\s,.;:–—-]+$/, "")}…`;
}

export function buildBreadcrumbSchema(items, baseUrl = SITE_URL) {
  if (!Array.isArray(items) || items.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: normalizeCanonical(item.path || item.item, baseUrl),
    })),
  };
}

export function buildBlogPostingSchema(post, baseUrl = SITE_URL) {
  if (!post) return null;
  const slug = post.slug || post.id;
  const url = normalizeCanonical(`/blog/${slug}`, baseUrl);
  const image = toAbsoluteUrl(post.featuredImage || post.coverImage || "/og-image.png", baseUrl);
  const authorName = (typeof post.author === "object" ? post.author?.name : post.author) || "Vishal Singh Mahar";
  const published = toIsoDate(post.publishedAt || post.createdAt || post.date);
  const modified = toIsoDate(post.updatedAt || post.publishedAt || post.createdAt || post.date);
  const keywords = Array.isArray(post.tags)
    ? post.tags.filter(Boolean).join(", ")
    : typeof post.tags === "string"
      ? post.tags
      : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    headline: post.title,
    description: post.excerpt || undefined,
    image: image ? [image] : undefined,
    datePublished: published,
    dateModified: modified,
    keywords,
    articleSection: post.category || undefined,
    author: {
      "@type": "Person",
      name: authorName,
    },
    publisher: {
      "@id": `${baseUrl.replace(/\/+$/, "")}/#organization`,
      "@type": "Organization",
      name: "Littroi",
      logo: {
        "@type": "ImageObject",
        url: `${baseUrl.replace(/\/+$/, "")}/android-chrome-512x512.png`,
        width: 512,
        height: 512,
      },
    },
  };
}

export function buildCaseStudySchema(study, baseUrl = SITE_URL) {
  if (!study) return null;
  const url = normalizeCanonical(`/case-studies/${study.slug}`, baseUrl);
  const image = toAbsoluteUrl(study.coverImage || study.afterImage || "/og-image.png", baseUrl);
  const modified = toIsoDate(study.updatedAt || study.createdAt);

  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    name: study.title,
    headline: study.title,
    description: study.shortDescription || study.description || undefined,
    image: image ? [image] : undefined,
    genre: study.category || undefined,
    keywords: Array.isArray(study.tags) ? study.tags.filter(Boolean).join(", ") : undefined,
    dateModified: modified,
    creator: {
      "@id": `${baseUrl.replace(/\/+$/, "")}/#organization`,
      "@type": "Organization",
      name: "Littroi",
    },
    publisher: {
      "@id": `${baseUrl.replace(/\/+$/, "")}/#organization`,
    },
  };
}

function mapEmploymentType(value = "") {
  const normalized = value.toLowerCase();
  if (normalized.includes("part")) return "PART_TIME";
  if (normalized.includes("contract") || normalized.includes("freelance")) return "CONTRACTOR";
  if (normalized.includes("intern")) return "INTERN";
  if (normalized.includes("temp")) return "TEMPORARY";
  return "FULL_TIME";
}

export function buildJobPostingsSchema(jobs = [], baseUrl = SITE_URL) {
  if (!Array.isArray(jobs) || jobs.length === 0) return [];
  const cleanBase = baseUrl.replace(/\/+$/, "");
  return jobs
    .filter((job) => job && job.title)
    .map((job) => {
      const isRemote = /remote/i.test(job.location || "");
      const descriptionParts = [job.overview || job.description];
      if (Array.isArray(job.responsibilities) && job.responsibilities.length) {
        descriptionParts.push(`Responsibilities: ${job.responsibilities.join("; ")}.`);
      }
      if (Array.isArray(job.requirements) && job.requirements.length) {
        descriptionParts.push(`Requirements: ${job.requirements.join("; ")}.`);
      }

      const schema = {
        "@context": "https://schema.org",
        "@type": "JobPosting",
        title: job.title,
        description: descriptionParts.filter(Boolean).join(" "),
        datePosted: toIsoDate(job.createdAt || job.postedAt) || "2026-09-19T00:00:00.000Z",
        employmentType: mapEmploymentType(job.employmentType || job.type),
        hiringOrganization: {
          "@type": "Organization",
          name: "Littroi",
          sameAs: `${cleanBase}/`,
          logo: `${cleanBase}/android-chrome-512x512.png`,
        },
        url: `${cleanBase}/careers`,
      };

      if (isRemote) {
        schema.jobLocationType = "TELECOMMUTE";
        schema.applicantLocationRequirements = {
          "@type": "Country",
          name: "IN",
        };
      } else {
        schema.jobLocation = {
          "@type": "Place",
          address: {
            "@type": "PostalAddress",
            streetAddress: "DD Puram",
            addressLocality: "Bareilly",
            addressRegion: "Uttar Pradesh",
            postalCode: "243001",
            addressCountry: "IN",
          },
        };
      }

      return schema;
    });
}
