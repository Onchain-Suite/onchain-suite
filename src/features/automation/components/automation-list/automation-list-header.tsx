import { PlusSignIcon } from "@hugeicons/core-free-icons";
import Link from "next/link";

import { hugeicon } from "@/components/common";
import { PageHeader } from "@/components/page/page-header";

const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");

export function AutomationListHeader() {
  return (
    <PageHeader
      title="Automations"
      description="Trigger personalized flows from your users' onchain signals."
      actions={
        <Link
          href="/automations/new-id"
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-glow-brand-lg transition-all hover:bg-primary/90 hover:shadow-glow-brand-xl"
        >
          <PlusIcon className="h-4 w-4" aria-hidden="true" />
          Create automation
        </Link>
      }
    />
  );
}
