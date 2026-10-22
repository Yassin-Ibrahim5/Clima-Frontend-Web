import type {NextConfig} from "next";

const nextConfig: NextConfig = {
    /* config options here */
    skipTrailingSlashRedirect: true,
    async rewrites() {
        return [
            {source: "/api/:path*/", destination: "http://localhost:8000/api/:path*/"},
            {source: "/api/:path*", destination: "http://localhost:8000/api/:path*"},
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
