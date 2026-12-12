"use client";

import dynamic from "next/dynamic";

import { AutomationBuilderSkeleton } from "./automation-builder-skeleton";

/**
 * The builder pulls in React Flow and every step panel, so it loads on demand
 * behind the same skeleton the route's loading state shows.
 */
export const CreateAutomationLazy = dynamic(
  () => import("./create-automations").then((m) => m.CreateAutomation),
  { ssr: false, loading: AutomationBuilderSkeleton }
);
