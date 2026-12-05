import Link from "next/link";

import {
  CodeBracketIcon,
  RocketLaunchIcon,
  RssIcon,
} from "@/website/components/landing/v2/shared/icons";
import { MenuItem } from "@/website/components/landing/v2/shared/menu-item";
import {
  BUILD_WITH,
  DEV_GUIDES,
  DEV_INTEGRATIONS,
} from "@/website/constants/landing-nav-menu";

export function DevelopersMenu() {
  return (
    <div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mono mb-2 text-[10px] uppercase tracking-[0.16em] t-muted2">
            Best practices
          </div>
          <div className="space-y-2">
            {DEV_GUIDES.map((g) => (
              <Link
                key={g.title}
                href={g.href}
                className="block rounded-xl border p-3 transition-colors hover:border-[color:var(--acc)] hover:bg-[color:var(--acc-soft)]"
                style={{ borderColor: "var(--line-2)" }}
              >
                <span
                  className="mono inline-block rounded-md px-1.5 py-0.5 text-[10px] font-semibold t-acc"
                  style={{ background: "var(--acc-soft)" }}
                >
                  Guide
                </span>
                <span className="mt-1.5 block text-[14px] font-semibold t-ink">
                  {g.title}
                </span>
                <span className="block text-[12.5px] t-muted">{g.desc}</span>
              </Link>
            ))}
          </div>
        </div>
        <div>
          <div className="mono mb-2 text-[10px] uppercase tracking-[0.16em] t-muted2">
            Integrations
          </div>
          <div className="space-y-0.5">
            {DEV_INTEGRATIONS.map((it) => (
              <MenuItem key={it.title} {...it} />
            ))}
          </div>
        </div>
      </div>
      <div
        className="mt-5 border-t pt-4"
        style={{ borderColor: "var(--line)" }}
      >
        <div className="mono mb-2.5 text-[10px] uppercase tracking-[0.16em] t-muted2">
          Build with
        </div>
        <div className="flex flex-wrap gap-2">
          {BUILD_WITH.map((b) => (
            <span
              key={b}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-medium t-ink2"
              style={{ borderColor: "var(--line)" }}
            >
              {b === "REST API" ? (
                <CodeBracketIcon className="h-4 w-4 t-acc" aria-hidden="true" />
              ) : b === "Webhooks" ? (
                <RssIcon className="h-4 w-4 t-acc" aria-hidden="true" />
              ) : (
                <RocketLaunchIcon
                  className="h-4 w-4 t-muted2"
                  aria-hidden="true"
                />
              )}
              {b}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
