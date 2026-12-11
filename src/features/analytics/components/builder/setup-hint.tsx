import Link from "next/link";

import { SETUP_STEPS } from "@/analytics/constants/setup";
import type { SetupRequirement } from "@/analytics/contracts";

interface SetupHintProps {
  missing: SetupRequirement[];
}

/** Under the picker: this data point needs setup, and where to do it. */
export function SetupHint({ missing }: SetupHintProps) {
  if (missing.length === 0) return null;
  const steps = missing.map((m) => SETUP_STEPS[m]);
  return (
    <p className="an-cb__hint" role="note">
      Needs {steps.map((s) => s.needs).join(" and ")}. The chart shows &quot;Not
      measured yet&quot; until then.{" "}
      {steps.map((s) => (
        <Link
          key={s.action}
          href={s.href}
          className="font-medium text-link hover:underline"
        >
          {s.action}
        </Link>
      ))}
    </p>
  );
}
