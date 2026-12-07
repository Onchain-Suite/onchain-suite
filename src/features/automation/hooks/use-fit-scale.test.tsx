import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useFitScale } from "./use-fit-scale";

function Probe({ width }: { width: number }) {
  const { ref, scale } = useFitScale<HTMLDivElement>(600, 0.45);
  return (
    <div ref={ref} data-testid="box" data-w={width}>
      {scale}
    </div>
  );
}

describe("useFitScale", () => {
  it("keeps the initial scale when the box has no measurable width", () => {
    render(<Probe width={0} />);
    expect(screen.getByTestId("box").textContent).toBe("0.45");
  });
});
