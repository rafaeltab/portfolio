import { getPosts, getReadingTimeMinutes } from "@/lib/blog";

export const dynamic = "force-static";

export function GET() {
  const posts = getPosts();

  const lines = [
    "# Rafaeltab Portfolio",
    "",
    "> Personal portfolio and engineering blog by Rafael.",
    "",
    "## Blog Posts",
    "",
    ...posts.map((post) => {
      const slug = post.slugs[0];
      const mins = getReadingTimeMinutes(slug);
      return `- [${post.data.title}](/blog/${slug}/md): ${post.data.description} (${post.data.date}, ${mins} min read) — HTML: /blog/${slug}`;
    }),
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
