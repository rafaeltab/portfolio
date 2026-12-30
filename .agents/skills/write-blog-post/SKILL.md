---
name: write-blog-post
description: Write, illustrate, review, and ship interactive MDX blog posts for this portfolio.
---

# Write a blog post

## Workflow

1. Align on the hook, section beats, and where interactive visuals belong before writing prose.
2. Draft incrementally—one or two sections plus their visuals at a time—so Rafael can review tone and pacing early.
3. Run parallel, read-only review subagents before shipping. Each scores the post 0–10 and returns prioritized feedback:
   - Domain experts for the topic (for example, staff engineer, UX designer)
   - Target learner
   - English editor
   - Blind screen-reader user
   - Beginner or adjacent-role reader (when relevant)
   - AI agent reader (reading `/llms.txt` and `/blog/[slug]/md`)
   - Frontend code reviewer
4. Fix prioritized findings in focused commits. Re-review if major changes landed.
5. Audit desktop and mobile (`390×844`) layouts for horizontal overflow and layout shifts.
6. Run `pnpm lint && pnpm build` and open a PR. Leave auto-generated `AGENTS.md` untracked.

## Writing

- Show both the problem and the fix from the reader's perspective.
- Anchor abstract points in concrete user journeys or tasks.
- Let visuals carry step-by-step walkthroughs. Don't narrate the same steps in prose.
- Link directly to tools and inspirations you mention.

## Repo wiring

- Create posts in `content/blog/<slug>.mdx` following the frontmatter schema in [src/lib/blog.ts](../../../src/lib/blog.ts).
- Put visual components in `src/components/blog/<topic>/`. Reuse primitives from [shared.tsx](../../../src/components/blog/ux-codebase/shared.tsx) (move to `src/components/blog/shared.tsx` once a second post uses them).
- Wrap each visual in `data-reading-seconds={N}` so reading time includes it.
- Add a plain-Markdown fallback for each visual to `DEMO_MARKDOWN_FALLBACKS` in [src/lib/blog.ts](../../../src/lib/blog.ts).

## Interactive visuals

- Use **Auto** and **Manual** modes for exploration demos. Keep Auto pacing consistent and realistic; don't highlight the target ahead of time.
- Gate autoplay on `useInView` so visuals start only when fully visible.
- Use `PlayPauseButton` with its subtle border progress ring—never a full-width progress bar. Pin it top-right on both desktop and mobile.
- Drive step timing and ring progress from `useStepTimer` (or a single rAF accumulator) so pause/resume stays synced.
- Prevent layout shifts: fix heights on animated rows, reserve invisible placeholders for dynamic badges, and keep toggle font weights uniform.
- On mobile, keep actively typed code scrolled into view (`scrollLeft = scrollWidth`) and reset to `0` when idle.
- Respect `usePrefersReducedMotion`: start paused on a settled state.
- Include one static `.sr-only` narrative per visual. Use `aria-live="polite"` only for manual user actions.
