import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

/**
 * The Hermes Desktop half (src/hosts/desktop.tsx → plugin/desktop/plugin.js): one ESM file the app
 * loads uncompiled. Only the SDK and the app's React stay external; output is unminified so catalog
 * review reads it as written. CI rebuilds it and fails when the committed file differs.
 */
export default defineConfig({
  plugins: [react()],
  build: {
    target: "es2022",
    outDir: fileURLToPath(new URL("../plugin/desktop", import.meta.url)),
    emptyOutDir: false,
    minify: false,
    sourcemap: false,
    copyPublicDir: false,
    lib: { entry: fileURLToPath(new URL("src/hosts/desktop.tsx", import.meta.url)), formats: ["es"], fileName: () => "plugin.js" },
    rollupOptions: {
      external: ["@hermes/plugin-sdk", "react", "react/jsx-runtime"],
      output: { banner: "// Built from canvas/src/hosts/desktop.tsx by `npm run build:plugin` in canvas/. Do not edit." },
    },
  },
} as never);
