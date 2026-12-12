import Link from "next/link";

import type { HelpLink } from "@/website/data/support-copy";

/** A site path goes through next/link; mailto and other sites stay plain. */
export function HelpAnchor({ link }: { link: HelpLink }) {
  if (link.href.startsWith("/")) {
    return (
      <Link className="sp-link" href={link.href}>
        {link.label}
      </Link>
    );
  }
  const external = link.href.startsWith("http");
  return (
    <a
      className="sp-link"
      href={link.href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {link.label}
      {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
    </a>
  );
}
