import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import wasm from "vite-plugin-wasm";

export default defineConfig({
  plugins: [react(), wasm()],
  // ../sync is linked (file:../sync) and has its own node_modules: one loro-crdt / React for the whole page
  resolve: { dedupe: ["loro-crdt", "react", "react-dom"] },
  build: { target: "es2022" },
  server: { port: 5173, strictPort: true, fs: { allow: [".."] } },
  preview: { port: 4173, strictPort: true },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
  },
} as never);
