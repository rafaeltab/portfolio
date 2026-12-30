"use client";

import { memo, useEffect, useRef, useState } from "react";
import {
  PlayPauseButton,
  useInView,
  usePrefersReducedMotion,
} from "./shared";

type Stage = 0 | 1 | 2 | 3;

const STAGES = [
  {
    id: 0 as Stage,
    label: "1. Inconsistent",
    caption: "Three files doing the exact same job in three different styles.",
  },
  {
    id: 1 as Stage,
    label: "2. Add lint rules",
    caption: "Turn on an automated rule that flags the two outliers.",
  },
  {
    id: 2 as Stage,
    label: "3. Refactor",
    caption: "Standardize both outliers to one agreed pattern.",
  },
  {
    id: 3 as Stage,
    label: "4. New feature",
    caption: "New code tries an old style—caught immediately and fixed.",
  },
];

const USERS_BAD =
  "export class UserController { async get(req, res) { res.json(await listUsers()); } }";
const USERS_GOOD =
  "export const getUsers = defineRoute({ auth: true, handler: async (ctx) => listUsers(ctx) });";

const ORDERS_BAD =
  "export async function getOrders(req) { try { return ok(await listOrders()); } catch { ... } }";
const ORDERS_GOOD =
  "export const getOrders = defineRoute({ auth: true, handler: async (ctx) => listOrders(ctx) });";

const INVOICES_GOOD =
  "export const getInvoices = defineRoute({ auth: true, handler: async (ctx) => listInvoices(ctx) });";

const BILLING_BAD =
  "export async function getBilling(req) { return ok(await listBilling()); }";
const BILLING_GOOD =
  "export const getBilling = defineRoute({ auth: true, handler: async (ctx) => listBilling(ctx) });";

const KEYWORDS = new Set([
  "export",
  "const",
  "class",
  "async",
  "function",
  "await",
  "try",
  "catch",
  "return",
]);

const BOOLEANS = new Set(["true", "false"]);

/** Lightweight TS syntax highlighter that works cleanly on partial strings while typing. */
const HighlightedCode = memo(function HighlightedCode({
  code,
  warnPrefixLength = 0,
  warnActive = false,
  showCaret = false,
  reducedMotion = false,
}: {
  code: string;
  warnPrefixLength?: number;
  warnActive?: boolean;
  showCaret?: boolean;
  reducedMotion?: boolean;
}) {
  const tokenRegex = /([A-Za-z_][A-Za-z0-9_]*|\s+|[^A-Za-z0-9_\s]+)/g;
  const parts: Array<{ text: string; start: number }> = [];
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(code)) !== null) {
    parts.push({ text: match[0], start: match.index });
  }

  const preRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    const el = preRef.current;
    if (!el) return;
    if (showCaret) {
      el.scrollLeft = el.scrollWidth;
    } else if (el.scrollLeft > 0) {
      el.scrollTo({ left: 0, behavior: reducedMotion ? "auto" : "smooth" });
    }
  }, [code, showCaret, reducedMotion]);

  return (
    <pre
      ref={preRef}
      className="m-0 overflow-x-auto font-mono text-[10.5px] leading-[22px] [scrollbar-width:none] sm:text-[11.5px] [&::-webkit-scrollbar]:hidden"
    >
      <code>
        {parts.map((part, i) => {
          let nextNonSpaceText = "";
          for (let j = i + 1; j < parts.length; j++) {
            if (!/^\s+$/.test(parts[j].text)) {
              nextNonSpaceText = parts[j].text;
              break;
            }
          }

          let colorClass = "text-neutral-500 dark:text-neutral-400";
          if (KEYWORDS.has(part.text)) {
            colorClass = "text-purple-600 dark:text-purple-400";
          } else if (BOOLEANS.has(part.text)) {
            colorClass = "text-orange-600 dark:text-orange-400";
          } else if (/^[A-Z][A-Za-z0-9_]*$/.test(part.text)) {
            colorClass = "text-teal-600 dark:text-teal-400";
          } else if (
            /^[a-z_][A-Za-z0-9_]*$/.test(part.text) &&
            nextNonSpaceText.startsWith("(")
          ) {
            colorClass = "text-blue-600 dark:text-blue-400";
          } else if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(part.text)) {
            colorClass = "text-neutral-800 dark:text-neutral-200";
          }

          const inWarnSpan =
            warnPrefixLength > 0 && part.start < warnPrefixLength;

          return (
            <span
              key={part.start}
              className={`${colorClass}${
                inWarnSpan
                  ? ` underline decoration-wavy underline-offset-4 transition-[text-decoration-color] duration-150 ease-out ${
                      warnActive
                        ? "decoration-amber-500"
                        : "decoration-transparent"
                    }`
                  : ""
              }`}
            >
              {part.text}
            </span>
          );
        })}
        {showCaret && !reducedMotion && (
          <span className="ml-px inline-block h-[13px] w-1.5 animate-pulse bg-blue-500 align-middle" />
        )}
      </code>
    </pre>
  );
});

