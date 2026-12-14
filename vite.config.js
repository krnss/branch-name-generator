import { defineConfig } from "vite";

export default defineConfig(() => {
  const target = process.env.EXTENSION_TARGET === "popup" ? "popup" : "content";
  const isContent = target === "content";

  return {
    publicDir: isContent ? "public" : false,
    build: {
      outDir: "dist",
      emptyOutDir: isContent,
      target: "esnext",
      rollupOptions: {
        input: isContent ? "src/content.js" : "src/popup.js",
        output: {
          format: "iife",
          name: "BranchNameGenerator",
          inlineDynamicImports: true,
          entryFileNames: isContent ? "content.js" : "popup.js",
        },
      },
    },
  };
});
