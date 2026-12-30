"use client";

import { useEffect, useRef, useState } from "react";

type Stage = 0 | 1 | 2 | 3;

const STAGES = [
  { id: 0 as Stage, label: "1. Inconsistent" },
  { id: 1 as Stage, label: "2. Add lint rules" },
  { id: 2 as Stage, label: "3. Refactor" },
  { id: 3 as Stage, label: "4. New feature" },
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
function HighlightedCode({
  code,
  warnPrefixLength = 0,
  warnActive = false,
  showCaret = false,
}: {
  code: string;
  warnPrefixLength?: number;
  warnActive?: boolean;
  showCaret?: boolean;
}) {
  const tokenRegex = /([A-Za-z_][A-Za-z0-9_]*|\s+|[^A-Za-z0-9_\s]+)/g;
  const parts: Array<{ text: string; start: number; end: number }> = [];
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(code)) !== null) {
    parts.push({
      text: match[0],
      start: match.index,
      end: match.index + match[0].length,
    });
  }

  return (
    <pre className="m-0 overflow-x-auto font-mono text-[11.5px] leading-relaxed">
      <code>
        {parts.map((part, i) => {
          const nextNonSpace = parts
            .slice(i + 1)
            .find((p) => !/^\s+$/.test(p.text));
          let colorClass = "text-neutral-500 dark:text-neutral-400";

          if (KEYWORDS.has(part.text)) {
            colorClass = "text-purple-600 dark:text-purple-400";
          } else if (BOOLEANS.has(part.text)) {
            colorClass = "text-orange-600 dark:text-orange-400";
          } else if (/^[A-Z][A-Za-z0-9_]*$/.test(part.text)) {
            colorClass = "text-teal-600 dark:text-teal-400";
          } else if (
            /^[a-z_][A-Za-z0-9_]*$/.test(part.text) &&
            nextNonSpace?.text.startsWith("(")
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
        {showCaret && (
          <span className="ml-px inline-block h-3.5 w-1.5 translate-y-[2px] animate-pulse bg-blue-500 align-baseline" />
        )}
      </code>
    </pre>
  );
}

/**
 * Compute an erase-then-type morph between `from` and `to` for progress t in [0, 1].
 * Keeps any shared prefix ("export ") intact so the edit looks like real refactoring!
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
      style={{
        animation:
          "consistencyStatusPop 180ms cubic-bezier(0.34, 1.56, 0.64, 1) both",
      }}
      className={`origin-right text-[11px] ${colorClass}`}
    >
      {label}
    </span>
  );
}

export function ConsistencyDemo() {
  const [stage, setStage] = useState<Stage>(0);
  const [stageTime, setStageTime] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [inView, setInView] = useState(false);

  const containerRef = useRef<HTMLElement>(null);
  const stageTimeRef = useRef(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !inView) return;

    const duration = STAGE_DURATIONS_MS[stage];
    let rafId = 0;
    let lastNow: number | null = null;

    const tick = (now: number) => {
      if (lastNow === null) lastNow = now;
      const dt = now - lastNow;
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
    stageTimeRef.current = 0;
    setStageTime(0);
    setStage(next);
    setPlaying(true);
  };

  // --- Derive live code & status for each file from (stage, stageTime) ---

  // 1. users.ts (Stage 1: pops in first at 200ms -> "bam")
  let usersCode = USERS_BAD;
  let usersWarnActive = false;
  let usersCaret = false;
  let usersStatus: "none" | "warn" | "editing" | "fixed" = "none";
  const usersWarnLen = "export class UserController".length;

  if (stage === 1) {
    if (stageTime >= 200) {
      usersWarnActive = true;
      usersStatus = "warn";
    }
  } else if (stage === 2) {
    if (stageTime < 400) {
      usersCode = USERS_BAD;
      usersWarnActive = true;
      usersStatus = "warn";
    } else if (stageTime < 2700) {
      const t = (stageTime - 400) / 2300;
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

  // 2. orders.ts (Stage 1: pops in second at 620ms -> "bam")
  let ordersCode = ORDERS_BAD;
  let ordersWarnActive = false;
  let ordersCaret = false;
  let ordersStatus: "none" | "warn" | "editing" | "fixed" = "none";
  const ordersWarnLen = "export async function getOrders".length;

  if (stage === 1) {
    if (stageTime >= 620) {
      ordersWarnActive = true;
      ordersStatus = "warn";
    }
  } else if (stage === 2) {
    if (stageTime < 3000) {
      ordersCode = ORDERS_BAD;
      ordersWarnActive = true;
      ordersStatus = "warn";
    } else if (stageTime < 5300) {
      const t = (stageTime - 3000) / 2300;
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

  const invoicesChecked = stage > 1 || (stage === 1 && stageTime >= 920);

  // 3. billing.ts (Stage 3: typed in wrong style -> immediate warning -> refactored to right style)
  let billingVisible = false;
  let billingCode = "";
  let billingWarnActive = false;
  let billingCaret = false;
  const billingWarnLen = "export async function getBilling".length;
  let billingStatus:
    | "none"
    | "implementing"
    | "warn"
    | "refactoring"
    | "fixed" = "none";

  if (stage === 3) {
    billingVisible = true;
    if (stageTime < 2000) {
      const t = stageTime / 2000;
      billingCode = BILLING_BAD.slice(0, Math.round(BILLING_BAD.length * t));
      billingCaret = true;
      billingStatus = "implementing";
    } else if (stageTime < 3800) {
      billingCode = BILLING_BAD;
      billingWarnActive = true;
      billingStatus = "warn";
    } else if (stageTime < 6200) {
      const t = (stageTime - 3800) / 2400;
      billingCode = morphText(BILLING_BAD, BILLING_GOOD, t);
      billingCaret = true;
      billingStatus = "refactoring";
    } else {
      billingCode = BILLING_GOOD;
      billingStatus = "fixed";
    }
  }

  // Summary badge in top lint bar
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
      className="rounded-lg border border-solid border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900/70"
    >
      <style>{`
        @keyframes consistencyStatusPop {
          from {
            opacity: 0;
            transform: translateX(-5px) scale(0.92);
          }
          to {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }
      `}</style>
      {/* Screen-reader narrative: read once cleanly without repeating on animation loops */}
      <div className="sr-only">
        <p>
          Four-stage consistency demo. Stage 1, Inconsistent: users.ts uses a
          class controller, orders.ts uses a raw async function, and invoices.ts
          uses defineRoute. Stage 2, Add lint rules: enabling the
          require-define-route rule immediately flags users.ts and orders.ts
          with warnings. Stage 3, Refactor: both flagged files are rewritten to
          use defineRoute, bringing warnings to zero. Stage 4, New feature:
          someone adds billing.ts using the old raw-function style, immediately
          gets a lint warning, and rewrites it to defineRoute before it ever
          lands.
        </p>
      </div>

      {/* Header bar: stage selector + play/pause icon */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-neutral-200/80 p-0.5 dark:bg-neutral-950/70"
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
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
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

        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "Pause animation" : "Play animation"}
          title={playing ? "Pause" : "Play"}
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-solid border-neutral-300 text-neutral-700 transition-colors hover:bg-neutral-200 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          {playing ? (
            <svg
              viewBox="0 0 16 16"
              className="h-3.5 w-3.5 fill-current"
              aria-hidden="true"
            >
              <rect x="3.5" y="2.5" width="3" height="11" rx="0.75" />
              <rect x="9.5" y="2.5" width="3" height="11" rx="0.75" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 16 16"
              className="h-3.5 w-3.5 fill-current"
              aria-hidden="true"
            >
              <path d="M4.2 2.7a.75.75 0 0 1 1.13-.65l8.25 4.8a.75.75 0 0 1 0 1.3l-8.25 4.8A.75.75 0 0 1 4.2 12.3V2.7Z" />
            </svg>
          )}
        </button>
      </div>

      {/* Compact editor panel with fixed row heights (zero layout shift) */}
      <div
        aria-hidden="true"
        className="overflow-hidden rounded-md border border-solid border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950/70"
      >
        {/* Lint status bar */}
        <div className="flex h-8 items-center justify-between border-b border-solid border-neutral-200 bg-neutral-50/80 px-3 font-mono text-[11px] dark:border-neutral-800 dark:bg-neutral-900/70">
          <span className="text-neutral-500 dark:text-neutral-400">
            {stage === 0
              ? "eslint: no route-pattern rule"
              : "eslint: local/require-define-route"}
          </span>
          <div className="flex items-center gap-1.5 font-sans text-[11px] font-medium">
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

        {/* File 1: users.ts */}
        <div className="border-b border-solid border-neutral-100 px-3.5 py-2.5 dark:border-neutral-900">
          <div className="mb-1 flex h-4 items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              apps/api/routes/users.ts
            </span>
            <FileStatus
              status={usersStatus}
              warnText="⚠ Use defineRoute() instead of class controller"
            />
          </div>
          <div className="min-h-[20px]">
            <HighlightedCode
              code={usersCode}
              warnPrefixLength={usersWarnLen}
              warnActive={usersWarnActive}
              showCaret={usersCaret}
            />
          </div>
        </div>

        {/* File 2: orders.ts */}
        <div className="border-b border-solid border-neutral-100 px-3.5 py-2.5 dark:border-neutral-900">
          <div className="mb-1 flex h-4 items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              apps/api/routes/orders.ts
            </span>
            <FileStatus
              status={ordersStatus}
              warnText="⚠ Use defineRoute() instead of raw handler"
            />
          </div>
          <div className="min-h-[20px]">
            <HighlightedCode
              code={ordersCode}
              warnPrefixLength={ordersWarnLen}
              warnActive={ordersWarnActive}
              showCaret={ordersCaret}
            />
          </div>
        </div>

        {/* File 3: invoices.ts */}
        <div className="border-b border-solid border-neutral-100 px-3.5 py-2.5 dark:border-neutral-900">
          <div className="mb-1 flex h-4 items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              apps/api/routes/invoices.ts
            </span>
            <FileStatus status={invoicesChecked ? "fixed" : "none"} />
          </div>
          <div className="min-h-[20px]">
            <HighlightedCode code={INVOICES_GOOD} />
          </div>
        </div>

        {/* File 4: billing.ts (always reserved height so Stage 4 never shifts layout) */}
        <div
          className={`px-3.5 py-2.5 transition-opacity duration-300 ${
            billingVisible ? "opacity-100" : "opacity-35"
          }`}
        >
          <div className="mb-1 flex h-4 items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              {billingVisible
                ? "apps/api/routes/billing.ts (new)"
                : "apps/api/routes/billing.ts"}
            </span>
            <FileStatus
              status={billingStatus}
              warnText="⚠ Caught immediately: use defineRoute()"
            />
          </div>
          <div className="min-h-[20px]">
            {billingVisible ? (
              <HighlightedCode
                code={billingCode}
                warnPrefixLength={billingWarnLen}
                warnActive={billingWarnActive}
                showCaret={billingCaret}
              />
            ) : (
              <span className="font-mono text-[11.5px] text-neutral-400 dark:text-neutral-600">
                {"// new feature added in stage 4"}
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
