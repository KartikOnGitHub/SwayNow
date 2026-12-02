import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  // The link-preview images for shared plans read these font files at runtime.
  outputFileTracingIncludes: {
    "/p/*": ["./assets/fonts/**/*"],
  },
  // Type errors fail the build, so a broken push never replaces the
  // working site. Vercel keeps serving the last good deployment instead.
};

export default nextConfig;
