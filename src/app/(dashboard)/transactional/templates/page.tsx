import { redirect } from "next/navigation";

import { LEGACY_ROUTES } from "@/transactional/utils/routes";

/** The template list moved to the section root in the 2.7 layout. */
export default function Page() {
  redirect(LEGACY_ROUTES["/transactional/templates"]);
}
