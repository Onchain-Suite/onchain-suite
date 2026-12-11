import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";

/** A custom dashboard that is over the plan's limit: viewable, not editable. */
export function LockedBanner() {
  return (
    <Alert variant="warning" className="mb-4">
      <AlertTitle>This dashboard is read-only</AlertTitle>
      <AlertDescription>
        It is over your plan&apos;s custom dashboard limit. You can still view,
        export and publish it, or delete it to make room.
      </AlertDescription>
    </Alert>
  );
}
