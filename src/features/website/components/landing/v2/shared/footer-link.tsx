import Link from "next/link";
import type { ReactNode } from "react";

interface FooterLinkProps {
  href: string;
  className?: string;
  children: ReactNode;
}

/** Renders an internal Link or an external anchor depending on the href. */
export function FooterLink({ href, className, children }: FooterLinkProps) {
  const external = /^(https?:|mailto:)/.test(href);
  if (external) {
    return (
      <a
        href={href}
        target={href.startsWith("mailto:") ? undefined : "_blank"}
        rel="noopener noreferrer"
        className={className}
      >
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
