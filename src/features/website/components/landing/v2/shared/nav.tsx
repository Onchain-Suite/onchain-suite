"use client";

import { AnimatePresence } from "framer-motion";
import Link from "next/link";

import {
  Bars3Icon,
  ChevronDownIcon,
  XMarkIcon,
} from "@/website/components/landing/v2/shared/icons";
import { Logo } from "@/website/components/landing/v2/shared/logo";
import { NavMegaMenu } from "@/website/components/landing/v2/shared/nav-mega-menu";
import { NavMobileMenu } from "@/website/components/landing/v2/shared/nav-mobile-menu";
import { SIGNUP } from "@/website/constants/landing-links";
import type { MenuId } from "@/website/constants/landing-nav-menu";
import { useNavState } from "@/website/hooks/use-nav-state";

interface NavProps {
  ctaWatchesHero?: boolean;
}

export function Nav({ ctaWatchesHero = false }: NavProps) {
  const {
    scrolled,
    openMenu,
    setOpenMenu,
    mobileOpen,
    setMobileOpen,
    heroInView,
    slideDir,
  } = useNavState(ctaWatchesHero);

  const triggerCls =
    "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[13.5px] font-medium transition-colors";

  return (
    <header
      className="sticky top-0 z-50"
      onMouseLeave={() => setOpenMenu(null)}
      style={{
        paddingTop: scrolled ? 12 : 0,
        transition: "padding .2s cubic-bezier(.2,.7,.2,1)",
      }}
    >
      {/* The bar collapses into a floating pill on scroll. Transitions are kept
          short (.2s) and the scrolled flag has hysteresis (see effect above) so
          the morph plays once and cannot flip-flop into a glitch mid-scroll. */}
      <nav
        className="relative z-10 mx-auto flex items-center gap-4 md:gap-7"
        style={{
          // min() keeps the scrolled pill inset from the viewport edges on
          // phones (the max-width transition falls back to a snap there).
          maxWidth: scrolled ? "min(940px, calc(100% - 24px))" : 1320,
          height: scrolled ? 62 : 82,
          padding: scrolled ? "0 14px 0 18px" : "0 28px",
          // Translucent when retracted (scrolled) so the page shows through the
          // floating pill; the blur keeps text legible over whatever scrolls under.
          background: scrolled
            ? "color-mix(in oklab, var(--surface) 70%, transparent)"
            : "transparent",
          backdropFilter: scrolled ? "saturate(160%) blur(16px)" : "none",
          WebkitBackdropFilter: scrolled ? "saturate(160%) blur(16px)" : "none",
          border: scrolled ? "1px solid var(--line)" : "1px solid transparent",
          borderRadius: scrolled ? 999 : 0,
          boxShadow: scrolled
            ? "0 10px 40px -16px rgba(26,24,20,0.22)"
            : "none",
          transition:
            "max-width .2s cubic-bezier(.2,.7,.2,1), height .2s cubic-bezier(.2,.7,.2,1), padding .2s, background .2s, border-color .2s, border-radius .2s, box-shadow .2s",
        }}
      >
        <Link
          href="/"
          className="flex min-w-0 items-center"
          aria-label="OnchainSuite home"
        >
          {/* Numeric height (not Tailwind height classes) so next/image keeps a
              valid width:auto aspect ratio - the class path tripped the
              "width or height modified but not the other" warning. */}
          <Logo height={scrolled ? 30 : 40} />
        </Link>
        <div className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-1 md:flex">
          {(["platform", "developers"] as MenuId[]).map((id) => (
            <button
              key={id}
              type="button"
              onMouseEnter={() => setOpenMenu(id)}
              onFocus={() => setOpenMenu(id)}
              aria-expanded={openMenu === id}
              className={triggerCls}
              style={{
                color: openMenu === id ? "var(--acc)" : "var(--muted)",
                background: openMenu === id ? "var(--acc-soft)" : "transparent",
              }}
            >
              {id === "platform" ? "Platform" : "Developers"}
              <ChevronDownIcon
                className="h-3.5 w-3.5 transition-transform"
                style={{
                  transform: openMenu === id ? "rotate(180deg)" : "none",
                }}
                aria-hidden="true"
              />
            </button>
          ))}
          <Link
            href="/pricing"
            onMouseEnter={() => setOpenMenu(null)}
            className="rounded-full px-3 py-1.5 text-[13.5px] font-medium t-muted transition-colors hover:bg-[color:var(--acc-soft)] hover:text-[color:var(--acc)]"
          >
            Pricing
          </Link>
          <Link
            href="/team"
            onMouseEnter={() => setOpenMenu(null)}
            className="rounded-full px-3 py-1.5 text-[13.5px] font-medium t-muted transition-colors hover:bg-[color:var(--acc-soft)] hover:text-[color:var(--acc)]"
          >
            Team
          </Link>
          <Link
            href="/blog"
            onMouseEnter={() => setOpenMenu(null)}
            className="rounded-full px-3 py-1.5 text-[13.5px] font-medium t-muted transition-colors hover:bg-[color:var(--acc-soft)] hover:text-[color:var(--acc)]"
          >
            Blog
          </Link>
        </div>
        <div className="ml-auto flex items-center gap-2.5">
          {/* Sign in - temporarily hidden, functionality preserved.
          <Link href="/auth/signin" className="btn btn-ghost hidden sm:inline-flex">
            Sign in
          </Link>
          */}
          <Link
            href={SIGNUP}
            className={`btn btn-primary nav-cta${heroInView ? " nav-cta-hidden" : ""}`}
            aria-hidden={heroInView}
            tabIndex={heroInView ? -1 : undefined}
          >
            Get early access
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors md:hidden"
            style={{
              borderColor: "var(--line)",
              background: "var(--surface)",
              color: "var(--ink)",
            }}
          >
            {mobileOpen ? (
              <XMarkIcon className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Bars3Icon className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>

      {/* mobile dropdown menu - same links as the desktop mega-menus + CTA */}
      {mobileOpen ? (
        <NavMobileMenu onClose={() => setMobileOpen(false)} />
      ) : null}

      {/* hover mega-menu - one panel stays mounted across menu switches, its
          width morphs and the CONTENT slides horizontally (resend-style), so
          moving Platform ↔ Developers reads as the same dropdown sliding rather
          than one closing and another opening. */}
      <AnimatePresence>
        {openMenu ? (
          <NavMegaMenu
            key="mega-menu"
            openMenu={openMenu}
            slideDir={slideDir}
          />
        ) : null}
      </AnimatePresence>
    </header>
  );
}
