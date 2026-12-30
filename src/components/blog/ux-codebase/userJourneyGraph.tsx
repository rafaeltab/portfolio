"use client";

import { useEffect, useRef, useState } from "react";

type NodeId =
  | "home"
  | "pricing"
  | "login"
  | "dashboard"
  | "settings"
  | "invoices"
  | "projects"
  | "list-items"
  | "list-actions"
  | "add-invoice"
  | "export-invoices";

interface GraphNode {
  id: NodeId;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface GraphEdge {
  from: NodeId;
  to: NodeId;
}

const NODES: GraphNode[] = [
  { id: "home", label: "Home", x: 0, y: 0, width: 104, height: 40 },
  { id: "pricing", label: "Pricing", x: 200, y: -62, width: 112, height: 40 },
  { id: "login", label: "Login", x: 200, y: 48, width: 112, height: 40 },
  {
    id: "dashboard",
    label: "Dashboard",
    x: 400,
    y: 48,
    width: 124,
    height: 40,
  },
  { id: "settings", label: "Settings", x: 610, y: -32, width: 116, height: 40 },
  { id: "invoices", label: "Invoices", x: 610, y: 48, width: 116, height: 40 },
  { id: "projects", label: "Projects", x: 610, y: 128, width: 116, height: 40 },
  {
    id: "list-items",
    label: "List items",
    x: 820,
    y: 10,
    width: 122,
    height: 40,
  },
  {
    id: "list-actions",
    label: "List actions",
    x: 820,
    y: 86,
    width: 122,
    height: 40,
  },
  {
    id: "add-invoice",
    label: "Add invoice",
    x: 1035,
    y: 48,
    width: 132,
    height: 40,
  },
  {
    id: "export-invoices",
    label: "Export invoices",
    x: 1035,
    y: 124,
    width: 142,
    height: 40,
  },
];

const EDGES: GraphEdge[] = [
  { from: "home", to: "pricing" },
  { from: "home", to: "login" },
  { from: "login", to: "dashboard" },
  { from: "dashboard", to: "settings" },
  { from: "dashboard", to: "invoices" },
  { from: "dashboard", to: "projects" },
  { from: "invoices", to: "list-items" },
  { from: "invoices", to: "list-actions" },
  { from: "list-actions", to: "add-invoice" },
  { from: "list-actions", to: "export-invoices" },
];

const JOURNEY: NodeId[] = [
  "home",
  "login",
  "dashboard",
  "invoices",
  "list-actions",
  "export-invoices",
];

const NODE_MAP = Object.fromEntries(NODES.map((n) => [n.id, n])) as Record<
  NodeId,
  GraphNode
>;

const VIEW_WIDTH = 560;
const VIEW_HEIGHT = 250;
const CENTER_X = VIEW_WIDTH / 2;
const CENTER_Y = VIEW_HEIGHT / 2;

const STEP_DURATION_MS = 2800;
const FINAL_STEP_DURATION_MS = 3600;

function edgePath(from: GraphNode, to: GraphNode): string {
  const x1 = from.x + from.width / 2;
  const y1 = from.y;
  const x2 = to.x - to.width / 2;
  const y2 = to.y;
  const mx = (x1 + x2) / 2;
  return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
}

export function UserJourneyGraph() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [inView, setInView] = useState(false);
  const [progress, setProgress] = useState(0);
  const progressRef = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);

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

    const duration =
      step === JOURNEY.length - 1 ? FINAL_STEP_DURATION_MS : STEP_DURATION_MS;
    let rafId = 0;
    let lastTime: number | null = null;

    const tick = (now: number) => {
      if (lastTime === null) lastTime = now;
      const delta = now - lastTime;
      lastTime = now;

      const next = progressRef.current + delta / duration;
      if (next >= 1) {
        progressRef.current = 0;
        setProgress(0);
        setStep((s) => (s + 1) % JOURNEY.length);
        return;
      }

      progressRef.current = next;
      setProgress(next);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [step, playing, inView]);

  const activeNodeId = JOURNEY[step];
  const activeNode = NODE_MAP[activeNodeId];
  const prevNodeId = step > 0 ? JOURNEY[step - 1] : null;
  const nextNodeId = step < JOURNEY.length - 1 ? JOURNEY[step + 1] : null;

  const directChildren = new Set(
    EDGES.filter((e) => e.from === activeNodeId).map((e) => e.to),
  );

  const cameraX = CENTER_X - activeNode.x;
  const cameraY = CENTER_Y - activeNode.y;

  const jumpToStep = (index: number) => {
    progressRef.current = 0;
    setProgress(0);
    setStep(index);
    setPlaying(false);
  };

  return (
    <div
      ref={containerRef}
      className="rounded-lg border border-solid border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900/70"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div aria-hidden="true" className="flex items-center gap-2">
          <span className="font-medium text-neutral-500 dark:text-neutral-400">
            Goal:
          </span>
          <span className="rounded-full bg-neutral-200/80 px-2.5 py-0.5 font-medium text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200">
            Export invoices
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="tabular-nums text-neutral-500 dark:text-neutral-400"
          >
            Step {step + 1} / {JOURNEY.length}
          </span>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "Pause journey" : "Play journey"}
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
      </div>

      {/* Screen-reader narrative: tells the full journey once without repeating on animation loops */}
      <div className="sr-only">
        <p>
          User journey diagram. Goal: Export invoices. You start at Home. From
          here you can see Pricing and Login, so you go to Login. From Login you
          can see Dashboard, so you go to Dashboard. From Dashboard you can see
          Settings, Invoices, and Projects, so you go to Invoices. From Invoices
          you can see List items and List actions, so you go to List actions.
          From List actions you can see Add invoice and Export invoices, so you
          choose Export invoices and reach the goal.
        </p>
      </div>

      {/* Zoomed-in viewport with fog-of-war edges */}
      <div
        aria-hidden="true"
        className="relative overflow-hidden rounded-md border border-solid border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950"
      >
        <svg
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          className="block h-auto w-full select-none"
        >
          <defs>
            {NODES.map((node) => (
              <clipPath key={node.id} id={`node-clip-${node.id}`}>
                <rect
                  x={node.x - node.width / 2}
                  y={node.y - node.height / 2}
                  width={node.width}
                  height={node.height}
                  rx={8}
                />
              </clipPath>
            ))}
          </defs>

          <g
            style={{
              transform: `translate(${cameraX}px, ${cameraY}px)`,
              transition: "transform 650ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            {/* Edges */}
            {EDGES.map((edge) => {
              const from = NODE_MAP[edge.from];
              const to = NODE_MAP[edge.to];

              const isOutgoing = edge.from === activeNodeId;
              const isIncomingFromPrev =
                prevNodeId !== null &&
                edge.from === prevNodeId &&
                edge.to === activeNodeId;
              const isNextEdge = isOutgoing && edge.to === nextNodeId;

              let opacity = 0.08;
              let strokeClass = "stroke-neutral-300 dark:stroke-neutral-700";
              let strokeWidth = 1.25;

              if (isIncomingFromPrev) {
                opacity = 0.55;
                strokeClass =
                  activeNodeId === "export-invoices"
                    ? "stroke-green-500"
                    : "stroke-blue-500";
                strokeWidth = 2;
              } else if (isNextEdge) {
                opacity = 0.85;
                strokeClass = "stroke-neutral-400 dark:stroke-neutral-500";
                strokeWidth = 1.75;
              } else if (isOutgoing) {
                opacity = 0.65;
                strokeClass = "stroke-neutral-300 dark:stroke-neutral-600";
                strokeWidth = 1.5;
              }

              return (
                <path
                  key={`${edge.from}-${edge.to}`}
                  d={edgePath(from, to)}
                  fill="none"
                  strokeWidth={strokeWidth}
                  style={{ opacity, transition: "opacity 450ms ease" }}
                  className={strokeClass}
                />
              );
            })}

            {/* Nodes */}
            {NODES.map((node) => {
              const isActive = node.id === activeNodeId;
              const isGoalReached = isActive && node.id === "export-invoices";
              const isDirectChild = directChildren.has(node.id);
              const isPrev = node.id === prevNodeId;
              const journeyIdx = JOURNEY.indexOf(node.id);

              let nodeOpacity = 0.08;
              if (isActive) nodeOpacity = 1;
              else if (isDirectChild) nodeOpacity = 0.92;
              else if (isPrev) nodeOpacity = 0.5;

              let rectClasses =
                "fill-white stroke-neutral-300 dark:fill-neutral-900 dark:stroke-neutral-700";
              let textClasses = "fill-neutral-600 dark:fill-neutral-300";

              if (isGoalReached) {
                rectClasses =
                  "fill-white stroke-green-500 dark:fill-neutral-900 dark:stroke-green-500";
                textClasses =
                  "fill-green-700 dark:fill-green-300 font-semibold";
              } else if (isActive) {
                rectClasses =
                  "fill-white stroke-blue-500 dark:fill-neutral-900 dark:stroke-blue-500";
                textClasses = "fill-blue-700 dark:fill-blue-300 font-semibold";
              } else if (isDirectChild) {
                rectClasses =
                  "fill-neutral-50 stroke-neutral-300 dark:fill-neutral-900 dark:stroke-neutral-600";
                textClasses = "fill-neutral-800 dark:fill-neutral-200";
              }

              return (
                <g
                  key={node.id}
                  style={{
                    opacity: nodeOpacity,
                    transition: "opacity 450ms ease",
                  }}
                  onClick={() => {
                    if (journeyIdx !== -1) jumpToStep(journeyIdx);
                  }}
                  className={journeyIdx !== -1 ? "cursor-pointer" : undefined}
                >
                  {/* Base node background */}
                  <rect
                    x={node.x - node.width / 2}
                    y={node.y - node.height / 2}
                    width={node.width}
                    height={node.height}
                    rx={8}
                    strokeWidth={isActive ? 2 : 1.25}
                    className={`transition-colors duration-300 ${rectClasses}`}
                  />

                  {/* Timer fill inside the active node */}
                  {isActive && (
                    <rect
                      x={node.x - node.width / 2}
                      y={node.y - node.height / 2}
                      width={Math.max(0, node.width * progress)}
                      height={node.height}
                      clipPath={`url(#node-clip-${node.id})`}
                      className={
                        isGoalReached
                          ? "fill-green-500/20 dark:fill-green-400/25"
                          : "fill-blue-500/20 dark:fill-blue-400/25"
                      }
                    />
                  )}

                  {/* Re-draw crisp border on top of fill */}
                  {isActive && (
                    <rect
                      x={node.x - node.width / 2}
                      y={node.y - node.height / 2}
                      width={node.width}
                      height={node.height}
                      rx={8}
                      fill="none"
                      strokeWidth={2}
                      className={
                        isGoalReached ? "stroke-green-500" : "stroke-blue-500"
                      }
                    />
                  )}

                  <text
                    x={node.x}
                    y={node.y + 4.5}
                    textAnchor="middle"
                    fontSize={12.5}
                    className={`transition-colors duration-300 ${textClasses}`}
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Fog-of-war edge gradients (light & dark) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_62%_78%_at_50%_50%,transparent_48%,rgba(255,255,255,0.92)_100%)] dark:bg-[radial-gradient(ellipse_62%_78%_at_50%_50%,transparent_48%,rgba(10,10,10,0.94)_100%)]"
        />
      </div>

      {/* Breadcrumb footer */}
      <div
        aria-hidden="true"
        className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400"
      >
        {JOURNEY.map((id, i) => {
          const active = i === step;
          const reached = i <= step;
          return (
            <span key={id} className="inline-flex items-center gap-1.5">
              {i > 0 && <span aria-hidden="true">→</span>}
              <button
                type="button"
                onClick={() => jumpToStep(i)}
                className={`cursor-pointer rounded px-1.5 py-0.5 transition-colors ${
                  active && id === "export-invoices"
                    ? "bg-green-100 font-medium text-green-700 dark:bg-green-950/70 dark:text-green-300"
                    : active
                      ? "bg-blue-100 font-medium text-blue-700 dark:bg-blue-950/70 dark:text-blue-300"
                      : reached
                        ? "text-neutral-800 dark:text-neutral-200"
                        : "text-neutral-400 dark:text-neutral-500"
                }`}
              >
                {NODE_MAP[id].label}
              </button>
            </span>
          );
        })}
      </div>
    </div>
  );
}
