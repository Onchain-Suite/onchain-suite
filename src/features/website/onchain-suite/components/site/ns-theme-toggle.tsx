"use client";

import { Moon02Icon, Sun03Icon } from "@hugeicons/core-free-icons";
import { useEffect } from "react";

import {
  isNsScheme,
  nextThemeSetting,
  NS_DARK_QUERY,
  NS_THEME_ATTR,
  NS_THEME_STORAGE_KEY,
  NS_THEME_SYSTEM,
} from "./ns-theme";
import { Icon } from "@/shared/components/common/hugeicon";

const themeRoot = () => document.querySelector(`[${NS_THEME_ATTR}]`);

/**
 * The landing navbar's light/dark switch.
 *
 * Stateless on purpose: the setting lives on the wrapper's data-ns-theme
 * attribute (see ns-theme.ts), and which option shows is pure CSS
 * (.ns-when-dark / .ns-when-light in ns-dark.css, including the system
 * preference), so server HTML, the boot script and hydration never disagree
 * and the label stays right when the OS switches scheme. The hidden option is
 * display:none, so screen readers hear only the action on offer.
 */
export function NsThemeToggle() {
  // A choice made in another tab applies here too.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== NS_THEME_STORAGE_KEY) return;
      themeRoot()?.setAttribute(
        NS_THEME_ATTR,
        isNsScheme(event.newValue) ? event.newValue : NS_THEME_SYSTEM
      );
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggle = () => {
    const root = themeRoot();
    if (!root) return;
    const { setting, stored } = nextThemeSetting(
      root.getAttribute(NS_THEME_ATTR),
      window.matchMedia(NS_DARK_QUERY).matches
    );
    root.setAttribute(NS_THEME_ATTR, setting);
    try {
      if (stored) localStorage.setItem(NS_THEME_STORAGE_KEY, stored);
      else localStorage.removeItem(NS_THEME_STORAGE_KEY);
    } catch {
      // Storage blocked (private mode): the switch still works for this page.
    }
  };

  return (
    <button type="button" className="btn" onClick={toggle}>
      <span className="ns-when-dark">
        <Icon icon={Sun03Icon} className="size-4" />
        <span className="sr-only">Switch to light theme</span>
      </span>
      <span className="ns-when-light">
        <Icon icon={Moon02Icon} className="size-4" />
        <span className="sr-only">Switch to dark theme</span>
      </span>
    </button>
  );
}
