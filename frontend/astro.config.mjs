import { defineConfig } from "astro/config";
import icon from "astro-icon";
import vercel from "@astrojs/vercel/serverless";

// https://astro.build/config
export default defineConfig({
  integrations: [icon()],

  adapter: vercel(),

  vite: {
    build: {
      minify: "esbuild",
    },
  },
});
