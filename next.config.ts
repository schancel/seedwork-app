import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  outputFileTracingIncludes: {
    "/**": ["./brain/**/*", "./demo/history/export.json"],
  },
};

export default nextConfig;
