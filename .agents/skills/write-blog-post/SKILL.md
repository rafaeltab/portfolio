---
name: write-blog-post
description: Write, structure, illustrate, review, and ship interactive MDX blog posts for Rafael's portfolio with consistent voice, visual design, accessibility, mobile polish, and agent readability.
---

# Writing Blog Posts for Rafael's Portfolio

Use this skill whenever creating, structuring, editing, or adding interactive visuals to a blog post in this repository.

## 1. End-to-End Workflow

Follow these stages in order—don't skip straight to drafting a full post before aligning on beats and visuals.

1. **Align on thesis & beats**
   - Start from the core idea or hook ("I had a thought—let's see how far it goes").
   - Propose an ordered list of beats (Intro → core sections → edge cases / where the idea bends → Conclusion) and confirm the direction of each beat with Rafael before writing prose.
   - Decide upfront where interactive visuals will genuinely clarify an idea better than text.

2. **Draft incrementally**
   - Build in focused passes (e.g., first half + its visuals, then second half + conclusion) so Rafael can react to pacing, tone, and visuals early.
   - Keep prose and visuals working together: do **not** narrate every click of a visual verbatim in the surrounding paragraph—let the visual show the walkthrough and keep the prose focused on the insight.

3. **Run an independent multi-perspective review**
   - Before shipping, launch parallel read-only review subagents, each scoring the post **0–10** and returning prioritized findings:
     1. **Domain expert(s)** relevant to the topic (e.g., Staff engineer, UX designer) — technical accuracy and nuance.
     2. **Target reader / learning engineer** — clarity, mental models, concrete takeaways.
     3. **English / editorial reviewer** — flow, phrasing, rhythm, cutting filler.
     4. **Blind / screen-reader accessibility reviewer** — heading hierarchy, `.sr-only` narratives, keyboard navigation, focus management, ARIA live regions.
     5. **Beginner / adjacent-role reader** (when relevant) — jargon checks and concrete examples.
     6. **AI agent reader** — verify the post is cleanly consumable via `/llms.txt` and `/blog/[slug]/md`.
     7. **Frontend code reviewer** — React patterns, hydration safety, zero layout shifts, reduced motion.
   - Fix prioritized findings cleanly (in focused commits), and re-review if major structural changes landed.

4. **Audit mobile & layout stability**
   - Inspect every interactive visual at desktop and mobile (`390×844`) viewports.
   - Confirm `0px` horizontal overflow on the document, `<main>`, and every visual container.
   - Confirm zero layout shift across all animation states, stage switches, and manual interactions.

5. **Verify & ship**
   - Run `pnpm lint && pnpm build` and verify all static routes prerender cleanly.
   - Open a PR (do not commit auto-generated `AGENTS.md` or temporary `next.config.ts` dev-origin tweaks).

---

## 2. Voice & Structure Guidelines

- **Conversational and grounded:** Write like a thoughtful engineer explaining an insight to a peer—opinionated where earned, never preachy or corporate.
- **Problem *and* solution:** Don't only diagnose what goes wrong; show the concrete fix from the reader's perspective.
- **Concrete use cases:** Ground abstract principles in specific, realistic journeys or tasks (e.g., *"Find where Stripe billing lives"*, *"Export invoices"*) and stress-test ideas against unfamiliar use cases.
- **Scannable hierarchy:** Use clear `##` and `###` headings (Fumadocs MDX auto-generates `id` slugs and `src/components/blog/mdxComponents.tsx` turns them into hoverable anchor links automatically).
- **Attribution:** Link and credit inspirations or tools directly where relevant (e.g., Matt Pocock, Turborepo, DDD ubiquitous language).

---

## 3. Repository & MDX Conventions

- **Post file:** `content/blog/<slug>.mdx`
  ```yaml
  ---
  title: Post Title
  description: One-sentence hook shown on /blog, the post header, and metadata.
  date: "YYYY-MM-DD"
  tags:
    - tag-one
    - tag-two
  ---
  ```
