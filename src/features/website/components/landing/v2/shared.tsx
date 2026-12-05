"use client";

import {
  ArrowDown01Icon,
  ArrowRight01Icon,
  ArrowUpRight03Icon,
  Cancel01Icon,
  CreditCardIcon as CreditCardGlyph,
  FlashIcon,
  Link01Icon,
  Menu01Icon,
  Notification03Icon,
  Rocket01Icon,
  RssIcon as RssGlyph,
  Search01Icon,
  SentIcon,
  SignalIcon as SignalGlyph,
  SourceCodeIcon,
  SparklesIcon as SparklesGlyph,
  UserGroupIcon as UserGroupGlyph,
} from "@hugeicons/core-free-icons";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import {
  type ComponentType,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

import { hugeicon } from "@/components/common";

import "./landing-v2.css";
import { Reveal } from "./primitives";

const ArrowRightIcon = hugeicon(ArrowRight01Icon, "ArrowRightIcon");
const ArrowTopRightOnSquareIcon = hugeicon(
  ArrowUpRight03Icon,
  "ArrowTopRightOnSquareIcon"
);
const Bars3Icon = hugeicon(Menu01Icon, "Bars3Icon");
const BellIcon = hugeicon(Notification03Icon, "BellIcon");
const BoltIcon = hugeicon(FlashIcon, "BoltIcon");
const ChevronDownIcon = hugeicon(ArrowDown01Icon, "ChevronDownIcon");
const CodeBracketIcon = hugeicon(SourceCodeIcon, "CodeBracketIcon");
const CreditCardIcon = hugeicon(CreditCardGlyph, "CreditCardIcon");
const LinkIcon = hugeicon(Link01Icon, "LinkIcon");
const MagnifyingGlassIcon = hugeicon(Search01Icon, "MagnifyingGlassIcon");
const PaperAirplaneIcon = hugeicon(SentIcon, "PaperAirplaneIcon");
const RocketLaunchIcon = hugeicon(Rocket01Icon, "RocketLaunchIcon");
const RssIcon = hugeicon(RssGlyph, "RssIcon");
const SignalIcon = hugeicon(SignalGlyph, "SignalIcon");
const SparklesIcon = hugeicon(SparklesGlyph, "SparklesIcon");
const UserGroupIcon = hugeicon(UserGroupGlyph, "UserGroupIcon");
const XMarkIcon = hugeicon(Cancel01Icon, "XMarkIcon");

export const SIGNUP = "/early-access";
export const DOCS_URL = "https://docs.onchainsuite.com";

const LOGO_SRC =
  "https://res.cloudinary.com/dwnkqkx8q/image/upload/v1761095341/full_logo_horizontal_coloured_dark_kpiv6u.png";

export interface LogoProps {
  height?: number;
  /** When set, sizing is left to the classes (responsive heights) instead of
   *  the inline `height` style; `height` still provides the intrinsic ratio. */
  className?: string;
}

export function Logo({ height = 28, className }: LogoProps) {
  return (
    <Image
      src={LOGO_SRC}
      alt="Onchain Suite"
      width={Math.round(height * 5.4)}
      height={height}
      priority
      className={className ? `${className} w-auto` : "w-auto"}
      style={className ? { width: "auto" } : { height, width: "auto" }}
    />
  );
}

/** Design-partner logos, shown in the landing "Trusted by" row and on /team. */
export const PARTNERS: { name: string; src: string }[] = [
  {
    name: "Yaugahaus",
    src: "https://res.cloudinary.com/dwnkqkx8q/image/upload/v1787572311/yauga_k75ki2.jpg",
  },
  {
    name: "Vault777",
    src: "https://res.cloudinary.com/dwnkqkx8q/image/upload/v1787572311/vault777_c3ceoc.jpg",
  },
  {
    name: "W3GM",
    src: "https://res.cloudinary.com/dwnkqkx8q/image/upload/v1787572311/w3gm_lomrj0.jpg",
  },
  {
    name: "Surgence",
    src: "https://res.cloudinary.com/dwnkqkx8q/image/upload/v1787572311/surgence_e1nmnh.jpg",
  },
];

/** The partner logo row (contained, rounded so any logo background reads as a tile). */
export function PartnerLogos() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-5 sm:gap-x-12">
      {PARTNERS.map((p) => (
        <div
          key={p.name}
          className="relative h-11 w-11 overflow-hidden rounded-xl border sm:h-12 sm:w-12"
          style={{ borderColor: "var(--line)" }}
          title={p.name}
        >
          <Image
            src={p.src}
            alt={p.name}
            fill
            sizes="48px"
            className="object-cover"
          />
        </div>
      ))}
    </div>
  );
}

