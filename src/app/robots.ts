import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/constants";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/account/",
          "/api/",
          "/health",
          "/legacy-homepage",
          "/login",
          "/signup",
          "/forgot-password",
          "/reset-password",
          // Private / auth-only forum surfaces (public doubt forums stay allow).
          "/discussion-forum/study-groups",
          "/discussion-forum/channels",
          "/discussion-forum/ask",
          "/discussion-forum/*/ask",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
