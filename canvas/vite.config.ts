import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import wasm from "vite-plugin-wasm";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react(), wasm()],
  // ../sync is linked (file:../sync) and has its own node_modules: one loro-crdt / React for the whole page
  resolve: {
    dedupe: ["loro-crdt", "react", "react-dom"],
    // ripple's own visual-review core (src/review): the event envelope the dock speaks
    // and the review page's token module (web/auth.ts): one token model when ripple-review serves the canvas
    alias: {
      "@ripple/review": fileURLToPath(new URL("../src/review", import.meta.url)),
      "@ripple/web": fileURLToPath(new URL("../web", import.meta.url)),
    },
  },
  build: { target: "es2022" },
  server: { port: 5173, strictPort: true, fs: { allow: [".."] } },
  preview: { port: 4173, strictPort: true },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
  },
} as never);
