import type { MetadataRoute } from "next";
import { config } from "@/lib/config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/series", "/lists", "/apoie"],
        disallow: ["/admin", "/api", "/me", "/settings", "/login", "/register", "/change-password", "/onboarding", "/forgot-password", "/reset-password"]
      }
    ],
    sitemap: `${config.urls.appUrl}/sitemap.xml`
  };
}
