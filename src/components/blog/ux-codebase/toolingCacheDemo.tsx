"use client";

import { useEffect, useRef, useState } from "react";

type ArchMode = "tangled" | "clean";
type PackageId = "web" | "mobile" | "api" | "billing" | "logger";

interface PkgNode {
  id: PackageId;
  label: string;
  sub: string;
  x: number;
  y: number;
}

const NODE_WIDTH = 136;
const NODE_HEIGHT = 46;
const HALF_W = NODE_WIDTH / 2;
const HALF_H = NODE_HEIGHT / 2;

const NODES: PkgNode[] = [
  { id: "web", label: "apps/web", sub: "Frontend", x: 100, y: 58 },
  { id: "mobile", label: "apps/mobile", sub: "iOS & Android", x: 300, y: 58 },
  { id: "api", label: "apps/api", sub: "Backend", x: 500, y: 58 },
  { id: "billing", label: "packages/billing", sub: "Shared", x: 200, y: 174 },
  { id: "logger", label: "packages/logger", sub: "Shared", x: 400, y: 174 },
];

const NODE_MAP = Object.fromEntries(NODES.map((n) => [n.id, n])) as Record<
  PackageId,
  PkgNode
>;

interface DepEdge {
  from: PackageId;
  to: PackageId;
}

const CLEAN_EDGES: DepEdge[] = [
  { from: "web", to: "billing" },
  { from: "api", to: "billing" },
  { from: "api", to: "logger" },
  { from: "mobile", to: "logger" },
];

const TANGLED_EDGES: DepEdge[] = [
  ...CLEAN_EDGES,
  { from: "web", to: "api" },
  { from: "mobile", to: "web" },
  { from: "billing", to: "logger" },
  { from: "logger", to: "billing" },
];

/** Route every dependency edge cleanly from border to border, never crossing a node box. */
function depEdgePath(edge: DepEdge): string {
  const from = NODE_MAP[edge.from];
  const to = NODE_MAP[edge.to];

  // Top-row non-adjacent (web -> api): arc cleanly over apps/mobile
  if (edge.from === "web" && edge.to === "api") {
    const x1 = from.x;
    const y1 = from.y - HALF_H;
    const x2 = to.x;
    const y2 = to.y - HALF_H;
    return `M ${x1} ${y1} Q 300 -10, ${x2} ${y2 - 2}`;
  }

  // Bidirectional bottom-row (billing <-> logger): offset slight curves so both arrows stay distinct
  if (edge.from === "billing" && edge.to === "logger") {
    const x1 = from.x + HALF_W;
    const y1 = from.y - 7;
    const x2 = to.x - HALF_W;
    const y2 = to.y - 7;
    return `M ${x1} ${y1} Q ${(x1 + x2) / 2} ${y1 - 10}, ${x2 - 2} ${y2}`;
  }
  if (edge.from === "logger" && edge.to === "billing") {
    const x1 = from.x - HALF_W;
    const y1 = from.y + 7;
    const x2 = to.x + HALF_W;
    const y2 = to.y + 7;
    return `M ${x1} ${y1} Q ${(x1 + x2) / 2} ${y1 + 10}, ${x2 + 2} ${y2}`;
  }

  // Same-row adjacent (e.g. mobile -> web): straight horizontal between facing vertical edges
  if (from.y === to.y) {
    const goingRight = to.x > from.x;
    const x1 = goingRight ? from.x + HALF_W : from.x - HALF_W;
    const x2 = goingRight ? to.x - HALF_W - 2 : to.x + HALF_W + 2;
    return `M ${x1} ${from.y} L ${x2} ${to.y}`;
  }

  // Top row -> bottom row: smooth vertical S-curve from bottom edge to top edge
  const x1 = from.x;
  const y1 = from.y + HALF_H;
  const x2 = to.x;
  const y2 = to.y - HALF_H - 2;
  const my = (y1 + y2) / 2;
  return `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`;
}

function getAffected(arch: ArchMode, edited: PackageId): Set<PackageId> {
  if (arch === "tangled") {
    return new Set<PackageId>(["web", "mobile", "api", "billing", "logger"]);
  }
  const affected = new Set<PackageId>([edited]);
  // Reverse dependency traversal: if a package is edited, anything importing it must rebuild
  let changed = true;
  while (changed) {
    changed = false;
    for (const edge of CLEAN_EDGES) {
      if (affected.has(edge.to) && !affected.has(edge.from)) {
        affected.add(edge.from);
        changed = true;
      }
    }
  }
  return affected;
}

const AUTO_EDIT_SEQUENCE: PackageId[] = ["mobile", "web", "billing", "api"];

const toggleBase =
  "relative z-10 cursor-pointer rounded-md px-3 py-1 text-center text-xs font-medium transition-colors duration-200";
const toggleActive = "text-neutral-900 dark:text-neutral-100";
const toggleInactive =
  "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200";

