import type { NextConfig } from "next";

const apiBackendOrigin = (
  process.env.API_BACKEND_ORIGIN ?? "http://localhost:8000"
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
