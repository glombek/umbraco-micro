import { defineConfig } from "vite";

export default defineConfig({
  build: {
    lib: {
      entry: {
        micro: "src/bundle.manifests.ts",
        // Loaded on the login screen too, by wwwroot/App_Plugins/Umbraco.Community.Micro.Login, so kept apart from the bundle.
        viewport: "src/viewport/viewport.entry.ts",
      },
      formats: ["es"],
      fileName: (_format, name) => `${name}.js`,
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
