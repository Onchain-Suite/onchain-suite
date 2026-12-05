import { useEffect, useRef, useState } from "react";

import type { MenuId } from "@/website/constants/landing-nav-menu";
import { getSlideDir } from "@/website/utils/nav-slide";

export interface NavState {
  scrolled: boolean;
  openMenu: MenuId | null;
  setOpenMenu: (id: MenuId | null) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  heroInView: boolean;
  slideDir: 1 | -1 | 0;
}

export function useNavState(ctaWatchesHero: boolean): NavState {
  const [scrolled, setScrolled] = useState(false);
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  // Which way the last menu switch moved, so the content slides the right way.
  // Read during render (before the effect updates it), so on the switch render
  // it still holds the PREVIOUS menu.
  const prevMenuRef = useRef<MenuId | null>(null);
  const slideDir = getSlideDir(openMenu, prevMenuRef.current);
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

  return {
    scrolled,
    openMenu,
    setOpenMenu,
    mobileOpen,
    setMobileOpen,
    heroInView,
    slideDir,
  };
}
