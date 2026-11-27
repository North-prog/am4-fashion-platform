import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// All pages render per request from D1, so no incremental cache bucket is required.
// To add caching later, see https://opennext.js.org/cloudflare/caching
export default defineCloudflareConfig({});
