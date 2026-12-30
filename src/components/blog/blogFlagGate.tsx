"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useBlogStatus } from "@/hooks/useBlogStatus";

export function BlogFlagGate({ children }: React.PropsWithChildren) {
  const status = useBlogStatus();
  const wasLoadingRef = useRef(status === "loading");

  // In production the blog content mounts only after LaunchDarkly resolves,
  // which happens after the browser's initial hash-scroll check. Re-scroll to
  // the URL hash once the gated content enters the DOM.
  useEffect(() => {
    if (status === "loading") {
      wasLoadingRef.current = true;
      return;
    }

    if (status === "enabled" && wasLoadingRef.current) {
      wasLoadingRef.current = false;
      const hash = window.location.hash;
      if (!hash) return;
      try {
        const id = decodeURIComponent(hash.slice(1));
        document.getElementById(id)?.scrollIntoView();
      } catch {
        // Ignore malformed percent-encoding in the URL hash.
      }
    }
  }, [status]);

  if (status === "enabled") return children;

  // Stay blank until the flags are in, so an enabled blog never flashes the
  // unavailable message.
  if (status === "loading") return <div aria-busy="true" />;

  return (
    <div className="flex flex-col items-center gap-4 py-24 text-center">
      <h1 className="text-3xl font-bold tracking-tight">Page not available</h1>
      <p className="dark:text-neutral-400 text-neutral-600">
        There is nothing to see here right now.
      </p>
      <Link href="/" className="text-blue-500 hover:underline">
        Back to home
      </Link>
    </div>
  );
}