export function ToolingCacheDemo() {
  const [arch, setArch] = useState<ArchMode>("clean");
  const [edited, setEdited] = useState<PackageId>("mobile");
  const [autoPlay, setAutoPlay] = useState(true);
  const [inView, setInView] = useState(false);

  const containerRef = useRef<HTMLElement>(null);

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
    if (!autoPlay || !inView) return;
    const timer = setInterval(() => {
      setEdited((prev) => {
        const idx = AUTO_EDIT_SEQUENCE.indexOf(prev);
        return AUTO_EDIT_SEQUENCE[(idx + 1) % AUTO_EDIT_SEQUENCE.length];
      });
    }, 2400);
    return () => clearInterval(timer);
  }, [autoPlay, inView]);

  const affected = getAffected(arch, edited);
  const edges = arch === "clean" ? CLEAN_EDGES : TANGLED_EDGES;
  const rebuiltCount = affected.size;
  const cachedCount = NODES.length - rebuiltCount;

  const selectPackage = (id: PackageId) => {
    setAutoPlay(false);
    setEdited(id);
  };

  return (
    <section
      ref={containerRef}
      aria-label="Build cache and dependency boundary demo"
      className="rounded-lg border border-solid border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900/70"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div
          className="relative grid grid-cols-2 rounded-lg bg-neutral-200/80 p-0.5 dark:bg-neutral-950/70"
          role="group"
          aria-label="Boundary structure"
        >
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-md bg-white shadow-xs transition-transform duration-200 ease-out dark:bg-neutral-800 ${
              arch === "clean" ? "translate-x-full" : "translate-x-0"
            }`}
          />
          <button
            type="button"
            aria-pressed={arch === "tangled"}
            onClick={() => setArch("tangled")}
            className={`${toggleBase} ${arch === "tangled" ? toggleActive : toggleInactive}`}
          >
            Tangled
          </button>
          <button
            type="button"
            aria-pressed={arch === "clean"}
            onClick={() => setArch("clean")}
            className={`${toggleBase} ${arch === "clean" ? toggleActive : toggleInactive}`}
          >
            Clean boundaries
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs tabular-nums">
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
            Rebuilt: {rebuiltCount}
          </span>
          <span className="rounded-full bg-green-100 px-2.5 py-0.5 font-medium text-green-800 dark:bg-green-950/60 dark:text-green-300">
            Cached: {cachedCount}
          </span>
        </div>
      </div>

      {/* Screen-reader live summary */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {arch === "clean" ? "Clean boundaries" : "Tangled dependencies"}.
        Editing {NODE_MAP[edited].label}: {rebuiltCount} packages rebuilt (
        {Array.from(affected)
          .map((id) => NODE_MAP[id].label)
          .join(", ")}
        ), {cachedCount} served from cache.
      </div>

      {/* Interactive SVG Graph */}
      <div className="rounded-md border border-solid border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-950/60">
        <svg
          viewBox="0 0 600 220"
          className="block h-auto w-full select-none"
          aria-hidden="true"
        >
          <defs>
            <marker
              id="dep-arrow-idle"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path
                d="M 1 1.5 L 8.5 5 L 1 8.5 z"
                className="fill-neutral-300 dark:fill-neutral-700"
              />
            </marker>
            <marker
              id="dep-arrow-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path
                d="M 1 1.5 L 8.5 5 L 1 8.5 z"
                className="fill-amber-400 dark:fill-amber-500"
              />
            </marker>
          </defs>

          {edges.map((edge, idx) => {
            const active = affected.has(edge.from) && affected.has(edge.to);
            return (
              <path
                key={`${edge.from}-${edge.to}-${idx}`}
                d={depEdgePath(edge)}
                fill="none"
                strokeWidth={active ? 1.85 : 1.25}
                markerEnd={
                  active ? "url(#dep-arrow-active)" : "url(#dep-arrow-idle)"
                }
                className={
                  active
                    ? "stroke-amber-400 transition-colors duration-300 dark:stroke-amber-500/80"
                    : "stroke-neutral-300 transition-colors duration-300 dark:stroke-neutral-700"
                }
              />
            );
          })}

          {NODES.map((node) => {
            const isEdited = node.id === edited;
            const isRebuilt = affected.has(node.id);
            const width = NODE_WIDTH;
            const height = NODE_HEIGHT;

            const rectClass = isEdited
              ? "fill-amber-50 stroke-amber-500 dark:fill-amber-950/70 dark:stroke-amber-400"
              : isRebuilt
                ? "fill-amber-50/70 stroke-amber-400 dark:fill-amber-950/40 dark:stroke-amber-500/70"
                : "fill-green-50/70 stroke-green-500/80 dark:fill-green-950/40 dark:stroke-green-600/80";

            const labelClass = isRebuilt
              ? "fill-amber-900 dark:fill-amber-200"
              : "fill-green-800 dark:fill-green-300";

            const statusText = isEdited
              ? "Edited · Rebuilt"
              : isRebuilt
                ? "Rebuilt"
                : "Cache hit";

            return (
              <g
                key={node.id}
                onClick={() => selectPackage(node.id)}
                className="cursor-pointer"
              >
                <rect
                  x={node.x - width / 2}
                  y={node.y - height / 2}
                  width={width}
                  height={height}
                  rx={8}
                  strokeWidth={isEdited ? 2 : 1.25}
                  className={`transition-all duration-300 ${rectClass}`}
                />
                <text
                  x={node.x}
                  y={node.y - 3}
                  textAnchor="middle"
                  fontSize={11.5}
                  className={`font-mono font-medium transition-colors duration-300 ${labelClass}`}
                >
                  {node.label}
                </text>
                <text
                  x={node.x}
                  y={node.y + 13}
                  textAnchor="middle"
                  fontSize={10}
                  className={`transition-colors duration-300 ${labelClass} opacity-80`}
                >
                  {statusText}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Accessible package buttons so keyboard/screen-reader users can trigger edits too */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
        <span className="text-neutral-500 dark:text-neutral-400">
          Edit a package:
        </span>
        {NODES.map((node) => (
          <button
            key={node.id}
            type="button"
            aria-pressed={edited === node.id}
            onClick={() => selectPackage(node.id)}
            className={`cursor-pointer rounded-md border border-solid px-2 py-0.5 font-mono text-[11px] transition-colors ${
              edited === node.id
                ? "border-amber-500 bg-amber-50 font-medium text-amber-900 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-200"
                : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800"
            }`}
          >
            {node.label}
          </button>
        ))}
      </div>
    </section>
  );
}
