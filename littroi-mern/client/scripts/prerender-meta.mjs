import fs from "node:fs";
import path from "node:path";
import { CLIENT_ROOT, SITE_URL, buildAllRoutes, loadSeoEntities } from "./seo-data.mjs";

const DIST_DIR = path.join(CLIENT_ROOT, "dist");
const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function serializeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function replaceTag(html, regex, replacement) {
  return regex.test(html) ? html.replace(regex, replacement) : html;
}

function injectBeforeHeadClose(html, snippet) {
  if (!snippet) return html;
  return html.replace("</head>", `  ${snippet}\n</head>`);
}

function applyRouteMeta(template, route) {
  const title = escapeHtml(route.title);
  const description = escapeHtml(route.description);
  const canonical = escapeHtml(route.canonical);
  const ogImage = escapeHtml(route.ogImage || DEFAULT_OG_IMAGE);
  const ogImageAlt = escapeHtml(route.ogImageAlt || `${route.title} — Littroi`);
  const ogType = escapeHtml(route.ogType || "website");
  const isDefaultImage = (route.ogImage || DEFAULT_OG_IMAGE) === DEFAULT_OG_IMAGE;

  let html = template;

  html = replaceTag(
    html,
    /<title[^>]*>[\s\S]*?<\/title>/i,
    `<title data-rh="true">${title}</title>`,
  );
  html = replaceTag(
    html,
    /<meta[^>]*name="description"[^>]*>/i,
    `<meta data-rh="true" name="description" content="${description}" />`,
  );
  html = replaceTag(
    html,
    /<link[^>]*rel="canonical"[^>]*>/i,
    `<link data-rh="true" rel="canonical" href="${canonical}" />`,
  );
  html = replaceTag(
    html,
    /<meta[^>]*property="og:type"[^>]*>/i,
    `<meta data-rh="true" property="og:type" content="${ogType}" />`,
  );
  html = replaceTag(
    html,
    /<meta[^>]*property="og:url"[^>]*>/i,
    `<meta data-rh="true" property="og:url" content="${canonical}" />`,
  );
  html = replaceTag(
    html,
    /<meta[^>]*property="og:title"[^>]*>/i,
    `<meta data-rh="true" property="og:title" content="${title}" />`,
  );
  html = replaceTag(
    html,
    /<meta[^>]*property="og:description"[^>]*>/i,
    `<meta data-rh="true" property="og:description" content="${description}" />`,
  );
  html = replaceTag(
    html,
    /<meta[^>]*property="og:image"[^>]*>/i,
    `<meta data-rh="true" property="og:image" content="${ogImage}" />`,
  );
  if (!isDefaultImage) {
    html = html.replace(/\s*<meta[^>]*property="og:image:(?:width|height)"[^>]*>/gi, "");
  }
  html = replaceTag(
    html,
    /<meta[^>]*property="og:image:alt"[^>]*>/i,
    `<meta data-rh="true" property="og:image:alt" content="${ogImageAlt}" />`,
  );
  html = replaceTag(
    html,
    /<meta[^>]*name="twitter:title"[^>]*>/i,
    `<meta data-rh="true" name="twitter:title" content="${title}" />`,
  );
  html = replaceTag(
    html,
    /<meta[^>]*name="twitter:description"[^>]*>/i,
    `<meta data-rh="true" name="twitter:description" content="${description}" />`,
  );
  html = replaceTag(
    html,
    /<meta[^>]*name="twitter:image"[^>]*>/i,
    `<meta data-rh="true" name="twitter:image" content="${ogImage}" />`,
  );
  html = replaceTag(
    html,
    /<meta[^>]*name="twitter:image:alt"[^>]*>/i,
    `<meta data-rh="true" name="twitter:image:alt" content="${ogImageAlt}" />`,
  );

  // Article meta tags for blog posts
  const extraHeadTags = [];
  if (route.ogType === "article" && route.article) {
    if (route.article.publishedTime) {
      extraHeadTags.push(
        `<meta data-rh="true" property="article:published_time" content="${escapeHtml(route.article.publishedTime)}" />`,
      );
    }
    if (route.article.modifiedTime) {
      extraHeadTags.push(
        `<meta data-rh="true" property="article:modified_time" content="${escapeHtml(route.article.modifiedTime)}" />`,
      );
    }
    if (route.article.author) {
      extraHeadTags.push(
        `<meta data-rh="true" property="article:author" content="${escapeHtml(route.article.author)}" />`,
      );
    }
    if (route.article.section) {
      extraHeadTags.push(
        `<meta data-rh="true" property="article:section" content="${escapeHtml(route.article.section)}" />`,
      );
    }
    for (const tag of route.article.tags || []) {
      extraHeadTags.push(
        `<meta data-rh="true" property="article:tag" content="${escapeHtml(tag)}" />`,
      );
    }
  }

  // Per-page JSON-LD structured data (keep global WebSite/Organization/ItemList intact)
  for (const schema of route.structuredData || []) {
    if (!schema) continue;
    extraHeadTags.push(
      `<script type="application/ld+json" data-rh="true">${serializeJsonLd(schema)}</script>`,
    );
  }

  if (extraHeadTags.length) {
    html = injectBeforeHeadClose(html, extraHeadTags.join("\n  "));
  }

  // Update <noscript> fallback copy so non-JS crawlers see route-specific heading and summary
  const noscriptBlock = [
    "<noscript>",
    "    <header>",
    `      <h1>${title}</h1>`,
    `      <p>${description}</p>`,
    '      <nav aria-label="Primary Navigation">',
    "        <ul>",
    `          <li><a href="${SITE_URL}/">Home</a></li>`,
    `          <li><a href="${SITE_URL}/our-work">Our Work</a></li>`,
    `          <li><a href="${SITE_URL}/case-studies">Case Studies</a></li>`,
    `          <li><a href="${SITE_URL}/about-us">About Us</a></li>`,
    `          <li><a href="${SITE_URL}/blog">Blog</a></li>`,
    `          <li><a href="${SITE_URL}/contact-us">Contact Us</a></li>`,
    `          <li><a href="${SITE_URL}/testimonials">Testimonials</a></li>`,
    `          <li><a href="${SITE_URL}/careers">Careers</a></li>`,
    `          <li><a href="${SITE_URL}/legal-policies">Legal &amp; Policies</a></li>`,
    "        </ul>",
    "      </nav>",
    "    </header>",
    "  </noscript>",
  ].join("\n");

  html = replaceTag(
    html,
    /<noscript>\s*<header>[\s\S]*?<\/header>\s*<\/noscript>/i,
    noscriptBlock,
  );

  return html;
}

async function main() {
  const indexPath = path.join(DIST_DIR, "index.html");
  if (!fs.existsSync(indexPath)) {
    throw new Error(`Missing ${indexPath}. Run "vite build" first.`);
  }

  const template = fs.readFileSync(indexPath, "utf8");
  const entities = await loadSeoEntities();
  const routes = buildAllRoutes(entities);

  let generated = 0;
  for (const route of routes) {
    if (route.path === "/") continue; // Keep dist/index.html as homepage
    const cleanRel = route.path.replace(/^\/+|\/+$/g, "");
    const targetDir = path.join(DIST_DIR, cleanRel);
    fs.mkdirSync(targetDir, { recursive: true });
    const html = applyRouteMeta(template, route);
    fs.writeFileSync(path.join(targetDir, "index.html"), html, "utf8");
    generated++;
  }

  console.log(
    `[prerender-meta] Wrote ${generated} route HTML files in dist/ (canonical host: ${SITE_URL}).`,
  );
}

main().catch((err) => {
  console.error("[prerender-meta] Failed:", err);
  process.exit(1);
});
