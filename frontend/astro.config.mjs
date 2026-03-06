import { defineConfig } from "astro/config";
import icon from "astro-icon";
import node from "@astrojs/node";

export default defineConfig({
  output: "static",
  integrations: [icon()],
  adapter: node({ mode: "standalone" }),
  build: {
    inlineStylesheets: "never",
  },
  vite: {
    build: {
      minify: "esbuild",
    },
  },
});