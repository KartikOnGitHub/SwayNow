import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  // Type errors now fail the build, so a broken push never replaces the
  // working site — Vercel keeps serving the last good deployment instead.
};

export default nextConfig;
