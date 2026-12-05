import type { ReactNode } from "react";

import { Reveal } from "@/website/components/landing/v2/primitives";

export interface HeadingProps {
  eyebrow: string;
  title: ReactNode;
  sub?: string;
}

export function Heading({ eyebrow, title, sub }: HeadingProps) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <Reveal>
        <span className="eyebrow">{eyebrow}</span>
      </Reveal>
      <Reveal delay={0.05}>
        <h2
          className="mt-4 font-semibold tracking-tight t-ink"
          style={{ fontSize: "clamp(1.9rem, 3.4vw, 2.7rem)", lineHeight: 1.1 }}
        >
          {title}
        </h2>
      </Reveal>
      {sub ? (
        <Reveal delay={0.1}>
          <p className="mt-4 text-[16px] leading-relaxed t-muted">{sub}</p>
        </Reveal>
      ) : null}
    </div>
  );
}
