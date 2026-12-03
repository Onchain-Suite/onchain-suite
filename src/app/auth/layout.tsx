import type { Metadata } from "next";
import { type ReactNode } from "react";

import { GuestGuard } from "@/lib/guard";

// Full Tailwind build; the root layout only loads the lean marketing one (TE-07).
import "@/styles/app.css";

// Auth pages (sign-in/up, password reset) are never indexed — behind the
// robots.txt disallow, this keeps them out of the index if ever crawled.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

const GuestLayout = ({ children }: { children: ReactNode }) => {
  return <GuestGuard>{children}</GuestGuard>;
};

export default GuestLayout;
