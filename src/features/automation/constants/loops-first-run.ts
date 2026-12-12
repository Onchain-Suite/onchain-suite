import {
  Clock01Icon,
  Mail01Icon,
  TaskDaily01Icon,
} from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

/** The sample flow shown on the first-run empty state. */
export const LOOPS_FIRST_RUN_STEPS = [
  {
    icon: hugeicon(TaskDaily01Icon, "FormStep"),
    label: "Submits the signup form",
  },
  { icon: hugeicon(Mail01Icon, "EmailStep"), label: "Send “Welcome”" },
  { icon: hugeicon(Clock01Icon, "WaitStep"), label: "Wait 2 days" },
];
