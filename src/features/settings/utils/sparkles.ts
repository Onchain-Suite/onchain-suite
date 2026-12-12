export interface SparkleSpec {
  /** Stable key: the sparkle's slot, not a random value. */
  id: string;
  x: number;
  y: number;
  /** Seconds for one float-up cycle. */
  duration: number;
  /** Seconds before the first cycle. */
  delay: number;
}

/**
 * Random starting offsets and timings for the decorative sparkles. The random
 * source is injectable so the ranges can be tested.
 */
export function createSparkles(
  count: number,
  random: () => number = Math.random
): SparkleSpec[] {
  return Array.from({ length: Math.max(0, count) }, (_, slot) => ({
    id: `sparkle-${slot}`,
    x: random() * 400 - 200,
    y: random() * 200 - 100,
    duration: 3 + random() * 2,
    delay: random() * 2,
  }));
}
