import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Every route is dynamic and reads D1, so no incremental cache is configured.
export default defineCloudflareConfig({});
