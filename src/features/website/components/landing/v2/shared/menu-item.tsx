import Link from "next/link";

import type { GlyphComponent } from "@/types/ui";

interface MenuItemProps {
  icon: GlyphComponent;
  title: string;
  desc: string;
  href: string;
  onClick?: () => void;
}

export function MenuItem({
  icon: Icon,
  title,
  desc,
  href,
  onClick,
}: MenuItemProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="group flex items-start gap-2.5 rounded-lg p-2 transition-colors hover:bg-[color:var(--acc-soft)]"
    >
      <span
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
        style={{
          background: "color-mix(in oklab, var(--acc) 12%, var(--surface))",
          color: "var(--acc)",
        }}
      >
        <Icon className="h-4 w-4" aria-hidden={true} />
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold t-ink">{title}</span>
        <span className="block text-[11.5px] leading-snug t-muted">{desc}</span>
      </span>
    </Link>
  );
}
