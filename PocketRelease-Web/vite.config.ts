import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

// Optional local HTTPS for adb reverse. Both paths stay in Node and outside the app bundle.
const cert = process.env.POCKETRELEASE_CERT;
const key = process.env.POCKETRELEASE_KEY;
if (Boolean(cert) !== Boolean(key)) throw new Error("Provide both local TLS paths");

export default defineConfig({
  server: { host: "127.0.0.1", fs: { allow: [".", "../PocketRelease-Shared"] } },
  preview: {
    host: "127.0.0.1",
    port: 4173,
    strictPort: true,
    https: cert && key ? { cert: readFileSync(cert), key: readFileSync(key) } : undefined,
  },
});
