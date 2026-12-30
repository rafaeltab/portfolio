"use client";

import { useLDClient } from "launchdarkly-react-client-sdk";
import { useFeatureFlags } from "@/types/flagSet";

const isPreviewOrDev =
  process.env.NEXT_PUBLIC_VERCEL_ENV === "preview" ||
  process.env.NODE_ENV !== "production";

export type BlogStatus = "enabled" | "disabled" | "loading";

/**
 * Always enabled on Vercel previews and in local dev. In production it follows
 * the `blog-page` LaunchDarkly flag, and is off when that flag is missing.
 */
export function useBlogStatus(): BlogStatus {
  const { blogPage } = useFeatureFlags();
  // LDProvider only exposes the client once initialization succeeded or failed.
  const ldClient = useLDClient();

  if (isPreviewOrDev || blogPage === true) return "enabled";
  return ldClient === undefined ? "loading" : "disabled";
}

export function useBlogEnabled(): boolean {
  return useBlogStatus() === "enabled";
}
