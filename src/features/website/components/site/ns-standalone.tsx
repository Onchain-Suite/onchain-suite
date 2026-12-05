import type { ReactNode } from "react";

import "./ns.css";
import { NsThemeRoot } from "./ns-theme-root";

// Brand + app typography (brand.md / design.md §4): Instrument Sans + Geist Mono.

/**
 * Wrapper for redesigned ("ns") pages that already bring their OWN chrome
 * (the bundle's ProductPage renders SiteChrome itself), unlike NsShell which
 * adds SiteChrome around a *Body. It supplies the ns.css import, the font
 * variables and the theme root (see NsThemeRoot).
 */
export function NsStandalone({ children }: { children: ReactNode }) {
  return <NsThemeRoot>{children}</NsThemeRoot>;
}
