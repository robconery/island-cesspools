import type { MetadataRoute } from "next";
import { FACTS_CHECKED } from "@/core/plan/model";
import { wire } from "@/wiring";
import { GUIDES } from "./guides/list";

export default function sitemap(): MetadataRoute.Sitemap {
  const { siteUrl } = wire();
  const paths = ["", "/plan", "/request", "/guides", "/privacy", ...GUIDES.map((g) => `/guides/${g.slug}`)];
  return paths.map((p) => ({ url: `${siteUrl}${p || "/"}`, lastModified: FACTS_CHECKED }));
}
