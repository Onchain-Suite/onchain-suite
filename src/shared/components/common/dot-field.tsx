import { cn } from "@/lib/utils";

export interface DotFieldProps {
  className?: string;
}

/**
 * The dotted header behind a catalog card's icon row, after ReUI's `card-16`.
 * That block draws its dots as a 48-rect SVG pattern and `card-5` paints a
 * canvas; one CSS gradient gives the same texture at no cost per card, which
 * matters on a grid of forty. The dots are `currentColor` at low opacity, so
 * they follow the theme in light and dark, and they fade out from the top
 * right like `card-16`'s mask. Decorative: place it inside a positioned,
 * `isolate` parent and it sits behind that parent's content.
 */
export function DotField({ className }: DotFieldProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-x-0 top-0 -z-10 h-20 text-foreground/20",
        "bg-[radial-gradient(currentColor_1px,transparent_1px)] [background-size:6px_6px]",
        "[mask-image:linear-gradient(to_bottom_left,black,transparent_75%)]",
        className
      )}
    />
  );
}
