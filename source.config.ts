import { defineConfig } from "fumadocs-mdx/config";

// Global Fumadocs MDX options. Since fumadocs-mdx v16, the collections
// themselves are defined where they are used, see `src/lib/blog.ts`.
export default defineConfig({
  mdxOptions: {
    rehypeCodeOptions: {
      // Exposed as --shiki-light and --shiki-dark, applied in globals.css.
      themes: {
        light: "github-light",
        dark: "github-dark",
      },
    },
  },
});
