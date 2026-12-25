import fs from "node:fs";
import path from "node:path";
import { CLIENT_ROOT, buildAllRoutes, loadSeoEntities } from "./seo-data.mjs";

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function main() {
  const entities = await loadSeoEntities();
  const routes = buildAllRoutes(entities);

  const urlsXml = routes
    .map((route) => {
      const lines = [
        "  <url>",
        `    <loc>${escapeXml(route.canonical)}</loc>`,
      ];
      if (route.lastmod) lines.push(`    <lastmod>${escapeXml(route.lastmod)}</lastmod>`);
      if (route.changefreq) lines.push(`    <changefreq>${escapeXml(route.changefreq)}</changefreq>`);
      if (route.priority) lines.push(`    <priority>${escapeXml(route.priority)}</priority>`);
      lines.push("  </url>");
      return lines.join("\n");
    })
    .join("\n");

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urlsXml,
    "</urlset>",
    "",
  ].join("\n");

  const outPath = path.join(CLIENT_ROOT, "public", "sitemap.xml");
  fs.writeFileSync(outPath, xml, "utf8");
  console.log(
    `[sitemap] Generated ${outPath} with ${routes.length} URLs (source: ${entities.usedRemoteApi ? "live API + fallback" : "bundled data"}).`,
  );
}

main().catch((err) => {
  console.error("[sitemap] Failed:", err);
  process.exit(1);
});
