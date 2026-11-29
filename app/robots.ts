import type { MetadataRoute } from "next";

/**
 * Only the landing page is public. Accounts, courses, the tutor and the API
 * are per-person data, so crawlers are kept out of them.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard", "/course/", "/generating", "/login", "/signup", "/recover", "/api/"],
      },
    ],
  };
}
