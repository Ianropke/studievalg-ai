import type { MetadataRoute } from "next";

const AI_AGENTS_AND_CRAWLERS = [
  "*",
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "PerplexityBot",
  "Google-Extended",
  "Applebot-Extended",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: AI_AGENTS_AND_CRAWLERS.map((userAgent) => ({
      userAgent,
      allow: "/",
      disallow: ["/api/markdown"],
    })),
    sitemap: "https://uddannelsesindsigt.com/sitemap.xml",
    host: "https://uddannelsesindsigt.com",
  };
}
