import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    // Allow Google profile photos (lh3.googleusercontent.com and similar) in next/image.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.googleusercontent.com",
        search: "",
      },
    ],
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
