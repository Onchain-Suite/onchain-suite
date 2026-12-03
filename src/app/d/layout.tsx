import type { ReactNode } from "react";

import "@/styles/app.css";

// Full Tailwind build for published analytics dashboards: they render app
// components (features/analytics), which the lean marketing build
// (src/styles/site.css, TE-07) does not scan.
export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
