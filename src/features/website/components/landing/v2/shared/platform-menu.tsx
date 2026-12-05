import Link from "next/link";

import {
  ArrowRightIcon,
  BellIcon,
} from "@/website/components/landing/v2/shared/icons";
import { MenuItem } from "@/website/components/landing/v2/shared/menu-item";
import { PLATFORM_ITEMS } from "@/website/constants/landing-nav-menu";

export function PlatformMenu() {
  return (
    <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
      <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
        {PLATFORM_ITEMS.map((it) => (
          <MenuItem key={it.title} {...it} />
        ))}
      </div>
      <Link
        href="/#channels"
        className="group flex flex-col rounded-2xl border p-4 transition-colors"
        style={{
          borderColor: "color-mix(in oklab, var(--acc) 25%, var(--line))",
          background: "var(--acc-soft)",
        }}
      >
        <span
          className="mono w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
          style={{ background: "var(--acc)" }}
        >
          NEW
        </span>
        <span className="mt-2.5 text-[15px] font-semibold t-ink">
          In-app notifications
        </span>
        <span className="mt-1 text-[12.5px] leading-snug t-muted">
          Wallet-based push reaching 100% of connected wallets. No extra
          identifier.
        </span>
        <span
          className="mt-3 flex items-center gap-2.5 rounded-xl border bg-[color:var(--surface)] p-2.5"
          style={{ borderColor: "var(--line)" }}
        >
          <span
            className="flex h-7 w-7 items-center justify-center rounded-lg"
            style={{
              background: "color-mix(in oklab, var(--acc) 14%, var(--surface))",
              color: "var(--acc)",
            }}
          >
            <BellIcon className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-[12px] font-semibold t-ink">
              OnchainSuite
            </span>
            <span className="block truncate text-[11.5px] t-muted">
              Your stake dropped. Top up?
            </span>
          </span>
        </span>
        <span className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold t-acc">
          Read the guide
          <ArrowRightIcon
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </Link>
    </div>
  );
}
