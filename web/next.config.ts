import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // v1 routes, kept working for links already shared.
  async redirects() {
    return [
      { source: "/tasks", destination: "/discover", permanent: true },
      { source: "/tasks/:id", destination: "/opportunities/:id", permanent: true },
    ];
  },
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
