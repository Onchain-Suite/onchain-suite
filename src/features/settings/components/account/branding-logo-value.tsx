import { memo } from "react";

interface BrandingLogoValueProps {
  /** The org's uploaded logo, or null when it still uses the default mark. */
  logoUrl: string | null;
}

/** The "Logo" cell of the branding grid. */
export const BrandingLogoValue = memo(function BrandingLogoValue({
  logoUrl,
}: BrandingLogoValueProps) {
  if (!logoUrl) return "Onchain Suite mark";
  return (
    <span className="flex items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logoUrl}
        alt="Organization logo"
        className="h-6 w-6 rounded object-contain"
      />
      Custom logo
    </span>
  );
});
