"use client";

import { useState } from "react";

const buttonClass =
  "rounded-md border border-solid px-3 py-1 text-sm cursor-pointer transition-colors dark:border-neutral-700 border-neutral-300 dark:hover:bg-neutral-800 hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-50";

export function CounterDemo({ initial = 0 }: { initial?: number }) {
  const [count, setCount] = useState(initial);

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-md p-4 dark:bg-neutral-900 bg-neutral-100">
      <p aria-live="polite">
        Count: <span className="font-semibold tabular-nums">{count}</span>
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          className={buttonClass}
          aria-label="Decrease"
          onClick={() => setCount((c) => c - 1)}
        >
          −1
        </button>
        <button
          type="button"
          className={buttonClass}
          aria-label="Increase"
          onClick={() => setCount((c) => c + 1)}
        >
          +1
        </button>
        <button
          type="button"
          className={buttonClass}
          disabled={count === initial}
          onClick={() => setCount(initial)}
        >
          Reset
        </button>
      </div>
    </div>
  );
}
