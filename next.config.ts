import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
};

export default function config(phase: string): NextConfig {
  // Lets `next dev` reach the D1, R2 and Images bindings through getCloudflareContext().
  // Only for dev: during `next build` the parallel workers would each start Miniflare and lock its SQLite.
  if (phase === PHASE_DEVELOPMENT_SERVER) void initOpenNextCloudflareForDev();
  return nextConfig;
}
