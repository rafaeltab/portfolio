"use client";

import { useEffect, useRef, useState } from "react";

type LayoutMode = "confusing" | "clear";
type ControlMode = "auto" | "manual";

interface TreeNode {
  id: string;
  name: string;
  type: "folder" | "file";
  isTarget?: boolean;
  children?: TreeNode[];
}

const CONFUSING_TREE: TreeNode[] = [
  {
    id: "c-src",
    name: "src",
    type: "folder",
    children: [
      {
        id: "c-components",
        name: "components",
        type: "folder",
        children: [
          { id: "c-btn", name: "Button.tsx", type: "file" },
          { id: "c-settings-modal", name: "SettingsModal.tsx", type: "file" },
        ],
      },
      {
        id: "c-services",
        name: "services",
        type: "folder",
        children: [
          { id: "c-auth", name: "authService.ts", type: "file" },
          { id: "c-stripe", name: "stripe.ts", type: "file" },
        ],
      },
      {
        id: "c-utils",
        name: "utils",
        type: "folder",
        children: [
          { id: "c-logger", name: "log.ts", type: "file" },
          { id: "c-config", name: "config.ts", type: "file" },
          {
            id: "c-misc",
            name: "misc",
            type: "folder",
            children: [
              { id: "c-cleanup", name: "gitCleanup.sh", type: "file" },
              {
                id: "c-target",
                name: "settingsHandler.ts",
                type: "file",
                isTarget: true,
              },
            ],
          },
        ],
      },
    ],
  },
];

const CLEAR_TREE: TreeNode[] = [
  {
    id: "s-apps",
    name: "apps",
    type: "folder",
    children: [
      {
        id: "s-mobile",
        name: "mobile",
        type: "folder",
        children: [
          { id: "s-mobile-settings", name: "settings.screen.tsx", type: "file" },
        ],
      },
      {
        id: "s-api",
        name: "api",
        type: "folder",
        children: [
          {
            id: "s-api-settings",
            name: "settings",
            type: "folder",
            children: [
              {
                id: "s-target",
                name: "handler.ts",
                type: "file",
                isTarget: true,
              },
            ],
          },
          { id: "s-api-billing", name: "billing", type: "folder", children: [] },
        ],
      },
    ],
  },
  {
    id: "s-packages",
    name: "packages",
    type: "folder",
    children: [{ id: "s-logger", name: "logger", type: "folder", children: [] }],
  },
  {
    id: "s-scripts",
    name: "scripts",
    type: "folder",
    children: [
      { id: "s-stale", name: "cleanup-stale-branches.ts", type: "file" },
    ],
  },
  {
    id: "s-infra",
    name: "infra",
    type: "folder",
    children: [{ id: "s-tf", name: "main.tf", type: "file" }],
  },
];

interface AutoStep {
  expanded: string[];
  target: string;
  found: boolean;
  clicksTarget: boolean;
  duration: number;
}

const CONFUSING_AUTO_STEPS: AutoStep[] = [
  {
    expanded: [],
    target: "c-src",
    found: false,
    clicksTarget: true,
    duration: 1650,
  },
  {
    expanded: ["c-src"],
    target: "c-services",
    found: false,
    clicksTarget: true,
    duration: 1650,
  },
  {
    expanded: ["c-src", "c-services"],
    target: "c-utils",
    found: false,
    clicksTarget: true,
    duration: 1650,
  },
  {
    expanded: ["c-src", "c-services", "c-utils"],
    target: "c-misc",
    found: false,
    clicksTarget: true,
    duration: 1650,
  },
  {
    expanded: ["c-src", "c-services", "c-utils", "c-misc"],
    target: "c-target",
    found: false,
    clicksTarget: true,
    duration: 1650,
  },
  {
    expanded: ["c-src", "c-services", "c-utils", "c-misc"],
    target: "c-target",
    found: true,
    clicksTarget: false,
    duration: 2800,
  },
];

const CLEAR_AUTO_STEPS: AutoStep[] = [
  {
    expanded: [],
    target: "s-apps",
    found: false,
    clicksTarget: true,
    duration: 1650,
  },
  {
    expanded: ["s-apps"],
    target: "s-api",
    found: false,
    clicksTarget: true,
    duration: 1650,
  },
  {
    expanded: ["s-apps", "s-api"],
    target: "s-api-settings",
    found: false,
    clicksTarget: true,
    duration: 1650,
  },
  {
    expanded: ["s-apps", "s-api", "s-api-settings"],
    target: "s-target",
    found: false,
    clicksTarget: true,
    duration: 1650,
  },
  {
    expanded: ["s-apps", "s-api", "s-api-settings"],
    target: "s-target",
    found: true,
    clicksTarget: false,
    duration: 2800,
  },
];

