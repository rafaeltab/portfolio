import { readFileSync } from "node:fs";
import path from "node:path";
import { loader } from "fumadocs-core/source";
import { defineCollections } from "fumadocs-mdx/macro";
import { z } from "zod";

const BLOG_DIR = path.join(process.cwd(), "content", "blog");
const WORDS_PER_MINUTE = 220;

// Compiled by the Fumadocs MDX bundler plugin: options have to stay inline
// literals, and the result has to be assigned to a top-level const.
const blog = defineCollections({
  type: "doc",
  dir: "content/blog",
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.iso.date(),
    tags: z.array(z.string()).default([]),
  }),
});

const blogSource = loader(blog.toFumadocsSource(), { baseUrl: "/blog" });

export type BlogPost = ReturnType<typeof blogSource.getPages>[number];

/** All posts, newest first. */
export function getPosts(): BlogPost[] {
  // ISO dates sort chronologically as plain strings.
  return blogSource
    .getPages()
    .sort((a, b) => b.data.date.localeCompare(a.data.date));
}

export function getPost(slug: string): BlogPost | undefined {
  return blogSource.getPage([slug]);
}

/** Reads the raw MDX source of a post by slug. */
export function getPostSource(slug: string): string | undefined {
  try {
    return readFileSync(path.join(BLOG_DIR, `${slug}.mdx`), "utf8");
  } catch {
    return undefined;
  }
}

/** Estimates reading time in whole minutes (minimum 1). */
export function getReadingTimeMinutes(slug: string): number {
  const raw = getPostSource(slug);
  if (!raw) return 1;

  const withoutFrontmatter = raw.replace(/^---[\s\S]*?---\s*/, "");
  const withoutImports = withoutFrontmatter.replace(/^import\s+.*$/gm, "");
  const withoutJsxTags = withoutImports.replace(/<[^>]+>/g, " ");
  const words = withoutJsxTags.trim().split(/\s+/).filter(Boolean).length;

  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}
