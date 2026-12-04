import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
};

export default nextConfig;

// Lets `next dev` reach the D1, R2 and Images bindings through getCloudflareContext().
initOpenNextCloudflareForDev();
