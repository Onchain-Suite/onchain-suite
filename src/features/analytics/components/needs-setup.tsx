import Link from "next/link";

import { SETUP_STEPS } from "../constants/setup";
import type { SetupRequirement } from "../contracts";
import { CardEmpty } from "./analytics-card";

interface NeedsSetupProps {
  missing: SetupRequirement[];
}

/** A chart whose data point needs something this workspace has not set up. */
export function NeedsSetup({ missing }: NeedsSetupProps) {
  const steps = missing.map((m) => SETUP_STEPS[m]);
  return (
    <>
      <CardEmpty
        title="Not measured yet"
        reason={`This fills in once you have ${steps.map((s) => s.needs).join(" and ")}.`}
      >
        <p className="mt-1 flex flex-wrap justify-center gap-x-3 text-[13px]">
          {steps.map((s) => (
            <Link
              key={s.href + s.action}
              href={s.href}
              className="font-medium text-link hover:underline"
            >
              {s.action}
            </Link>
          ))}
        </p>
      </CardEmpty>
    </>
  );
}
