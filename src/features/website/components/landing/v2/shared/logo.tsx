import Image from "next/image";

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
