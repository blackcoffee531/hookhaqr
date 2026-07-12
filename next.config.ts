import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
  },
  experimental: {
    outputFileTracingIncludes: {
      "/api/**/*": ["./src/generated/prisma/**/*"],
    },
  },
  serverExternalPackages: ["@prisma/client", "prisma"],
};

export default nextConfig;
