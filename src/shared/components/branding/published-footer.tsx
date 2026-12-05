import Image from "next/image";
import Link from "next/link";

/**
 * Branded "Published with OnchainSuite" bar for public, unauthenticated pages -
 * hosted forms (`/f/[token]`) and published dashboards (`/d/[token]`), including
 * when they are served on a workspace subdomain. Links to the marketing site
 * (not the app), the way Dune and TypeForm badge their hosted pages. Server-safe
 * (static image + link, no org/theme state).
 *
 * Theme tokens only. `tone="dark"` scopes the footer to the dark theme (the
 * `dark` class flips every token), for surfaces that are always dark like the
 * hosted forms page; "auto" (default) follows the app's theme.
 */
interface PublishedFooterProps {
  tone?: "auto" | "dark";
  className?: string;
}

export function PublishedFooter({
  tone = "auto",
  className,
}: PublishedFooterProps) {
  return (
    <footer
      className={`flex items-center justify-center py-6 ${tone === "dark" ? "dark" : ""} ${className ?? ""}`}
    >
      <Link
        href="https://onchainsuite.com"
        target="_blank"
        rel="noreferrer noopener"
        className="border-border bg-card/70 text-muted-foreground hover:text-foreground inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs backdrop-blur transition-colors"
      >
        <Image
          src="/icon-192.png"
          width={16}
          height={16}
          alt=""
          aria-hidden="true"
          className="rounded-sm"
        />
        <span>
          Published with{" "}
          <span className="text-foreground font-semibold">OnchainSuite</span>
        </span>
      </Link>
    </footer>
  );
}

export default PublishedFooter;
