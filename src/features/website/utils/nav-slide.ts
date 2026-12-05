import { MENU_ORDER, type MenuId } from "@/website/constants/landing-nav-menu";

/**
 * Which way the last menu switch moved: +1 moving right along the nav, -1
 * moving left, 0 when there is no previous menu or the menu did not change.
 */
export function getSlideDir(
  openMenu: MenuId | null,
  prevMenu: MenuId | null
): 1 | -1 | 0 {
  if (!openMenu || !prevMenu || openMenu === prevMenu) return 0;
  return MENU_ORDER[openMenu] > MENU_ORDER[prevMenu] ? 1 : -1;
}
