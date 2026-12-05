import Link from "next/link";

import { PRIVATE_ROUTES } from "@/config/app-routes";

interface AudienceEmptyTextProps {
  tab: "segments" | "lists" | "tags";
}

/** The empty-state copy of the segment, list and tag pickers. */
export function AudienceEmptyText({ tab }: AudienceEmptyTextProps) {
  if (tab === "segments") {
    return (
      <>
        No saved segments.{" "}
        <Link
          href={PRIVATE_ROUTES.INTELLIGENCE_SEGMENTS}
          className="text-link underline"
        >
          Create one
        </Link>
        .
      </>
    );
  }
  if (tab === "tags") {
    return (
      <>
        No tags yet. Tag a contact in{" "}
        <Link href={PRIVATE_ROUTES.AUDIENCE} className="text-link underline">
          Audience
        </Link>{" "}
        to make it pickable here.
      </>
    );
  }
  return <>No lists yet - save a segment or tag to reuse it.</>;
}
