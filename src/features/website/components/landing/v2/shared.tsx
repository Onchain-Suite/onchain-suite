// Re-export barrel: each piece lives in ./shared/. No "use client" here; only
// nav.tsx and ask-docs.tsx are client modules.
import "./landing-v2.css";

export { Footer } from "./shared/footer";
export type { HeadingProps } from "./shared/heading";
export { Heading } from "./shared/heading";
export type { LogoProps } from "./shared/logo";
export { Logo } from "./shared/logo";
export { Nav } from "./shared/nav";
export type { PageShellProps } from "./shared/page-shell";
export { PageShell } from "./shared/page-shell";
export { PartnerLogos } from "./shared/partner-logos";
export { DOCS_URL, SIGNUP } from "@/website/constants/landing-links";
export { PARTNERS } from "@/website/constants/landing-partners";
