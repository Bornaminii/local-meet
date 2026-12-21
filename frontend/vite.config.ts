import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const hmrHost = process.env.VITE_HMR_HOST || undefined;
const hmrProtocol = process.env.VITE_HMR_PROTOCOL || undefined;
const hmrClientPort = process.env.VITE_HMR_CLIENT_PORT
  ? Number(process.env.VITE_HMR_CLIENT_PORT)
  : 80;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: "0.0.0.0",
    port: 5176,
    allowedHosts: true,
    watch: {
      usePolling: true,
    },
    hmr: {
      ...(hmrProtocol ? { protocol: hmrProtocol as "ws" | "wss" } : {}),
      ...(hmrHost ? { host: hmrHost } : {}),
      clientPort: hmrClientPort,
    },
    proxy: {
      "/api": "http://backend:8003",
      "/ws": {
        target: "ws://backend:8003",
        ws: true,
      },
      "/livekit": {
        target: "http://livekit:7883",
        ws: true,
        rewrite: (path) => path.replace(/^\/livekit/, ""),
      },
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/test/setup.ts",
    pool: "threads",
  },
});