type IconType = ComponentType<{ className?: string; "aria-hidden"?: boolean }>;

interface MenuItemProps {
  icon: IconType;
  title: string;
  desc: string;
  href: string;
  onClick?: () => void;
}

function MenuItem({ icon: Icon, title, desc, href, onClick }: MenuItemProps) {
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

const PLATFORM_ITEMS: {
  icon: IconType;
  title: string;
  desc: string;
  href: string;
}[] = [
  {
    icon: SignalIcon,
    title: "Monitor & Normalize",
    desc: "Real-time on-chain events, one shape",
    href: "/#monitor",
  },
  {
    icon: BoltIcon,
    title: "Automations",
    desc: "Flows that fire on wallet activity",
    href: "/#automations",
  },
  {
    icon: SparklesIcon,
    title: "Intelligence",
    desc: "Ask your on-chain data anything",
    href: "/#intelligence",
  },
  {
    icon: BellIcon,
    title: "Channels",
    desc: "In-app push, email, and more",
    href: "/#channels",
  },
  {
    icon: UserGroupIcon,
    title: "Audience",
    desc: "Wallet-first profiles and segments",
    href: "/early-access",
  },
  {
    icon: PaperAirplaneIcon,
    title: "Campaigns",
    desc: "On-demand sends to on-chain segments",
    href: "/early-access",
  },
];

function PlatformMenu() {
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

const DEV_GUIDES = [
  {
    title: "Getting started",
    desc: "Set up your workspace and send in minutes",
    href: "/early-access",
  },
  {
    title: "Your first campaign",
    desc: "From on-chain segment to send",
    href: "/early-access",
  },
  {
    title: "In-app push",
    desc: "Drop-in wallet notifications",
    href: "/#developer",
  },
];
const DEV_INTEGRATIONS: {
  icon: IconType;
  title: string;
  desc: string;
  href: string;
}[] = [
  {
    icon: BellIcon,
    title: "In-app notifications",
    desc: "Wallet-based push",
    href: "/#channels",
  },
  {
    icon: CreditCardIcon,
    title: "Wallet & contract data",
    desc: "On-chain event sources",
    href: "/#monitor",
  },
  {
    icon: LinkIcon,
    title: "Third-party connections",
    desc: "Plug into your stack",
    href: "/#integrations",
  },
  {
    icon: RssIcon,
    title: "Webhook events",
    desc: "Real-time event stream",
    href: "/#developer",
  },
];
const BUILD_WITH = ["Next.js", "React", "Node.js", "REST API", "Webhooks"];

function DevelopersMenu() {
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

type MenuId = "platform" | "developers";

// Left-to-right order of the triggers; drives the slide direction when the user
// moves between menus (platform → developers slides in from the right, and back
// from the left), and the panel's target width per menu.
const MENU_ORDER: Record<MenuId, number> = { platform: 0, developers: 1 };
const MENU_WIDTH: Record<MenuId, number> = { platform: 720, developers: 640 };

// Horizontal slide for the panel CONTENT when switching menus (resend-style).
// `dir` is +1 moving right along the nav, -1 moving left; the incoming panel
// enters from that side and the outgoing leaves to the opposite side.
const menuSlide = {
  enter: (dir: number) => ({ x: dir >= 0 ? 26 : -26, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir >= 0 ? -26 : 26, opacity: 0 }),
};

export function Nav({ ctaWatchesHero = false }: { ctaWatchesHero?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  // Which way the last menu switch moved, so the content slides the right way.
  // Read during render (before the effect updates it), so on the switch render
  // it still holds the PREVIOUS menu.
  const prevMenuRef = useRef<MenuId | null>(null);
  const slideDir =
    openMenu && prevMenuRef.current && openMenu !== prevMenuRef.current
      ? MENU_ORDER[openMenu] > MENU_ORDER[prevMenuRef.current]
        ? 1
        : -1
      : 0;
  useEffect(() => {
    if (openMenu) prevMenuRef.current = openMenu;
  }, [openMenu]);
  // While the hero (which has its own CTA) is on screen, the nav CTA stays
  // hidden; it fades in once the user scrolls past the hero. Defaults to the
  // prop so the first paint is correct on both the landing page and pages
  // without a hero (pricing, legal, …).
  const [heroInView, setHeroInView] = useState(ctaWatchesHero);
  // Toggle the "scrolled" chrome (subtle background + hairline) with hysteresis
  // and rAF batching, so a scroll that stops near the threshold cannot flip the
  // state back and forth - that flip-flop was the visible nav "glitch".
  useEffect(() => {
    let ticking = false;
    const update = () => {
      const y = window.scrollY;
      setScrolled((prev) => (prev ? y > 6 : y > 28));
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!ctaWatchesHero) return;
    const hero = document.querySelector("[data-landing-hero]");
    if (!hero) {
      setHeroInView(false);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setHeroInView(entry.isIntersecting),
      // offset the sticky nav height so the CTA appears as the hero slides under it
      { rootMargin: "-72px 0px 0px 0px" }
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, [ctaWatchesHero]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  // While the mobile menu is open: lock body scroll, and auto-close if the
  // viewport grows past the md breakpoint (where the desktop nav takes over).
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = () => {
      if (mq.matches) setMobileOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => {
      document.body.style.overflow = prevOverflow;
      mq.removeEventListener("change", onChange);
    };
  }, [mobileOpen]);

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
                <MenuItem
                  key={it.title}
                  {...it}
                  onClick={() => setMobileOpen(false)}
                />
              ))}
            </div>
            <div className="mono mb-1.5 mt-4 text-[10px] uppercase tracking-[0.16em] t-muted2">
              Developers
            </div>
            <div className="grid grid-cols-1 gap-0.5 min-[480px]:grid-cols-2">
              {DEV_INTEGRATIONS.map((it) => (
                <MenuItem
                  key={it.title}
                  {...it}
                  onClick={() => setMobileOpen(false)}
                />
              ))}
            </div>
            <div
              className="mt-4 grid grid-cols-2 gap-2 border-t pt-4"
              style={{ borderColor: "var(--line)" }}
            >
              <Link
                href="/pricing"
                onClick={() => setMobileOpen(false)}
                className="btn btn-ghost w-full"
              >
                Pricing
              </Link>
              <Link
                href="/team"
                onClick={() => setMobileOpen(false)}
                className="btn btn-ghost w-full"
              >
                Team
              </Link>
              <Link
                href="/blog"
                onClick={() => setMobileOpen(false)}
                className="btn btn-ghost w-full"
              >
                Blog
              </Link>
            </div>
            <Link
              href={SIGNUP}
              onClick={() => setMobileOpen(false)}
              className="btn btn-primary mt-2.5 w-full"
            >
              Get early access
              <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : null}

      {/* hover mega-menu - one panel stays mounted across menu switches, its
          width morphs and the CONTENT slides horizontally (resend-style), so
          moving Platform ↔ Developers reads as the same dropdown sliding rather
          than one closing and another opening. */}
      <AnimatePresence>
        {openMenu ? (
          <motion.div
            key="mega-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
            className="absolute inset-x-0 top-full hidden justify-center px-4 md:flex"
          >
            {/* pt bridges the gap so hover stays continuous */}
            <motion.div
              className="w-full pt-2"
              animate={{ maxWidth: MENU_WIDTH[openMenu] }}
              initial={false}
              style={{ maxWidth: MENU_WIDTH[openMenu] }}
              transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
            >
              <motion.div
                layout
                className="overflow-hidden rounded-2xl border p-4 shadow-[0_30px_80px_-30px_rgba(26,24,20,0.3)]"
                style={{
                  borderColor: "var(--line)",
                  background:
                    "color-mix(in oklab, var(--surface) 96%, transparent)",
                  backdropFilter: "blur(8px)",
                }}
                transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
              >
                {/* Only the menu body slides/cross-fades; the footer is shared. */}
                <div className="relative">
                  <AnimatePresence
                    mode="popLayout"
                    initial={false}
                    custom={slideDir}
                  >
                    <motion.div
                      key={openMenu}
                      custom={slideDir}
                      variants={menuSlide}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.26, ease: [0.2, 0.7, 0.2, 1] }}
                    >
                      {openMenu === "platform" ? (
                        <PlatformMenu />
                      ) : (
                        <DevelopersMenu />
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
                <div
                  className="mt-5 flex items-center gap-5 border-t pt-4"
                  style={{ borderColor: "var(--line)" }}
                >
                  <Link
                    href="/#monitor"
                    className="inline-flex items-center gap-1 text-[13px] font-semibold t-acc"
                  >
                    See how it works
                    <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <a
                    href={DOCS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[13px] font-semibold t-muted transition-colors hover:t-ink"
                  >
                    Read the docs
                    <ArrowTopRightOnSquareIcon
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                  </a>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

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

interface FooterLinkDef {
  label: string;
  href: string;
  /** Renders in the accent colour, like the demo's "All tools" / "All comparisons". */
  accent?: boolean;
}
interface FooterColumn {
  h: string;
  /** Compare renders its links in a 2-column sub-grid, matching the demo. */
  twoCol?: boolean;
  links: FooterLinkDef[];
}

const l = (label: string, href: string, accent?: boolean): FooterLinkDef => ({
  label,
  href,
  accent,
});

const FOOTER: FooterColumn[] = [
  {
    h: "Platform",
    links: [
      l("Segments", "/intelligence"),
      l("Campaigns", "/campaigns"),
      l("Automations", "/automations"),
      l("Onchain analytics", "/intelligence"),
      l("Identity resolution", DOCS_URL),
      l("Deliverability", DOCS_URL),
    ],
  },
  {
    h: "Developers",
    links: [
      l("Documentation", DOCS_URL),
      l("API reference", DOCS_URL),
      l("Webhooks", DOCS_URL),
      l("SDKs", DOCS_URL),
      // Changelog & Status hidden until they have real destinations - no
      // changelog feed or status page exists yet. Restore with their URLs.
      // l("Changelog", "/changelog"),
      // l("Status", "https://status.onchainsuite.com"),
    ],
  },
  {
    h: "Free tools",
    links: [
      l("Cost per acquisition", "/tools/cost-per-acquisition"),
      l("Dormant wallet reactivation", "/tools/dormant-wallet-reactivation"),
      l("Wallet reachability score", "/tools/wallet-reachability-score"),
      l("Wallet churn rate", "/tools/wallet-churn-rate"),
      l("All tools", "/tools", true),
    ],
  },
  {
    h: "Compare",
    twoCol: true,
    links: [
      l("vs Customer.io", "/compare/customer-io"),
      l("vs Braze", "/compare/braze"),
      l("vs Dotdigital", "/compare/dotdigital"),
      l("vs EmailOctopus", "/compare/emailoctopus"),
      l("vs SendGrid", "/compare/sendgrid"),
      l("vs Brevo", "/compare/brevo"),
      l("vs Formo", "/compare/formo"),
      l("vs Addressable", "/compare/addressable"),
      l("vs Galxe", "/compare/galxe"),
      l("All comparisons", "/compare", true),
    ],
  },
];

const LEGAL_LINKS: [string, string][] = [
  ["Privacy", "/privacy"],
  ["Terms", "/terms"],
  ["DPA", "/dpa"],
  ["Security", "/security"],
  ["Subprocessors", "/subprocessors"],
];

/** Ask-the-docs search box: hands the query to the docs site in a new tab. */
function AskDocs() {
  const [query, setQuery] = useState("");
  const ask = (q: string) => {
    const value = q.trim();
    const target = value
      ? `${DOCS_URL}/?q=${encodeURIComponent(value)}`
      : DOCS_URL;
    if (typeof window !== "undefined")
      window.open(target, "_blank", "noopener,noreferrer");
  };
  return (
    <div className="card w-full max-w-xl p-4 sm:p-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(query);
        }}
        className="flex items-center gap-2 rounded-xl border px-3 py-2"
        style={{ borderColor: "var(--line)" }}
      >
        <MagnifyingGlassIcon
          className="h-4 w-4 shrink-0 t-muted2"
          aria-hidden="true"
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="How do I trigger a message on a swap?"
          aria-label="Ask the docs"
          className="min-w-0 flex-1 bg-transparent text-[14px] text-[color:var(--ink)] outline-none placeholder:t-muted2"
        />
        <button
          type="submit"
          className="shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-medium text-white transition-colors"
          style={{ background: "var(--acc)" }}
        >
          Ask
        </button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">
        {[
          "Which chains do you index?",
          "How is identity resolved?",
          "Do you replace my ESP?",
        ].map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => ask(chip)}
            className="rounded-lg border px-2.5 py-1.5 text-[12.5px] t-muted transition-colors hover:text-[color:var(--acc)]"
            style={{ borderColor: "var(--line)" }}
          >
            {chip}
          </button>
        ))}
      </div>
    </div>
  );
}

interface FooterLinkProps {
  href: string;
  className?: string;
  children: ReactNode;
}

/** Renders an internal Link or an external anchor depending on the href. */
function FooterLink({ href, className, children }: FooterLinkProps) {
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

export function Footer() {
  const line = { borderColor: "var(--line)" };
  // "Ask the docs" is hidden until a docs-QA backend endpoint exists to answer.
  // Flip to true to bring the panel (and its search box) back.
  const SHOW_ASK_DOCS: boolean = false;
  return (
    <footer className="mt-auto overflow-hidden border-t pt-16" style={line}>
      {/* One fitted container; per-section spacing lives on inner elements,
          because .wrap-fit's margin/padding shorthand would override the
          Tailwind mt/pt utilities on the container element itself. */}
      <div className="wrap-fit">
        {/* Ask the docs - hidden until the docs-QA backend endpoint exists. */}
        {SHOW_ASK_DOCS ? (
          <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-start">
            <div>
              <div className="mono mb-3 text-[11px] uppercase tracking-[0.16em] t-muted2">
                Ask the docs
              </div>
              <h2 className="text-[28px] font-semibold leading-tight tracking-tight sm:text-[32px]">
                Ask anything about OnchainSuite
              </h2>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed t-muted">
                Answers drawn from our docs, changelog and comparison pages.
                Cited, never invented.
              </p>
            </div>
            <AskDocs />
          </div>
        ) : null}

        {/* Link columns - Compare is wider, links in a 2-col sub-grid. When the
            Ask panel is hidden this is the top section, so drop its separator. */}
        <div
          className={`grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-[1fr_1fr_1fr_1.5fr] md:gap-10${
            SHOW_ASK_DOCS ? " mt-20 border-t pt-14" : ""
          }`}
          style={SHOW_ASK_DOCS ? line : undefined}
        >
          {FOOTER.map((col) => (
            <div key={col.h}>
              <div className="mono mb-3 text-[11px] uppercase tracking-[0.14em] t-muted2">
                {col.h}
              </div>
              <ul
                className={
                  col.twoCol ? "grid grid-cols-2 gap-x-6 gap-y-2" : "space-y-2"
                }
              >
                {col.links.map((item) => (
                  <li key={item.label}>
                    <FooterLink
                      href={item.href}
                      className={
                        item.accent
                          ? "text-[13.5px] font-medium text-[color:var(--acc)] transition-colors hover:opacity-80"
                          : "text-[13.5px] t-muted transition-colors hover:text-[color:var(--acc)]"
                      }
                    >
                      {item.label}
                    </FooterLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Legal bar */}
        <div
          className="mt-16 flex flex-col gap-4 border-t pt-10 sm:flex-row sm:items-center sm:justify-between"
          style={line}
        >
          <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
            <Logo height={38} />
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] t-muted2">
              {LEGAL_LINKS.map(([label, href]) => (
                <Link
                  key={label}
                  href={href}
                  className="transition-colors hover:text-[color:var(--acc)]"
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>
          <span className="mono flex items-center gap-2 text-[12.5px] t-muted2">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full"
              style={{ background: "#22c55e" }}
            />
            All systems operational
          </span>
        </div>

        <p className="mt-8 text-[13.5px] leading-relaxed t-muted2">
          OnchainSuite Ltd is registered in England and Wales, company number
          17370357, registered office 31 Nash Square, Birmingham, United
          Kingdom, B42 2EX. OnchainSuite reads public blockchain data; it never
          holds custody of funds or private keys.
        </p>
      </div>

      {/* Oversized wordmark, clipped at the bottom edge (decorative). */}
      <div
        aria-hidden="true"
        className="pointer-events-none mt-10 flex max-h-[13vw] items-start justify-center overflow-hidden select-none sm:max-h-40"
      >
        {/* Drawn as generated content: a 7% tint is meant to sit below text
            contrast (decorative, WCAG 1.4.3 exempt), and real text here would
            be scored by contrast audits as if it were content. */}
        <span
          data-word="OnchainSuite"
          className="whitespace-nowrap font-semibold leading-none tracking-tight before:content-[attr(data-word)]"
          style={{
            fontSize: "clamp(4rem, 17vw, 15rem)",
            color: "color-mix(in oklab, var(--ink) 7%, transparent)",
          }}
        />
      </div>
    </footer>
  );
}

export interface PageShellProps {
  children: ReactNode;
  /** Hide the nav CTA while the landing hero (with its own CTA) is in view. */
  navCtaWatchesHero?: boolean;
}

/** Shared page chrome for every marketing route (scope + nav + footer). */
export function PageShell({
  children,
  navCtaWatchesHero = false,
}: PageShellProps) {
  return (
    <div className="ocs2 flex min-h-screen flex-col">
      <Nav ctaWatchesHero={navCtaWatchesHero} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