- **Visual components:** Place post-specific components under `src/components/blog/<topic>/`.
  - Reuse shared primitives (`useInView`, `usePrefersReducedMotion`, `useStepTimer`, `SegmentedToggle`, `PlayPauseButton`) from `src/components/blog/ux-codebase/shared.tsx` (move them to `src/components/blog/shared.tsx` as soon as a second post imports them).
- **Reading time accounting:** Wrap every interactive visual in a container with `data-reading-seconds={N}` (estimating how long a reader spends watching/exploring it) so `getReadingTimeMinutes()` in `src/lib/blog.ts` includes it automatically.
- **Agent & Markdown fallback:** For every new interactive component, add a concise text/diagram summary to `DEMO_MARKDOWN_FALLBACKS` in `src/lib/blog.ts` so `/blog/[slug]/md` and `/llms.txt` stay complete and self-contained.
- **Brand styling:** Blog tag badges use `<Badge variant="brand" />` (`PostTags` handles this automatically).

---

## 4. Interactive Visual Design Standards

Every interactive visual in a post should feel like it belongs to the same cohesive system:

1. **Minimal & immediately clear**
   - Avoid visual clutter; every element on screen should serve the point being made.
   - Prefer realistic mini-interfaces, clean node graphs, or syntax-highlighted code diffs over abstract boxes.

2. **Auto + Manual modes (for exploration demos)**
   - **Auto:** Pre-determined guided walkthrough with consistent pacing (realistic pointer movement, hover/press states, typing animations where fitting—don't highlight the target ahead of time in a way that spoils realism).
   - **Manual:** Hands-on mode where the reader can explore and achieve the goal themselves, tracking progress (`Clicks: N` → `Found in N clicks`, plus `Reset`).

3. **Viewport-gated start**
   - Always gate automatic playback on `useInView(containerRef)` so animations only start once the bottom of the visual is actually visible on screen.

4. **Subtle timing & Play/Pause controls**
   - Every automatic visual must have a `PlayPauseButton` with its subtle neutral perimeter SVG progress ring. Do **not** add loud full-width colored progress bars.
   - Drive both step advancement and the ring's `progress` (`[0, 1]`) from `useStepTimer` (or a single rAF accumulator) so pausing mid-step freezes the ring and resuming continues from the exact remaining time.
   - Pin `PlayPauseButton` consistently to the **top-right corner** on both desktop and mobile (use flex `order` when mobile controls wrap onto a second row).

5. **Zero layout shifts**
   - Give dynamic/animated rows fixed heights (e.g., `h-[22px]` code lines, `min-h-[32px]` wrapping captions).
   - Reserve invisible placeholders (`opacity-0 select-none`) for badges that appear/disappear (like `Found`) so rows never jump vertically.
   - Keep font-weight uniform (`font-medium`) across active/inactive toggle states so pills never change width.
   - Hide internal scrollbars cleanly (`[scrollbar-width:none] [&::-webkit-scrollbar]:hidden`).

6. **Mobile polish (`390px` viewport)**
   - Use tighter card padding on mobile (`p-3 sm:p-4`).
   - Prevent overflow with `min-w-0 truncate` on file paths/labels and `shrink-0` on badges, pills, and icons.
   - For multi-stage selectors (4+ options), use a clean 2×2 grid on mobile (`grid flex-1 grid-cols-2 ... sm:inline-flex`).
   - For animated code lines, auto-scroll the `<pre>` horizontally (`el.scrollLeft = el.scrollWidth`) while actively typing/erasing so the text being written stays visible on narrow screens, and smoothly scroll back to `0` once finished.
   - Keep SVG `viewBox` dimensions and node font sizes legible when scaled down to ~330px wide.

7. **Accessibility & reduced motion**
   - Honor `prefers-reduced-motion` via `usePrefersReducedMotion()`: default animations to paused on a clean settled state and disable non-essential motion.
   - Provide a concise, static `.sr-only` narrative inside every visual describing the full walkthrough/comparison once (never spam screen readers on every animation tick).
   - Use a polite `aria-live="polite"` region **only** for user-triggered manual interactions or explicit stage clicks.
   - Hide purely decorative/auto-playing visual canvases with `aria-hidden="true"` when an `.sr-only` narrative represents them, and keep manual mode fully keyboard-operable.
