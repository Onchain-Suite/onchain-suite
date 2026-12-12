import Image from "next/image";

import type { BrandLogo } from "@/website/data/support-integrations";
import { fitBox } from "@/website/utils/support-links";

export interface BrandLogoImageProps {
  logo: BrandLogo;
  /** The square box, in CSS pixels, the logo is drawn in. */
  box: number;
}

/**
 * A partner logo, decorative (the brand name is always in text beside it or in
 * the hero's text equivalent). `tile` logos fill their box under a rounded
 * mask; `mark` logos sit inside it (support.css: .sp-logo-tile/.sp-logo-mark).
 */
export function BrandLogoImage({ logo, box }: BrandLogoImageProps) {
  const size = fitBox(logo, box);
  return (
    <Image
      src={logo.src}
      alt=""
      width={size.width}
      height={size.height}
      unoptimized={logo.unoptimized}
      className={`sp-logo sp-logo-${logo.kind}`}
    />
  );
}
