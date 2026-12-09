import { redirect } from "next/navigation";

import { LEGACY_ROUTES } from "@/transactional/utils/routes";

/** One-time codes are a way to send, so they live in Triggers now. */
export default function Page() {
  redirect(LEGACY_ROUTES["/transactional/one-time-codes"]);
}