const toggleBase =
  "relative z-10 cursor-pointer rounded-md px-3 py-1 text-center text-xs font-medium transition-colors duration-200";
const toggleActive = "text-neutral-900 dark:text-neutral-100";
const toggleInactive =
  "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200";

export function FolderTreeExplorer() {
  const [layout, setLayout] = useState<LayoutMode>("clear");
  const [mode, setMode] = useState<ControlMode>("auto");

  const [autoStep, setAutoStep] = useState(0);
  const [inView, setInView] = useState(false);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | null>(
    null,
  );
  const [hoveredTarget, setHoveredTarget] = useState<string | null>(null);
  const [pressedTarget, setPressedTarget] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);

  // Manual mode state
  const [manualExpanded, setManualExpanded] = useState<string[]>([]);
  const [clicks, setClicks] = useState(0);
  const [manualFound, setManualFound] = useState(false);
  const [lastMiss, setLastMiss] = useState<string | null>(null);
  const [srAnnouncement, setSrAnnouncement] = useState("");

  const containerRef = useRef<HTMLElement>(null);
  const treeRef = useRef<HTMLDivElement>(null);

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

  const resetInteraction = () => {
    setAutoStep(0);
    setManualExpanded([]);
    setClicks(0);
    setManualFound(false);
    setLastMiss(null);
    setHoveredTarget(null);
    setPressedTarget(null);
    setSrAnnouncement("");
  };

  const triggerTransition = (callback: () => void) => {
    setSwitching(true);
    setTimeout(() => {
      callback();
      setSwitching(false);
    }, 140);
  };

  const handleLayoutChange = (next: LayoutMode) => {
    if (next === layout) return;
    triggerTransition(() => {
      setLayout(next);
      resetInteraction();
    });
  };

  const handleModeChange = (next: ControlMode) => {
    if (next === mode) return;
    triggerTransition(() => {
      setMode(next);
      resetInteraction();
    });
  };

  const steps = layout === "clear" ? CLEAR_AUTO_STEPS : CONFUSING_AUTO_STEPS;
  const currentAuto = steps[autoStep % steps.length];
  const activeTarget = mode === "auto" ? currentAuto.target : null;

  useEffect(() => {
    if (mode !== "auto" || !inView) return;
    const delay = currentAuto.duration;

    const hoverTimer = setTimeout(() => {
      setHoveredTarget(activeTarget);
    }, 760);

    const pressTimer = currentAuto.clicksTarget
      ? setTimeout(
          () => {
            setPressedTarget(activeTarget);
          },
          Math.max(900, delay - 240),
        )
      : undefined;

    const advanceTimer = setTimeout(() => {
      setHoveredTarget(null);
      setPressedTarget(null);
      setAutoStep((s) => (s + 1) % steps.length);
    }, delay);

    return () => {
      clearTimeout(hoverTimer);
      if (pressTimer) clearTimeout(pressTimer);
      clearTimeout(advanceTimer);
    };
  }, [
    mode,
    layout,
    autoStep,
    inView,
    activeTarget,
    currentAuto.duration,
    currentAuto.clicksTarget,
    steps.length,
  ]);

  useEffect(() => {
    if (mode !== "auto" || !activeTarget) return;

    const updatePosition = () => {
      const box = treeRef.current;
      if (!box) return;
      const target = box.querySelector<HTMLElement>(
        `[data-tree-id="${CSS.escape(activeTarget)}"]`,
      );
      if (!target) return;

      const boxRect = box.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      setPointerPos({
        x: targetRect.left - boxRect.left + Math.min(targetRect.width * 0.6, 130),
        y: targetRect.top - boxRect.top + targetRect.height * 0.6,
      });
    };

    const delayTimer = setTimeout(updatePosition, 200);
    window.addEventListener("resize", updatePosition);
    return () => {
      clearTimeout(delayTimer);
      window.removeEventListener("resize", updatePosition);
    };
  }, [mode, layout, autoStep, activeTarget]);

  const expandedSet = new Set(
    mode === "auto" ? currentAuto.expanded : manualExpanded,
  );
  const isGoalFound = mode === "auto" ? currentAuto.found : manualFound;
  const tree = layout === "clear" ? CLEAR_TREE : CONFUSING_TREE;

  const handleNodeClick = (node: TreeNode) => {
    if (mode !== "manual") return;
    const nextClicks = clicks + 1;
    setClicks(nextClicks);

    if (node.type === "folder") {
      setManualExpanded((prev) => {
        const isOpen = prev.includes(node.id);
        setSrAnnouncement(
          `${isOpen ? "Collapsed" : "Expanded"} folder ${node.name}.`,
        );
        return isOpen ? prev.filter((id) => id !== node.id) : [...prev, node.id];
      });
    } else if (node.isTarget) {
      setManualFound(true);
      setLastMiss(null);
      setSrAnnouncement(
        `Goal reached: found ${node.name} in ${nextClicks} ${nextClicks === 1 ? "click" : "clicks"}.`,
      );
    } else {
      setLastMiss(node.id);
      setSrAnnouncement(`${node.name} is not the backend settings handler.`);
    }
  };

  const renderNodes = (nodes: TreeNode[], depth = 0) =>
    nodes.map((node) => {
      const isOpen = expandedSet.has(node.id);
      const isHovered = mode === "auto" && hoveredTarget === node.id;
      const isPressed = mode === "auto" && pressedTarget === node.id;
      const isFoundNode = isGoalFound && node.isTarget;
      const isMiss = mode === "manual" && lastMiss === node.id;

      return (
        <div key={node.id}>
          <button
            type="button"
            data-tree-id={node.id}
            aria-expanded={node.type === "folder" ? isOpen : undefined}
            disabled={mode === "auto"}
            onClick={() => handleNodeClick(node)}
            style={{ paddingLeft: `${depth * 18 + 10}px` }}
            className={`flex w-full items-center gap-2 rounded-md py-1.5 pr-3 text-left font-mono text-xs transition-all ${
              mode === "manual" ? "cursor-pointer" : "cursor-default"
            } ${isPressed ? "scale-[0.99]" : ""} ${
              isFoundNode
                ? "bg-green-100 font-semibold text-green-800 dark:bg-green-950/70 dark:text-green-300"
                : isHovered
                  ? "bg-neutral-200/70 text-neutral-900 dark:bg-neutral-800 dark:text-neutral-100"
                  : isMiss
                    ? "text-neutral-400 line-through dark:text-neutral-500"
                    : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800/60"
            }`}
          >
            {node.type === "folder" ? (
              <svg
                viewBox="0 0 16 16"
                className={`h-3 w-3 shrink-0 stroke-current text-neutral-400 transition-transform duration-150 dark:text-neutral-500 ${
                  isOpen ? "rotate-90" : ""
                }`}
                fill="none"
                strokeWidth="1.75"
                aria-hidden="true"
              >
                <path
                  d="M6 3.5L10.5 8L6 12.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <span className="inline-block w-3 shrink-0 text-center text-neutral-400 dark:text-neutral-500">
                ·
              </span>
            )}
            <span>
              {node.name}
              {node.type === "folder" ? "/" : ""}
            </span>
          </button>

          {node.type === "folder" && isOpen && node.children && (
            <div>{renderNodes(node.children, depth + 1)}</div>
          )}
        </div>
      );
    });

  return (
    <section
      ref={containerRef}
      aria-label="Folder structure wayfinding demo"
      className="rounded-lg border border-solid border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900/70"
    >
      {/* Controls bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="relative grid grid-cols-2 rounded-lg bg-neutral-200/80 p-0.5 dark:bg-neutral-950/70"
            role="group"
            aria-label="Repository structure"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-md bg-white shadow-xs transition-transform duration-200 ease-out dark:bg-neutral-800 ${
                layout === "clear" ? "translate-x-full" : "translate-x-0"
              }`}
            />
            <button
              type="button"
              aria-pressed={layout === "confusing"}
              onClick={() => handleLayoutChange("confusing")}
              className={`${toggleBase} ${layout === "confusing" ? toggleActive : toggleInactive}`}
            >
              Mixed
            </button>
            <button
              type="button"
              aria-pressed={layout === "clear"}
              onClick={() => handleLayoutChange("clear")}
              className={`${toggleBase} ${layout === "clear" ? toggleActive : toggleInactive}`}
            >
              Separated
            </button>
          </div>

          <div
            className="relative grid grid-cols-2 rounded-lg bg-neutral-200/80 p-0.5 dark:bg-neutral-950/70"
            role="group"
            aria-label="Interaction mode"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-md bg-white shadow-xs transition-transform duration-200 ease-out dark:bg-neutral-800 ${
                mode === "manual" ? "translate-x-full" : "translate-x-0"
              }`}
            />
            <button
              type="button"
              aria-pressed={mode === "auto"}
              onClick={() => handleModeChange("auto")}
              className={`${toggleBase} ${mode === "auto" ? toggleActive : toggleInactive}`}
            >
              Auto
            </button>
            <button
              type="button"
              aria-pressed={mode === "manual"}
              onClick={() => handleModeChange("manual")}
              className={`${toggleBase} ${mode === "manual" ? toggleActive : toggleInactive}`}
            >
              Manual
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-neutral-500 dark:text-neutral-400">
            Goal:{" "}
            <strong className="font-medium text-neutral-800 dark:text-neutral-200">
              Backend settings handler
            </strong>
          </span>
          {isGoalFound ? (
            <span className="rounded-full bg-green-100 px-2 py-0.5 font-medium tabular-nums text-green-700 dark:bg-green-950/70 dark:text-green-300">
              {mode === "manual"
                ? `Found in ${clicks} ${clicks === 1 ? "click" : "clicks"}`
                : "Found"}
            </span>
          ) : mode === "manual" ? (
            <span className="rounded-full bg-neutral-200/80 px-2 py-0.5 font-medium tabular-nums text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
              Clicks: {clicks}
            </span>
          ) : null}
          {mode === "manual" && (clicks > 0 || manualFound) && (
            <button
              type="button"
              onClick={resetInteraction}
              className="cursor-pointer text-xs text-neutral-500 underline hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Screen-reader support */}
      {mode === "auto" ? (
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {layout === "confusing" ? (
            <p>
              Auto demo of a mixed folder structure. Goal: find the backend
              settings handler. Opening src shows components, services, and
              utils. Checking services shows only authService and stripe.
              Opening utils and then misc finally reveals settingsHandler.ts
              next to an unrelated git cleanup script. Switch to Manual mode to
              explore the folders yourself.
            </p>
          ) : (
            <p>
              Auto demo of a separated folder structure. Goal: find the backend
              settings handler. The top level separates apps, packages, scripts,
              and infra. Opening apps shows mobile and api. Opening api, then
              settings, leads directly to handler.ts. Switch to Manual mode to
              explore the folders yourself.
            </p>
          )}
        </div>
      ) : (
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {srAnnouncement}
        </div>
      )}

      {/* Folder Tree Window */}
      <div
        ref={treeRef}
        aria-hidden={mode === "auto" ? true : undefined}
        className={`relative h-[350px] overflow-y-auto rounded-md border border-solid border-neutral-200 bg-white p-3 transition-all duration-200 ease-out dark:border-neutral-800 dark:bg-neutral-950/60 ${
          switching ? "scale-[0.99] opacity-40" : "scale-100 opacity-100"
        }`}
      >
        <div className="mb-2 border-b border-solid border-neutral-100 pb-1.5 font-mono text-[11px] text-neutral-400 dark:border-neutral-900 dark:text-neutral-500">
          repo/
        </div>
        <div className="flex flex-col gap-0.5">{renderNodes(tree)}</div>

        {/* Animated pointer in Auto mode */}
        {mode === "auto" && pointerPos && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 z-20"
            style={{
              transform: `translate(${pointerPos.x}px, ${pointerPos.y}px) scale(${pressedTarget ? 0.85 : 1})`,
              transition: "transform 600ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            {pressedTarget && (
              <span className="absolute -top-2 -left-2 h-5 w-5 animate-ping rounded-full bg-neutral-400/50 dark:bg-neutral-500/50" />
            )}
            <svg
              viewBox="0 0 20 20"
              className="h-5 w-5 drop-shadow-sm"
              fill="none"
            >
              <path
                d="M3.5 2.5L15.5 10.2L10.1 11.4L7.7 16.5L3.5 2.5Z"
                className="fill-neutral-900 stroke-white dark:fill-white dark:stroke-neutral-900"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}
      </div>
    </section>
  );
}
