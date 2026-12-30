"use client";

import {
  type RefObject,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

/**
 * Tracks whether an element is fully visible (down to its bottom edge) in the
 * viewport, with a safe fallback when the element is taller than a short viewport.
 */
export function useInView(
  ref: RefObject<Element | null>,
  threshold = 0.95,
): boolean {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const tallerThanViewport =
          entry.boundingClientRect.height > window.innerHeight * 0.85;
        setInView(
          entry.intersectionRatio >= threshold ||
            (tallerThanViewport && entry.intersectionRatio >= 0.5),
        );
      },
      { threshold: [0.5, threshold] },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, threshold]);

  return inView;
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(callback: () => void) {
  const mql = window.matchMedia(REDUCED_MOTION_QUERY);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getReducedMotionServerSnapshot(): boolean {
  return false;
}

/** Reactive `prefers-reduced-motion: reduce` media query hook (SSR-safe). */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
}

/**
 * Pausable rAF step timer that preserves exact elapsed time across pause/resume
 * and resets whenever `resetKey` changes. Keeps step advancement and the
 * `PlayPauseButton` progress ring 100% locked together.
 */
export function useStepTimer({
  active,
  durationMs,
  resetKey,
  onComplete,
}: {
  active: boolean;
  durationMs: number;
  resetKey: string | number;
  onComplete: () => void;
}): { elapsedMs: number; progress: number } {
  const [elapsedMs, setElapsedMs] = useState(0);
  const elapsedRef = useRef(0);
  const lastResetKeyRef = useRef(resetKey);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (lastResetKeyRef.current !== resetKey) {
      lastResetKeyRef.current = resetKey;
      elapsedRef.current = 0;
      const resetRaf = requestAnimationFrame(() => setElapsedMs(0));
      return () => cancelAnimationFrame(resetRaf);
    }
  }, [resetKey]);

  useEffect(() => {
    if (!active) return;

    let rafId = 0;
    let lastNow: number | null = null;

    const tick = (now: number) => {
      if (lastNow === null) lastNow = now;
      const dt = Math.min(now - lastNow, 100);
      lastNow = now;

      const next = elapsedRef.current + dt;
      if (next >= durationMs) {
        elapsedRef.current = 0;
        setElapsedMs(0);
        onCompleteRef.current();
        return;
      }

      elapsedRef.current = next;
      setElapsedMs(next);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active, durationMs, resetKey]);

  const progress =
    durationMs > 0 ? Math.max(0, Math.min(1, elapsedMs / durationMs)) : 0;

  return { elapsedMs, progress };
}

const toggleBase =
  "relative z-10 cursor-pointer rounded-md px-3 py-1 text-center text-xs font-medium transition-colors duration-200";
const toggleActive = "text-neutral-900 dark:text-neutral-100";
const toggleInactive =
  "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200";

export function SegmentedToggle<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly [{ value: T; label: string }, { value: T; label: string }];
  value: T;
  onChange: (next: T) => void;
}) {
  const isSecond = value === options[1].value;

  return (
    <div
      className="relative grid grid-cols-2 rounded-lg bg-neutral-200/80 p-0.5 dark:bg-neutral-950/70"
      role="group"
      aria-label={label}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-md bg-white shadow-xs transition-transform duration-200 ease-out motion-reduce:transition-none dark:bg-neutral-800 ${
          isSecond ? "translate-x-full" : "translate-x-0"
        }`}
      />
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
          className={`${toggleBase} ${value === opt.value ? toggleActive : toggleInactive}`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function PlayPauseButton({
  playing,
  onToggle,
  pauseLabel = "Pause animation",
  playLabel = "Play animation",
  progress,
}: {
  playing: boolean;
  onToggle: () => void;
  pauseLabel?: string;
  playLabel?: string;
  /** Exact progress in [0, 1] for the perimeter timing ring. */
  progress?: number;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={playing ? pauseLabel : playLabel}
      title={playing ? "Pause" : "Play"}
      className="relative inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-solid border-neutral-300 text-neutral-700 transition-colors hover:bg-neutral-200 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
    >
      {progress !== undefined && (
        <svg
          viewBox="0 0 28 28"
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px h-[28px] w-[28px]"
        >
          <rect
            x="1"
            y="1"
            width="26"
            height="26"
            rx="6"
            fill="none"
            pathLength={100}
            strokeDasharray="100"
            strokeDashoffset={
              100 * (1 - Math.max(0, Math.min(1, progress)))
            }
            strokeWidth="1.5"
            className="stroke-neutral-500/75 dark:stroke-neutral-400/75"
          />
        </svg>
      )}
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
  );
}

export function AnimatedPointer({
  pos,
  pressed,
  reducedMotion = false,
  transitionMs = 600,
}: {
  pos: { x: number; y: number } | null;
  pressed: boolean;
  reducedMotion?: boolean;
  transitionMs?: number;
}) {
  if (!pos) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 z-20"
      style={{
        transform: `translate(${pos.x}px, ${pos.y}px) scale(${pressed ? 0.85 : 1})`,
        transition: reducedMotion
          ? "none"
          : `transform ${transitionMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
      }}
    >
      {pressed && !reducedMotion && (
        <span className="absolute -top-2 -left-2 h-5 w-5 animate-ping rounded-full bg-neutral-400/50 dark:bg-neutral-500/50" />
      )}
      <svg viewBox="0 0 20 20" className="h-5 w-5 drop-shadow-sm" fill="none">
        <path
          d="M3.5 2.5L15.5 10.2L10.1 11.4L7.7 16.5L3.5 2.5Z"
          className="fill-neutral-900 stroke-white dark:fill-white dark:stroke-neutral-900"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
