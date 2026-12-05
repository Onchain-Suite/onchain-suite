import Link from "next/link";

import { ArrowRightIcon } from "@/website/components/landing/v2/shared/icons";
import { MenuItem } from "@/website/components/landing/v2/shared/menu-item";
import { SIGNUP } from "@/website/constants/landing-links";
import {
  DEV_INTEGRATIONS,
  PLATFORM_ITEMS,
} from "@/website/constants/landing-nav-menu";

interface NavMobileMenuProps {
  onClose: () => void;
}

/** Mobile dropdown menu: same links as the desktop mega-menus + CTA. */
export function NavMobileMenu({ onClose }: NavMobileMenuProps) {
  return (
    <div className="mobile-menu absolute inset-x-0 top-full z-20 px-3 pt-2 md:hidden">
      <div
        className="max-h-[calc(100dvh-110px)] overflow-y-auto rounded-2xl border p-4 shadow-[0_30px_80px_-30px_rgba(26,24,20,0.35)]"
        style={{ borderColor: "var(--line)", background: "var(--surface)" }}
      >
        <div className="mono mb-1.5 text-[10px] uppercase tracking-[0.16em] t-muted2">
          Platform
        </div>
        <div className="grid grid-cols-1 gap-0.5 min-[480px]:grid-cols-2">
          {PLATFORM_ITEMS.map((it) => (
            <MenuItem key={it.title} {...it} onClick={() => onClose()} />
          ))}
        </div>
        <div className="mono mb-1.5 mt-4 text-[10px] uppercase tracking-[0.16em] t-muted2">
          Developers
        </div>
        <div className="grid grid-cols-1 gap-0.5 min-[480px]:grid-cols-2">
          {DEV_INTEGRATIONS.map((it) => (
            <MenuItem key={it.title} {...it} onClick={() => onClose()} />
          ))}
        </div>
        <div
          className="mt-4 grid grid-cols-2 gap-2 border-t pt-4"
          style={{ borderColor: "var(--line)" }}
        >
          <Link
            href="/pricing"
            onClick={() => onClose()}
            className="btn btn-ghost w-full"
          >
            Pricing
          </Link>
          <Link
            href="/team"
            onClick={() => onClose()}
            className="btn btn-ghost w-full"
          >
            Team
          </Link>
          <Link
            href="/blog"
            onClick={() => onClose()}
            className="btn btn-ghost w-full"
          >
            Blog
          </Link>
        </div>
        <Link
          href={SIGNUP}
          onClick={() => onClose()}
          className="btn btn-primary mt-2.5 w-full"
        >
          Get early access
          <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
