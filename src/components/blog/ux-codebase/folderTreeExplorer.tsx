"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatedPointer,
  AutoProgressBar,
  PlayPauseButton,
  SegmentedToggle,
  useInView,
  usePrefersReducedMotion,
} from "./shared";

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
        id: "c-helpers",
        name: "helpers",
        type: "folder",
        children: [
          { id: "c-logger", name: "log.ts", type: "file" },
          { id: "c-config", name: "config.ts", type: "file" },
          {
            id: "c-legacy",
            name: "legacy",
            type: "folder",
            children: [
              { id: "c-dates", name: "formatDate.ts", type: "file" },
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
          {
            id: "s-api-billing",
            name: "billing",
            type: "folder",
            children: [
              { id: "s-billing-index", name: "index.ts", type: "file" },
              { id: "s-billing-stripe", name: "stripe.ts", type: "file" },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "s-packages",
    name: "packages",
    type: "folder",
    children: [
      {
        id: "s-logger",
        name: "logger",
        type: "folder",
        children: [{ id: "s-logger-index", name: "index.ts", type: "file" }],
      },
    ],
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
    id: "s-config",
    name: "config",
    type: "folder",
    children: [{ id: "s-eslint", name: "eslint.config.mjs", type: "file" }],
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
    target: "c-helpers",
    found: false,
    clicksTarget: true,
    duration: 1650,
  },
  {
    expanded: ["c-src", "c-services", "c-helpers"],
    target: "c-legacy",
    found: false,
    clicksTarget: true,
    duration: 1650,
  },
  {
    expanded: ["c-src", "c-services", "c-helpers", "c-legacy"],
    target: "c-target",
    found: false,
    clicksTarget: true,
    duration: 1650,
  },
  {
    expanded: ["c-src", "c-services", "c-helpers", "c-legacy"],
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

const LAYOUT_OPTIONS = [
  { value: "confusing", label: "Mixed" },
  { value: "clear", label: "Separated" },
] as const;

const MODE_OPTIONS = [
  { value: "auto", label: "Auto" },
  { value: "manual", label: "Manual" },
] as const;

export function FolderTreeExplorer() {
  const reducedMotion = usePrefersReducedMotion();
  const [layout, setLayout] = useState<LayoutMode>("clear");
  const [userMode, setUserMode] = useState<ControlMode | null>(null);
  const mode: ControlMode = userMode ?? (reducedMotion ? "manual" : "auto");

  const [autoStep, setAutoStep] = useState(0);
  const [autoPlaying, setAutoPlaying] = useState(true);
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
  const switchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inView = useInView(containerRef);

  useEffect(() => {
    return () => {
      if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    };
  }, []);

  const resetInteraction = (announce = false) => {
    setAutoStep(0);
    setAutoPlaying(true);
    setManualExpanded([]);
    setClicks(0);
    setManualFound(false);
    setLastMiss(null);
    setHoveredTarget(null);
    setPressedTarget(null);
    setPointerPos(null);
    if (treeRef.current) treeRef.current.scrollTop = 0;
    setSrAnnouncement(announce ? "Folder explorer reset." : "");
    if (announce) {
      requestAnimationFrame(() => treeRef.current?.focus());
    }
  };

  const triggerTransition = (callback: () => void) => {
    if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    if (reducedMotion) {
      callback();
      return;
    }
    setSwitching(true);
    switchTimerRef.current = setTimeout(() => {
      callback();
      setSwitching(false);
      switchTimerRef.current = null;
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
      setUserMode(next);
      resetInteraction();
    });
  };

  const steps = layout === "clear" ? CLEAR_AUTO_STEPS : CONFUSING_AUTO_STEPS;
  const currentAuto = steps[autoStep % steps.length];
  const activeTarget = mode === "auto" ? currentAuto.target : null;

  useEffect(() => {
    if (mode !== "auto" || !inView || !autoPlaying) return;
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
    autoPlaying,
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
      const relTop = targetRect.top - boxRect.top + box.scrollTop;
      const relBottom = relTop + targetRect.height;

      // Keep the active item comfortably visible inside the tree container without scrolling the page
      if (autoStep === 0 && box.scrollTop !== 0) {
        box.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
      } else if (relBottom > box.scrollTop + box.clientHeight - 24) {
        box.scrollTo({
          top: relBottom - box.clientHeight + 28,
          behavior: reducedMotion ? "auto" : "smooth",
        });
      } else if (relTop < box.scrollTop + 24) {
        box.scrollTo({
          top: Math.max(0, relTop - 28),
          behavior: reducedMotion ? "auto" : "smooth",
        });
      }

      setPointerPos({
        x:
          targetRect.left -
          boxRect.left +
          Math.min(targetRect.width * 0.6, 130),
        y: relTop + targetRect.height * 0.6,
      });
    };

    const delayTimer = setTimeout(updatePosition, 200);
    window.addEventListener("resize", updatePosition);
    return () => {
      clearTimeout(delayTimer);
      window.removeEventListener("resize", updatePosition);
    };
  }, [mode, layout, autoStep, activeTarget, reducedMotion]);

  const expandedSet = new Set(
    mode === "auto" ? currentAuto.expanded : manualExpanded,
  );
  const isGoalFound = mode === "auto" ? currentAuto.found : manualFound;
  const tree = layout === "clear" ? CLEAR_TREE : CONFUSING_TREE;

  const handleNodeClick = (node: TreeNode) => {
    if (mode !== "manual") return;
    const nextClicks = manualFound ? clicks : clicks + 1;
    if (!manualFound) setClicks(nextClicks);

    if (node.type === "folder") {
      const isOpen = manualExpanded.includes(node.id);
      const nextExpanded = isOpen
        ? manualExpanded.filter((id) => id !== node.id)
        : [...manualExpanded, node.id];
      setManualExpanded(nextExpanded);
      const childCount = node.children?.length ?? 0;
      setSrAnnouncement(
        `${isOpen ? "Collapsed" : "Expanded"} folder ${node.name}${!isOpen ? ` (${childCount} ${childCount === 1 ? "item" : "items"})` : ""}.`,
      );
    } else if (node.isTarget) {
      setManualFound(true);
      setLastMiss(null);
      setSrAnnouncement(
        `Goal reached: found ${node.name} in ${nextClicks} ${nextClicks === 1 ? "click" : "clicks"}.`,
      );
    } else {
      setLastMiss(node.id);
      setSrAnnouncement(`${node.name} is not the backend settings logic.`);
    }
  };

  const renderNodes = (nodes: TreeNode[], depth = 0) => (
    <ul
      role="list"
      className={depth > 0 ? "mt-0.5 flex flex-col gap-0.5" : "flex flex-col gap-0.5"}
    >
      {nodes.map((node) => {
        const isOpen = expandedSet.has(node.id);
        const isHovered = mode === "auto" && hoveredTarget === node.id;
        const isPressed = mode === "auto" && pressedTarget === node.id;
        const isFoundNode = isGoalFound && node.isTarget;
        const isMiss = mode === "manual" && lastMiss === node.id;

        return (
          <li key={node.id}>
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
                <span
                  aria-hidden="true"
                  className="inline-block w-3 shrink-0 text-center text-neutral-400 dark:text-neutral-500"
                >
                  ·
                </span>
              )}
              <span>
                {node.name}
                {node.type === "folder" ? "/" : ""}
              </span>
            </button>

            {node.type === "folder" && isOpen && node.children && (
              renderNodes(node.children, depth + 1)
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <section
      ref={containerRef}
      aria-label="Folder structure wayfinding demo"
      className="rounded-lg border border-solid border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900/70"
    >
      {/* Static screen-reader & SSR summary covering BOTH Mixed and Separated layouts */}
      <div className="sr-only">
        <p>
          Folder structure comparison. Goal: find the backend settings logic. In
          the Mixed layout, everything lives under src/ grouped by technical
          layer (components, services, helpers); after checking services and
          helpers, settingsHandler.ts is buried inside src/helpers/legacy/. In
          the Separated layout, the top level separates apps, packages, scripts,
          config, and infra; opening apps, then api, then settings leads
          directly to handler.ts. Switch to Manual mode to explore either folder
          tree yourself.
        </p>
      </div>

      {/* Live region for Manual mode exploration */}
      {mode === "manual" && (
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {srAnnouncement}
        </div>
      )}

      {/* Controls bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedToggle
            label="Repository structure"
            options={LAYOUT_OPTIONS}
            value={layout}
            onChange={handleLayoutChange}
          />
          <SegmentedToggle
            label="Interaction mode"
            options={MODE_OPTIONS}
            value={mode}
            onChange={handleModeChange}
          />
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-neutral-500 dark:text-neutral-400">
            Goal:{" "}
            <strong className="font-medium text-neutral-800 dark:text-neutral-200">
              Backend settings logic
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
          ) : (
            <span
              aria-hidden="true"
              className="rounded-full px-2 py-0.5 font-medium opacity-0 select-none"
            >
              Found
            </span>
          )}
          {mode === "auto" && (
            <PlayPauseButton
              playing={autoPlaying}
              onToggle={() => setAutoPlaying((p) => !p)}
              pauseLabel="Pause folder explorer demo"
              playLabel="Play folder explorer demo"
            />
          )}
          {mode === "manual" && (
            <button
              type="button"
              disabled={clicks === 0 && !manualFound}
              onClick={() => resetInteraction(true)}
              className="cursor-pointer text-xs text-neutral-500 underline hover:text-neutral-800 disabled:cursor-default disabled:opacity-40 disabled:no-underline dark:text-neutral-400 dark:hover:text-neutral-200"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Folder Tree Window */}
      <div
        ref={treeRef}
        tabIndex={mode === "manual" ? -1 : undefined}
        aria-hidden={mode === "auto" ? true : undefined}
        className={`relative h-[380px] overflow-y-auto rounded-md border border-solid border-neutral-200 bg-white p-3 outline-none transition-all duration-200 ease-out dark:border-neutral-800 dark:bg-neutral-950/60 ${
          switching ? "scale-[0.99] opacity-40" : "scale-100 opacity-100"
        }`}
      >
        {mode === "auto" && !reducedMotion && (
          <AutoProgressBar
            key={`${layout}-${autoStep}`}
            active={inView && autoPlaying}
            durationMs={currentAuto.duration}
            tone={isGoalFound ? "green" : "blue"}
          />
        )}
        <div className="mb-2 border-b border-solid border-neutral-100 pb-1.5 font-mono text-[11px] text-neutral-400 dark:border-neutral-900 dark:text-neutral-500">
          repo/
        </div>
        {renderNodes(tree)}

        {mode === "auto" && (
          <AnimatedPointer
            pos={pointerPos}
            pressed={Boolean(pressedTarget)}
            reducedMotion={reducedMotion}
          />
        )}
      </div>
    </section>
  );
}
