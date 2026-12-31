import type { MetadataRoute } from "next";
import { wire } from "@/wiring";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/account", "/dashboard", "/desk", "/match/"] }, sitemap: `${wire().siteUrl}/sitemap.xml` };
}
