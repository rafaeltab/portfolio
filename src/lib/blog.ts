import { loader } from "fumadocs-core/source";
import { defineCollections } from "fumadocs-mdx/macro";
import { z } from "zod";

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
