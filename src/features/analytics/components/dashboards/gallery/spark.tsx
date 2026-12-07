import { sparkPath } from "@/analytics/utils/spark";

const W = 280;
const H = 56;

interface SparkProps {
  values: number[];
}

/** A small line from a series: a glimpse, decorative; the card says the numbers. */
export function Spark({ values }: SparkProps) {
  const { line, area } = sparkPath(values, W, H);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className="h-14 w-full text-primary"
    >
      <path d={area} fill="currentColor" opacity={0.08} />
      <path
        d={line}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
