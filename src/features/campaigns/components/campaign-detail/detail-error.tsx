import Link from "next/link";

import { Button } from "@/components/ui/button";

import { PRIVATE_ROUTES } from "@/config/app-routes";

export function DetailError() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 py-16 text-center">
      <p className="text-sm text-muted-foreground">
        We couldn&apos;t load this campaign.
      </p>
      <Button asChild variant="outline">
        <Link href={PRIVATE_ROUTES.CAMPAIGNS}>Back to campaigns</Link>
      </Button>
    </div>
  );
}
