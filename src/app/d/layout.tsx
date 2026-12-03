import type { ReactNode } from "react";

import "@/styles/app.css";

// Full Tailwind build for this app screen (published dashboards); the root layout only loads the lean
// marketing build (src/styles/site.css, TE-07).
export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
