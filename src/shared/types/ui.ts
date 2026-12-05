import type { ComponentType, ElementType } from "react";

/** Props of a decorative icon: a `className`, optionally hidden from assistive tech. */
export interface GlyphProps {
  className?: string;
  "aria-hidden"?: boolean;
}

export type GlyphComponent = ComponentType<GlyphProps>;

export interface NavItem {
  href: string;
  icon: ElementType;
  label: string;
  badge?: string;
  submenu?: NavItem[];
}

export interface CrumbItem extends Omit<NavItem, "submenu" | "icon"> {
  icon?: ElementType;
}

export type Primitive = string | number | Date | boolean | null | undefined;

export interface Particle {
  left: string;
  top?: string;
  delay: number;
  width?: number;
  duration: number;
}

export interface FloatingIcon {
  icon: ElementType;
  left: string;
  top: string;
  delay: number;
  duration: number;
  scale: number;
}
