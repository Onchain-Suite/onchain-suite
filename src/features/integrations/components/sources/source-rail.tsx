import {
  DashboardSquare01Icon,
  GridViewIcon,
  Megaphone01Icon,
  ShoppingBag01Icon,
} from "@hugeicons/core-free-icons";

import { Icon, type IconSvgElement } from "@/components/common";

import type { RailItem } from "../directory/directory-rail";
import { KIND_ICON } from "./source-visuals";
import { SOURCE_KINDS } from "@/integrations/data/sources";
import type { AppGroup } from "@/integrations/types/app-recipe";
import {
  categoryCount,
  DIRECTORY_CATEGORIES,
  DIRECTORY_TOTAL,
  type DirectoryCategory,
  isAppGroup,
} from "@/integrations/utils/source-directory";

const RAIL_ICON = "size-[15px] shrink-0";

/** The app groups' icons; Apps keeps the icon its old tab had. */
const APP_GROUP_ICON: Record<AppGroup, IconSvgElement> = {
  "lead-capture": Megaphone01Icon,
  "commerce-crm": ShoppingBag01Icon,
  apps: DashboardSquare01Icon,
};

function iconFor(c: DirectoryCategory): IconSvgElement {
  if (isAppGroup(c)) return APP_GROUP_ICON[c];
  const kind = SOURCE_KINDS.find((k) => k.id === c);
  return kind ? KIND_ICON[kind.icon] : GridViewIcon;
}

/** Every category with how many cards it holds: static, so built once. */
export const SOURCE_RAIL: RailItem<DirectoryCategory | "all">[] = [
  {
    key: "all",
    label: "All",
    icon: <Icon icon={GridViewIcon} className={RAIL_ICON} />,
    count: DIRECTORY_TOTAL,
  },
  ...DIRECTORY_CATEGORIES.map((c) => ({
    key: c.id,
    label: c.label,
    icon: <Icon icon={iconFor(c.id)} className={RAIL_ICON} />,
    count: categoryCount(c.id),
  })),
];