/**
 * Compute an erase-then-type morph between `from` and `to` for progress t in [0, 1].
 * Keeps any shared prefix ("export ") intact so the edit looks like real refactoring.
 */
function morphText(from: string, to: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  let prefixLen = 0;
  while (
    prefixLen < from.length &&
    prefixLen < to.length &&
    from[prefixLen] === to[prefixLen]
  ) {
    prefixLen++;
  }

  const eraseLen = from.length - prefixLen;
  const typeLen = to.length - prefixLen;
  const split = 0.38;

  if (clamped < split) {
    const p = clamped / split;
    const remaining = Math.round(eraseLen * (1 - p));
    return from.slice(0, prefixLen + remaining);
  }
  const p = (clamped - split) / (1 - split);
  const typed = Math.round(typeLen * p);
  return to.slice(0, prefixLen + typed);
}

const STAGE_DURATIONS_MS: Record<Stage, number> = {
  0: 3600,
  1: 3800,
  2: 6400,
  3: 8000,
};

type FileStatusKind =
  | "none"
  | "warn"
  | "editing"
  | "implementing"
  | "refactoring"
  | "fixed";

function FileStatus({
  status,
  warnText,
}: {
  status: FileStatusKind;
  warnText?: string;
}) {
  if (status === "none") {
    return <span className="text-[11px] opacity-0">·</span>;
  }

  const label =
    status === "warn"
      ? warnText
      : status === "editing"
        ? "Rewriting…"
        : status === "implementing"
          ? "Implementing…"
          : status === "refactoring"
            ? "Refactoring…"
            : "✓ Consistent";

  const colorClass =
    status === "warn"
      ? "text-amber-700 dark:text-amber-400"
      : status === "editing" ||
          status === "implementing" ||
          status === "refactoring"
        ? "text-blue-600 dark:text-blue-400"
        : "text-green-600 dark:text-green-400";

  return (
    <span
      key={status}
      className={`consistency-status-pop shrink-0 origin-right text-[11px] ${colorClass}`}
    >
      {label}
    </span>
  );
}

