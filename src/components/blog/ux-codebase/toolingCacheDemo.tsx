"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  AutoProgressBar,
  PlayPauseButton,
  SegmentedToggle,
  useInView,
  usePrefersReducedMotion,
} from "./shared";

type ArchMode = "tangled" | "clean";
type PackageId = "web" | "mobile" | "api" | "billing" | "logger";

interface PkgNode {
  id: PackageId;
  label: string;
  x: number;
  y: number;
}

const NODE_WIDTH = 136;
const NODE_HEIGHT = 46;
const HALF_W = NODE_WIDTH / 2;
const HALF_H = NODE_HEIGHT / 2;

const NODES: PkgNode[] = [
  { id: "web", label: "apps/web", x: 100, y: 58 },
  { id: "mobile", label: "apps/mobile", x: 300, y: 58 },
  { id: "api", label: "apps/api", x: 500, y: 58 },
  { id: "billing", label: "packages/billing", x: 200, y: 174 },
  { id: "logger", label: "packages/logger", x: 400, y: 174 },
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

/**
 * Realistic acyclic tangled graph: apps import each other's internals (`web -> api`,
 * `mobile -> api`) and `billing` depends on `logger`, so low-level edits cascade widely.
 */
const TANGLED_EDGES: DepEdge[] = [
  ...CLEAN_EDGES,
  { from: "web", to: "api" },
  { from: "mobile", to: "api" },
  { from: "mobile", to: "billing" },
  { from: "billing", to: "logger" },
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

  // Same-row adjacent (mobile -> api, billing -> logger): straight horizontal between facing edges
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

/** True reverse-dependency traversal: anything importing an affected package must rebuild. */
function getAffected(edges: DepEdge[], edited: PackageId): Set<PackageId> {
  const affected = new Set<PackageId>([edited]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const edge of edges) {
      if (affected.has(edge.to) && !affected.has(edge.from)) {
        affected.add(edge.from);
        changed = true;
      }
    }
  }
  return affected;
}

const AUTO_EDIT_SEQUENCE: PackageId[] = ["api", "logger", "billing", "mobile"];

const ARCH_OPTIONS = [
  { value: "tangled", label: "Tangled" },
  { value: "clean", label: "Clean boundaries" },
] as const;

export function ToolingCacheDemo() {
  const idPrefix = useId();
  const reducedMotion = usePrefersReducedMotion();
  const [arch, setArch] = useState<ArchMode>("clean");
  const [edited, setEdited] = useState<PackageId>("api");
  const [userPlaying, setUserPlaying] = useState<boolean | null>(null);
  const [srAnnouncement, setSrAnnouncement] = useState("");

  const containerRef = useRef<HTMLElement>(null);
  const inView = useInView(containerRef);
  const playing = userPlaying ?? !reducedMotion;

  useEffect(() => {
    if (!playing || !inView) return;
    const timer = setInterval(() => {
      setEdited((prev) => {
        const idx = AUTO_EDIT_SEQUENCE.indexOf(prev);
        return AUTO_EDIT_SEQUENCE[(idx + 1) % AUTO_EDIT_SEQUENCE.length];
      });
    }, 2600);
    return () => clearInterval(timer);
  }, [playing, inView]);

  const edges = arch === "clean" ? CLEAN_EDGES : TANGLED_EDGES;
  const affected = getAffected(edges, edited);
  const rebuiltCount = affected.size;
  const cachedCount = NODES.length - rebuiltCount;

  const announce = (nextArch: ArchMode, nextEdited: PackageId) => {
    const nextEdges = nextArch === "clean" ? CLEAN_EDGES : TANGLED_EDGES;
    const nextAffected = getAffected(nextEdges, nextEdited);
    const rebuilt = nextAffected.size;
    const cached = NODES.length - rebuilt;
    setSrAnnouncement(
      `${nextArch === "clean" ? "Clean boundaries" : "Tangled dependencies"}. Editing ${NODE_MAP[nextEdited].label}: ${rebuilt} ${rebuilt === 1 ? "package" : "packages"} rebuilt (${Array.from(
        nextAffected,
      )
        .map((id) => NODE_MAP[id].label)
        .join(", ")}), ${cached} skipped from cache.`,
    );
  };

  const handleArchChange = (next: ArchMode) => {
    setArch(next);
    announce(next, edited);
  };

  const selectPackage = (id: PackageId) => {
    setUserPlaying(false);
    setEdited(id);
    announce(arch, id);
  };

  const idleArrowId = `${idPrefix}-dep-arrow-idle`;
  const activeArrowId = `${idPrefix}-dep-arrow-active`;

  return (
    <section
      ref={containerRef}
      aria-label="Build cache and dependency boundary demo"
      className="rounded-lg border border-solid border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900/70"
    >
      {/* Static screen-reader & SSR summary covering BOTH Tangled and Clean topologies */}
      <div className="sr-only">
        <p>
          Dependency and build-cache comparison across five packages: apps/web,
          apps/mobile, apps/api, packages/billing, and packages/logger. In Clean
          boundaries, apps/web and apps/api depend on packages/billing, while
          apps/api and apps/mobile depend on packages/logger; editing apps/api
          rebuilds only 1 package and skips 4 from cache. In Tangled
          dependencies, apps/web and apps/mobile also import apps/api directly
          and packages/billing depends on packages/logger; editing apps/api
          rebuilds 3 packages, and editing packages/logger cascades to all 5
          packages with 0 cache hits. Use the buttons below to test editing any
          package.
        </p>
      </div>

      {/* Interaction-only live region (never fires on auto-play timer) */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {srAnnouncement}
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <SegmentedToggle
          label="Boundary structure"
          options={ARCH_OPTIONS}
          value={arch}
          onChange={handleArchChange}
        />

        <div className="flex items-center gap-2 text-xs tabular-nums">
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
            Rebuilt: {rebuiltCount}
          </span>
          <span className="rounded-full bg-green-100 px-2.5 py-0.5 font-medium text-green-800 dark:bg-green-950/60 dark:text-green-300">
            Cached: {cachedCount}
          </span>
          <PlayPauseButton
            playing={playing}
            onToggle={() => setUserPlaying(!playing)}
            pauseLabel="Pause cache demo"
            playLabel="Play cache demo"
          />
        </div>
      </div>

      {/* Interactive SVG Graph */}
      <div className="relative overflow-hidden rounded-md border border-solid border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-950/60">
        {playing && !reducedMotion && (
          <AutoProgressBar
            key={`${arch}-${edited}`}
            active={inView}
            durationMs={2600}
            tone="amber"
          />
        )}
        <svg
          viewBox="0 0 600 220"
          className="block h-auto w-full select-none"
          aria-hidden="true"
        >
          <defs>
            <marker
              id={idleArrowId}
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
              id={activeArrowId}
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
                  active ? `url(#${activeArrowId})` : `url(#${idleArrowId})`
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
                : "Cached (skipped)";

            return (
              <g
                key={node.id}
                onClick={() => selectPackage(node.id)}
                className="cursor-pointer"
              >
                <rect
                  x={node.x - HALF_W}
                  y={node.y - HALF_H}
                  width={NODE_WIDTH}
                  height={NODE_HEIGHT}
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

        <p
          aria-hidden="true"
          className="mt-1 text-center text-[11px] text-neutral-400 dark:text-neutral-500"
        >
          Arrow = depends on · Changes ripple back to anything that imports the
          edited package
        </p>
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
            className={`cursor-pointer rounded-md border border-solid px-2 py-0.5 font-mono text-[11px] font-medium transition-colors ${
              edited === node.id
                ? "border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-200"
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
