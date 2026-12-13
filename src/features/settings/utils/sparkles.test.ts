import { describe, expect, it } from "vitest";

import { createSparkles } from "./sparkles";

const sequence = (values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length];
};

describe("createSparkles", () => {
  it("makes the requested count with stable, unique slot ids", () => {
    const sparkles = createSparkles(3, () => 0.5);
    expect(sparkles.map((s) => s.id)).toEqual([
      "sparkle-0",
      "sparkle-1",
      "sparkle-2",
    ]);
  });

  it("maps the random source onto the documented ranges", () => {
    const [low] = createSparkles(1, () => 0);
    expect(low).toMatchObject({ x: -200, y: -100, duration: 3, delay: 0 });
    const [high] = createSparkles(1, () => 1);
    expect(high).toMatchObject({ x: 200, y: 100, duration: 5, delay: 2 });
  });

  it("draws x, y, duration and delay in that order", () => {
    const [s] = createSparkles(1, sequence([0.25, 0.5, 0.75, 1]));
    expect(s).toEqual({
      id: "sparkle-0",
      x: -100,
      y: 0,
      duration: 4.5,
      delay: 2,
    });
  });

  it.each([0, -1])("returns nothing for a count of %i", (count) => {
    expect(createSparkles(count)).toEqual([]);
  });

  it("works with the default random source", () => {
    const sparkles = createSparkles(6);
    expect(sparkles).toHaveLength(6);
    for (const s of sparkles) {
      expect(s.x).toBeGreaterThanOrEqual(-200);
      expect(s.x).toBeLessThan(200);
      expect(s.duration).toBeGreaterThanOrEqual(3);
    }
  });
});
