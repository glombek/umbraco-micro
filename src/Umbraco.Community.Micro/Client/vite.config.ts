import { defineConfig } from "vite";

export default defineConfig({
  build: {
    lib: {
      entry: "src/bundle.manifests.ts",
      formats: ["es"],
      fileName: "micro",
    },
    outDir: "../wwwroot/App_Plugins/Umbraco.Community.Micro",
    emptyOutDir: true,
    sourcemap: true,
    rollupOptions: {
      external: [/^@umbraco/],
      // Stable names, so a dev site picks up rebuilds without restarting.
      output: { chunkFileNames: "[name].js" },
    },
  },
});
