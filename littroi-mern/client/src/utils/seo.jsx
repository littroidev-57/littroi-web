import { useLayoutEffect, useMemo } from "react";
import { SITE_CONFIG } from "./constants";
import {
  SITE_URL,
  normalizeCanonical,
  toAbsoluteUrl,
  truncateMetaDescription,
} from "./structuredData";

const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;
const ENV_NOINDEX = import.meta.env.VITE_NOINDEX === "true";
const MANAGED_ATTR = "data-rh";

function serializeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function appendMeta(fragment, attrName, attrValue, content) {
  if (!content) return;
  const el = document.createElement("meta");
  el.setAttribute(MANAGED_ATTR, "true");
  el.setAttribute(attrName, attrValue);
  el.setAttribute("content", String(content));
  fragment.appendChild(el);
}

export function SEO({
  title,
  description = SITE_CONFIG.positioning,
  canonical,
  ogImage,
  ogImageAlt,
  ogType = "website",
  noindex = false,
  article,
  structuredData,
}) {
  const fullTitle =
    !title || title === "Home"
      ? SITE_CONFIG.title
      : title.includes(SITE_CONFIG.name)
        ? title
        : `${title} | ${SITE_CONFIG.name}`;

  const cleanDescription = truncateMetaDescription(description || SITE_CONFIG.positioning);
  const shouldNoindex = noindex || ENV_NOINDEX;
  const canonicalUrl = canonical
    ? normalizeCanonical(canonical, SITE_URL)
    : shouldNoindex
      ? undefined
      : `${SITE_URL}/`;

  const resolvedOgImage = toAbsoluteUrl(ogImage, SITE_URL) || DEFAULT_OG_IMAGE;
  const isDefaultImage = resolvedOgImage === DEFAULT_OG_IMAGE;
  const resolvedOgImageAlt = ogImageAlt || `${fullTitle} — ${SITE_CONFIG.name}`;

  const robotsContent = shouldNoindex
    ? "noindex, nofollow"
    : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

  const serializedSchemas = useMemo(() => {
    const schemas = Array.isArray(structuredData)
      ? structuredData.filter(Boolean)
      : structuredData
        ? [structuredData]
        : [];
    return schemas.map((schema) => serializeJsonLd(schema));
  }, [structuredData]);

  const articleTags = useMemo(() => {
    if (ogType !== "article" || !Array.isArray(article?.tags)) return [];
    return article.tags.filter(Boolean);
  }, [ogType, article?.tags]);

  const headSnapshotKey = JSON.stringify({
    fullTitle,
    cleanDescription,
    canonicalUrl,
    resolvedOgImage,
    isDefaultImage,
    resolvedOgImageAlt,
    ogType,
    robotsContent,
    publishedTime: ogType === "article" ? article?.publishedTime : undefined,
    modifiedTime: ogType === "article" ? article?.modifiedTime : undefined,
    author: ogType === "article" ? article?.author : undefined,
    section: ogType === "article" ? article?.section : undefined,
    articleTags,
    serializedSchemas,
  });

  useLayoutEffect(() => {
    if (typeof document === "undefined" || !document.head) return;

    const head = document.head;

    // Keep a single <title> element and update it in place (avoids flashing or React 19 duplicate titles).
    const titles = head.querySelectorAll("title");
    if (titles.length === 0) {
      const titleEl = document.createElement("title");
      titleEl.setAttribute(MANAGED_ATTR, "true");
      titleEl.textContent = fullTitle;
      head.appendChild(titleEl);
    } else {
      const primaryTitle = titles[0];
      primaryTitle.setAttribute(MANAGED_ATTR, "true");
      if (primaryTitle.textContent !== fullTitle) {
        primaryTitle.textContent = fullTitle;
      }
      for (let i = 1; i < titles.length; i++) {
        titles[i].remove();
      }
    }

    // Replace only [data-rh] managed tags so global JSON-LD, fonts, icons, and analytics stay untouched.
    const managedNodes = head.querySelectorAll(
      `meta[${MANAGED_ATTR}], link[${MANAGED_ATTR}], script[${MANAGED_ATTR}]`,
    );
    for (const node of managedNodes) {
      node.remove();
    }

    const fragment = document.createDocumentFragment();

    appendMeta(fragment, "name", "description", cleanDescription);
    appendMeta(fragment, "name", "robots", robotsContent);

    if (canonicalUrl) {
      const link = document.createElement("link");
      link.setAttribute(MANAGED_ATTR, "true");
      link.setAttribute("rel", "canonical");
      link.setAttribute("href", canonicalUrl);
      fragment.appendChild(link);
    }

    // Open Graph
    appendMeta(fragment, "property", "og:site_name", SITE_CONFIG.name);
    appendMeta(fragment, "property", "og:title", fullTitle);
    appendMeta(fragment, "property", "og:description", cleanDescription);
    appendMeta(fragment, "property", "og:image", resolvedOgImage);
    if (isDefaultImage) {
      appendMeta(fragment, "property", "og:image:width", "1200");
      appendMeta(fragment, "property", "og:image:height", "630");
    }
    appendMeta(fragment, "property", "og:image:alt", resolvedOgImageAlt);
    appendMeta(fragment, "property", "og:type", ogType);
    if (canonicalUrl) {
      appendMeta(fragment, "property", "og:url", canonicalUrl);
    }

    // Article metadata (for blog posts)
    if (ogType === "article") {
      appendMeta(fragment, "property", "article:published_time", article?.publishedTime);
      appendMeta(fragment, "property", "article:modified_time", article?.modifiedTime);
      appendMeta(fragment, "property", "article:author", article?.author);
      appendMeta(fragment, "property", "article:section", article?.section);
      for (const tag of articleTags) {
        appendMeta(fragment, "property", "article:tag", tag);
      }
    }

    // Twitter
    appendMeta(fragment, "name", "twitter:card", "summary_large_image");
    appendMeta(fragment, "name", "twitter:title", fullTitle);
    appendMeta(fragment, "name", "twitter:description", cleanDescription);
    appendMeta(fragment, "name", "twitter:image", resolvedOgImage);
    appendMeta(fragment, "name", "twitter:image:alt", resolvedOgImageAlt);

    // Per-page JSON-LD structured data
    for (const json of serializedSchemas) {
      const script = document.createElement("script");
      script.setAttribute(MANAGED_ATTR, "true");
      script.setAttribute("type", "application/ld+json");
      script.textContent = json;
      fragment.appendChild(script);
    }

    head.appendChild(fragment);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [headSnapshotKey]);

  return null;
}
