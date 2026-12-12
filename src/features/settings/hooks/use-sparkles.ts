"use client";

import { useState } from "react";

import { SPARKLE_COUNT } from "../constants/sparkles";
import { createSparkles, type SparkleSpec } from "../utils/sparkles";

/** Sparkle layout, rolled once per mount so re-renders never re-randomize. */
export function useSparkles(): SparkleSpec[] {
  const [sparkles] = useState(() => createSparkles(SPARKLE_COUNT));
  return sparkles;
}