export function ConsistencyDemo() {
  const reducedMotion = usePrefersReducedMotion();
  const [stage, setStage] = useState<Stage>(0);
  const [stageTime, setStageTime] = useState(0);
  const [userPlaying, setUserPlaying] = useState<boolean | null>(null);
  const [srAnnouncement, setSrAnnouncement] = useState("");

  const containerRef = useRef<HTMLElement>(null);
  const stageTimeRef = useRef(0);
  const inView = useInView(containerRef);
  const playing = userPlaying ?? !reducedMotion;

  useEffect(() => {
    if (!playing || !inView) return;

    const duration = STAGE_DURATIONS_MS[stage];
    let rafId = 0;
    let lastNow: number | null = null;

    const tick = (now: number) => {
      if (lastNow === null) lastNow = now;
      const dt = Math.min(now - lastNow, 100);
      lastNow = now;

      const next = stageTimeRef.current + dt;
      if (next >= duration) {
        stageTimeRef.current = 0;
        setStageTime(0);
        setStage((s) => ((s + 1) % 4) as Stage);
        return;
      }

      stageTimeRef.current = next;
      setStageTime(next);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [stage, playing, inView]);

  const jumpToStage = (next: Stage) => {
    const targetTime = reducedMotion ? STAGE_DURATIONS_MS[next] - 1 : 0;
    stageTimeRef.current = targetTime;
    setStageTime(targetTime);
    setStage(next);
    setUserPlaying(false);
    setSrAnnouncement(`${STAGES[next].label}: ${STAGES[next].caption}`);
  };

  // Effective time: when paused on reduced motion, show each stage's settled end state
  const effectiveTime =
    !playing && reducedMotion ? STAGE_DURATIONS_MS[stage] - 1 : stageTime;

  // 1. users/handler.ts (Stage 1: pops in first at 200ms)
  let usersCode = USERS_BAD;
  let usersWarnActive = false;
  let usersCaret = false;
  let usersStatus: FileStatusKind = "none";
  const usersWarnLen = "export class UserController".length;

  if (stage === 1) {
    if (effectiveTime >= 200) {
      usersWarnActive = true;
      usersStatus = "warn";
    }
  } else if (stage === 2) {
    if (effectiveTime < 400) {
      usersCode = USERS_BAD;
      usersWarnActive = true;
      usersStatus = "warn";
    } else if (effectiveTime < 2700) {
      const t = (effectiveTime - 400) / 2300;
      usersCode = morphText(USERS_BAD, USERS_GOOD, t);
      usersCaret = true;
      usersStatus = "editing";
    } else {
      usersCode = USERS_GOOD;
      usersStatus = "fixed";
    }
  } else if (stage === 3) {
    usersCode = USERS_GOOD;
    usersStatus = "fixed";
  }

  // 2. orders/handler.ts (Stage 1: pops in second at 620ms)
  let ordersCode = ORDERS_BAD;
  let ordersWarnActive = false;
  let ordersCaret = false;
  let ordersStatus: FileStatusKind = "none";
  const ordersWarnLen = "export async function getOrders".length;

  if (stage === 1) {
    if (effectiveTime >= 620) {
      ordersWarnActive = true;
      ordersStatus = "warn";
    }
  } else if (stage === 2) {
    if (effectiveTime < 3000) {
      ordersCode = ORDERS_BAD;
      ordersWarnActive = true;
      ordersStatus = "warn";
    } else if (effectiveTime < 5300) {
      const t = (effectiveTime - 3000) / 2300;
      ordersCode = morphText(ORDERS_BAD, ORDERS_GOOD, t);
      ordersCaret = true;
      ordersStatus = "editing";
    } else {
      ordersCode = ORDERS_GOOD;
      ordersStatus = "fixed";
    }
  } else if (stage === 3) {
    ordersCode = ORDERS_GOOD;
    ordersStatus = "fixed";
  }

  const invoicesChecked = stage > 1 || (stage === 1 && effectiveTime >= 920);

  // 3. billing/handler.ts (Stage 3: typed in wrong style -> immediate warning -> refactored)
  let billingVisible = false;
  let billingCode = "";
  let billingWarnActive = false;
  let billingCaret = false;
  const billingWarnLen = "export async function getBilling".length;
  let billingStatus: FileStatusKind = "none";

  if (stage === 3) {
    billingVisible = true;
    if (effectiveTime < 2000) {
      const t = effectiveTime / 2000;
      billingCode = BILLING_BAD.slice(0, Math.round(BILLING_BAD.length * t));
      billingCaret = true;
      billingStatus = "implementing";
    } else if (effectiveTime < 3800) {
      billingCode = BILLING_BAD;
      billingWarnActive = true;
      billingStatus = "warn";
    } else if (effectiveTime < 6200) {
      const t = (effectiveTime - 3800) / 2400;
      billingCode = morphText(BILLING_BAD, BILLING_GOOD, t);
      billingCaret = true;
      billingStatus = "refactoring";
    } else {
      billingCode = BILLING_GOOD;
      billingStatus = "fixed";
    }
  }

  const warningCount =
    (usersStatus === "warn" ? 1 : 0) +
    (ordersStatus === "warn" ? 1 : 0) +
    (billingStatus === "warn" ? 1 : 0);

  const isImplementing = billingStatus === "implementing";
  const isRefactoring =
    usersStatus === "editing" ||
    ordersStatus === "editing" ||
    billingStatus === "refactoring";

  const statusText =
    stage === 0
      ? "Inconsistent"
      : isImplementing
        ? "Implementing…"
        : isRefactoring
          ? "Refactoring…"
          : warningCount > 0
            ? stage === 1
              ? "Linting enabled"
              : "Caught by lint"
            : "Consistent";

  const statusClass =
    stage === 0
      ? "bg-neutral-200/80 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400"
      : isImplementing || isRefactoring
        ? "bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300"
        : warningCount > 0
          ? "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
          : "bg-green-100 text-green-700 dark:bg-green-950/70 dark:text-green-300";

  return (
    <section
      ref={containerRef}
      aria-label="Codebase consistency and lint workflow animation"
      className="rounded-lg border border-solid border-neutral-200 bg-neutral-50 p-3 sm:p-4 dark:border-neutral-800 dark:bg-neutral-900/70"
    >
      {/* Static screen-reader & SSR narrative with concrete pattern */}
      <div className="sr-only">
        <p>
          Four-stage consistency demo. Stage 1, Inconsistent: three API handlers
          use three different styles—users/handler.ts uses a class controller
          (export class UserController), orders/handler.ts uses a raw async
          function with manual try/catch, and invoices/handler.ts uses the
          agreed helper: export const getInvoices = defineRoute(&#123; auth:
          true, handler: async (ctx) =&gt; listInvoices(ctx) &#125;). Stage 2,
          Add lint rules: enabling require-define-route immediately flags
          users/handler.ts and orders/handler.ts. Stage 3, Refactor: both
          flagged files are rewritten to defineRoute, bringing warnings to zero.
          Stage 4, New feature: adding billing/handler.ts in the old style is
          caught immediately by the lint rule and rewritten to defineRoute
          before it ever lands.
        </p>
      </div>

      {/* Click-only live region when user selects a stage */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {srAnnouncement}
      </div>

      {/* Header bar: stage selector (2x2 on mobile, inline on sm+) + play/pause icon */}
      <div className="mb-2 flex items-start justify-between gap-2 sm:items-center">
        <div
          className="grid flex-1 grid-cols-2 gap-1 rounded-lg bg-neutral-200/80 p-0.5 sm:inline-flex sm:flex-none sm:flex-wrap sm:items-center dark:bg-neutral-950/70"
          role="group"
          aria-label="Animation stage"
        >
          {STAGES.map((s) => {
            const active = stage === s.id;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={active}
                onClick={() => jumpToStage(s.id)}
                className={`cursor-pointer rounded-md px-2 py-1 text-center text-xs font-medium whitespace-nowrap transition-colors sm:px-2.5 ${
                  active
                    ? "bg-white text-neutral-900 shadow-xs dark:bg-neutral-800 dark:text-neutral-100"
                    : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        <div className="shrink-0">
          <PlayPauseButton
            playing={playing}
            onToggle={() => setUserPlaying(!playing)}
            pauseLabel="Pause consistency animation"
            playLabel="Play consistency animation"
            progress={
              !reducedMotion ? effectiveTime / STAGE_DURATIONS_MS[stage] : undefined
            }
          />
        </div>
      </div>

      {/* Plain-English 1-line stage caption (fixed min-height so wrapping never shifts layout) */}
      <p className="mb-3 min-h-[32px] text-xs text-neutral-600 sm:min-h-[16px] dark:text-neutral-400">
        {STAGES[stage].caption}
      </p>

      {/* Compact editor panel with fixed row heights (zero layout shift) */}
      <div
        aria-hidden="true"
        className="relative overflow-hidden rounded-md border border-solid border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950/70"
      >
        {/* Lint status bar */}
        <div className="flex min-h-8 items-center justify-between gap-2 border-b border-solid border-neutral-200 bg-neutral-50/80 px-3 py-1.5 font-mono text-[11px] dark:border-neutral-800 dark:bg-neutral-900/70">
          <span className="min-w-0 truncate text-neutral-500 dark:text-neutral-400">
            {stage === 0
              ? "eslint: no route-pattern rule"
              : "eslint: local/require-define-route"}
          </span>
          <div className="flex shrink-0 items-center gap-1.5 font-sans text-[11px] font-medium">
            <span
              className={`rounded-full px-2 py-0.5 transition-colors duration-300 ease-out ${statusClass}`}
            >
              {statusText}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 tabular-nums transition-colors duration-300 ease-out ${
                warningCount > 0
                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                  : "bg-neutral-200/80 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400"
              }`}
            >
              <svg
                viewBox="0 0 16 16"
                className="h-3 w-3 shrink-0 fill-current"
                aria-hidden="true"
              >
                <path d="M7.13 2.5a1 1 0 0 1 1.74 0l5.4 9.5A1 1 0 0 1 13.4 13.5H2.6a1 1 0 0 1-.87-1.5l5.4-9.5ZM8 5.5a.75.75 0 0 0-.75.75v2.75a.75.75 0 0 0 1.5 0V6.25A.75.75 0 0 0 8 5.5Zm0 6.25a.85.85 0 1 0 0-1.7.85.85 0 0 0 0 1.7Z" />
              </svg>
              {warningCount}
            </span>
          </div>
        </div>

        {/* File 1: users/handler.ts */}
        <div className="border-b border-solid border-neutral-100 px-3 py-2.5 sm:px-3.5 dark:border-neutral-900">
          <div className="mb-1 flex h-4 items-center justify-between gap-2">
            <span className="min-w-0 truncate font-mono text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              apps/api/users/handler.ts
            </span>
            <FileStatus
              status={usersStatus}
              warnText="⚠ Use defineRoute()"
            />
          </div>
          <div className="h-[22px] overflow-hidden">
            <HighlightedCode
              code={usersCode}
              warnPrefixLength={usersWarnLen}
              warnActive={usersWarnActive}
              showCaret={usersCaret}
              reducedMotion={reducedMotion}
            />
          </div>
        </div>

        {/* File 2: orders/handler.ts */}
        <div className="border-b border-solid border-neutral-100 px-3 py-2.5 sm:px-3.5 dark:border-neutral-900">
          <div className="mb-1 flex h-4 items-center justify-between gap-2">
            <span className="min-w-0 truncate font-mono text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              apps/api/orders/handler.ts
            </span>
            <FileStatus
              status={ordersStatus}
              warnText="⚠ Use defineRoute()"
            />
          </div>
          <div className="h-[22px] overflow-hidden">
            <HighlightedCode
              code={ordersCode}
              warnPrefixLength={ordersWarnLen}
              warnActive={ordersWarnActive}
              showCaret={ordersCaret}
              reducedMotion={reducedMotion}
            />
          </div>
        </div>

        {/* File 3: invoices/handler.ts */}
        <div className="border-b border-solid border-neutral-100 px-3 py-2.5 sm:px-3.5 dark:border-neutral-900">
          <div className="mb-1 flex h-4 items-center justify-between gap-2">
            <span className="min-w-0 truncate font-mono text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              apps/api/invoices/handler.ts
            </span>
            <FileStatus status={invoicesChecked ? "fixed" : "none"} />
          </div>
          <div className="h-[22px] overflow-hidden">
            <HighlightedCode code={INVOICES_GOOD} />
          </div>
        </div>

        {/* File 4: billing/handler.ts */}
        <div
          className={`px-3 py-2.5 transition-opacity duration-300 sm:px-3.5 ${
            billingVisible ? "opacity-100" : "opacity-35"
          }`}
        >
          <div className="mb-1 flex h-4 items-center justify-between gap-2">
            <span className="min-w-0 truncate font-mono text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              {billingVisible
                ? "apps/api/billing/handler.ts (new)"
                : "apps/api/billing/handler.ts"}
            </span>
            <FileStatus
              status={billingStatus}
              warnText="⚠ Caught: use defineRoute()"
            />
          </div>
          <div className="h-[22px] overflow-hidden">
            {billingVisible ? (
              <HighlightedCode
                code={billingCode}
                warnPrefixLength={billingWarnLen}
                warnActive={billingWarnActive}
                showCaret={billingCaret}
                reducedMotion={reducedMotion}
              />
            ) : (
              <pre className="m-0 font-mono text-[11.5px] leading-[22px] text-neutral-400 dark:text-neutral-600">
                <code>{"// new feature added in stage 4"}</code>
              </pre>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
