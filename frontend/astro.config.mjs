import { defineConfig } from "astro/config";
import icon from "astro-icon";
import node from "@astrojs/node";

export default defineConfig({
  integrations: [icon()],

  adapter: node({ mode: "standalone" }),

  vite: {
    build: {
      minify: "esbuild",
    },
  },
});