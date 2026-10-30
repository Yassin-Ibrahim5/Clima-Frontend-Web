import type { NextConfig } from "next";

const apiBackendOrigin = (
  // Django's runserver is commonly bound to 127.0.0.1 on Windows. Use that
  // address for the server-side rewrite while the browser continues to call
  // this Next.js app at /api/v1.
  process.env.API_BACKEND_ORIGIN ?? "http://127.0.0.1:8000"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  experimental: {
    proxyClientMaxBodySize: "300mb",
  },
  /* config options here */
  skipTrailingSlashRedirect: true,
  async rewrites() {
    return [
      {
        source: "/api/:path*/",
        destination: `${apiBackendOrigin}/api/:path*/`,
      },
      {
        source: "/api/:path*",
        destination: `${apiBackendOrigin}/api/:path*`,
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
