import type { ChartSpan } from "@/analytics/contracts";

interface WidthGlyphProps {
  columns: ChartSpan;
}

/** Three columns, the first `columns` of them filled: how wide a card is. */
export function WidthGlyph({ columns }: WidthGlyphProps) {
  return (
    <svg
      viewBox="0 0 18 12"
      className="h-3 w-[18px]"
      aria-hidden="true"
      focusable="false"
    >
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x={i * 6.5}
          width={5}
          height={12}
          rx={1.25}
          fill="currentColor"
          opacity={i < columns ? 1 : 0.25}
        />
      ))}
    </svg>
  );
}
