import type { Metadata } from "next";
import Link from "next/link";
import { PostDate, PostTags } from "@/components/blog/postMeta";
import { getPosts, getReadingTimeMinutes } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Blog | Rafaeltab",
  description: "All blog posts, newest first.",
};

export default function BlogIndex() {
  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">Blog</h1>
      <ul className="mt-10 flex flex-col gap-6">
        {getPosts().map((post) => (
          <li key={post.url}>
            <article className="relative flex flex-col gap-3 rounded-md p-6 transition-colors dark:bg-neutral-900 bg-neutral-100 dark:hover:bg-neutral-800 hover:bg-neutral-200">
              <PostDate
                date={post.data.date}
                readingTimeMinutes={getReadingTimeMinutes(post.slugs[0])}
              />
              <h2 className="text-xl font-semibold">
                {/* The ::after stretches the link over the whole card. */}
                <Link href={post.url} className="after:absolute after:inset-0">
                  {post.data.title}
                </Link>
              </h2>
              <p className="dark:text-neutral-400 text-neutral-600">
                {post.data.description}
              </p>
              <PostTags tags={post.data.tags} />
            </article>
          </li>
        ))}
      </ul>
    </>
  );
}
