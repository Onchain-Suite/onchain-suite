import { type BarShapeProps, Rectangle } from "recharts";

/** A bar with fully rounded ends; short bars stay round (radius caps at half). */
export function renderPill({ x, y, width, height, fill }: BarShapeProps) {
  const w = Math.abs(Number(width));
  const h = Math.abs(Number(height));
  return (
    <Rectangle
      x={x}
      y={y}
      width={width}
      height={height}
      radius={Math.min(w, h) / 2}
      fill={fill}
    />
  );
}

/** The full-length pill behind a bar, so a value reads against its whole. */
export function renderTrack({ x, y, width, height }: BarShapeProps) {
  const w = Math.abs(Number(width));
  const h = Math.abs(Number(height));
  return (
    <Rectangle
      x={x}
      y={y}
      width={width}
      height={height}
      radius={Math.min(w, h) / 2}
      className="fill-muted-foreground/15"
    />
  );
}
