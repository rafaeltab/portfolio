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

/**
 * Estimates reading time in whole minutes (minimum 1), including any
 * interactive visuals annotated with `data-reading-seconds={N}` or `"N"`.
 */
export function getReadingTimeMinutes(slug: string): number {
  const raw = getPostSource(slug);
  if (!raw) return 1;

  const withoutFrontmatter = raw.replace(/^---[\s\S]*?---\s*/, "");
  const withoutImports = withoutFrontmatter.replace(/^import\s+.*$/gm, "");

  let visualSeconds = 0;
  for (const match of withoutImports.matchAll(
    /data-reading-seconds=(?:\{(\d+)\}|"(\d+)")/g,
  )) {
    visualSeconds += Number(match[1] ?? match[2] ?? 0);
  }

  const withoutJsxTags = withoutImports.replace(/<[^>]+>/g, " ");
  const words = withoutJsxTags.trim().split(/\s+/).filter(Boolean).length;
  const totalSeconds = (words / WORDS_PER_MINUTE) * 60 + visualSeconds;

  return Math.max(1, Math.ceil(totalSeconds / 60));
}

const DEMO_MARKDOWN_FALLBACKS: Record<string, string> = {
  UserJourneyGraph: [
    "> **Interactive diagram — User journey (Goal: Export invoices):**",
    "> `Home` (sees `Pricing`, `Login`) → `Login` → `Dashboard` (sees `Settings`, `Invoices`, `Projects`) → `Invoices` (sees `List items`, `List actions`) → `List actions` (sees `Add invoice`, `Export invoices`) → **`Export invoices`**.",
  ].join("\n"),
  UxWayfindingDemo: [
    "> **Interactive demo — Confusing vs. Clear layout (Goal: Export invoices):**",
    "> - **Confusing:** Home has no `Log in` button—only `Get started` → Sign up, where submitting existing credentials shows a vague *\"Something went wrong\"* error before you spot a tiny `Log in` link. After signing in, `Payments` has no export option; `Export invoices` is buried under `Tax info`.",
    "> - **Clear:** Home has a clear `Log in` button in the navbar alongside `Pricing` and `Get started` (and signing up with an existing email shows a helpful error linking straight to `Log in`). After signing in, `Dashboard` → `Invoices` → `List actions` → `Export invoices`.",
  ].join("\n"),
  FolderTreeExplorer: [
    "> **Interactive demo — Mixed vs. Separated folder structure (Goal: Backend settings logic):**",
    "> ```text",
    "> # Mixed (layer-based)",
    "> src/components/Button.tsx, SettingsModal.tsx",
    "> src/services/authService.ts, stripe.ts",
    "> src/helpers/legacy/settingsHandler.ts   <-- buried target",
    ">",
    "> # Separated (primary type first)",
    "> apps/mobile/settings.screen.tsx",
    "> apps/api/settings/handler.ts            <-- direct target",
    "> apps/api/billing/index.ts, stripe.ts",
    "> packages/logger/index.ts",
    "> scripts/cleanup-stale-branches.ts",
    "> config/eslint.config.mjs",
    "> infra/main.tf",
    "> ```",
  ].join("\n"),
  ConsistencyDemo: [
    "> **Interactive demo — Enforcing consistency with lint rules (4 stages):**",
    "> 1. **Inconsistent:** `users/handler.ts` uses `export class UserController`, `orders/handler.ts` uses a raw `async function` with manual `try/catch`, and `invoices/handler.ts` uses `export const getInvoices = defineRoute({ auth: true, handler: async (ctx) => listInvoices(ctx) })`.",
    "> 2. **Add lint rules:** Enabling `local/require-define-route` flags `users/handler.ts` and `orders/handler.ts` (2 warnings).",
    "> 3. **Refactor:** Both outliers are rewritten to `defineRoute(...)` (0 warnings).",
    "> 4. **New feature:** Adding `billing/handler.ts` in the old raw-function style is caught immediately and rewritten to `defineRoute(...)`.",
  ].join("\n"),
  ToolingCacheDemo: [
    "> **Interactive demo — Tangled vs. Clean boundaries build cache:**",
    "> - **Clean boundaries:** `apps/web` & `apps/api` → `packages/billing`; `apps/api` & `apps/mobile` → `packages/logger`. Editing `apps/api` rebuilds **1/5** packages (4 cached).",
    "> - **Tangled dependencies:** `apps/web` & `apps/mobile` also import `apps/api` directly, and `packages/billing` depends on `packages/logger`. Editing `apps/api` rebuilds **3/5** packages, and editing `packages/logger` cascades to **5/5** packages (0 cached).",
  ].join("\n"),
};

/** Returns a clean, agent-friendly Markdown version of a blog post. */
export function getPostMarkdown(slug: string): string | undefined {
  const post = getPost(slug);
  const raw = getPostSource(slug);
  if (!post || !raw) return undefined;

  let body = raw
    .replace(/^---[\s\S]*?---\s*/, "")
    .replace(/^import\s+.*$\n?/gm, "")
    .trim();

  // Replace `<div className="not-prose ..."><DemoComponent ... /></div>` with Markdown equivalents
  for (const [name, fallback] of Object.entries(DEMO_MARKDOWN_FALLBACKS)) {
    const wrapped = new RegExp(
      `<div[^>]*>\\s*<${name}[^>]*/>\\s*</div>`,
      "g",
    );
    const bare = new RegExp(`<${name}[^>]*/>`, "g");
    body = body.replace(wrapped, fallback).replace(bare, fallback);
  }

  const headerLines = [
    `# ${post.data.title}`,
    "",
    `> ${post.data.description}`,
    "",
    `- Date: ${post.data.date}`,
    `- Reading time: ${getReadingTimeMinutes(slug)} min read`,
    ...(post.data.tags.length > 0
      ? [`- Tags: ${post.data.tags.join(", ")}`]
      : []),
    "",
    "---",
    "",
  ];

  return `${headerLines.join("\n")}${body}\n`;
}
