import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { mdxComponents } from "@/components/blog/mdxComponents";
import { PostDate, PostTags } from "@/components/blog/postMeta";
import { getPost, getPosts, getReadingTimeMinutes } from "@/lib/blog";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getPosts().map((post) => ({ slug: post.slugs[0] }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  return {
    title: `${post.data.title} | Rafaeltab`,
    description: post.data.description,
    alternates: {
      types: {
        "text/markdown": `/blog/${slug}/md`,
      },
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const { title, description, date, tags, body: Content } = post.data;
  const readingTimeMinutes = getReadingTimeMinutes(slug);

  return (
    <article>
      <Link href="/blog" className="text-sm text-blue-500 hover:underline">
        ← Back to blog
      </Link>
      <header className="mt-8 mb-10 flex flex-col gap-4 border-b border-solid pb-8 dark:border-neutral-800 border-neutral-200">
        <PostDate date={date} readingTimeMinutes={readingTimeMinutes} />
        <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
        <p className="text-lg dark:text-neutral-400 text-neutral-600">
          {description}
        </p>
        <PostTags tags={tags} />
      </header>
      <div className="blog-prose prose prose-neutral dark:prose-invert max-w-none">
        <Content components={mdxComponents} />
      </div>
    </article>
  );
}
