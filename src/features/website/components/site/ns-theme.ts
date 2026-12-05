/**
 * Light/dark theme for the marketing site (.ns pages).
 *
 * Follows web.dev's "dark-mode" / "dark-mode-toggle" guidance:
 * - The default is the visitor's system preference. The server renders
 *   data-ns-theme="system" and ns-dark.css applies dark under
 *   `@media (prefers-color-scheme: dark)`, so it works with JS off.
 * - The switch is a two-state toggle: it flips to the opposite of what is on
 *   screen. A choice that differs from the system is stored; a choice that
 *   matches it clears the stored value, so the page follows the OS again
 *   instead of being silently pinned.
 * - BOOT_SCRIPT (inline, first child of the wrapper) applies a stored choice
 *   before first paint, so there is no flash of the other theme.
 */
export type NsScheme = "light" | "dark";
/** What the wrapper attribute holds: an explicit choice, or "system". */
export type NsThemeSetting = NsScheme | "system";

export const NS_THEME_ATTR = "data-ns-theme";
export const NS_THEME_SYSTEM: NsThemeSetting = "system";
export const NS_THEME_STORAGE_KEY = "ocs.site.theme";
export const NS_DARK_QUERY = "(prefers-color-scheme: dark)";

export const isNsScheme = (value: unknown): value is NsScheme =>
  value === "light" || value === "dark";

/** The scheme actually on screen for a setting. */
export function renderedScheme(
  setting: string | null,
  systemPrefersDark: boolean
): NsScheme {
  if (isNsScheme(setting)) return setting;
  return systemPrefersDark ? "dark" : "light";
}

export interface NextThemeSettingResult {
  setting: NsThemeSetting;
  stored: NsScheme | null;
}

/**
 * What a press of the switch does: show the opposite of what is on screen,
 * and store it only if it differs from the system preference (null = clear
 * the stored value and follow the system).
 */
export function nextThemeSetting(
  current: string | null,
  systemPrefersDark: boolean
): NextThemeSettingResult {
  const target: NsScheme =
    renderedScheme(current, systemPrefersDark) === "dark" ? "light" : "dark";
  const system: NsScheme = systemPrefersDark ? "dark" : "light";
  return target === system
    ? { setting: NS_THEME_SYSTEM, stored: null }
    : { setting: target, stored: target };
}

/** Runs during HTML parsing, before the page below it paints. */
export const NS_THEME_BOOT_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  NS_THEME_STORAGE_KEY
)});if(t==="light"||t==="dark"){document.currentScript.parentElement.setAttribute(${JSON.stringify(
  NS_THEME_ATTR
)},t)}}catch(e){}})();`;
