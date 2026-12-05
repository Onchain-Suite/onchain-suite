"use client";

import { cn } from "@/lib/utils";

export interface ThinkingOrbProps {
  size?: number;
  active?: boolean;
  className?: string;
}

interface OrbSphere {
  bg: string;
  pos: string;
  anim: string;
}

/**
 * The agent's "thinking" orb: three overlapping translucent spheres that drift
 * over one another. Their overlaps brighten toward white via `mix-blend-mode:
 * screen`, which gives the soft, living core in the reference design. Pure CSS
 * (keyframes `ocs-orb-a|b|c` in globals.css, frozen under prefers-reduced-motion)
 * so it stays cheap to run beside streaming text.
 *
 * `active` drives the motion; when false the spheres sit still (a settled, done
 * state). `size` is the square px box the orb is drawn in.
 */
export function ThinkingOrb({
  size = 28,
  active = true,
  className,
}: ThinkingOrbProps) {
  // Each sphere: a radial gradient with a bright, opaque center falling to fully
  // transparent, positioned to overlap the others. Screen-blended so the middle
  // reads near-white while the edges keep their tint.
  const spheres: OrbSphere[] = [
    {
      bg: "radial-gradient(circle at 38% 36%, color-mix(in srgb, var(--orb-highlight) 95%, transparent), transparent 70%)",
      pos: "left-0 top-0",
      anim: "ocs-anim-orb-a",
    },
    {
      bg: "radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--orb-blue) 80%, transparent), transparent 68%)",
      pos: "left-0 bottom-0",
      anim: "ocs-anim-orb-b",
    },
    {
      bg: "radial-gradient(circle at 55% 45%, color-mix(in srgb, var(--orb-pink) 72%, transparent), transparent 68%)",
      pos: "right-0 top-1/2 -translate-y-1/2",
      anim: "ocs-anim-orb-c",
    },
  ];

  return (
    <span
      aria-hidden="true"
      className={cn("relative inline-block shrink-0", className)}
      style={{
        width: size,
        height: size,
        filter: `drop-shadow(0 0 ${Math.round(size / 3)}px color-mix(in srgb, var(--orb-glow) 35%, transparent))`,
      }}
    >
      {spheres.map((s) => (
        <span
          key={s.anim}
          className={cn("absolute rounded-full", s.pos, active && s.anim)}
          style={{
            width: "72%",
            height: "72%",
            background: s.bg,
            mixBlendMode: "screen",
            filter: "blur(0.5px)",
          }}
        />
      ))}
    </span>
  );
}

export default ThinkingOrb;
