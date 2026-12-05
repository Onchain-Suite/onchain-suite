"use client";

import type { AriaAttributes, MouseEvent, ReactNode } from "react";

import { scrollToAnchor } from "@/website/utils/playbook-scroll";

export interface JumpLinkProps {
  target: string;
  className?: string;
  ariaCurrent?: AriaAttributes["aria-current"];
  children: ReactNode;
  onJump?: () => void;
}

/**
 * An in-page link that scrolls with the page's jump behaviour (reduced motion,
 * focus on the heading). Without JavaScript it is a plain hash link.
 */
export function JumpLink({
  target,
  className,
  ariaCurrent,
  children,
  onJump,
}: JumpLinkProps) {
  function onClick(e: MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onJump?.();
    scrollToAnchor(target);
  }

  return (
    <a
      href={`#${target}`}
      className={className}
      aria-current={ariaCurrent}
      onClick={onClick}
    >
      {children}
    </a>
  );
}
