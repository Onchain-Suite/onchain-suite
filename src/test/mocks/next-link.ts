import type { ReactNode } from "react";

/** Props a `vi.mock("next/link")` stub receives. One shared shape for every test. */
export interface NextLinkMockProps {
  href: string;
  children?: ReactNode;
  className?: string;
}
