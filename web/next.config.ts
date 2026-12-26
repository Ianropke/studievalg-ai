import path from "node:path";
import type { NextConfig } from "next";

const cataloguePath = path.resolve(process.cwd(), "public/data/all_programs_catalog.json");
const canonicalHost = "uddannelsesindsigt.com";
const secondaryHosts = [
  "www.uddannelsesindsigt.com",
  "uddannelsesindsigt.dk",
  "www.uddannelsesindsigt.dk",
  "studievalg-ai.vercel.app",
];

const isDev = process.env.NODE_ENV !== "production";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://va.vercel-scripts.com`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https:",
      "font-src 'self' data:",
      "connect-src 'self' https://vitals.vercel-insights.com https://va.vercel-scripts.com",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        source: "/",
        headers: [
          {
            key: "Link",
            value: [
              '</llms.txt>; rel="alternate"; type="text/markdown"',
              '</openapi.json>; rel="service-desc"; type="application/openapi+json"',
              '</.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"',
              '</sitemap.xml>; rel="sitemap"; type="application/xml"',
            ].join(", "),
          },
          { key: "Vary", value: "Accept" },
        ],
      },
      {
        source: "/llms.txt",
        headers: [
          { key: "Content-Type", value: "text/markdown; charset=utf-8" },
          { key: "Access-Control-Allow-Origin", value: "*" },
        ],
      },
      {
        source: "/llms-full.txt",
        headers: [
          { key: "Content-Type", value: "text/markdown; charset=utf-8" },
          { key: "Access-Control-Allow-Origin", value: "*" },
        ],
      },
      {
        source: "/openapi.json",
        headers: [
          { key: "Content-Type", value: "application/openapi+json; charset=utf-8" },
          { key: "Access-Control-Allow-Origin", value: "*" },
        ],
      },
    ];
  },
  async redirects() {
    return secondaryHosts.map((host) => ({
      source: "/:path*",
      has: [{ type: "host" as const, value: host }],
      destination: `https://${canonicalHost}/:path*`,
      permanent: true,
    }));
  },
  // Keep static generation predictable on the 2-core Vercel/Render-sized
  // build machines. This matches the successful production builds and avoids
  // several workers materialising the 1,400+ programme pages concurrently.
  experimental: {
    cpus: 1,
  },
  webpack: (config, { webpack }) => {
    // The catalogue is a static public asset at runtime, but legacy client
    // code imports it as JSON. Resolve both the @public alias and relative
    // catalogue requests to the real file during the webpack build.
    config.resolve.alias = {
      ...(config.resolve.alias ?? {}),
      "@public": path.resolve(process.cwd(), "public"),
    };

    config.plugins.push(
      new webpack.NormalModuleReplacementPlugin(
        /all_programs_catalog\.json$/,
        cataloguePath
      )
    );

    return config;
  },
};

export default nextConfig;
